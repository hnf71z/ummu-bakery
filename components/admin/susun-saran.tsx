"use client";

import { cn } from "cn";
import { CloudOff, RefreshCw } from "lucide-react";
import { createContext, use, useState, useTransition, type ReactNode } from "react";
import { perbaruiSaran } from "@/app/admin/aksi";
import { Button } from "@/components/ui/button";

type Keadaan = { menyusun: boolean; galat: string | null; susun: () => void; nota: number };
const Konteks = createContext<Keadaan | null>(null);

function useKeadaan() {
  const keadaan = use(Konteks);
  if (!keadaan) throw new Error("Bagian saran harus ada di dalam PenyusunSaran.");
  return keadaan;
}

/** Tombolnya ada di bilah atas dan di isi halaman, jadi keadaannya dipegang di sini. */
export function PenyusunSaran({ nota, galatAwal, children }: { nota: number; galatAwal: string | null; children: ReactNode }) {
  const [galat, setGalat] = useState(galatAwal);
  const [menyusun, mulai] = useTransition();
  function susun() {
    if (menyusun) return;
    mulai(async () => {
      const hasil = await perbaruiSaran().catch(() => "Sambungan ke server terputus.");
      mulai(() => setGalat(hasil));
    });
  }
  return <Konteks value={{ menyusun, galat, susun, nota }}>{children}</Konteks>;
}

/** Waktu saran disusun dan tombol untuk menyusunnya lagi. */
export function TombolSusun({ keterangan, className }: { keterangan: string; className?: string }) {
  const { menyusun, susun, nota } = useKeadaan();
  return (
    <div className={cn("flex items-center justify-between gap-3.5", className)}>
      <p role="status" className="text-sm text-muted-foreground">
        {menyusun ? `Menyusun saran dari ${nota.toLocaleString("id-ID")} nota` : keterangan}
      </p>
      <Button variant="outline" aria-busy={menyusun} aria-disabled={menyusun} onClick={susun}>
        <RefreshCw className={cn(menyusun && "motion-safe:animate-spin")} />
        Perbarui saran
      </Button>
    </div>
  );
}

export function GalatSaran() {
  const { menyusun, galat, susun } = useKeadaan();
  if (!galat) return null;
  return (
    <div role="alert" className="max-w-2xl space-y-4 rounded-kartu border border-destructive bg-card p-5">
      <div className="flex gap-3">
        <CloudOff aria-hidden className="size-5 shrink-0 text-destructive" />
        <div className="min-w-0 space-y-1">
          <h2 className="leading-snug font-semibold text-destructive">Saran belum bisa disusun</h2>
          <p className="text-[0.9375rem] wrap-anywhere">
            {galat} Perkiraan dan grafik tetap tampil, karena dihitung oleh dashboard sendiri.
          </p>
        </div>
      </div>
      <Button variant="outline" aria-busy={menyusun} aria-disabled={menyusun} onClick={susun}>
        <RefreshCw className={cn(menyusun && "motion-safe:animate-spin")} />
        Coba susun lagi
      </Button>
    </div>
  );
}

/** Kalimat di bawah judul saran. Selama disusun ulang, tempatnya menjadi balok supaya letak halamannya tidak bergeser. */
export function Tulisan({ children, balok = "bg-secondary" }: { children: string; balok?: string }) {
  const { menyusun } = useKeadaan();
  return (
    <span className={cn("rounded-md box-decoration-clone", menyusun && `text-transparent motion-safe:animate-pulse ${balok}`)}>
      {children}
    </span>
  );
}
