import type { Metadata } from "next";
import Link from "next/link";
import { toko } from "@/lib/toko";

export const metadata: Metadata = { title: "Halaman tidak ada" };

export default function TidakDitemukan() {
  return (
    <main className="pola-tegel grid min-h-svh place-items-center p-4">
      <div className="plat w-full max-w-md space-y-5 px-6 py-7 sm:px-8">
        <h1 className="font-judul text-besar text-pandan-800">Halaman ini tidak ada</h1>
        <p>Alamatnya mungkin salah ketik atau sudah tidak dipakai. Rotinya tetap ada di etalase.</p>
        <Link href="/menu" className="tombol tombol-utama w-full">
          Buka etalase {toko.nama}
        </Link>
      </div>
    </main>
  );
}
