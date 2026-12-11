"use client";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import Card from "@/components/Card";
import { initialState } from "@/state";
import { useGetPropertiesQuery } from "@/state/api";

function Collection({ offer }: { offer: "sale" | "rent" }) {
  const { data, isLoading, isError } = useGetPropertiesQuery({ ...initialState.filters, offer });
  return <section className="sc-collection">
    <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
      <h2>{offer === "sale" ? "Comprar" : "Arrendar"} em Maputo</h2>
      <Link className="sc-more" href={"/search?offer="+offer+"&location=Maputo"}>Ver todos <ArrowUpRight size={18}/></Link>
    </div>
    {isLoading ? <p role="status">A procurar imóveis…</p> : isError ? <p>Não foi possível carregar os anúncios.</p> :
      data?.length ? <div className="sc-grid">{[...data].sort((a,b) => b.id - a.id).slice(0,4).map(property =>
        <Card key={property.id} property={property} propertyLink={"/search/"+property.id}
          isFavorite={false} onFavoriteToggle={() => {}} showFavoriteButton={false}/>
      )}</div> : <p>Sem anúncios nesta modalidade em Maputo.</p>}
  </section>;
}
export default function DiscoverSection() {
  return <><Collection offer="rent"/><Collection offer="sale"/></>;
}
