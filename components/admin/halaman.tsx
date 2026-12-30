import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { pakaiSupabase } from "@/lib/supabase/konfigurasi";
import { MenuLain } from "./menu-hp";

type Props = {
  judul: string;
  /** Tombol atau keterangan di sisi kanan bilah atas. */
  alat?: ReactNode;
  /** Halaman asal untuk tombol kembali. */
  kembali?: { href: string; label: string; hanyaHp?: true };
  /** Halaman catat punya tombol simpan di bawah layar, jadi menu titik tiganya disembunyikan. */
  tanpaMenu?: true;
  children: ReactNode;
};

/** Bilah atas dan ruang isi yang sama untuk semua halaman dashboard. */
export function Halaman({ judul, alat, kembali, tanpaMenu, children }: Props) {
  return (
    <>
      <header className="sticky top-0 z-20 flex h-15 items-center gap-1.5 border-b border-border bg-background pr-2.5 pl-5 has-[>a]:pl-2 lg:h-18 lg:gap-3.5 lg:pr-8 lg:pl-6 lg:has-[>a]:pl-6">
        <SidebarTrigger />
        <span aria-hidden className="hidden h-5 w-px bg-border lg:block" />
        {kembali && (
          <Link
            href={kembali.href}
            aria-label={kembali.label}
            className={buttonVariants({ variant: "ghost", size: "icon", className: kembali.hanyaHp && "lg:hidden" })}
          >
            <ChevronLeft />
          </Link>
        )}
        <h1 className="font-judul text-[1.4375rem] leading-none whitespace-nowrap text-heading lg:text-[1.5625rem]">{judul}</h1>
        <div className="ml-auto flex min-w-0 items-center gap-1.5">
          {alat}
          {!tanpaMenu && <MenuLain bisaKeluar={pakaiSupabase} />}
        </div>
      </header>
      <main className="@container flex w-full max-w-[90rem] grow flex-col gap-4 px-5 pt-4.5 pb-28 lg:gap-6 lg:px-8 lg:pt-7 lg:pb-10">
        {children}
      </main>
    </>
  );
}
