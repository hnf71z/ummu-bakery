"use client";

import type { ReactNode } from "react";
import { laju } from "./keadaan";

/** Mencatat letak elemen di halaman, sebelum digulir. */
function catat(el: HTMLElement | null) {
  if (!el) return;
  const ukur = () => {
    const { left, right, top, height } = el.getBoundingClientRect();
    const atas = top + scrollY;
    laju.jendela = milik = { kiri: left, kanan: right, atas, bawah: atas + height };
  };
  let milik = laju.jendela;
  ukur();
  const pengamat = new ResizeObserver(ukur);
  pengamat.observe(el);
  return () => {
    pengamat.disconnect();
    if (laju.jendela === milik) laju.jendela = null;
  };
}

/** Bagian halaman yang dibiarkan terbuka. Kamera menempatkan kasir dan rotinya di sini. */
export function Jendela({ className, children }: { className: string; children?: ReactNode }) {
  return (
    <div ref={catat} data-jendela className={className}>
      {children}
    </div>
  );
}
