"use client";

import Card from "@/components/Card";
import Header from "@/components/Header";
import Loading from "@/components/Loading";
import { useGetAuthUserQuery, useGetManagerPropertiesQuery } from "@/state/api";
import React from "react";
import Link from "next/link";

const Properties = () => {
  const { data: authUser } = useGetAuthUserQuery();
  const {
    data: managerProperties,
    isLoading,
    error,
  } = useGetManagerPropertiesQuery(authUser?.cognitoInfo?.userId || "", {
    skip: !authUser?.cognitoInfo?.userId,
  });

  if (isLoading) return <Loading />;
  if (error) return <div className="dashboard-container" role="alert">Não foi possível carregar os seus imóveis. Actualize a página para tentar novamente.</div>;

  return (
    <div className="dashboard-container">
      <Header
        title="Os meus imóveis"
        subtitle="Consulte, edite e retire os seus anúncios"
      />
      <Link href="/managers/newproperty" className="sc-register mb-7">Publicar um imóvel</Link>
      <div className="sc-grid">
        {managerProperties?.map((property) => (
          <div key={property.id} className="space-y-3 rounded-2xl bg-white p-4 border">
          <p className="text-sm font-semibold text-secondary-700">{property.isSuspended ? "Suspenso pela administração" : property.isPublished ? "Publicado" : "Retirado da pesquisa"}</p>
          <Card
            property={property}
            isFavorite={false}
            onFavoriteToggle={() => {}}
            showFavoriteButton={false}
            propertyLink={`/managers/properties/${property.id}`}
          />
          <Link className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4" href={`/managers/properties/${property.id}`}>Gerir anúncio</Link>
          </div>
        ))}
      </div>
      {(!managerProperties || managerProperties.length === 0) && (
        <p>Ainda não publicou imóveis. Comece por adicionar o seu primeiro anúncio.</p>
      )}
    </div>
  );
};

export default Properties;
