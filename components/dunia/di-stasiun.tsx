"use client";

import { useEffect } from "react";
import { laju, useAdegan, type Gestur } from "./keadaan";
import type { Stasiun } from "./tata";

type Props = {
  stasiun: Stasiun;
  gestur?: Gestur;
  /** Detik sebelum kasir kembali berdiri biasa. Tanpa ini sikapnya ditahan. */
  selama?: number;
};

/** Dipasang di tiap halaman: menyebutkan ke mana kamera pergi dan apa yang dilakukan kasir. */
export function DiStasiun({ stasiun, gestur = "diam", selama }: Props) {
  useEffect(() => {
    laju.pintu = 1;
    useAdegan.setState({ stasiun, gestur, bicara: false, sorot: null });
    if (!selama) return;
    const id = setTimeout(() => useAdegan.setState({ gestur: "diam" }), selama * 1000);
    return () => clearTimeout(id);
  }, [stasiun, gestur, selama]);
  return null;
}
