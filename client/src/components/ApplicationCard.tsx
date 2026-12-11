import { formatListingPrice } from "@/lib/locale";
import { Mail, MapPin, PhoneCall } from "lucide-react";
import Image from "next/image";
import React, { useState } from "react";

const ApplicationCard = ({
  application,
  userType,
  children,
}: ApplicationCardProps) => {
  const originalImage = application.property.photoUrls?.[0] || "/placeholder.jpg";
  const [failedImage, setFailedImage] = useState<string>();
  const imgSrc = failedImage === originalImage ? "/placeholder.jpg" : originalImage;

  const statusColor =
    application.status === "Approved"
      ? "bg-green-500"
      : application.status === "Denied"
      ? "bg-red-500"
      : "bg-yellow-500";

  const contactPerson =
    userType === "manager" ? application : application.manager;

  return (
    <div className="border rounded-xl overflow-hidden shadow-sm bg-white mb-4">
      <div className="flex flex-col xl:flex-row  items-start xl:items-center justify-between px-4 md:px-6 py-6 gap-6 xl:gap-4">
        {/* Property Info Section */}
        <div className="flex flex-col xl:flex-row gap-5 w-full xl:w-auto min-w-0">
          <Image
            src={imgSrc}
            alt={application.property.name}
            width={200}
            height={150}
            className="rounded-xl object-cover w-full xl:w-[200px] h-[150px]"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            onError={() => setFailedImage(originalImage)}
          />
          <div className="flex flex-col justify-between">
            <div>
              <h2 className="text-xl font-bold my-2">
                {application.property.name}
              </h2>
              <div className="flex items-center mb-2">
                <MapPin className="w-5 h-5 mr-1" />
                <span>{`${application.property.location.city}, ${application.property.location.country}`}</span>
              </div>
            </div>
            <div className="text-xl font-semibold">
              {formatListingPrice(application.property)}
            </div>
          </div>
        </div>

        {/* Divider - visible only on desktop */}
        <div className="hidden xl:block border-[0.5px] border-primary-200 h-48" />

        {/* Status Section */}
        <div className="flex flex-col justify-between w-full xl:basis-2/12 xl:min-h-48 py-2 gap-3 xl:gap-0">
          <div>
            <div className="flex justify-between items-center">
              <span className="text-gray-500">Estado:</span>
              <span
                className={`px-2 py-1 ${statusColor} text-white rounded-full text-sm`}
              >
                {application.status === "Pending" ? "Em análise" : application.status === "Approved" ? "Aprovada" : "Recusada"}
              </span>
            </div>
            <hr className="mt-3" />
          </div>
          {application.property.salePrice == null && <>
          <div className="flex justify-between">
            <span className="text-gray-500">Início:</span>{" "}
            {application.lease?.startDate ? new Date(application.lease.startDate).toLocaleDateString("pt-MZ") : "Por acordar"}
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Fim:</span>{" "}
            {application.lease?.endDate ? new Date(application.lease.endDate).toLocaleDateString("pt-MZ") : "Por acordar"}
          </div>
          </>}
          <div className="flex justify-between">
            <span className="text-gray-500">Pagamentos:</span>{" "}
            {"Sem cobrança na plataforma"}
          </div>
        </div>

        {/* Divider - visible only on desktop */}
        <div className="hidden xl:block border-[0.5px] border-primary-200 h-48" />

        {/* Contact Person Section */}
        <div className="flex flex-col justify-start gap-5 w-full xl:basis-3/12 xl:min-h-48 py-2">
          <div>
            <div className="text-lg font-semibold">
              {userType === "manager" ? "Interessado" : "Proprietário"}
            </div>
            <hr className="mt-3" />
          </div>
          <div className="flex gap-4">
            <div>
              <Image
                src="/landing-i1.png"
                alt={contactPerson.name}
                width={40}
                height={40}
                className="rounded-full mr-2 min-w-[40px] min-h-[40px]"
              />
            </div>
            <div className="flex flex-col gap-2">
              <div className="font-semibold">{contactPerson.name}</div>
              <div className="text-sm flex items-center text-primary-600">
                <PhoneCall className="w-5 h-5 mr-2" />
                {contactPerson.phoneNumber}
              </div>
              <div className="text-sm flex items-center text-primary-600">
                <Mail className="w-5 h-5 mr-2" />
                {contactPerson.email}
              </div>
            </div>
          </div>
        </div>
      </div>

      {application.message && <p className="px-6 pb-4 whitespace-pre-wrap"><strong>Mensagem: </strong>{application.message}</p>}
      <hr className="my-4" />
      {children}
    </div>
  );
};

export default ApplicationCard;
