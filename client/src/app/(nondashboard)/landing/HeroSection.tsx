"use client";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useGetNeighbourhoodsQuery } from "@/state/api";
export default function HeroSection() {
  const [location, setLocation] = useState("Maputo");
  const [offer, setOffer] = useState("rent");
  const {data: neighbourhoods = []} = useGetNeighbourhoodsQuery(offer);
  const [maximum, setMaximum] = useState("");
  const router = useRouter();
  return <section className="relative min-h-[650px] flex items-center justify-center px-6">
    <Image src="/landing-splash.jpg" alt="" fill priority className="object-cover" />
    <div className="absolute inset-0 bg-black/65" />
    <div className="relative max-w-3xl text-center text-white">
      <p className="mb-5 uppercase tracking-widest">socasas · Moçambique</p>
      <h1 className="text-4xl md:text-6xl font-bold">O seu próximo lar começa aqui.</h1>
      <p className="text-xl mt-6">Encontre casas para comprar ou arrendar em Maputo. Compare os preços em meticais e combine uma visita com o proprietário.</p>
      <form className="mt-10 flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); router.push("/search?offer=" + offer + "&location=" + encodeURIComponent(location.trim() || "Maputo") + (maximum ? "&priceRange=," + encodeURIComponent(maximum) : "")); }}>
        <select aria-label="Modalidade" value={offer} onChange={e => setOffer(e.target.value)} className="rounded-lg p-3 text-black">
          <option value="rent">Arrendar</option><option value="sale">Comprar</option>
        </select>
        <datalist id="home-bairros">{neighbourhoods.map(name => <option key={name} value={name} />)}</datalist>
        <input list="home-bairros" aria-label="Cidade ou bairro" value={location} onChange={e => setLocation(e.target.value)} className="min-w-0 grow rounded-lg p-4 text-black" placeholder="Cidade ou bairro" />
        <input aria-label="Preço máximo em MT" type="number" min="1" step="any" value={maximum} onChange={e => setMaximum(e.target.value)} placeholder="Preço máximo (MT)" className="w-44 rounded-lg p-3 text-black" />
        <button className="rounded-lg bg-secondary-600 px-6 font-semibold">Pesquisar</button>
      </form>
    </div>
  </section>;
}
