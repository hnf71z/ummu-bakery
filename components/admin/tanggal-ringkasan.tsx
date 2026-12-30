"use client";

import { useRouter } from "next/navigation";
import { namaHari, tanggalPanjang, tanggalPendek } from "@/lib/tanggal";
import { PilihTanggal } from "./pilih-tanggal";

/** Tanggal di bilah atas Ringkasan. Pilihannya disimpan di alamat halaman, supaya tidak hilang saat dimuat ulang. */
export function TanggalRingkasan({ tanggal, kini }: { tanggal: string; kini: string }) {
  const router = useRouter();
  return (
    <PilihTanggal
      kini={kini}
      nilai={tanggal}
      className="max-lg:border-transparent max-lg:bg-transparent max-lg:px-2 max-lg:shadow-none"
      onPilih={(t) => router.push(t === kini ? "/admin" : `/admin?tanggal=${t}`, { scroll: false })}
    >
      <span className="lg:hidden">
        <span className="max-[22.5rem]:hidden">{namaHari(tanggal)}, </span>
        {tanggalPendek(tanggal)}
      </span>
      <span className="max-lg:hidden">{tanggalPanjang(tanggal)}</span>
    </PilihTanggal>
  );
}
