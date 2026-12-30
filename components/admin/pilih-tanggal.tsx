"use client";

import { cn } from "cn";
import { CalendarDays, ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { gayaIsian } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { labelRentang, tanggalPanjang } from "@/lib/tanggal";

const dua = (n: number) => String(n).padStart(2, "0");

/** Kalender memakai Date menurut jam perangkat. Yang dipakai hanya angka tanggalnya, jadi zona waktunya tidak berpengaruh. */
const keDate = (tgl: string) => {
  const [tahun, bulan, hari] = tgl.split("-").map(Number);
  return new Date(tahun, bulan - 1, hari);
};
const dariDate = (d: Date) => `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`;

type Dasar = {
  /** Tanggal hari ini menurut WIB, dari server. */
  kini: string;
  id?: string;
  /** "isian" mengikuti kotak isian, "tombol" mengikuti tombol bergaris. */
  rupa?: "isian" | "tombol";
  className?: string;
  children?: ReactNode;
  "aria-label"?: string;
  "aria-describedby"?: string;
};

function Pemicu({ rupa = "tombol", className, children, ...props }: Omit<Dasar, "kini">) {
  if (rupa === "isian") {
    return (
      <PopoverTrigger
        type="button"
        className={cn(gayaIsian, "flex items-center gap-2 text-left font-medium [&>svg]:size-4.5 [&>svg]:shrink-0 [&>svg]:text-muted-foreground", className)}
        {...props}
      >
        <CalendarDays aria-hidden />
        <span className="truncate">{children}</span>
        <ChevronDown aria-hidden className="ml-auto" />
      </PopoverTrigger>
    );
  }
  return (
    <PopoverTrigger asChild>
      <Button variant="outline" className={className} {...props}>
        <CalendarDays aria-hidden />
        {children}
        <ChevronDown aria-hidden />
      </Button>
    </PopoverTrigger>
  );
}

export function PilihTanggal({
  nilai,
  onPilih,
  min,
  maks,
  kini,
  children,
  ...pemicu
}: Dasar & { nilai: string; onPilih: (tgl: string) => void; min?: string; maks?: string }) {
  const [buka, setBuka] = useState(false);
  return (
    <Popover open={buka} onOpenChange={setBuka}>
      <Pemicu {...pemicu}>{children ?? tanggalPanjang(nilai)}</Pemicu>
      <PopoverContent align="end" aria-label="Pilih tanggal">
        <Calendar
          mode="single"
          required
          autoFocus
          today={keDate(kini)}
          selected={keDate(nilai)}
          defaultMonth={keDate(nilai)}
          startMonth={min ? keDate(min) : undefined}
          endMonth={maks ? keDate(maks) : undefined}
          disabled={[...(min ? [{ before: keDate(min) }] : []), ...(maks ? [{ after: keDate(maks) }] : [])]}
          onSelect={(d) => {
            setBuka(false);
            onPilih(dariDate(d));
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

/** Dua kali tekan: tanggal awal, lalu tanggal akhir. Menekan tanggal yang sama dua kali memilih satu hari. */
export function PilihRentang({
  dari,
  sampai,
  onPilih,
  kini,
  ...pemicu
}: Dasar & { dari: string; sampai: string; onPilih: (dari: string, sampai: string) => void }) {
  const [buka, setBuka] = useState(false);
  const [awal, setAwal] = useState<Date>();
  const terpilih: DateRange = awal ? { from: awal, to: undefined } : { from: keDate(dari), to: keDate(sampai) };
  return (
    <Popover
      open={buka}
      onOpenChange={(b) => {
        setBuka(b);
        setAwal(undefined);
      }}
    >
      <Pemicu {...pemicu}>{labelRentang(dari, sampai)}</Pemicu>
      <PopoverContent align="end" aria-label="Pilih rentang tanggal">
        <Calendar
          mode="range"
          autoFocus
          today={keDate(kini)}
          selected={terpilih}
          defaultMonth={keDate(sampai)}
          endMonth={keDate(kini)}
          disabled={{ after: keDate(kini) }}
          onSelect={(_, ditekan) => {
            if (!awal) return setAwal(ditekan);
            const [a, b] = [dariDate(awal), dariDate(ditekan)].sort();
            setBuka(false);
            setAwal(undefined);
            onPilih(a, b);
          }}
        />
        <p role="status" className="border-t border-border px-4 py-3 text-sm text-muted-foreground">
          {awal ? "Sekarang pilih tanggal akhirnya." : "Pilih tanggal awalnya."}
        </p>
      </PopoverContent>
    </Popover>
  );
}
