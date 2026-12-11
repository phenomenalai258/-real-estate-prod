"use client";
import { Search } from "lucide-react";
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
  return <section className="sc-hero">
    <Image src="/landing-splash.jpg" alt="" fill priority sizes="100vw" className="object-cover" />
    <div data-enter className="sc-intro">
      <p>Maputo e Matola</p>
      <h1>Onde quer<br/> viver?</h1>
      <form className="sc-find" onSubmit={e => { e.preventDefault(); router.push("/search?offer=" + offer + "&location=" + encodeURIComponent(location.trim() || "Maputo") + (maximum ? "&priceRange=," + encodeURIComponent(maximum) : "")); }}>
        <label>Quero<select aria-label="Modalidade" value={offer} onChange={e => setOffer(e.target.value)} className="rounded-lg p-3 text-black">
          <option value="rent">Arrendar</option><option value="sale">Comprar</option>
        </select></label>
        <datalist id="home-bairros">{neighbourhoods.map(name => <option key={name} value={name} />)}</datalist>
        <label>Localização<input list="home-bairros" aria-label="Cidade ou bairro" value={location} onChange={e => setLocation(e.target.value)} className="min-w-0 grow rounded-lg p-4 text-black" placeholder="Cidade ou bairro" /></label>
        <label>Até (MT)<input aria-label="Preço máximo em MT" type="number" min="1" step="any" value={maximum} onChange={e => setMaximum(e.target.value)} placeholder="Sem limite" className="w-44 rounded-lg p-3 text-black" /></label>
        <button className="rounded-lg bg-secondary-600 px-6 font-semibold"><Search size={20}/>Pesquisar</button>
      </form>
    </div>
  </section>;
}
