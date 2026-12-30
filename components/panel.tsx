import type { ReactNode } from "react";
import { Jendela } from "./dunia/jendela";

type Props = {
  /** id judul di dalam panel. */
  judul: string;
  /** Yang tampil di bagian layar yang terbuka: foto cadangan atau tombol putar. */
  jendela?: ReactNode;
  /** Kelas lebar panel pada layar melebar. */
  lebar?: string;
  children: ReactNode;
};

/**
 * Kerangka semua halaman selain sambutan dan etalase. Adegan 3D tetap terlihat di kiri (layar melebar)
 * atau di atas (layar tegak), dan isi halaman menempati sisanya.
 */
export function Panel({ judul, jendela, lebar = "lebar:w-[min(26rem,50vw)]", children }: Props) {
  return (
    <section tabIndex={-1} aria-labelledby={judul} className="flex grow flex-col lebar:flex-row">
      <Jendela className="relative min-h-(--jendela) lebar:min-h-0 lebar:grow">{jendela}</Jendela>
      <div
        className={`pointer-events-auto z-10 flex shrink-0 flex-col justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] animate-[masuk_460ms_120ms_var(--ease-oven)_backwards] lebar:py-4 lebar:pr-6 lebar:pl-0 ${lebar}`}
      >
        {children}
      </div>
    </section>
  );
}
