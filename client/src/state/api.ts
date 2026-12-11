import { cleanParams, createNewUserInDatabase, withToast } from "@/lib/utils";
import {
  Application,
  Lease,
  Manager,
  Payment,
  Property,
  Tenant,
} from "@/types/prismaTypes";
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { fetchAuthSession, getCurrentUser } from "aws-amplify/auth";
import { FiltersState } from ".";

function accountMode(id: string, registeredRole: unknown) {
  const selected = typeof window !== "undefined" && sessionStorage.getItem("socasas.mode." + id);
  if (selected === "tenant" || selected === "manager") return selected;
  return registeredRole === "manager" ? "manager" : "tenant";
}

export type PropertyChanges = Partial<Pick<Property, "name" | "description" | "salePrice" | "pricePerMonth" | "securityDeposit" | "applicationFee" | "isPetsAllowed" | "isParkingIncluded" | "isPublished">>;

interface AdminOverview {
  owners: number;
  interested: number;
  applications: number;
  next: number | null;
  properties: Array<{
    id: number; name: string; salePrice: number | null; pricePerMonth: number | null;
    isPublished: boolean; isSuspended: boolean; manager: { name: string };
    _count: { applications: number }; moderationEvents: Array<{ reason: string; createdAt: string }>;
  }>;
}

export const api = createApi({
  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_SIGNED_PILOT === "true" ? "/api/pilot" : process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:3002",
    prepareHeaders: async (headers) => {
      const session = await fetchAuthSession().catch(() => ({ tokens: undefined }));
      const { idToken } = session.tokens ?? {};
      if (idToken?.payload.sub) {
        headers.set("X-Socasas-Mode", accountMode(idToken.payload.sub, idToken.payload["custom:role"]));
        headers.set(process.env.NEXT_PUBLIC_SIGNED_PILOT === "true" ? "X-Socasas-Session" : "Authorization", `Bearer ${idToken}`);
      }
      return headers;
    },
  }),
  reducerPath: "api",
  tagTypes: [
    "Administration",
    "Managers",
    "Tenants",
    "Properties",
    "PropertyDetails",
    "Leases",
    "Payments",
    "Applications",
  ],
  endpoints: (build) => ({
    getAuthUser: build.query<User, void>({
      queryFn: async (_, _queryApi, _extraoptions, fetchWithBQ) => {
        try {
          const session = await fetchAuthSession();
          const { idToken } = session.tokens ?? {};
          const user = await getCurrentUser();
          const userRole = accountMode(user.userId, idToken?.payload["custom:role"]);

          const endpoint =
            userRole === "manager"
              ? `/managers/${user.userId}`
              : `/tenants/${user.userId}`;

          let userDetailsResponse = await fetchWithBQ(endpoint);

          // if user doesn't exist, create new user
          if (
            userDetailsResponse.error &&
            userDetailsResponse.error.status === 404
          ) {
            userDetailsResponse = await createNewUserInDatabase(
              user,
              idToken,
              userRole,
              fetchWithBQ
            );
          }

          if (userDetailsResponse.error) return { error: userDetailsResponse.error };
          return {
            data: {
              isAdmin: Array.isArray(idToken?.payload["cognito:groups"]) && idToken.payload["cognito:groups"].includes("socasas-admin"),
              cognitoInfo: { ...user },
              userInfo: userDetailsResponse.data as Tenant | Manager,
              userRole,
            },
          };
        } catch (error: any) {
          return { error: error.message || "Could not fetch user data" };
        }
      },
    }),

    getAdminOverview: build.query<AdminOverview, number | null>({
      query: before => ({ url: "/admin", params: before ? { before } : {} }),
      providesTags: ["Administration"],
      keepUnusedDataFor: 0,
    }),
    moderateProperty: build.mutation<void, { id: number; suspended: boolean; reason: string }>({
      query: ({ id, ...body }) => ({ url: "/admin/properties/" + id, method: "PATCH", body }),
      invalidatesTags: ["Administration", "Properties", "PropertyDetails", "Tenants"],
    }),

    getNeighbourhoods: build.query<string[], string>({
      query: offer => ({url: "properties/neighbourhoods", params: {offer}}),
      providesTags: ["Properties"],
    }),
    // property related endpoints
    getProperties: build.query<
      Property[],
      Partial<FiltersState> & { favoriteIds?: number[] }
    >({
      query: (filters) => {
        const params = cleanParams({
          location: filters.location,
          offer: filters.offer,
          priceMin: filters.priceRange?.[0],
          priceMax: filters.priceRange?.[1],
          beds: filters.beds,
          baths: filters.baths,
          propertyType: filters.propertyType,
          squareFeetMin: filters.squareFeet?.[0] == null ? undefined : Math.round(filters.squareFeet[0] / 0.09290304),
          squareFeetMax: filters.squareFeet?.[1] == null ? undefined : Math.round(filters.squareFeet[1] / 0.09290304),
          amenities: filters.amenities?.join(","),
          availableFrom: filters.availableFrom,
          favoriteIds: filters.favoriteIds?.join(","),
          latitude: filters.coordinates?.[1],
          longitude: filters.coordinates?.[0],
        });

        return { url: "properties", params };
      },
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: "Properties" as const, id })),
              { type: "Properties", id: "LIST" },
            ]
          : [{ type: "Properties", id: "LIST" }],
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Não foi possível carregar os imóveis.",
        });
      },
    }),

    getProperty: build.query<Property, number>({
      query: (id) => `properties/${id}`,
      providesTags: (result, error, id) => [{ type: "PropertyDetails", id }],
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Não foi possível carregar este imóvel.",
        });
      },
    }),

    // tenant related endpoints
    getManagedProperty: build.query<Property, number>({
      query: (id) => `properties/${id}/manage`,
      providesTags: (_result, _error, id) => [{ type: "PropertyDetails", id }],
    }),

    updateProperty: build.mutation<{ id: number } & PropertyChanges, { id: number; changes: PropertyChanges }>({
      query: ({ id, changes }) => ({ url: `properties/${id}`, method: "PATCH", body: changes }),
      invalidatesTags: (result, _error, { id }) => result ? [
        { type: "PropertyDetails", id }, { type: "Properties", id: "LIST" }, "Applications",
      ] : [],
    }),

    replacePropertyPhoto: build.mutation<{ id: number; photoUrls: string[] }, { id: number; photo: FormData }>({
      query: ({ id, photo }) => ({ url: `properties/${id}/photo`, method: "PATCH", body: photo }),
      invalidatesTags: (result, _error, { id }) => result ? [
        { type: "PropertyDetails", id }, { type: "Properties", id: "LIST" }, "Applications",
      ] : [],
    }),

    getTenant: build.query<Tenant, string>({
      query: (cognitoId) => `tenants/${cognitoId}`,
      providesTags: (result) => [{ type: "Tenants", id: result?.id }],
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to load tenant profile.",
        });
      },
    }),

    getCurrentResidences: build.query<Property[], string>({
      query: (cognitoId) => `tenants/${cognitoId}/current-residences`,
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: "Properties" as const, id })),
              { type: "Properties", id: "LIST" },
            ]
          : [{ type: "Properties", id: "LIST" }],
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to fetch current residences.",
        });
      },
    }),

    updateTenantSettings: build.mutation<
      Tenant,
      { cognitoId: string } & Partial<Tenant>
    >({
      query: ({ cognitoId, ...updatedTenant }) => ({
        url: `tenants/${cognitoId}`,
        method: "PUT",
        body: updatedTenant,
      }),
      invalidatesTags: (result) => [{ type: "Tenants", id: result?.id }],
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          success: "Settings updated successfully!",
          error: "Failed to update settings.",
        });
      },
    }),

    addFavoriteProperty: build.mutation<
      Tenant,
      { cognitoId: string; propertyId: number }
    >({
      query: ({ cognitoId, propertyId }) => ({
        url: `tenants/${cognitoId}/favorites/${propertyId}`,
        method: "POST",
      }),
      invalidatesTags: (result) => [
        { type: "Tenants", id: result?.id },
        { type: "Properties", id: "LIST" },
      ],
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          success: "Imóvel guardado nos favoritos.",
          error: "Não foi possível guardar este imóvel.",
        });
      },
    }),

    removeFavoriteProperty: build.mutation<
      Tenant,
      { cognitoId: string; propertyId: number }
    >({
      query: ({ cognitoId, propertyId }) => ({
        url: `tenants/${cognitoId}/favorites/${propertyId}`,
        method: "DELETE",
      }),
      invalidatesTags: (result) => [
        { type: "Tenants", id: result?.id },
        { type: "Properties", id: "LIST" },
      ],
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          success: "Imóvel removido dos favoritos.",
          error: "Não foi possível remover este imóvel dos favoritos.",
        });
      },
    }),

    // manager related endpoints
    getManagerProperties: build.query<Property[], string>({
      query: (cognitoId) => `managers/${cognitoId}/properties`,
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: "Properties" as const, id })),
              { type: "Properties", id: "LIST" },
            ]
          : [{ type: "Properties", id: "LIST" }],
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to load manager profile.",
        });
      },
    }),

    updateManagerSettings: build.mutation<
      Manager,
      { cognitoId: string } & Partial<Manager>
    >({
      query: ({ cognitoId, ...updatedManager }) => ({
        url: `managers/${cognitoId}`,
        method: "PUT",
        body: updatedManager,
      }),
      invalidatesTags: (result) => [{ type: "Managers", id: result?.id }],
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          success: "Settings updated successfully!",
          error: "Failed to update settings.",
        });
      },
    }),

    createProperty: build.mutation<Property, FormData>({
      query: (newProperty) => ({
        url: `properties`,
        method: "POST",
        body: newProperty,
      }),
      invalidatesTags: (result) => [
        { type: "Properties", id: "LIST" },
        { type: "Managers", id: result?.manager?.id },
      ],
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          success: "Imóvel publicado.",
          error: "Não foi possível publicar o imóvel.",
        });
      },
    }),

    // lease related enpoints
    getLeases: build.query<Lease[], number>({
      query: (propertyId) => ({ url: "leases", params: { propertyId } }),
      providesTags: ["Leases"],
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to fetch leases.",
        });
      },
    }),

    getPropertyLeases: build.query<Lease[], number>({
      query: (propertyId) => `properties/${propertyId}/leases`,
      providesTags: ["Leases"],
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to fetch property leases.",
        });
      },
    }),

    getPayments: build.query<Payment[], number>({
      query: (leaseId) => `leases/${leaseId}/payments`,
      providesTags: ["Payments"],
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to fetch payment info.",
        });
      },
    }),

    // application related endpoints
    getApplications: build.query<
      Application[],
      { userId?: string; userType?: string }
    >({
      query: (params) => {
        const queryParams = new URLSearchParams();
        if (params.userId) {
          queryParams.append("userId", params.userId.toString());
        }
        if (params.userType) {
          queryParams.append("userType", params.userType);
        }

        return `applications?${queryParams.toString()}`;
      },
      providesTags: ["Applications"],
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to fetch applications.",
        });
      },
    }),

    updateApplicationStatus: build.mutation<
      Application & { lease?: Lease },
      { id: number; status: string }
    >({
      query: ({ id, status }) => ({
        url: `applications/${id}/status`,
        method: "PUT",
        body: { status },
      }),
      invalidatesTags: ["Applications", "Leases"],
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          success: "Candidatura actualizada.",
          error: "Failed to update application settings.",
        });
      },
    }),

    createApplication: build.mutation<Application, Partial<Application>>({
      query: (body) => ({
        url: `applications`,
        method: "POST",
        body: body,
      }),
      invalidatesTags: ["Applications"],
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          success: "Pedido enviado ao proprietário.",
          error: "Não foi possível enviar a candidatura.",
        });
      },
    }),
  }),
});

export const {
  useGetAuthUserQuery,
  useGetAdminOverviewQuery,
  useModeratePropertyMutation,
  useUpdateTenantSettingsMutation,
  useUpdateManagerSettingsMutation,
  useGetPropertiesQuery,
  useGetNeighbourhoodsQuery,
  useGetPropertyQuery,
  useGetManagedPropertyQuery,
  useUpdatePropertyMutation,
  useReplacePropertyPhotoMutation,
  useGetCurrentResidencesQuery,
  useGetManagerPropertiesQuery,
  useCreatePropertyMutation,
  useGetTenantQuery,
  useAddFavoritePropertyMutation,
  useRemoveFavoritePropertyMutation,
  useGetLeasesQuery,
  useGetPropertyLeasesQuery,
  useGetPaymentsQuery,
  useGetApplicationsQuery,
  useUpdateApplicationStatusMutation,
  useCreateApplicationMutation,
} = api;
