"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { DropdownMenuRadioGroup, DropdownMenuRadioItem } from "@/components/ui/dropdown-menu";
import { pilihTema, useTema, type Tema } from "@/lib/tema";

export const pilihanTema = {
  terang: { label: "Terang", Ikon: Sun },
  gelap: { label: "Gelap", Ikon: Moon },
  perangkat: { label: "Ikuti perangkat", Ikon: Monitor },
} as const;

/** Isi menu tema. Dipakai di bilah samping dan di menu HP. */
export function ButirTema() {
  const tema = useTema() ?? "perangkat";
  return (
    <DropdownMenuRadioGroup value={tema} onValueChange={(nilai) => pilihTema(nilai as Tema)}>
      {Object.entries(pilihanTema).map(([nilai, { label, Ikon }]) => (
        <DropdownMenuRadioItem key={nilai} value={nilai}>
          <Ikon />
          {label}
        </DropdownMenuRadioItem>
      ))}
    </DropdownMenuRadioGroup>
  );
}
