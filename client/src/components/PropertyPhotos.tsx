"use client";

import Image from "next/image";
import { useState } from "react";
import { useReplacePropertyPhotoMutation } from "@/state/api";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";

export default function PropertyPhotos({ id, photoUrls }: { id: number; photoUrls: string[] }) {
  const [replacePhoto, { isLoading }] = useReplacePropertyPhotoMutation();
  const [index, setIndex] = useState(0);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [photos, setPhotos] = useState(photoUrls);

  return (
    <section className="rounded-xl bg-white p-6 shadow-sm space-y-4" aria-labelledby="property-photos-title">
      <h2 id="property-photos-title" className="text-xl font-semibold">Fotografias do anúncio</h2>
      <form className="space-y-4" onSubmit={async event => {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        const file = data.get("photo");
        setError("");
        setNotice("");
        if (!(file instanceof File) || !file.size || file.size > 5 * 1024 * 1024) {
          setError("Seleccione uma fotografia JPEG, PNG ou WebP até 5 MB.");
          return;
        }
        data.set("index", String(index));
        data.set("previous", photos[index] ?? "");
        try {
          const updated = await replacePhoto({ id, photo: data }).unwrap();
          setPhotos(updated.photoUrls);
          const input = form.elements.namedItem("photo") as HTMLInputElement;
          input.value = "";
          setNotice(index === 0 ? "Capa actualizada." : "Fotografia actualizada.");
        } catch (failure) {
          const detail = failure as { status?: number; data?: { message?: string } };
          setError(detail.data?.message || (detail.status === 413 ? "A fotografia excede o limite de envio." : "Não foi possível guardar a fotografia. Tente novamente."));
        }
      }}>
        <fieldset disabled={isLoading} className="space-y-4">
          {photos.length > 1 && <div className="space-y-2">
            <Label htmlFor="photo-position">Fotografia a substituir</Label>
            <select id="photo-position" value={index} onChange={event => setIndex(Number(event.target.value))} className="block w-full max-w-sm rounded-md border bg-white p-2">
              {photos.map((url, position) => <option key={position + ":" + url} value={position}>{position === 0 ? "Capa" : "Fotografia " + (position + 1)}</option>)}
            </select>
          </div>}
          {photos[index] && <div className="relative h-48 max-w-sm overflow-hidden rounded-xl bg-primary-100">
            <Image src={photos[index]} alt={index === 0 ? "Capa actual" : "Fotografia actual"} fill sizes="(max-width: 480px) 85vw, 384px" className="object-contain" />
          </div>}
          <div className="space-y-2">
            <Label htmlFor="replacement-photo">{index === 0 ? "Nova fotografia de capa" : "Nova fotografia"}</Label>
            <Input id="replacement-photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" required className="max-w-sm" />
            <p className="text-sm text-gray-600">JPEG, PNG ou WebP até 5 MB.</p>
          </div>
          <Button type="submit">{isLoading ? "A guardar…" : "Guardar fotografia"}</Button>
        </fieldset>
      </form>
      {notice && <p role="status" className="text-green-800">{notice}</p>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
    </section>
  );
}
