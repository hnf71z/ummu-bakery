import { Store } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import logo from "@/app/icon.png";
import { toko } from "@/lib/toko";

/**
 * Kerangka halaman di luar dashboard: masuk, dan akun yang belum boleh masuk. Warnanya sama di kedua tema, lihat
 * [data-pintu] di app/admin/dasbor.css. Selama mengetik di HP, logonya minggir supaya tombolnya tidak tertutup papan ketik.
 */
export function Pintu({ judul, keterangan, children }: { judul: string; keterangan?: string; children: ReactNode }) {
  return (
    <div data-pintu className="flex min-h-svh flex-col bg-pandan-900 text-enamel">
      <div aria-hidden className="pola-kawung h-6 shrink-0 [--letak-ubin:50%_100%] [--ubin:1.5rem] lg:hidden" />
      <div className="flex grow flex-col justify-center gap-6 px-6 py-8 mengetik:justify-start mengetik:py-4 lg:grid lg:grid-cols-[9fr_11fr] lg:gap-0 lg:p-0">
        <div className="flex flex-col items-center gap-6 mengetik:hidden lg:justify-center">
          <Image src={logo} alt="" width={96} height={96} loading="eager" className="size-15 rounded-[22%] lg:size-24" />
          <p className="sr-only font-judul text-[2.75rem] leading-none lg:not-sr-only">{toko.nama}</p>
        </div>
        <main className="flex justify-center lg:relative lg:items-center lg:px-8 lg:py-20">
          <div
            aria-hidden
            className="pola-kawung absolute inset-0 hidden [--garis-ubin:#164e3b] [--letak-ubin:50%_0] [--ubin:9rem] lg:block"
          />
          {/* Tab baru, sama seperti di bilah samping. Di tab yang sama, gaya dashboard ikut terbawa ke toko. */}
          <Link
            href="/"
            target="_blank"
            prefetch={false}
            className="absolute top-6 right-6 hidden h-11 items-center gap-2 rounded-lg px-4 text-[0.9375rem] font-semibold underline-offset-4 hover:underline lg:flex"
          >
            <Store aria-hidden className="size-4.5" />
            <span>
              Lihat toko<span className="sr-only"> (membuka tab baru)</span>
            </span>
          </Link>
          <div className="relative flex w-full max-w-100 flex-col gap-6 lg:gap-7">
            <div className="text-center">
              <h1 className="font-judul text-[clamp(1.75rem,8.7vw,1.9375rem)] leading-[1.12] lg:text-[2rem]">{judul}</h1>
              {keterangan && <p className="mt-1.5 text-muted-foreground lg:mt-2">{keterangan}</p>}
            </div>
            {children}
          </div>
        </main>
      </div>
      <div aria-hidden className="pola-kawung h-6 shrink-0 [--letak-ubin:50%_0] [--ubin:1.5rem] lg:hidden" />
    </div>
  );
}
