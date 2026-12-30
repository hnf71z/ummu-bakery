import { getImageProps, type StaticImageData } from "next/image";
import { toko } from "@/lib/toko";
import mendatar from "./pintu-mendatar.webp";
import tegak from "./pintu-tegak.webp";

/**
 * Foto pintu toko untuk halaman depan, tampil sampai adegan 3D siap dan tetap dipakai kalau 3D tidak bisa dibuka.
 * Diambil dari adegan 3D itu sendiri pada posisi kamera awal, jadi pergantiannya tidak terlihat meloncat.
 * Papannya difoto kosong. Nama toko ditulis di atasnya, supaya cukup diganti di lib/toko.ts.
 */
export function Poster() {
  const umum = { alt: "", loading: "eager", fetchPriority: "high" } as const;
  const lebar = getImageProps({ ...umum, src: mendatar, sizes: "220vh" }).props;
  const { alt, ...tinggi } = getImageProps({ ...umum, src: tegak, sizes: "95vh" }).props;
  return (
    <>
      <picture>
        <source
          media="(min-aspect-ratio: 19/20)"
          srcSet={lebar.srcSet}
          sizes={lebar.sizes}
          width={lebar.width}
          height={lebar.height}
        />
        <img alt={alt} {...tinggi} className="size-full object-cover" />
      </picture>
      <PapanNama foto={mendatar} x={1056} y={77.5} l={500} t={113.5} className="hidden fill-[#5f6a53] lebar:block" />
      <PapanNama foto={tegak} x={682.5} y={425.5} l={413} t={93.5} className="fill-[#697059] lebar:hidden" />
    </>
  );
}

type PapanProps = {
  foto: StaticImageData;
  /** Titik tengah dan ukuran muka papan, dalam piksel foto. */
  x: number;
  y: number;
  l: number;
  t: number;
  className: string;
};

/** Papan 3D di pintu.tsx berukuran 1,43 x 0,31, sedikit lebih pipih daripada teksturnya yang 1024 x 232. */
const PIPIH = 0.957;

/** Ukuran hurufnya mengikuti `tulisan` di tekstur.ts, dan potongannya mengikuti object-cover pada fotonya. */
function PapanNama({ foto, x, y, l, t, className }: PapanProps) {
  const lebar = lebarTulisan(toko.nama);
  const px = Math.min(t * 0.6, (l * 0.82) / lebar);
  return (
    <svg
      viewBox={`0 0 ${foto.width} ${foto.height}`}
      preserveAspectRatio="xMidYMid slice"
      className={`absolute inset-0 size-full font-judul ${className}`}
    >
      <text
        transform={`translate(${x} ${y}) scale(1 ${PIPIH})`}
        y={px * 0.41}
        fontSize={px}
        textAnchor="middle"
        textLength={lebar * px}
        lengthAdjust="spacingAndGlyphs"
      >
        {toko.nama}
      </text>
    </svg>
  );
}

/** Taksiran lebar tulisan Bagel Fat One per 1 px ukuran huruf. Server tidak punya cara untuk mengukurnya. */
function lebarTulisan(teks: string): number {
  let lebar = 0;
  for (const huruf of teks) {
    if (/[Iijlt .,'-]/.test(huruf)) lebar += 0.274;
    else if (/[MWmw]/.test(huruf)) lebar += 0.808;
    else if (/[A-Z0-9&]/.test(huruf)) lebar += 0.628;
    else lebar += 0.528;
  }
  return lebar;
}
