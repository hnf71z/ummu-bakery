"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAdegan } from "@/components/dunia/keadaan";
import { kirimFoto, masukKeranjang } from "@/components/dunia/perjalanan";
import { QTY_MAKS } from "@/lib/batas";
import type { Produk } from "@/lib/jenis";
import { jumlahItem, useKeranjang } from "@/lib/keranjang";
import { punyaModel } from "@/lib/model";
import { LAMA_FOTO, terbangkanFoto } from "./foto-terbang";
import { Jumlah } from "./jumlah";
import { useKeranjangSiap } from "./muat-keranjang";

type Props = { produk: Pick<Produk, "slug" | "nama" | "stok"> };

/** Jumlah dan tombol masuk keranjang. Rotinya melompat ke keranjang rotan yang lalu terbang ke bilah atas. */
export function Beli({ produk: { slug, nama, stok } }: Props) {
  const siap = useKeranjangSiap();
  const punya = useKeranjang((s) => s.isi[slug] ?? 0);
  const semua = useKeranjang((s) => jumlahItem(s.isi));
  const tambah = useKeranjang((s) => s.tambah);
  const [qty, setQty] = useState(1);
  const [kabar, setKabar] = useState("");
  const jeda = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(jeda.current), []);

  const sisa = Math.min(QTY_MAKS, stok) - punya;
  const dipilih = Math.max(1, Math.min(qty, sisa));

  const masukkan = () => {
    tambah(slug, dipilih);
    if (punyaModel(slug) && useAdegan.getState().status === "siap") {
      masukKeranjang(slug, dipilih);
    } else {
      terbangkanFoto();
      kirimFoto(slug, dipilih, LAMA_FOTO);
    }
    setKabar(`${dipilih} ${nama.toLowerCase()} masuk keranjang.`);
    setQty(1);
    useAdegan.setState({ gestur: "catat" });
    clearTimeout(jeda.current);
    jeda.current = setTimeout(() => useAdegan.setState({ gestur: "diam" }), 2600);
  };

  return (
    <div className="space-y-3">
      {stok < 1 ? (
        <p className="rounded-tombol bg-nota-100 px-4 py-3 font-semibold text-nota-700">
          {nama} sedang habis. Lihat roti lain di etalase.
        </p>
      ) : (
        <div className="flex flex-wrap gap-3">
          <Jumlah label={`Jumlah ${nama.toLowerCase()}`} nilai={dipilih} maks={Math.max(1, sisa)} onUbah={setQty} />
          <button type="button" className="tombol tombol-utama grow px-3" disabled={!siap || sisa < 1} onClick={masukkan}>
            {sisa < 1 ? "Semua stok sudah di keranjang" : "Masukkan keranjang"}
          </button>
        </div>
      )}
      <p role="status" className="min-h-6 text-pandan-700 empty:hidden">
        {kabar}
      </p>
      {siap && semua > 0 && (
        <Link href="/checkout" className="tombol tombol-kedua w-full">
          Bayar {semua} roti di kasir
        </Link>
      )}
    </div>
  );
}
