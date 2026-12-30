"use client";

import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { QTY_MAKS } from "./batas";

type Keranjang = {
  /** slug produk ke jumlah. Harga tidak disimpan supaya selalu mengikuti data terbaru. */
  isi: Record<string, number>;
  /** Checkout baru saja dikirim. Begitu notanya terbuka, keranjang dikosongkan. */
  dikirim: boolean;
  tambah: (slug: string, qty: number) => void;
  ubah: (slug: string, qty: number) => void;
  kosongkan: () => void;
};

const batasi = (qty: number) => Math.min(QTY_MAKS, Math.max(0, Math.round(qty)));

/** Kalau browser memblokir localStorage, belanja tetap bisa. Keranjangnya hilang saat halaman ditutup. */
function penyimpanan(): StateStorage {
  try {
    // Sebagian browser di dalam aplikasi lain mengisinya dengan null.
    if (window.localStorage) return window.localStorage;
  } catch {
    // Diblokir lewat pengaturan browser, atau sedang di server.
  }
  const sementara = new Map<string, string>();
  return {
    getItem: (kunci) => sementara.get(kunci) ?? null,
    setItem: (kunci, nilai) => void sementara.set(kunci, nilai),
    removeItem: (kunci) => void sementara.delete(kunci),
  };
}

export const useKeranjang = create<Keranjang>()(
  persist(
    (set) => ({
      isi: {},
      dikirim: false,
      tambah: (slug, qty) =>
        set((s) => ({ isi: { ...s.isi, [slug]: batasi((s.isi[slug] ?? 0) + qty) } })),
      ubah: (slug, qty) =>
        set((s) => {
          const isi = { ...s.isi };
          if (batasi(qty) === 0) delete isi[slug];
          else isi[slug] = batasi(qty);
          return { isi };
        }),
      kosongkan: () => set({ isi: {}, dikirim: false }),
    }),
    {
      name: "keranjang",
      version: 1,
      storage: createJSONStorage(penyimpanan),
      partialize: ({ isi }) => ({ isi }),
      // Server tidak tahu isi keranjang, jadi pemuatan ditunda sampai setelah hidrasi (MuatKeranjang).
      skipHydration: true,
    },
  ),
);

/**
 * Isi yang tersimpan bisa sudah lama. Yang dipakai hanya roti yang masih dijual dengan jumlah yang masuk akal,
 * supaya angka di bilah atas selalu cocok dengan notanya.
 */
export function periksaIsi(simpanan: unknown, dijual: string[]): Record<string, number> {
  const lama = (simpanan as Partial<Keranjang> | null | undefined)?.isi ?? {};
  return Object.fromEntries(dijual.map((slug) => [slug, batasi(lama[slug])] as const).filter(([, qty]) => qty > 0));
}

export const jumlahItem = (isi: Record<string, number>) =>
  Object.values(isi).reduce((total, qty) => total + qty, 0);
