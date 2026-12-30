"use client";

import { useEffect } from "react";
import { tring } from "@/components/dunia/suara";
import { useKeranjang } from "@/lib/keranjang";

/** Dipasang di nota yang berhasil dibuka. Membuka lagi nota lama tidak menyentuh keranjang yang baru. */
export function NotaJadi() {
  useEffect(() => {
    const { dikirim, kosongkan } = useKeranjang.getState();
    if (!dikirim) return;
    kosongkan();
    tring();
  }, []);
  return null;
}
