"use client";

import { useEffect, useSyncExternalStore } from "react";
import { periksaIsi, useKeranjang } from "@/lib/keranjang";

/**
 * Memuat keranjang dari localStorage setelah hidrasi, dan mengikuti perubahan dari tab lain.
 * `dijual` berisi slug semua roti yang masih dijual.
 */
export function MuatKeranjang({ dijual }: { dijual: string[] }) {
  useEffect(() => {
    const { persist } = useKeranjang;
    persist.setOptions({ merge: (simpanan, kini) => ({ ...kini, isi: periksaIsi(simpanan, dijual) }) });
    void persist.rehydrate();
    const ikut = (e: StorageEvent) => {
      if (e.key === persist.getOptions().name) void persist.rehydrate();
    };
    window.addEventListener("storage", ikut);
    return () => window.removeEventListener("storage", ikut);
  }, [dijual]);
  return null;
}

/** False selama keranjang belum dibaca dari localStorage. */
export function useKeranjangSiap() {
  return useSyncExternalStore(
    (ubah) => useKeranjang.persist.onFinishHydration(ubah),
    () => useKeranjang.persist.hasHydrated(),
    () => false,
  );
}
