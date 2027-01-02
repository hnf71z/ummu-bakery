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
    // Dipakai pita-kepala di globals.css untuk tahu kapan panelnya sampai di bawah bilah atas.
    document.documentElement.style.setProperty("--jendela-kini", `${height}px`);
  };
  let milik = laju.jendela;
  ukur();
  const pengamat = new ResizeObserver(ukur);
  pengamat.observe(el);
  return () => {
    pengamat.disconnect();
    if (laju.jendela !== milik) return;
    laju.jendela = null;
    document.documentElement.style.removeProperty("--jendela-kini");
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
