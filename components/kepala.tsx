import Link from "next/link";
import { toko } from "@/lib/toko";
import { TautanNav } from "./tautan-nav";

export function Kepala() {
  return (
    <header className="pointer-events-none sticky top-0 z-30 flex h-(--tinggi-kepala) flex-col">
      {toko.contoh && (
        <p className="bg-nota px-3 py-1.5 text-center text-sm leading-tight font-medium text-pandan-950">
          Situs contoh: harga, stok, dan kontak belum asli.
        </p>
      )}
      <div className="pita-kepala relative flex grow items-center justify-between gap-2 px-3 lebar:px-6">
        <Link
          href="/"
          className="pointer-events-auto plat flex min-h-12 items-center px-3 font-judul text-[0.9375rem] leading-none text-pandan-800 hover:bg-enamel-200 min-[24rem]:px-3.5 min-[24rem]:text-base sm:px-4 sm:text-2xl"
        >
          {toko.nama}
        </Link>
        <nav
          aria-label="Utama"
          className="pointer-events-auto plat flex min-h-12 shrink-0 items-stretch gap-0.5 p-2 font-semibold sm:gap-1"
        >
          <TautanNav href="/menu" label="Etalase" />
          <TautanNav
            href="/cara-pesan"
            label="Cara pesan"
            className="hidden md:flex min-[32rem]:lebar:flex"
          />
          <TautanNav href="/checkout" label="Keranjang" keranjang />
        </nav>
      </div>
    </header>
  );
}
