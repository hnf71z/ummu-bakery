import { useMemo } from "react";
import { create } from "zustand";
import { useKeranjang } from "@/lib/keranjang";
import type { SlugModel } from "@/lib/model";
import type { NamaRoti } from "./berkas";
import { denting, mendarat } from "./suara";

/**
 * Jadwal animasi masuk keranjang. Roti melompat ke keranjang rotan, lalu keranjangnya terbang ke bilah atas.
 * Adegan 3D dan angka di bilah atas membaca jadwal yang sama, jadi keduanya selalu cocok.
 */

/** Lama tiap babak dalam milidetik. */
export const BABAK = {
  /** Satu roti, dari tempatnya sampai mendarat di keranjang. */
  terbang: 640,
  /** Selisih berangkat antar roti. */
  jeda: 110,
  /** Keranjang diam sebentar supaya isinya terlihat. */
  diam: 340,
  /** Keranjang terbang ke bilah atas. */
  pergi: 660,
};

/** Roti terbanyak yang digambar di satu keranjang. Sisanya tetap dihitung. */
export const MUAT = 6;

/** Angka di tautan Keranjang. Semua animasi masuk keranjang berakhir di sini. */
export const ANGKA_KERANJANG = "[data-angka-keranjang]";

export type Perjalanan = {
  nomor: number;
  slug: SlugModel;
  /** Semua waktu memakai jam performance.now(). */
  mulai: number;
  roti: { nama: NamaRoti; lepas: number }[];
  berangkat: number;
  tiba: number;
  /** Jumlah roti yang dibawa, termasuk yang tidak digambar. */
  bawaan: number;
  jadwal?: ReturnType<typeof setTimeout>;
};

/** Dua perjalanan terakhir, yang terbaru di akhir. */
export const perjalanan: Perjalanan[] = [];
let nomor = 0;

type Pengiriman = {
  /** Roti yang sudah dibeli tapi masih terbang ke bilah atas. */
  diJalan: Record<string, number>;
  /** Berapa kali keranjang sudah sampai di bilah atas. */
  tiba: number;
};

const usePengiriman = create<Pengiriman>()(() => ({ diJalan: {}, tiba: 0 }));

export const useJumlahTiba = () => usePengiriman((s) => s.tiba);

function titipkan(slug: string, jumlah: number) {
  usePengiriman.setState(({ diJalan }) => ({
    diJalan: { ...diJalan, [slug]: Math.max(0, (diJalan[slug] ?? 0) + jumlah) },
  }));
}

function terima(slug: string, jumlah: number) {
  titipkan(slug, -jumlah);
  usePengiriman.setState((s) => ({ tiba: s.tiba + 1 }));
  denting();
}

/** Isi keranjang yang animasinya sudah selesai: untuk angka di bilah atas, nampan, dan layar mesin kasir. */
export function useIsiTiba(): Record<string, number> {
  const isi = useKeranjang((s) => s.isi);
  const diJalan = usePengiriman((s) => s.diJalan);
  return useMemo(
    () => Object.fromEntries(Object.entries(isi).map(([slug, n]) => [slug, Math.max(0, n - (diJalan[slug] ?? 0))])),
    [isi, diJalan],
  );
}

/** Pengiriman tanpa roti 3D: angkanya menunggu sampai fotonya selesai terbang. */
export function kirimFoto(slug: string, jumlah: number, lama: number) {
  titipkan(slug, jumlah);
  setTimeout(() => terima(slug, jumlah), lama);
}

/** Selama keranjang masih diisi, roti pengganti menunggu di etalase. */
export function sedangDiisi(slug: SlugModel, kini: number): boolean {
  const p = perjalanan.at(-1);
  return p?.slug === slug && kini < p.berangkat - 160;
}

/** Nama model sebuah produk, kebalikan dari slugRoti(). */
export const jenisRoti = (slug: SlugModel): NamaRoti => (slug === "brownies" ? "brownies-bola" : slug);

/** Mulai satu perjalanan. Kalau keranjang sebelumnya belum berangkat, rotinya ikut masuk ke sana. */
export function masukKeranjang(slug: SlugModel, jumlah: number) {
  const kini = performance.now();
  let p = perjalanan.at(-1);
  if (p?.slug !== slug || kini > p.berangkat - 80) {
    p = { nomor: nomor++, slug, mulai: kini, roti: [], berangkat: 0, tiba: 0, bawaan: 0 };
    perjalanan.push(p);
    if (perjalanan.length > 2) perjalanan.shift();
  }
  const ini = p;

  for (let i = 0; i < jumlah && ini.roti.length < MUAT; i++) {
    const nama = jenisRoti(slug);
    const lepas = Math.max(kini, (ini.roti.at(-1)?.lepas ?? 0) + BABAK.jeda);
    ini.roti.push({ nama, lepas });
    mendarat((lepas + BABAK.terbang - kini) / 1000);
  }
  ini.bawaan += jumlah;
  ini.berangkat = Math.max(kini + BABAK.diam, ini.roti[ini.roti.length - 1].lepas + BABAK.terbang + BABAK.diam);
  ini.tiba = ini.berangkat + BABAK.pergi;

  titipkan(slug, jumlah);
  clearTimeout(ini.jadwal);
  ini.jadwal = setTimeout(() => terima(slug, ini.bawaan), ini.tiba - kini);
}
