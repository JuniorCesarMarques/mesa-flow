"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import MenuOptions from "./MenuOptions";
import { useParams } from "next/navigation";
import { Session } from "@/types/session";

export type MenuOptionsType = {
  label: string;
  href: string;
};

type StoreInfo = {
  name: string;
  logo_path: string;
  slug: string;
}

export type HeaderProps = {
  storeInfo: StoreInfo;
  session: Session | null;
};

export default function Header({ storeInfo, session }: HeaderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { slug } = useParams();

  const menuOptions: MenuOptionsType[] = [
    { label: "Início", href: `/${storeInfo.slug}` },
    { label: "Sobre", href: "/" },
    { label: "Contato", href: "/" },
    ...(session ? [{ label: "Configurações", href: `/${slug}/config` }] : [])
  ];

  useEffect(() => {
    window.addEventListener("resize", () => {
      if (window.innerWidth >= 1024) {
        setIsOpen(false);
      }
    });
  }, []);

  console.log("Render");

  return (
    <header className="fixed top-0 z-20 w-full border-b border-gray-200 bg-white shadow-sm">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <Image
            className="rounded-full"
            src={storeInfo.logo_path}
            alt="Logo"
            width={70}
            height={70}
            unoptimized
          />

          <div>
            <h1 className="text-xl font-bold text-gray-900">{storeInfo.name}</h1>

            {/* <p className="text-xs text-gray-500">Sabor que conquista</p> */}
          </div>
        </div>

        {/* Desktop */}
        <div className="hidden items-center gap-10 lg:flex">
          <nav>
            <ul className="flex items-center gap-8 font-medium text-gray-700">
              {menuOptions.map((opt, index) => (
                <li key={index}>
                  <a
                    href={`${opt.href}`}
                    className="transition hover:text-orange-500"
                  >
                    {opt.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <button className="rounded-lg bg-orange-500 px-5 py-3 font-semibold text-white transition hover:bg-orange-600">
            Fazer Pedido
          </button>
        </div>

        {/* Mobile */}
        <div className="relative lg:hidden">
          <button className="text-3xl" onClick={() => setIsOpen((v) => !v)}>
            ☰
          </button>

          {isOpen && (
            <>
              <div
                onClick={() => setIsOpen(false)}
                className="fixed inset-0 z-40"
              />
              <MenuOptions options={menuOptions} />
            </>
          )}
        </div>
      </div>
    </header>
  );
}
