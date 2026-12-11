"use client";

import { FormEvent, useState } from "react";
import { useGetAdminOverviewQuery, useGetAuthUserQuery, useModeratePropertyMutation } from "@/state/api";
import { formatListingPrice } from "@/lib/locale";
import { Button } from "@/components/ui/button";

export default function Administration() {
  const { data: user, isLoading: loadingUser } = useGetAuthUserQuery();
  const [pages, setPages] = useState<Array<number | null>>([null]);
  const before = pages[pages.length - 1];
  const { currentData: report, isFetching, error, refetch } = useGetAdminOverviewQuery(before, { skip: !user?.isAdmin });
  const [moderate, {isLoading: saving}] = useModeratePropertyMutation();
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState<number | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>, id: number, suspended: boolean) {
    event.preventDefault();
    const reason = String(new FormData(event.currentTarget).get("reason") || "").trim();
    if (!reason) { setNotice("Escreva o motivo da decisão."); return; }
    try {
      await moderate({ id, reason, suspended }).unwrap();
      setEditing(null);
      setNotice(suspended ? "Anúncio suspenso." : "Suspensão levantada.");
    } catch { setNotice("Falha ao guardar a decisão. Tente novamente."); }
  }

  if (loadingUser) return <p className="p-8">A verificar o acesso…</p>;
  if (!user?.isAdmin) return <p className="p-8">Área reservada à administração.</p>;
  return <section className="mx-auto w-full max-w-5xl space-y-6 px-4 py-9 break-words">
    <h1 className="text-3xl font-bold">Administração</h1>
    <p role="status">{notice}</p>
    {error ? <p role="alert">Falha ao carregar os anúncios. <button className="underline" onClick={refetch}>Tentar novamente</button></p> :
      !report ? <p>A carregar…</p> : <>
        <div className="grid gap-4 sm:grid-cols-3 rounded-2xl bg-primary-700 text-white p-6">{[[report.owners,"Proprietários"],[report.interested,"Interessados"],[report.applications,"Candidaturas e contactos"]].map(([count,label]) => <div key={label}><strong className="block text-3xl">{count}</strong>{label}</div>)}</div>
        <h2 className="text-xl font-semibold">Anúncios</h2>
        {report.properties.length === 0 && <p>Sem anúncios nesta página.</p>}
        {report.properties.map(p => <article key={p.id} className="space-y-3 rounded-2xl border p-5 md:p-7 shadow-sm">
          <h3 className="font-semibold">{p.name}</h3>
          <p>{p.manager.name} · {formatListingPrice(p)} · {p._count.applications} pedidos</p>
          <p>{p.isSuspended ? "Suspenso pela administração" : p.isPublished ? "Publicado" : "Retirado pelo proprietário"}</p>
          {p.moderationEvents[0] && <p>Última decisão · {p.moderationEvents[0].reason}</p>}
          {editing === p.id ? <form className="space-y-2" onSubmit={e => submit(e, p.id, !p.isSuspended)}>
            <label className="block">Motivo da decisão<textarea name="reason" className="block w-full rounded border p-2" required maxLength={500} /></label>
            <Button disabled={saving}>Confirmar</Button>{" "}
            <Button type="button" variant="outline" disabled={saving} onClick={() => setEditing(null)}>Cancelar</Button>
          </form> : <Button variant="outline" disabled={saving || isFetching} onClick={() => {setEditing(p.id); setNotice("");}}>
            {p.isSuspended ? "Levantar suspensão" : "Suspender anúncio"}</Button>}
        </article>)}
        <nav aria-label="Páginas de anúncios" className="flex gap-4">
          <Button variant="outline" disabled={pages.length === 1 || saving} onClick={() => { setEditing(null); setPages(pages.slice(0,-1)); }}>Anterior</Button>
          <Button variant="outline" disabled={report.next === null || saving} onClick={() => { setEditing(null); setPages([...pages,report.next]); }}>Seguinte</Button>
        </nav>
      </>}
  </section>;
}
