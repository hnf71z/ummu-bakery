import type { RefCallback } from "react";
import { create } from "zustand";
import { slugModel, type SlugModel } from "@/lib/model";
import type { Stasiun } from "./tata";

export type { SlugModel };

/** Gerak tubuh kasir. */
export type Gestur = "diam" | "lambai" | "salam" | "silakan" | "catat";

type Adegan = {
  /** "siap" berarti dunia 3D sudah tergambar. "gagal" berarti halaman memakai foto saja. */
  status: "memuat" | "siap" | "gagal";
  /** Kemajuan menyiapkan adegan 3D, 0 sampai 1. Separuh pertama mengunduh berkas, sisanya menyiapkan bahan. */
  kemajuan: number;
  suara: boolean;
  stasiun: Stasiun;
  /** Kamera sudah berhenti di stasiun. */
  sampai: boolean;
  gestur: Gestur;
  /** Ucapan kasir sedang diketik, jadi mulutnya ikut bergerak. */
  bicara: boolean;
  /** Produk yang sedang ditunjuk pointer atau fokus keyboard. */
  sorot: SlugModel | null;
};

export const useAdegan = create<Adegan>()(() => ({
  status: "memuat",
  kemajuan: 0,
  suara: false,
  stasiun: "pintu",
  sampai: false,
  gestur: "diam",
  bicara: false,
  sorot: null,
}));

/** Nilai per frame. Sengaja di luar React supaya pointer tidak memicu render ulang. */
export const laju = {
  pointer: { x: 0, y: 0, aktif: false },
  /** Daun pintu: 0 tertutup, 1 terbuka. */
  pintu: 0,
  /** Putaran tambahan dari geseran atau tombol, dalam radian. */
  putar: Object.fromEntries(slugModel.map((slug) => [slug, 0])) as Record<SlugModel, number>,
  /** Bagian layar yang tidak tertutup panel, dalam piksel. Diisi Jendela, dan kosong kalau halamannya tanpa panel. */
  jendela: null as { kiri: number; kanan: number; atas: number; bawah: number } | null,
};

/** Di layar tegak, panel yang digulir ke atas bisa menutup seluruh adegan. Saat itu kanvas berhenti menggambar. */
export const tertutup = () => innerWidth < innerHeight * 0.95 && scrollY > innerHeight * 0.9;

/** Elemen HTML yang ditempelkan ke sebuah titik di dunia 3D, misalnya label harga dan balon ucapan. */
export const jangkar = new Map<string, HTMLElement>();

const penempel = new Map<string, RefCallback<HTMLElement>>();

/** Ref untuk elemen yang mengikuti titik `nama`. Letaknya ditulis Penunjuk ke --x dan --y. */
export function tempel(nama: string): RefCallback<HTMLElement> {
  let ref = penempel.get(nama);
  if (!ref) {
    ref = (el) => {
      if (!el) return;
      jangkar.set(nama, el);
      return () => {
        if (jangkar.get(nama) === el) jangkar.delete(nama);
      };
    };
    penempel.set(nama, ref);
  }
  return ref;
}
