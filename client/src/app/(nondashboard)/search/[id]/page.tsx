"use client";

import { useGetAuthUserQuery, useGetPropertyQuery } from "@/state/api";
import { formatListingPrice, formatMoney } from "@/lib/locale";
import Link from "next/link";
import Loading from "@/components/Loading";
import { useParams } from "next/navigation";
import React, { useState } from "react";
import ImagePreviews from "./ImagePreviews";
import PropertyOverview from "./PropertyOverview";
import PropertyDetails from "./PropertyDetails";
import PropertyLocation from "./PropertyLocation";
import ContactWidget from "./ContactWidget";
import ApplicationModal from "./ApplicationModal";

const SingleListing = () => {
  const { id } = useParams();
  const propertyId = Number(id);
  const [shareNotice, setShareNotice] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { data: authUser } = useGetAuthUserQuery();
  const validId = Number.isSafeInteger(propertyId) && propertyId > 0;
  const { data: property, isLoading, error } = useGetPropertyQuery(propertyId, { skip: !validId });

  if (isLoading) return <Loading />;
  if (!validId || error || !property) return <div className="mx-auto max-w-xl p-8 space-y-4"><h1 className="text-2xl font-semibold">Anúncio indisponível</h1><p>Não foi possível abrir este anúncio. Pode ter sido retirado ou existir uma falha temporária.</p><Link className="underline" href="/search">Pesquisar outros imóveis</Link></div>;

  return (
    <div className="sc-detail">
      <ImagePreviews
        key={property.photoUrls.join("|")}
        images={property.photoUrls}
      />
      <div className="flex flex-col md:flex-row justify-center gap-6 lg:gap-12 mt-7 mb-8">
        <div className="min-w-0 flex-1 order-2 md:order-1">
          <PropertyOverview propertyId={propertyId} />
          <PropertyDetails propertyId={propertyId} />
          <PropertyLocation propertyId={propertyId} />
        </div>

        <div className="order-1 md:order-2">
          <p className="mb-2 font-bold">{formatListingPrice(property)}</p>
          {property.salePrice == null && <p className="mb-3">Caução {formatMoney(property.securityDeposit)} · Taxa de candidatura {formatMoney(property.applicationFee)}</p>}
          <ContactWidget isSale={property.salePrice != null} onOpenModal={() => setIsModalOpen(true)} />
          <button type="button" className="mt-4 underline" onClick={async () => {
            const url = window.location.origin + "/search/" + propertyId;
            const text = [property.name, property.location.address, formatListingPrice(property)].join(" · ");
            try {
              if (navigator.share) await navigator.share({title:property.name, text, url});
              else { await navigator.clipboard.writeText(url); setShareNotice("Ligação copiada."); }
            } catch (error) {
              if (!(error instanceof Error && error.name === "AbortError")) setShareNotice(url);
            }
          }}>Partilhar imóvel</button>
          <p role="status" className="break-all">{shareNotice}</p>
        </div>
      </div>

      {authUser && (
        <ApplicationModal
          isSale={property.salePrice != null}
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          propertyId={propertyId}
        />
      )}
    </div>
  );
};

export default SingleListing;
