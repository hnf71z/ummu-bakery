"use client";

import { cn } from "cn";
import { Minus, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Label, isian, dan pesan galatnya. Isian di dalamnya memakai `ariaGalat` supaya pesannya ikut dibacakan. */
export function Kolom({
  id,
  label,
  galat,
  className,
  children,
}: {
  id: string;
  label: string;
  galat?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <Label htmlFor={id} id={`${id}-label`}>
        {label}
      </Label>
      {children}
      {galat && (
        <p id={`${id}-galat`} className="text-sm font-semibold text-destructive">
          {galat}
        </p>
      )}
    </div>
  );
}

export const ariaGalat = (id: string, galat?: string) => ({
  "aria-invalid": galat ? true : undefined,
  "aria-describedby": galat ? `${id}-galat` : undefined,
});

const hanyaAngka = (teks: string, maks: number) => Math.min(maks, Number(teks.replace(/\D/g, "").slice(0, 9)));

/** Jumlah dengan tombol kurang dan tambah. Angkanya juga bisa diketik. */
export function Penambah({
  nilai,
  onUbah,
  maks,
  label,
  className,
}: {
  nilai: number;
  onUbah: (n: number) => void;
  maks: number;
  label: string;
  className?: string;
}) {
  const tombol =
    "grid w-11 shrink-0 cursor-pointer place-items-center transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:text-icon-disabled disabled:hover:bg-transparent [&>svg]:size-4 -outline-offset-2!";
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("flex h-11 w-37 shrink-0 overflow-hidden rounded-lg border border-input bg-card", className)}
    >
      <button type="button" aria-label="Kurangi satu" disabled={nilai <= 0} onClick={() => onUbah(nilai - 1)} className={tombol}>
        <Minus aria-hidden />
      </button>
      <input
        aria-label={label}
        inputMode="numeric"
        autoComplete="off"
        value={nilai}
        onChange={(e) => onUbah(hanyaAngka(e.target.value, maks))}
        onFocus={(e) => e.target.select()}
        className="w-0 grow border-x border-border bg-transparent text-center font-semibold tabular-nums -outline-offset-2!"
      />
      <button type="button" aria-label="Tambah satu" disabled={nilai >= maks} onClick={() => onUbah(nilai + 1)} className={tombol}>
        <Plus aria-hidden />
      </button>
    </div>
  );
}

/** Titik ribuan hanya tampil saat tidak sedang diketik, supaya kursornya tidak melompat. */
export function IsianRupiah({
  id,
  nilai,
  onUbah,
  maks,
  label,
}: {
  id?: string;
  nilai: number;
  onUbah: (n: number) => void;
  maks: number;
  label?: string;
}) {
  const [mengetik, setMengetik] = useState(false);
  return (
    <div className="relative">
      <span aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-medium text-muted-foreground">
        Rp
      </span>
      <Input
        id={id}
        aria-label={label}
        inputMode="numeric"
        autoComplete="off"
        value={mengetik ? nilai : nilai.toLocaleString("id-ID")}
        onFocus={(e) => {
          // Titik ribuannya hilang dulu, baru angkanya dipilih. Tanpa ini ketikan baru menempel ke harga lama.
          flushSync(() => setMengetik(true));
          e.target.select();
        }}
        onBlur={() => setMengetik(false)}
        onChange={(e) => onUbah(hanyaAngka(e.target.value, maks))}
        className="pl-10 tabular-nums"
      />
    </div>
  );
}
