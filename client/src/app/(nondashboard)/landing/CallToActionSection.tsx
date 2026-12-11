"use client";
import Link from "next/link";
import Image from "next/image";
import { useGetAuthUserQuery } from "@/state/api";

export default function CallToActionSection() {
  const { data: user } = useGetAuthUserQuery();
  return <section className="sc-owner">
    <div><h2>Tem um imóvel para vender ou arrendar?</h2>
    <p>Publique fotografias, indique o preço e responda aos interessados na sua conta.</p>
    {user ? <button onClick={()=>{
      sessionStorage.setItem("socasas.mode."+user.cognitoInfo.userId,"manager");
      window.location.assign("/managers/newproperty");
    }}>Publicar imóvel</button> : <Link href="/signup">Criar conta</Link>}</div>
    <div className="relative min-h-60"><Image src="/landing-call-to-action.jpg" fill sizes="(max-width: 700px) 100vw, 50vw" className="object-cover" alt=""/></div>
  </section>;
}
