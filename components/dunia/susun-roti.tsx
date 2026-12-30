import type { ThreeEvent } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import { Euler, InstancedMesh, Matrix4, Quaternion, Vector3 } from "three";
import { namaRoti, type Aset, type NamaRoti } from "./aset";
import { useBahan } from "./bahan";
import { useAdegan, type SlugModel } from "./keadaan";
import { URUTAN } from "./tata";

export type LetakRoti = Record<NamaRoti, Matrix4[]>;
export const slugRoti = (nama: NamaRoti): SlugModel => (nama === "croissant" ? "croissant" : "brownies");

/** Tinggi pusat tiap model saat menempel di alas, dibanding lebarnya. */
const ALAS: Record<NamaRoti, number> = { croissant: 0.36, "brownies-bola": 0.34, "brownies-panjang": 0.158 };
/** Roti di foto terletak miring. Putaran ini membuatnya sejajar dengan alas. */
export const REBAH: Record<NamaRoti, number> = { croissant: 0.56, "brownies-bola": 0.08, "brownies-panjang": -0.52 };

/**
 * Matriks satu roti di atas alas. `hadap` adalah arah muka roti (0 menghadap pintu),
 * `rebah` seberapa jauh mukanya menengadah.
 */
export function letakkan(
  nama: NamaRoti,
  [x, y, z]: [number, number, number],
  lebar: number,
  { hadap = 0, rebah = 0.4, putar = 0 } = {},
): Matrix4 {
  const q = new Quaternion()
    .setFromEuler(new Euler(0, hadap, 0))
    .multiply(new Quaternion().setFromEuler(new Euler(-rebah, 0, 0)))
    .multiply(new Quaternion().setFromEuler(new Euler(0, putar, REBAH[nama], "YXZ")));
  return new Matrix4().compose(new Vector3(x, y + lebar * ALAS[nama], z), q, new Vector3(lebar, lebar, lebar));
}

export const letakKosong = (): LetakRoti => ({ croissant: [], "brownies-bola": [], "brownies-panjang": [] });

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
