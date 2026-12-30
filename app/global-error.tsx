"use client";

import { useEffect } from "react";
import { huruf } from "@/lib/huruf";
import "./globals.css";

export default function GalatSitus({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="id" className={huruf}>
      <body>
        <title>Toko gagal dibuka</title>
        <main className="pola-tegel grid min-h-svh place-items-center p-4">
          <div role="alert" className="plat w-full max-w-md space-y-5 px-6 py-7 sm:px-8">
            <h1 className="font-judul text-besar text-pandan-800">Toko gagal dibuka</h1>
            <p>Data dari server tidak sampai. Isi keranjangmu tidak hilang.</p>
            <button type="button" onClick={retry} className="tombol tombol-utama w-full">
              Coba buka lagi
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
