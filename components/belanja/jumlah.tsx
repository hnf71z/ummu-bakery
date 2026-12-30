"use client";

import { useState } from "react";

type Props = {
  /** Untuk pembaca layar, misalnya "Jumlah croissant". */
  label: string;
  nilai: number;
  min?: number;
  maks: number;
  onUbah: (nilai: number) => void;
};

const gayaTombol =
  "grid min-h-11 w-11 shrink-0 place-items-center rounded-lg text-pandan-800 hover:bg-pandan-300/50 active:translate-y-px disabled:text-[#6b7b73] disabled:hover:bg-transparent";

/** Pengatur jumlah: tombol kurang dan tambah, atau ketik angkanya langsung. */
export function Jumlah({ label, nilai, min = 1, maks, onUbah }: Props) {
  /** Teks sementara selama diketik, supaya kolomnya boleh kosong sebentar. */
  const [draf, setDraf] = useState<string | null>(null);
  const atur = (n: number) => onUbah(Math.min(maks, Math.max(min, n)));

  return (
    <div role="group" aria-label={label} className="flex items-center rounded-tombol bg-enamel-200 p-0.5">
      <button type="button" className={gayaTombol} aria-label="Kurangi" disabled={nilai <= min} onClick={() => atur(nilai - 1)}>
        <svg aria-hidden viewBox="0 0 16 16" className="size-4">
          <path d="M3 8h10" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </button>
      <input
        aria-label={label}
        inputMode="numeric"
        enterKeyHint="done"
        autoComplete="off"
        className="h-11 w-10 rounded-md bg-transparent text-center font-bold tabular-nums"
        value={draf ?? nilai}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => {
          const teks = e.target.value.replace(/\D/g, "").slice(0, 2);
          setDraf(teks);
          if (teks) atur(Number(teks));
        }}
        onBlur={() => setDraf(null)}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          // Di checkout, kolom ini berada di dalam formulir. Tanpa ini, Enter langsung mengirim pesanan.
          e.preventDefault();
          e.currentTarget.blur();
        }}
      />
      <button type="button" className={gayaTombol} aria-label="Tambah" disabled={nilai >= maks} onClick={() => atur(nilai + 1)}>
        <svg aria-hidden viewBox="0 0 16 16" className="size-4">
          <path d="M3 8h10M8 3v10" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}
