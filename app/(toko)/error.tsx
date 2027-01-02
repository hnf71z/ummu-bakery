"use client";

import Link from "next/link";
import { useEffect } from "react";
import { LatarTunggu } from "@/components/dunia/latar-tunggu";
import { Poster } from "@/components/dunia/poster";
import { Panel } from "@/components/panel";

export default function GalatToko({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <>
      <LatarTunggu stasiun="pintu">
        <Poster />
      </LatarTunggu>
      <Panel judul="judul-galat">
        <div role="alert" className="plat space-y-5 px-6 py-6 sm:px-7">
          <h1 id="judul-galat" className="font-judul text-besar text-pandan-800">
            Halaman ini gagal dibuka
          </h1>
          <p>Data dari toko tidak sampai. Isi keranjangmu tidak hilang.</p>
          <button type="button" onClick={retry} className="tombol tombol-utama w-full">
            Coba buka lagi
          </button>
          <Link href="/menu" className="tautan inline-flex min-h-11 items-center font-semibold">
            Kembali ke etalase
          </Link>
        </div>
      </Panel>
    </>
  );
}
