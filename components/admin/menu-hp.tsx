"use client";

import { Ellipsis, LogOut, Plus, Store } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { startTransition } from "react";
import { keluar } from "@/app/admin/aksi";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { daftarMenu, HALAMAN_CATAT, sedangDibuka } from "./menu";
import { ButirTema } from "./pilih-tema";

const [ringkasan, pesanan, riwayat, pendapatan, insight, produk] = daftarMenu;
/** Tidak muat di menu bawah, jadi masuk ke menu titik tiga. Di menu bawah, Ringkasan yang tertanda. */
const diTitikTiga = [pendapatan, insight];

/** Menu bawah untuk HP dan tablet. */
export function MenuBawah() {
  const alamat = usePathname();
  if (alamat === HALAMAN_CATAT) return null;
  const butir = ({ href, label, Ikon }: (typeof daftarMenu)[number]) => {
    const dibuka = sedangDibuka(href, alamat) || (href === "/admin" && diTitikTiga.some((m) => sedangDibuka(m.href, alamat)));
    return (
      <li key={href}>
        <Link
          href={href}
          aria-current={dibuka ? "page" : undefined}
          className="group flex min-h-14 flex-col items-center justify-center gap-0.75 rounded-lg text-xs leading-tight font-medium text-muted-foreground aria-[current=page]:font-bold aria-[current=page]:text-heading"
        >
          <span className="grid h-7 w-13 place-items-center rounded-lg group-aria-[current=page]:bg-accent">
            <Ikon className="size-5.5" />
          </span>
          {label}
        </Link>
      </li>
    );
  };
  return (
    <nav
      aria-label="Dashboard"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card px-1.5 pt-2 pb-[max(0.375rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5 items-center">
        {butir(ringkasan)}
        {butir(pesanan)}
        <li className="grid place-items-center">
          <Link
            href={HALAMAN_CATAT}
            aria-label="Catat pesanan"
            className="grid h-11 w-13 place-items-center rounded-[0.625rem] bg-sidebar-primary text-sidebar-primary-foreground active:translate-y-px"
          >
            <Plus className="size-6" />
          </Link>
        </li>
        {butir(riwayat)}
        {butir(produk)}
      </ul>
    </nav>
  );
}

export function MenuLain({ bisaKeluar }: { bisaKeluar: boolean }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Menu lain" className="data-[state=open]:bg-secondary lg:hidden">
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {diTitikTiga.map(({ href, label, Ikon }) => (
          <DropdownMenuItem key={href} asChild>
            <Link href={href}>
              <Ikon />
              {label}
            </Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Tema</DropdownMenuLabel>
        <ButirTema />
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/" target="_blank" prefetch={false}>
            <Store />
            Lihat toko
            <span className="sr-only"> (membuka tab baru)</span>
          </Link>
        </DropdownMenuItem>
        {bisaKeluar && (
          <DropdownMenuItem onSelect={() => startTransition(() => keluar())}>
            <LogOut />
            Keluar
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
