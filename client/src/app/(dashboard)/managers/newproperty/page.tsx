"use client";

import { CustomFormField } from "@/components/FormField";
import Card from "@/components/Card";
import { readDraft, writeDraft } from "@/lib/listingDraft";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import { Form } from "@/components/ui/form";
import { PropertyFormData, propertySchema } from "@/lib/schemas";
import { useCreatePropertyMutation, useGetAuthUserQuery } from "@/state/api";
import { AmenityEnum, HighlightEnum, PropertyTypeEnum } from "@/lib/constants";
import { zodResolver } from "@hookform/resolvers/zod";
import React from "react";
import { useForm } from "react-hook-form";
import { formatEnumString } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const NewProperty = () => {
  const [createProperty, { isLoading: isSaving }] = useCreatePropertyMutation();
  const { data: authUser } = useGetAuthUserQuery();

  const form = useForm<PropertyFormData>({
    resolver: zodResolver(propertySchema),
    defaultValues: {
      name: "",
      description: "",
      offer: "rent",
      securityDeposit: 0,
      applicationFee: 0,
      isPetsAllowed: true,
      isParkingIncluded: true,
      photoUrls: [],
      amenities: "",
      highlights: "",
      beds: 1,
      baths: 1,
      squareFeet: 100,
      address: "",
      city: "Maputo",
      state: "Maputo",
      country: "Moçambique",
      postalCode: "",
      reference: "",
    },
  });

  const router = useRouter();
  const [preview, setPreview] = React.useState<PropertyFormData | null>(null);
  const [pointNotice, setPointNotice] = React.useState("");
  const [notice, setNotice] = React.useState("");
  const [hasDraft, setHasDraft] = React.useState(false);
  const account = authUser?.cognitoInfo?.userId;
  React.useEffect(() => {
    let active = true;
    if (account) readDraft(account).then(value => { if (active) setHasDraft(Boolean(value)); }).catch(() => {});
    return () => { active = false; };
  }, [account]);
  const photos = form.watch("photoUrls");
  const [images, setImages] = React.useState<string[]>([]);
  React.useEffect(() => {
    const urls = photos.map(file => URL.createObjectURL(file));
    setImages(urls);
    return () => urls.forEach(url => URL.revokeObjectURL(url));
  }, [photos]);

  const isSale = form.watch("offer") === "sale";

  const onSubmit = async (data: PropertyFormData) => {
    if (!authUser?.cognitoInfo?.userId) {
      throw new Error("No manager ID found");
    }

    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (key === "reference" || value === undefined) return;
      if (key === "address") {
        formData.append("address", data.address.trim() + " · " + (data.reference?.trim() || data.city));
      } else if (key === "price") {
        formData.append(data.offer === "sale" ? "salePrice" : "pricePerMonth", String(value));
      } else if (data.offer === "sale" && (key === "applicationFee" || key === "securityDeposit")) {
        return;
      } else if (key === "photoUrls") {
        const files = value as File[];
        files.forEach((file: File) => {
          formData.append("photos", file);
        });
      } else if (key === "squareFeet") {
        formData.append(key, String(Math.round(Number(value) / 0.09290304)));
      } else if (Array.isArray(value)) {
        formData.append(key, JSON.stringify(value));
      } else {
        formData.append(key, String(value));
      }
    });

    formData.append("managerCognitoId", authUser.cognitoInfo.userId);

    try {
      await createProperty(formData).unwrap();
      if (account) await writeDraft(account, null).catch(() => {});
      setPreview(null);
      form.reset();
      router.replace("/managers/properties");
    } catch (error) {
      const fallback = "Não foi possível publicar. Verifique os dados e tente novamente.";
      const response = error as { status?: number; data?: { message?: string } };
      const message = response.status === 413
        ? "As fotografias ultrapassam o tamanho máximo de envio. Reduza o tamanho das imagens."
        : response.data?.message || fallback;
      form.setError("root", { message });
    }
  };

  return (
    <div className="dashboard-container">
      <Header
        title="Publicar imóvel"
        subtitle="Adicione as fotografias, localização e condições de venda ou arrendamento"
      />
      <div className="bg-white border rounded-2xl p-3 md:p-6 max-w-4xl mx-auto">
        <Form {...form}>
          <>
          {preview && <section aria-label="Pré-visualização" className="mx-auto max-w-md space-y-4">
            <h2 className="text-xl font-bold">Rever anúncio</h2>
            <Card key={images[0]} showFavoriteButton={false} isFavorite={false} onFavoriteToggle={() => {}}
              property={{...preview, photoUrls: images, squareFeet: Math.round(preview.squareFeet / 0.09290304),
                location: {address: preview.address.trim() + " · " + (preview.reference?.trim() || preview.city), city: preview.city},
                salePrice: isSale ? preview.price : null, pricePerMonth: isSale ? null : preview.price}} />
            <p>{preview.description}</p>
            <Button disabled={isSaving} variant="outline" onClick={() => setPreview(null)}>Voltar a editar</Button>
            <Button disabled={isSaving} onClick={() => onSubmit(preview)}>{isSaving ? "A publicar…" : "Publicar imóvel"}</Button>
            {form.formState.errors.root && <p role="alert">{form.formState.errors.root.message}</p>}
          </section>}
          <form hidden={Boolean(preview)}
            onSubmit={form.handleSubmit(data => { setPreview(data); window.scrollTo(0, 0); })}
            className="p-1 md:p-4 space-y-10"
          >
            {hasDraft && <Button type="button" variant="outline" onClick={async () => {
              try {
                const saved = account && await readDraft(account);
                if (saved) { form.reset(saved); setHasDraft(false); setNotice("Rascunho recuperado."); }
              } catch { setNotice("Não foi possível recuperar o rascunho."); }
            }}>Recuperar rascunho</Button>}
            {/* Basic Information */}
            <div>
              <h2 className="text-lg font-semibold mb-4">Informação básica</h2>
              <div className="space-y-4">
                <CustomFormField name="name" label="Nome do imóvel" />
                <CustomFormField
                  name="description"
                  label="Descrição"
                  type="textarea"
                />
              </div>
            </div>

            <hr className="my-6 border-gray-200" />

            {/* Fees */}
            <div className="space-y-6">
              <h2 className="text-lg font-semibold mb-4">Valores indicados pelo proprietário</h2>
              <label className="block text-sm font-medium">
                Modalidade
                <select className="mt-2 block w-full rounded-md border p-3"
                  {...form.register("offer", { onChange: () => {
                    form.resetField("price");
                    form.resetField("securityDeposit");
                    form.resetField("applicationFee");
                  } })}>
                  <option value="rent">Arrendamento mensal</option>
                  <option value="sale">Venda</option>
                </select>
              </label>
              <CustomFormField
                name="price"
                label={isSale ? "Preço total de venda (MT)" : "Renda mensal (MT)"}
                type="number"
              />
              {!isSale && <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <CustomFormField
                  name="securityDeposit"
                  label="Caução (MT)"
                  type="number"
                />
                <CustomFormField
                  name="applicationFee"
                  label="Taxa de candidatura (MT)"
                  type="number"
                />
              </div>}
            </div>

            <hr className="my-6 border-gray-200" />

            {/* Property Details */}
            <div className="space-y-6">
              <h2 className="text-lg font-semibold mb-4">Detalhes do imóvel</h2>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <CustomFormField
                  name="beds"
                  label="Quartos"
                  type="number"
                />
                <CustomFormField
                  name="baths"
                  label="Casas de banho"
                  type="number"
                />
                <CustomFormField
                  name="squareFeet"
                  label="Área (m²)"
                  type="number"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                <CustomFormField
                  name="isPetsAllowed"
                  label="Aceita animais"
                  type="switch"
                />
                <CustomFormField
                  name="isParkingIncluded"
                  label="Estacionamento incluído"
                  type="switch"
                />
              </div>
              <div className="mt-4">
                <CustomFormField
                  name="propertyType"
                  label="Tipo de imóvel"
                  type="select"
                  options={Object.keys(PropertyTypeEnum).map((type) => ({
                    value: type,
                    label: formatEnumString(type),
                  }))}
                />
              </div>
            </div>

            <hr className="my-6 border-gray-200" />

            {/* Comodidades e destaques */}
            <div>
              <h2 className="text-lg font-semibold mb-4">
                Comodidades e destaques
              </h2>
              <div className="space-y-6">
                <CustomFormField
                  name="amenities"
                  label="Comodidades"
                  type="select"
                  options={Object.keys(AmenityEnum).map((amenity) => ({
                    value: amenity,
                    label: formatEnumString(amenity),
                  }))}
                />
                <CustomFormField
                  name="highlights"
                  label="Destaques"
                  type="select"
                  options={Object.keys(HighlightEnum).map((highlight) => ({
                    value: highlight,
                    label: formatEnumString(highlight),
                  }))}
                />
              </div>
            </div>

            <hr className="my-6 border-gray-200" />

            {/* Photos */}
            <div>
              <h2 className="text-lg font-semibold mb-4">Fotografias</h2>
              <label>Adicionar fotografias
                <input className="block my-3" type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={event => {
                  form.setValue("photoUrls", [...photos, ...Array.from(event.target.files || [])], {shouldValidate:true});
                  event.target.value = "";
                }} />
              </label>
              {form.formState.errors.photoUrls && <p role="alert">{form.formState.errors.photoUrls.message}</p>}
              <div className="grid grid-cols-2 gap-3">{images.map((url, index) => <div key={url}>
                {/* A local object URL represents the file selected on this device. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img alt={photos[index]?.name || "Fotografia"} src={url} className="h-28 w-full rounded object-cover" />
                <button type="button" disabled={index === 0} className="underline p-2" onClick={() =>
                  form.setValue("photoUrls",[photos[index], ...photos.filter((_, i) => i !== index)])}>{index === 0 ? "Capa" : "Usar como capa"}</button>
                <button type="button" className="underline p-2" onClick={() => form.setValue("photoUrls",photos.filter((_, i) => i !== index),{shouldValidate:true})}>Retirar</button>
              </div>)}</div>
            </div>

            <hr className="my-6 border-gray-200" />

            {/* Localização */}
            <div className="space-y-6">
              <h2 className="text-lg font-semibold mb-4">
                Localização
              </h2>
              <CustomFormField name="address" label="Bairro" />
              <CustomFormField name="reference" label="Rua ou ponto de referência (opcional)" />
              <div className="grid gap-4 sm:grid-cols-3">
                <CustomFormField name="city" label="Cidade" className="w-full" />
                <CustomFormField
                  name="state"
                  label="Província"
                  className="w-full"
                />
                <CustomFormField
                  name="postalCode"
                  label="Código postal (opcional)"
                  className="w-full"
                />
              </div>
              <CustomFormField name="country" label="País" />
              <Button type="button" variant="outline" onClick={() => {
                if (!navigator.geolocation) { setPointNotice("Este dispositivo não fornece localização."); return; }
                navigator.geolocation.getCurrentPosition(({coords}) => {
                  form.setValue("latitude", coords.latitude);
                  form.setValue("longitude", coords.longitude);
                  setPointNotice("Localização do dispositivo adicionada ao anúncio.");
                }, () => setPointNotice("Pode continuar com o bairro e o ponto de referência."), {timeout:10000});
              }}>Estou no imóvel · usar a minha localização</Button>
              {form.watch("latitude") != null && <button type="button" className="ml-3 underline" onClick={() => {
                form.setValue("latitude", undefined); form.setValue("longitude", undefined); setPointNotice("Ponto retirado.");
              }}>Retirar ponto do mapa</button>}
              <p role="status">{pointNotice}</p>
            </div>

            {form.formState.errors.root && <p role="alert">{form.formState.errors.root.message}</p>}
            <Button
              disabled={isSaving}
              type="submit"
              className="bg-primary-700 text-white w-full mt-8"
            >
              Rever anúncio
            </Button>
            <Button type="button" variant="outline" disabled={!account} onClick={async () => {
              if (!account) return;
              try {
                await writeDraft(account, form.getValues()); setNotice("Rascunho guardado neste dispositivo."); setHasDraft(true);
              } catch { setNotice("Não foi possível guardar o rascunho neste dispositivo."); }
            }}>Guardar rascunho</Button>
            <p role="status">{notice}</p>
          </form>
          </>
        </Form>
      </div>
    </div>
  );
};

export default NewProperty;
