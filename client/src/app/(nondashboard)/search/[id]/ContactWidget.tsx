import { Button } from "@/components/ui/button";
import { useGetAuthUserQuery } from "@/state/api";
import { useRouter } from "next/navigation";
import React from "react";

const ContactWidget = ({ onOpenModal, isSale }: ContactWidgetProps) => {
  const { data: authUser } = useGetAuthUserQuery();
  const router = useRouter();

  const handleButtonClick = () => {
    if (authUser) {
      onOpenModal();
    } else {
      router.push("/signin");
    }
  };

  return (
    <div className="bg-white border border-primary-200 rounded-2xl p-7 h-fit min-w-[300px]">
      <h2 className="text-lg font-semibold mb-3">Tem interesse neste imóvel?</h2>
      <p className="text-sm text-primary-600 mb-4">{isSale ? "Peça informações ou uma visita ao proprietário." : "Envie uma candidatura com os seus contactos e uma mensagem para o proprietário."}</p>
      <Button
        className="w-full bg-primary-700 text-white hover:bg-primary-600"
        onClick={handleButtonClick}
        disabled={authUser?.userRole === "manager"}
      >
        {authUser?.userRole === "manager" ? "Conta de proprietário" : isSale ? (authUser ? "Contactar sobre a compra" : "Entrar para contactar") : (authUser ? "Enviar candidatura" : "Entrar para candidatar-se")}
      </Button>

      <hr className="my-4" />
      <div className="text-sm">
        <p className="text-primary-600">{isSale ? "O pedido de contacto serve para conversar sobre o imóvel. A venda é combinada directamente entre as partes." : "Combine visitas, datas e condições directamente com o proprietário."}</p>
      </div>
    </div>
  );
};

export default ContactWidget;
