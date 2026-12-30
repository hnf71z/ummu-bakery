import Image from "next/image";
import type { ReactNode } from "react";
import logo from "@/app/icon.png";
import { toko } from "@/lib/toko";

/** Kerangka halaman di luar dashboard: masuk, dan akun yang belum boleh masuk. */
export function Pintu({ judul, children }: { judul: string; children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <main className="mx-auto flex w-full max-w-md grow flex-col justify-center gap-6 px-5 py-10">
        <p className="flex items-center gap-2.5">
          <Image src={logo} alt="" className="size-9 rounded-lg" />
          <span className="font-judul text-[1.3125rem] leading-none text-heading">{toko.nama}</span>
        </p>
        <div className="space-y-5 rounded-kartu border border-border bg-card p-6 shadow-kartu">
          <h1 className="font-judul text-[1.5625rem] leading-tight text-heading">{judul}</h1>
          {children}
        </div>
      </main>
      <div aria-hidden className="pola-kawung h-18" />
    </div>
  );
}
