"use client";

import { ChevronDown, LogOut, Plus, Store } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { keluar } from "@/app/admin/aksi";
import logo from "@/app/icon.png";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sidebar, SidebarMenu, SidebarMenuButton } from "@/components/ui/sidebar";
import { useTema, useTemaGelap } from "@/lib/tema";
import { toko } from "@/lib/toko";
import { daftarMenu, HALAMAN_CATAT, sedangDibuka } from "./menu";
import { ButirTema, pilihanTema } from "./pilih-tema";

/** Tulisan menu tetap ada saat bilahnya diciutkan, tetapi hanya untuk pembaca layar. */
const tulisan = "group-data-collapsed/sidebar:sr-only";

export function BilahSamping({ lencana, bisaKeluar }: { lencana: ReactNode; bisaKeluar: boolean }) {
  const alamat = usePathname();
  return (
    <Sidebar aria-label="Menu dashboard">
      <div className="flex min-h-0 grow flex-col gap-5 overflow-x-hidden overflow-y-auto p-4">
        <Link href="/admin" className="flex h-13 shrink-0 items-center gap-2.5 rounded-lg px-1.5 group-data-collapsed/sidebar:px-0.5">
          <Image src={logo} alt="" className="size-9 shrink-0 rounded-lg" priority />
          <span className={`font-judul text-[1.3125rem] leading-none whitespace-nowrap ${tulisan}`}>{toko.nama}</span>
        </Link>
        <SidebarMenuButton
          asChild
          tooltip="Catat pesanan"
          className="shrink-0 justify-center gap-2 bg-sidebar-primary font-semibold text-sidebar-primary-foreground hover:bg-sidebar-primary/88 group-data-collapsed/sidebar:px-0"
        >
          <Link href={HALAMAN_CATAT}>
            <Plus />
            <span className={tulisan}>Catat pesanan</span>
          </Link>
        </SidebarMenuButton>
        <nav aria-label="Dashboard">
          <SidebarMenu>
            {daftarMenu.map(({ href, label, Ikon }) => (
              <li key={href}>
                <SidebarMenuButton asChild tooltip={label} className="group-data-collapsed/sidebar:px-2.5">
                  <Link href={href} aria-current={sedangDibuka(href, alamat) ? "page" : undefined}>
                    <Ikon />
                    <span className={tulisan}>{label}</span>
                    {href === "/admin/pesanan" && lencana}
                  </Link>
                </SidebarMenuButton>
              </li>
            ))}
          </SidebarMenu>
        </nav>
        <div className="mt-auto border-t border-sidebar-border pt-3">
          <SidebarMenu className="gap-0.5">
            <li>
              <TombolTema />
            </li>
            <li>
              {/* Tab baru, supaya adegan 3D toko tidak ikut menyala di belakang dashboard. */}
              <SidebarMenuButton asChild tooltip="Lihat toko" className="group-data-collapsed/sidebar:px-2.5">
                <Link href="/" target="_blank" prefetch={false}>
                  <Store />
                  <span className={tulisan}>
                    Lihat toko<span className="sr-only"> (membuka tab baru)</span>
                  </span>
                </Link>
              </SidebarMenuButton>
            </li>
            {bisaKeluar && (
              <li>
                <form action={keluar}>
                  <SidebarMenuButton type="submit" tooltip="Keluar" className="group-data-collapsed/sidebar:px-2.5">
                    <LogOut />
                    <span className={tulisan}>Keluar</span>
                  </SidebarMenuButton>
                </form>
              </li>
            )}
          </SidebarMenu>
        </div>
      </div>
      <div aria-hidden className="pola-kawung h-18 shrink-0 [@media(max-height:42rem)]:hidden" />
    </Sidebar>
  );
}

function TombolTema() {
  const tema = useTema();
  const gelap = useTemaGelap();
  const { Ikon } = pilihanTema[gelap ? "gelap" : "terang"];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton tooltip="Tema" className="group-data-collapsed/sidebar:px-2.5">
          <Ikon />
          <span className={tulisan}>Tema</span>
          <span className={`ml-auto flex items-center gap-2 text-sm ${tulisan}`}>
            {tema && (tema === "perangkat" ? "Otomatis" : pilihanTema[tema].label)}
            <ChevronDown className="size-4" />
          </span>
        </SidebarMenuButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-58">
        <ButirTema />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
