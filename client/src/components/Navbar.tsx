"use client";

import { NAVBAR_HEIGHT } from "@/lib/constants";
import Image from "next/image";
import Link from "next/link";
import React from "react";
import { Button } from "./ui/button";
import { useGetAuthUserQuery } from "@/state/api";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "aws-amplify/auth";
import { Plus, Search } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { SidebarTrigger } from "./ui/sidebar";

const Navbar = () => {
  const { data: authUser } = useGetAuthUserQuery();
  const router = useRouter();
  const pathname = usePathname();

  const isDashboardPage =
    pathname.includes("/managers") || pathname.includes("/tenants");

  function switchMode(mode: "tenant" | "manager", destination?: string) {
    if (!authUser) return;
    sessionStorage.setItem("socasas.mode." + authUser.cognitoInfo.userId, mode);
    // A full navigation clears cached profile details and inboxes from the previous mode.
    window.location.assign(destination || (mode === "manager" ? "/managers/newproperty" : "/search"));
  }

  const handleSignOut = async () => {
    await signOut();
    window.location.href = "/";
  };

  return (
    <div
      className="fixed top-0 left-0 w-full z-50 shadow-xl"
      style={{ height: `${NAVBAR_HEIGHT}px` }}
    >
      <div className="flex justify-between items-center w-full py-3 px-3 md:px-8 bg-primary-700 text-white">
        <div className="flex items-center gap-4 md:gap-6">
          {isDashboardPage && (
            <div className="md:hidden">
              <SidebarTrigger />
            </div>
          )}
          <Link
            href="/"
            className="cursor-pointer hover:!text-primary-300"
            scroll={false}
          >
            <div className="flex items-center gap-3">

              <Image src="/socasas-logo.jpg" alt="SÓ CASAS" width={48} height={48} className="rounded-full" />
              <div className="hidden sm:block text-xl font-bold">
                socasas
                <span className="text-secondary-500 font-light hover:!text-primary-300">

                </span>
              </div>
            </div>
          </Link>
          {isDashboardPage && authUser && (
            <Button
              aria-label={authUser.userRole === "manager" ? "Publicar imóvel" : "Pesquisar imóveis"}
              variant="secondary"
              className="md:ml-4 bg-primary-50 text-primary-700 hover:bg-secondary-500 hover:text-primary-50"
              onClick={() =>
                router.push(
                  authUser.userRole?.toLowerCase() === "manager"
                    ? "/managers/newproperty"
                    : "/search"
                )
              }
            >
              {authUser.userRole?.toLowerCase() === "manager" ? (
                <>
                  <Plus className="h-4 w-4" />
                  <span className="hidden md:block ml-2">Publicar imóvel</span>
                </>
              ) : (
                <>
                  <Search className="h-4 w-4" />
                  <span className="hidden md:block ml-2">
                    Pesquisar imóveis
                  </span>
                </>
              )}
            </Button>
          )}
        </div>
        {!isDashboardPage && (
          <p className="text-primary-200 hidden md:block">
            Venda e arrendamento em Moçambique
          </p>
        )}
        <div className="flex items-center gap-2 md:gap-5">
          {authUser ? (
            <>
              <Button size="sm" variant="secondary" onClick={() => switchMode(authUser.userRole === "manager" ? "tenant" : "manager")}>
                {authUser.userRole === "manager" ? "Procurar imóvel" : "Publicar imóvel"}
              </Button>
              <button className="text-sm underline" onClick={() => switchMode("tenant", "/tenants/favorites")}>Favoritos</button>
              <DropdownMenu>
                <DropdownMenuTrigger aria-label="Menu da conta" className="flex items-center gap-2 focus:outline-none">
                  <Avatar>
                    <AvatarImage src={authUser.userInfo?.image} />
                    <AvatarFallback className="bg-primary-600">
                      {authUser.userRole?.[0].toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <p className="text-primary-200 hidden md:block">
                    {authUser.userInfo?.name}
                  </p>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="bg-white text-primary-700">
                  <DropdownMenuItem
                    className="cursor-pointer hover:!bg-primary-700 hover:!text-primary-100 font-bold"
                    onClick={() =>
                      router.push(
                        authUser.userRole?.toLowerCase() === "manager"
                          ? "/managers/properties"
                          : "/tenants/favorites",
                        { scroll: false }
                      )
                    }
                  >
                    O meu painel
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => switchMode("tenant", "/tenants/favorites")}>Favoritos</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => switchMode("manager", "/managers/properties")}>Os meus anúncios</DropdownMenuItem>
                  {authUser.isAdmin && (
                    <DropdownMenuItem onClick={() => router.push("/admin")}>Administração</DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator className="bg-primary-200" />
                  <DropdownMenuItem
                    className="cursor-pointer hover:!bg-primary-700 hover:!text-primary-100"
                    onClick={() =>
                      router.push(
                        `/${authUser.userRole?.toLowerCase()}s/settings`,
                        { scroll: false }
                      )
                    }
                  >
                    Definições
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="cursor-pointer hover:!bg-primary-700 hover:!text-primary-100"
                    onClick={handleSignOut}
                  >
                    Sair
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Link href="/signin">
                <Button
                  variant="outline"
                  className="text-white border-white bg-transparent hover:bg-white hover:text-primary-700 rounded-lg"
                >
                  Entrar
                </Button>
              </Link>
              <Link href="/signup">
                <Button
                  variant="secondary"
                  className="text-white bg-secondary-600 hover:bg-white hover:text-primary-700 rounded-lg"
                >
                  Criar conta
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Navbar;
