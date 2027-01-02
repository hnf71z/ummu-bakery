"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cocokkan, selaraskan } from "./cocokkan";
import { laju, useAdegan } from "./keadaan";
import type { Stasiun } from "./tata";

type Props = {
  /** Dibaca Panggung begitu halaman terbuka, untuk memilih berkas mana yang diunduh lebih dulu. */
  stasiun: Stasiun;
  /** DataLatar dalam bentuk JSON. Foto pintu tidak membutuhkannya. */
  data?: string;
  children: ReactNode;
};

/** Bingkai foto di antara adegan 3D dan isi halaman. Memudar begitu adegannya siap. */
export function LatarTunggu({ stasiun, data, children }: Props) {
  const siap = useAdegan((s) => s.status === "siap");
  /** Halaman yang dibuka setelah adegannya siap tidak perlu mengunduh fotonya. */
  const [telanjurSiap] = useState(siap);
  const el = useRef<HTMLDivElement>(null);
  const tampil = !(siap && telanjurSiap);

  useEffect(() => {
    const wadah = el.current;
    if (!wadah || !data) return;
    // Pengamat milik Jendela dipasang lebih dulu, jadi laju.jendela sudah baru saat yang ini berjalan.
    const pengamat = new ResizeObserver(() => selaraskan(wadah, laju.jendela, cocokkan));
    pengamat.observe(wadah);
    return () => pengamat.disconnect();
  }, [data, tampil]);

  if (!tampil) return null;
  return (
    <div
      ref={el}
      aria-hidden
      data-stasiun={stasiun}
      data-latar={data}
      className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh overflow-hidden transition-[opacity,visibility] duration-500 select-none dunia:invisible dunia:opacity-0"
    >
      {children}
    </div>
  );
}
