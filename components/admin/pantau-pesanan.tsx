"use client";

import { useRouter } from "next/navigation";
import { startTransition, useEffect } from "react";
import type { KabarPesanan } from "@/app/admin/kabar/route";
import { bunyikan, siapkanBunyi } from "@/lib/bunyi";
import { hariIni } from "@/lib/tanggal";
import { kabarPesananBaru } from "./pemberitahuan";

const JEDA = 20_000;

/**
 * Bertanya ke server setiap 20 detik. Kalau ada yang berubah, isi halaman diperbarui sendiri.
 * Pesanan baru dari situs juga memunculkan pemberitahuan dan bunyi, di halaman dashboard mana pun.
 */
export function PantauPesanan() {
  const router = useRouter();

  useEffect(() => {
    const berhenti = new AbortController();
    let sidik: string | undefined;
    const dikenal = new Set<string>();
    let jadwal: ReturnType<typeof setTimeout>;

    const tanya = async () => {
      clearTimeout(jadwal);
      try {
        const jawaban = await fetch("/admin/kabar", { cache: "no-store", signal: berhenti.signal });
        // Sesi habis: halaman dibuka ulang supaya admin diarahkan ke halaman masuk.
        if (jawaban.status === 401) return startTransition(() => router.refresh());
        if (jawaban.ok) {
          const kabar = (await jawaban.json()) as KabarPesanan;
          const baru = kabar.baru.filter((p) => !dikenal.has(p.id));
          baru.forEach((p) => dikenal.add(p.id));
          if (sidik !== undefined && baru.length > 0) {
            baru.forEach((p) => kabarPesananBaru(p, hariIni()));
            bunyikan();
          }
          if (sidik !== undefined && sidik !== kabar.sidik) startTransition(() => router.refresh());
          sidik = kabar.sidik;
        }
      } catch {
        // Sinyal putus atau halaman ditutup. Dicoba lagi di putaran berikutnya.
      }
      if (!berhenti.signal.aborted) jadwal = setTimeout(tanya, JEDA);
    };

    const kembali = () => {
      if (document.visibilityState === "visible") void tanya();
    };
    void tanya();
    document.addEventListener("visibilitychange", kembali);
    window.addEventListener("pointerdown", siapkanBunyi);
    window.addEventListener("keydown", siapkanBunyi);
    return () => {
      berhenti.abort();
      clearTimeout(jadwal);
      document.removeEventListener("visibilitychange", kembali);
      window.removeEventListener("pointerdown", siapkanBunyi);
      window.removeEventListener("keydown", siapkanBunyi);
    };
  }, [router]);

  return null;
}
