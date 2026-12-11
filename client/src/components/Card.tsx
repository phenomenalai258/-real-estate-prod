import { formatEnumString } from "@/lib/utils";
import { formatArea } from "@/lib/locale";
import { formatListingPrice } from "@/lib/locale";
import { Bath, Bed, Heart, House, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import React, { useState } from "react";

const Card = ({
  property,
  isFavorite,
  onFavoriteToggle,
  showFavoriteButton = true,
  propertyLink,
}: Omit<CardProps, "property"> & {property: {
  name: string; photoUrls: string[]; pricePerMonth: number | null; salePrice?: number | null;
  squareFeet: number; beds: number; baths: number; location?: {address: string; city: string};
  isPetsAllowed: boolean; isParkingIncluded: boolean; propertyType: string;
  averageRating?: number | null; numberOfReviews?: number;
}}) => {
  const originalImage = property.photoUrls?.[0] || "/placeholder.jpg";
  const [failedImage, setFailedImage] = useState<string>();
  const imgSrc = failedImage === originalImage ? "/placeholder.jpg" : originalImage;

  return (
    <div className="sc-card">
      <div className="relative">
        <div className="w-full aspect-[4/3] relative rounded-2xl overflow-hidden">
          <Image
            src={imgSrc}
            alt={property.name}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            onError={() => setFailedImage(originalImage)}
          />
        </div>
        <div className="absolute bottom-3 left-3 right-3 flex flex-wrap gap-1">
          {property.isPetsAllowed && (
            <span className="bg-white/80 text-black text-xs font-semibold px-2 py-1 rounded-full">
              Aceita animais
            </span>
          )}
          {property.isParkingIncluded && (
            <span className="bg-white/80 text-black text-xs font-semibold px-2 py-1 rounded-full">
              Estacionamento incluído
            </span>
          )}
        </div>
        {showFavoriteButton && (
          <button
            className="absolute top-3 right-3 z-10 bg-white hover:bg-white/90 rounded-full p-3 cursor-pointer"
            type="button"
            aria-label={`Favorito: ${property.name}`}
            aria-pressed={isFavorite}
            onClick={onFavoriteToggle}
          >
            <Heart
              className={`w-5 h-5 ${
                isFavorite ? "text-red-500 fill-red-500" : "text-gray-600"
              }`}
            />
          </button>
        )}
      </div>
      <div className="pt-4">
        <h2 className="text-lg font-bold mb-1">
          {propertyLink ? (
            <Link
              href={propertyLink}
              className="after:absolute after:inset-0"
              scroll={false}
            >
              {property.name}
            </Link>
          ) : (
            property.name
          )}
        </h2>
        <p className="text-gray-600 mb-2">
          {formatEnumString(property.propertyType)} · {property?.location?.address}, {property?.location?.city}
        </p>
        <div className="flex justify-between flex-wrap items-center">
          {Boolean(property.numberOfReviews) && <div className="flex items-center mb-2">
            <Star className="w-4 h-4 text-yellow-400 mr-1" />
            <span className="font-semibold">
              {property.averageRating?.toFixed(1) ?? "—"}
            </span>
            <span className="text-gray-600 ml-1">
              ({property.numberOfReviews} avaliações)
            </span>
          </div>}
          <p className="text-lg font-bold mb-3">
            {formatListingPrice(property)}
          </p>
        </div>
        <hr />
        <div className="flex justify-between items-center flex-wrap gap-2 text-gray-600 mt-3">
          <span className="flex items-center">
            <Bed className="w-5 h-5 mr-2" />
            {property.beds} quartos
          </span>
          <span className="flex items-center">
            <Bath className="w-5 h-5 mr-2" />
            {property.baths} WC
          </span>
          <span className="flex items-center">
            <House className="w-5 h-5 mr-2" />
            {formatArea(property.squareFeet)} m²
          </span>
        </div>
      </div>
    </div>
  );
};

export default Card;
