import { getImageProps, type StaticImageData } from "next/image";
import type { CSSProperties } from "react";
import type { DataLatar } from "./cocokkan";
import browniesMendatar from "./foto/brownies-mendatar.webp";
import browniesTegak from "./foto/brownies-tegak.webp";
import bunMendatar from "./foto/bun-keju-stroberi-mendatar.webp";
import bunTegak from "./foto/bun-keju-stroberi-tegak.webp";
import cookieMendatar from "./foto/cookie-cokelat-mendatar.webp";
import cookieTegak from "./foto/cookie-cokelat-tegak.webp";
import croissantMendatar from "./foto/croissant-mendatar.webp";
import croissantTegak from "./foto/croissant-tegak.webp";
import etalaseMendatar from "./foto/etalase-mendatar.webp";
import etalaseTegak from "./foto/etalase-tegak.webp";
import mejaMendatar from "./foto/meja-mendatar.webp";
import mejaTegak from "./foto/meja-tegak.webp";
import selesaiMendatar from "./foto/selesai-mendatar.webp";
import selesaiTegak from "./foto/selesai-tegak.webp";
import { LatarTunggu } from "./latar-tunggu";
import { Poster } from "./poster";
import type { Stasiun } from "./tata";
import { ukuran } from "./ukuran";

/** Tempat yang bisa dibuka langsung lewat alamatnya. Kasir hanya didatangi dengan berjalan dari pintu. */
type Tempat = Exclude<Stasiun, "kasir">;

const FOTO: Record<Exclude<Tempat, "pintu">, { mendatar: StaticImageData; tegak: StaticImageData }> = {
  etalase: { mendatar: etalaseMendatar, tegak: etalaseTegak },
  croissant: { mendatar: croissantMendatar, tegak: croissantTegak },
  brownies: { mendatar: browniesMendatar, tegak: browniesTegak },
  "bun-keju-stroberi": { mendatar: bunMendatar, tegak: bunTegak },
  "cookie-cokelat": { mendatar: cookieMendatar, tegak: cookieTegak },
  meja: { mendatar: mejaMendatar, tegak: mejaTegak },
  selesai: { mendatar: selesaiMendatar, tegak: selesaiTegak },
};

/**
 * Fotonya diambil dengan sudut pandang selebar ini (lihat `kecil` di cocokkan.ts), supaya di layar yang sempit atau
 * tertutup panel pun tepinya masih tertutup foto.
 */
const KECIL = 0.45;

/**
 * Yang terlihat di belakang halaman selama adegan 3D disiapkan: foto tempat yang sama dengan yang akan muncul.
 * Pembeli yang memuat ulang halaman checkout tetap berada di meja kasir, tidak dilempar kembali ke pintu.
 */
export function Latar({ stasiun }: { stasiun: Tempat }) {
  if (stasiun === "pintu") {
    return (
      <LatarTunggu stasiun={stasiun}>
        <Poster />
      </LatarTunggu>
    );
  }

  const { mendatar, tegak } = FOTO[stasiun];
  const data: DataLatar = {
    mendatar: { ukuran: ukuran(stasiun, false), foto: { aspek: mendatar.width / mendatar.height, kecil: KECIL } },
    tegak: { ukuran: ukuran(stasiun, true), foto: { aspek: tegak.width / tegak.height, kecil: KECIL } },
  };
  const umum = { alt: "", loading: "eager", fetchPriority: "high" } as const;
  const lebar = getImageProps({ ...umum, src: mendatar, sizes: "200vh" }).props;
  const { alt, ...tinggi } = getImageProps({ ...umum, src: tegak, sizes: "90vh" }).props;

  /** Versi delapan piksel yang sudah ikut di halaman, terlihat sampai fotonya selesai diunduh. */
  const kabur = {
    "--kabur-datar": `url("${mendatar.blurDataURL}")`,
    "--kabur-tegak": `url("${tegak.blurDataURL}")`,
  } as CSSProperties;

  return (
    <LatarTunggu stasiun={stasiun} data={JSON.stringify(data, (_, n) => (typeof n === "number" ? Number(n.toFixed(4)) : n))}>
      <picture>
        <source
          media="(min-aspect-ratio: 19/20)"
          srcSet={lebar.srcSet}
          sizes={lebar.sizes}
          width={lebar.width}
          height={lebar.height}
        />
        <img alt={alt} {...tinggi} style={kabur} className="foto-latar" />
      </picture>
      <div className="sudut-gelap absolute inset-0" />
    </LatarTunggu>
  );
}
