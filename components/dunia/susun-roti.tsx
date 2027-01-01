import type { ThreeEvent } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import { Euler, InstancedMesh, Matrix4, Quaternion, Vector3 } from "three";
import { slugModel } from "@/lib/model";
import type { Aset } from "./aset";
import { useBahan } from "./bahan";
import { namaRoti, slugRoti, type NamaRoti } from "./berkas";
import { useAdegan, type SlugModel } from "./keadaan";
import { URUTAN } from "./tata";

export type LetakRoti = Record<NamaRoti, Matrix4[]>;

export const perProduk = <T,>(buat: (slug: SlugModel) => T) =>
  Object.fromEntries(slugModel.map((slug) => [slug, buat(slug)])) as Record<SlugModel, T>;

/** Nama di papan kecil etalase dan rak. */
export const NAMA_PRODUK: Record<SlugModel, string> = {
  croissant: "Croissant",
  brownies: "Brownies",
  "bun-keju-stroberi": "Bun Keju Stroberi",
  "cookie-cokelat": "Cookie Cokelat",
};

/**
 * `alas` adalah tinggi pusat model saat menempel di alas, dibanding lebarnya.
 * Roti di foto terletak miring, dan `rebah` membuatnya sejajar dengan alas. Roti yang dasarnya `rata` duduk di alasnya,
 * jadi tidak disandarkan.
 */
type Berdiri = { alas: number; rebah: number; rata?: boolean };
/**
 * Roti bulat pipih, isinya di muka atas. `tepi` dan `tebal` adalah jarak pusat ke bibir bawahnya, dibanding lebarnya.
 * Rotinya direbahkan sejauh `tengadah` supaya isinya terlihat dari tempat pembeli berdiri. `ragam` adalah besar
 * putaran di porosnya sendiri, supaya roti yang bersebelahan tidak kembar.
 */
type Pipih = { tepi: number; tebal: number; tengadah: number; ragam: number };
const BENTUK: Record<NamaRoti, Berdiri | Pipih> = {
  croissant: { alas: 0.36, rebah: 0.56 },
  "brownies-bola": { alas: 0.326, rebah: 0, rata: true },
  "bun-keju-stroberi": { tepi: 0.4, tebal: 0.18, tengadah: 0.25, ragam: 5 },
  "cookie-cokelat": { tepi: 0.445, tebal: 0.112, tengadah: 0.55, ragam: 16 },
};

/**
 * Matriks satu roti di atas alas. `hadap` adalah arah muka roti (0 menghadap pintu),
 * `rebah` seberapa jauh mukanya menengadah, dan `lereng` seberapa miring papannya ke arah muka roti.
 * Roti yang `tegak` direbahkan persis sejauh `rebah`, apa pun bentuknya.
 */
export function letakkan(
  nama: NamaRoti,
  [x, y, z]: [number, number, number],
  lebar: number,
  { hadap = 0, rebah = 0.4, putar = 0, lereng = 0, tegak = false } = {},
): Matrix4 {
  const b = BENTUK[nama];
  const q = new Quaternion();
  let alas: number;
  if ("tengadah" in b) {
    const miring = tegak ? rebah : rebah + b.tengadah;
    alas = b.tepi * Math.cos(miring) + b.tebal * Math.sin(miring);
    q.setFromEuler(new Euler(-miring, hadap, putar * b.ragam, "YXZ"));
  } else {
    alas = b.alas;
    q.setFromEuler(new Euler(b.rata && !tegak ? lereng : -rebah, hadap, 0, "YXZ"));
    q.multiply(new Quaternion().setFromEuler(new Euler(0, putar, b.rebah, "YXZ")));
  }
  return new Matrix4().compose(new Vector3(x, y + lebar * alas, z), q, new Vector3(lebar, lebar, lebar));
}

export const letakKosong = () => Object.fromEntries(namaRoti.map((n) => [n, []])) as unknown as LetakRoti;

/** Yang terjadi saat sebuah roti ditekan. Roti yang sedang tidak dijual tidak ada di sini, jadi hanya pajangan. */
export type Pilihan = Partial<Record<SlugModel, () => void>>;

/** Pasang di benda yang bisa dipilih: menyorot produknya, mengubah kursor, dan membuka halamannya. */
export function sentuhan(slug: SlugModel, pilihan: Pilihan | undefined) {
  const buka = pilihan?.[slug];
  if (!buka) return undefined;
  const sorot = (nyala: boolean) => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    useAdegan.setState((s) => ({ sorot: nyala ? slug : s.sorot === slug ? null : s.sorot }));
    (e.nativeEvent.target as HTMLElement).style.cursor = nyala ? "pointer" : "";
  };
  return {
    onPointerOver: sorot(true),
    onPointerOut: sorot(false),
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      if (e.delta < 8) buka();
    },
  };
}

type Props = {
  aset: Aset;
  letak: LetakRoti;
  rinci: "kecil" | "mini";
  bayangan?: boolean;
  pilihan?: Pilihan;
};

/** Banyak roti dengan sedikit draw call. */
export function SusunRoti({ aset, letak, rinci, bayangan = false, pilihan }: Props) {
  const bahan = useBahan();
  const mesh = useRef<Partial<Record<NamaRoti, InstancedMesh | null>>>({});

  useLayoutEffect(() => {
    for (const n of namaRoti) {
      const m = mesh.current[n];
      if (!m) continue;
      letak[n].forEach((mat, i) => m.setMatrixAt(i, mat));
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    }
  }, [letak]);

  return namaRoti
    .filter((n) => letak[n].length > 0)
    .map((n) => (
      <instancedMesh
        key={n}
        renderOrder={URUTAN.roti}
        ref={(m) => {
          mesh.current[n] = m;
        }}
        args={[aset.kecil[n][rinci], bahan[n], letak[n].length]}
        castShadow={bayangan}
        receiveShadow={bayangan}
        {...sentuhan(slugRoti(n), pilihan)}
      />
    ));
}
