import { respondError } from "../lib/http";
import { Request, Response } from "express";
import { prisma } from "../lib/prisma";
import { HttpError, positiveId, textField } from "../lib/http";
import { wktToGeoJSON } from "@terraformer/wkt";



const publishedFavorites = { favorites: { where: { isPublished: true, isSuspended: false } } };

export const getTenant = async (req: Request, res: Response): Promise<void> => {
  try {
    const { cognitoId } = req.params;
    const tenant = await prisma.tenant.findUnique({
      where: { cognitoId },
      include: publishedFavorites,
    });

    if (tenant) {
      res.json(tenant);
    } else {
      res.status(404).json({ message: "Tenant not found" });
    }
  } catch (error: unknown) {
    respondError(res, error);
  }
};

export const createTenant = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const cognitoId = req.user!.id;
    const name = textField(req.body.name, "Nome");
    const email = textField(req.body.email, "Email", 254);
    const phoneNumber = typeof req.body.phoneNumber === "string" ? req.body.phoneNumber.slice(0, 30) : "";

    const tenant = await prisma.tenant.upsert({
      where: { cognitoId },
      update: {},
      create: {
        cognitoId,
        name,
        email,
        phoneNumber,
      },
    });

    res.status(201).json(tenant);
  } catch (error: unknown) {
    respondError(res, error);
  }
};

export const updateTenant = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { cognitoId } = req.params;
    const { name, email, phoneNumber } = req.body;

    const updateTenant = await prisma.tenant.update({
      where: { cognitoId },
      data: {
        name,
        email,
        phoneNumber,
      },
    });

    res.json(updateTenant);
  } catch (error: unknown) {
    respondError(res, error);
  }
};

export const getCurrentResidences = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { cognitoId } = req.params;
    const properties = await prisma.property.findMany({
      where: { tenants: { some: { cognitoId } } },
      include: {
        location: true,
      },
    });

    const residencesWithFormattedLocation = await Promise.all(
      properties.map(async (property) => {
        const coordinates: { coordinates: string }[] =
          await prisma.$queryRaw`SELECT ST_asText(coordinates) as coordinates from "Location" where id = ${property.location.id}`;

        const geoJSON: any = coordinates[0]?.coordinates && !coordinates[0].coordinates.includes("EMPTY") ? wktToGeoJSON(coordinates[0].coordinates) : { coordinates: [null, null] };
        const longitude = geoJSON.coordinates[0];
        const latitude = geoJSON.coordinates[1];

        return {
          ...property,
          location: {
            ...property.location,
            coordinates: {
              longitude,
              latitude,
            },
          },
        };
      })
    );

    res.json(residencesWithFormattedLocation);
  } catch (error: unknown) {
    respondError(res, error);
  }
};

export const addFavoriteProperty = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { cognitoId, propertyId } = req.params;
    const tenant = await prisma.tenant.findUnique({
      where: { cognitoId },
      include: publishedFavorites,
    });

    if (!tenant) {
      res.status(404).json({ message: "Tenant not found" });
      return;
    }

    const propertyIdNumber = positiveId(propertyId);
    const existingFavorites = tenant.favorites || [];

    if (!existingFavorites.some((fav) => fav.id === propertyIdNumber)) {
      const updatedTenant = await prisma.tenant.update({
        where: { cognitoId },
        data: {
          favorites: {
            connect: { id: propertyIdNumber, isPublished: true, isSuspended: false },
          },
        },
        include: publishedFavorites,
      });
      res.json(updatedTenant);
    } else {
      res.status(409).json({ message: "Este imóvel já está nos favoritos." });
    }
  } catch (error: unknown) {
    if (error && typeof error === "object" && "code" in error && ["P2018", "P2025"].includes(String(error.code))) {
      respondError(res, new HttpError(404, "Imóvel ou perfil indisponível."));
      return;
    }
    respondError(res, error);
  }
};

export const removeFavoriteProperty = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { cognitoId, propertyId } = req.params;
    const propertyIdNumber = positiveId(propertyId);

    const updatedTenant = await prisma.tenant.update({
      where: { cognitoId },
      data: {
        favorites: {
          disconnect: { id: propertyIdNumber, isPublished: true, isSuspended: false },
        },
      },
      include: publishedFavorites,
    });

    res.json(updatedTenant);
  } catch (error: unknown) {
    respondError(res, error);
  }
};
