"use client";

import Card from "@/components/Card";
import Header from "@/components/Header";
import Loading from "@/components/Loading";
import {
  useGetAuthUserQuery,
  useGetPropertiesQuery,
  useGetTenantQuery,
  useRemoveFavoritePropertyMutation,
} from "@/state/api";
import React from "react";

const Favorites = () => {
  const [removeFavorite] = useRemoveFavoritePropertyMutation();
  const { data: authUser, isLoading: loadingUser, isError: userError } = useGetAuthUserQuery();
  const { currentData: tenant, isFetching: loadingTenant, isError: tenantError } = useGetTenantQuery(
    authUser?.cognitoInfo?.userId || "",
    {
      skip: !authUser?.cognitoInfo?.userId,
    }
  );

  const {
    currentData: favoriteProperties,
    isFetching,
    error,
  } = useGetPropertiesQuery(
    { favoriteIds: tenant?.favorites?.map((fav: { id: number }) => fav.id) },
    { skip: !tenant?.favorites || tenant?.favorites.length === 0 }
  );

  if (loadingUser || loadingTenant || isFetching) return <Loading />;
  if (userError || tenantError || error || !authUser) return <p role="alert">Não foi possível carregar os favoritos.</p>;

  return (
    <div className="dashboard-container">
      <Header
        title="Favoritos"
        subtitle="Consulte os imóveis que guardou."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {favoriteProperties?.map((property) => (
          <Card
            key={property.id}
            property={property}
            isFavorite={true}
            onFavoriteToggle={() => removeFavorite({ cognitoId: authUser.cognitoInfo.userId, propertyId: property.id })}
            showFavoriteButton
            propertyLink={`/search/${property.id}`}
          />
        ))}
      </div>
      {(!favoriteProperties || favoriteProperties.length === 0) && (
        <p>Ainda não tem imóveis disponíveis nos favoritos.</p>
      )}
    </div>
  );
};

export default Favorites;
