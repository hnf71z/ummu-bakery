"use client";

import { tempel, useAdegan } from "@/components/dunia/keadaan";
import { Ketikan } from "./ketikan";

/**
 * Ucapan singkat di samping wajah kasir saat pembeli di meja, di atas mesin kasir. Lebarnya mengikuti jarak ke panel.
 * Hanya di layar melebar dengan adegan 3D. Kalau tempatnya sempit, balonnya tidak ditampilkan.
 * Jadi isinya tidak boleh berupa petunjuk penting.
 */
export function Celetuk({ teks }: { teks: string }) {
  const sampai = useAdegan((s) => s.sampai);
  return (
    <div
      ref={tempel("kasir-kanan")}
      className="pointer-events-none fixed top-0 left-0 hidden [translate:var(--x)_var(--y)] dunia:lebar:block data-sempit:hidden! pendek:hidden!"
    >
      {sampai && (
        // Ujung balon setinggi wajah. Kalimat panjang bertambah ke atas, jadi layar harga di bawahnya tidak tertutup.
        // Klem: puncaknya tidak naik di atas bilah atas, supaya balon tinggi tidak terpotong tepi layar.
        <div className="translate-x-14 translate-y-[max(calc(1.475rem-100%),calc(var(--tinggi-kepala)+0.25rem-var(--y)))]">
          <p className="balon balon-kiri w-max max-w-[min(20rem,calc(var(--sisa)-4.5rem))] animate-[masuk_420ms_var(--ease-oven)] px-5 py-3.5 text-lg leading-snug font-semibold text-balance wrap-break-word">
            <Ketikan teks={teks} mulai />
          </p>
        </div>
      )}
    </div>
  );
}
