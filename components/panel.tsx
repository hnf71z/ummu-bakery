import type { ReactNode } from "react";
import { Jendela } from "./dunia/jendela";

type Props = {
  /** id judul di dalam panel. */
  judul: string;
  /** Yang tampil di bagian layar yang terbuka: foto cadangan atau tombol putar. */
  jendela?: ReactNode;
  /** Baris di atas panel. Di layar tegak tempatnya diambil dari bagian layar yang terbuka, jadi panelnya tidak turun. */
  atas?: ReactNode;
  /** Kelas lebar panel pada layar melebar. */
  lebar?: string;
  children: ReactNode;
};

/**
 * Kerangka semua halaman selain sambutan dan etalase. Adegan 3D tetap terlihat di kiri (layar melebar)
 * atau di atas (layar tegak), dan isi halaman menempati sisanya.
 */
export function Panel({ judul, jendela, atas, lebar = "lebar:w-[min(26rem,50vw)]", children }: Props) {
  return (
    <section tabIndex={-1} aria-labelledby={judul} className="flex grow flex-col lebar:flex-row">
      <Jendela
        className={`relative lebar:min-h-0 lebar:grow ${atas ? "min-h-[calc(var(--jendela)-var(--baris-atas))]" : "min-h-(--jendela)"}`}
      >
        {jendela}
      </Jendela>
      <div
        className={`pointer-events-auto z-10 flex shrink-0 flex-col justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lebar:py-4 lebar:pr-6 lebar:pl-0 ${lebar}`}
      >
        {/* Di luar animasi masuk, supaya barisnya diam saat pembeli berpindah antarhalaman yang memakainya. */}
        {atas}
        <div className="flex flex-col animate-[masuk_460ms_120ms_var(--ease-oven)_backwards]">{children}</div>
      </div>
    </section>
  );
}
