import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { BoxGeometry, Euler, InstancedMesh, Matrix4, MeshStandardMaterial, PlaneGeometry, Quaternion, Vector3 } from "three";
import { toko } from "@/lib/toko";
import { slugModel } from "@/lib/model";
import type { Aset } from "./aset";
import { useBahan } from "./bahan";
import { slugRoti, type NamaRoti } from "./berkas";
import { layarTegak } from "./bingkai";
import { gabung, kotak, taruh } from "./geometri";
import type { SlugModel } from "./keadaan";
import { letakkan, letakKosong, NAMA_PRODUK, perProduk, SusunRoti, type Pilihan } from "./susun-roti";
import { PAPAN_NAMA, RUANG } from "./tata";
import { acak, tulisan } from "./tekstur";

/** Rak miring di dinding kiri, dilewati pembeli saat berjalan ke kasir. */
const TINGKAT = [0.42, 0.84, 1.26, 1.68];
/**
 * Isi tiap lemari, dari papan terbawah. Papan teratas setinggi mata, jadi tidak dipakai untuk bun dan cookie yang
 * isinya di muka atas.
 */
const MODUL: { z: number; isi: NamaRoti[] }[] = [
  { z: 3.4, isi: ["cookie-cokelat", "bun-keju-stroberi", "brownies-bola", "croissant"] },
  { z: 1.5, isi: ["croissant", "cookie-cokelat", "bun-keju-stroberi", "brownies-bola"] },
  { z: -0.4, isi: ["bun-keju-stroberi", "croissant", "cookie-cokelat", "brownies-bola"] },
  { z: -2.3, isi: ["brownies-bola", "cookie-cokelat", "bun-keju-stroberi", "croissant"] },
];
const P = 1.76;
const D = 0.44;
const T = 1.98;
const MIRING = 0.2;
const X = RUANG.kiri + 0.03 + D / 2;
const X_BIBIR = X + (Math.cos(MIRING) * D) / 2;
const yBibir = (y: number) => y - (Math.sin(MIRING) * D) / 2 + 0.02;

/** Rak dinding di belakang kasir. */
const RAK_BELAKANG = [1.36, 1.8];
const Z_BELAKANG = RUANG.ujung + 0.17;
/** Sepuluh roti di papan bawahnya, dari kiri. */
const ISI_BELAKANG = [
  ...Array<NamaRoti>(3).fill("bun-keju-stroberi"),
  ...Array<NamaRoti>(4).fill("brownies-bola"),
  ...Array<NamaRoti>(3).fill("cookie-cokelat"),
];

function buatBentuk() {
  return {
    kayu: gabung([
      ...MODUL.flatMap(({ z }) => [
        ...[-1, 1].map((s) => taruh(kotak(D + 0.05, T, 0.032, 0.008), [X, T / 2, z + (s * P) / 2])),
        ...TINGKAT.flatMap((y) => [
          taruh(kotak(D, 0.022, P - 0.04, 0.006), [X, y, z], [0, 0, -MIRING]),
          taruh(kotak(0.018, 0.075, P - 0.04, 0.006), [X_BIBIR, yBibir(y), z]),
        ]),
        taruh(kotak(D + 0.09, 0.035, P + 0.05, 0.01), [X, T + 0.015, z]),
      ]),
      ...RAK_BELAKANG.map((y) => taruh(kotak(3.3, 0.035, 0.3, 0.01), [0.15, y, Z_BELAKANG])),
    ]),
    kayuTua: gabung([
      ...MODUL.map(({ z }) => taruh(new BoxGeometry(0.014, T, P), [RUANG.kiri + 0.012, T / 2, z])),
      ...[-1.25, 0.15, 1.55].flatMap((x) =>
        RAK_BELAKANG.map((y) => taruh(kotak(0.03, 0.16, 0.22, 0.008), [x, y - 0.09, Z_BELAKANG - 0.03])),
      ),
    ]),
    papan: gabung([kotak(PAPAN_NAMA.l, PAPAN_NAMA.t, 0.04, 0.02)]),
    mukaPapan: taruh(new PlaneGeometry(PAPAN_NAMA.l - 0.04, PAPAN_NAMA.t - 0.04), [0, 0, 0.023]),
    label: new PlaneGeometry(0.3, 0.062),
  };
}

function susun() {
  const r = acak(77);
  const rak = MODUL.map(({ z, isi: jenisnya }) => {
    const isi = letakKosong();
    for (const [papan, jenis] of jenisnya.entries()) {
      const y = TINGKAT[papan];
      for (const u of [-0.1, 0.09]) {
        for (let i = 0; i < 7; i++) {
          const letak: [number, number, number] = [
            X + u * Math.cos(MIRING),
            y - u * Math.sin(MIRING) + 0.008,
            z - P / 2 + 0.2 + (i * (P - 0.4)) / 6 + (r() - 0.5) * 0.03,
          ];
          isi[jenis].push(
            letakkan(jenis, letak, 0.215 + r() * 0.02, {
              hadap: Math.PI / 2 + (r() - 0.5) * 0.3,
              rebah: 0.62,
              putar: (r() - 0.5) * 0.25,
              lereng: MIRING,
            }),
          );
        }
      }
    }
    return isi;
  });
  const belakang = letakKosong();
  for (const [i, jenis] of ISI_BELAKANG.entries()) {
    const x = -1.3 + i * 0.322;
    const acakan = () => ({ hadap: (r() - 0.5) * 0.5, rebah: 0.2, putar: (r() - 0.5) * 0.4 });
    belakang.croissant.push(letakkan("croissant", [x, RAK_BELAKANG[1] + 0.018, Z_BELAKANG + 0.02], 0.27, acakan()));
    belakang[jenis].push(letakkan(jenis, [x, RAK_BELAKANG[0] + 0.018, Z_BELAKANG + 0.02], 0.25, acakan()));
  }
  return { rak, belakang };
}

/** Label nama di bibir tiap rak, satu gambar per produk. */
function letakLabel(slug: SlugModel): Matrix4[] {
  const q = new Quaternion().setFromEuler(new Euler(0, Math.PI / 2, 0));
  return MODUL.flatMap(({ z, isi }) =>
    TINGKAT.filter((_, papan) => slugRoti(isi[papan]) === slug).map((y) =>
      new Matrix4().compose(new Vector3(X_BIBIR + 0.0105, yBibir(y), z), q, new Vector3(1, 1, 1)),
    ),
  );
}

export function Rak({ aset, pilihan }: { aset: Aset; pilihan: Pilihan }) {
  const bahan = useBahan();
  const papan = useThree((s) => PAPAN_NAMA[layarTegak(s.size.width, s.size.height) ? "tegak" : "mendatar"]);
  const bentuk = useMemo(() => buatBentuk(), []);
  const letak = useMemo(() => susun(), []);
  const label = useRef<Partial<Record<SlugModel, InstancedMesh | null>>>({});
  const letakNama = useMemo(() => perProduk(letakLabel), []);
  const khusus = useMemo(() => {
    const nama = (teks: string) =>
      new MeshStandardMaterial({ map: tulisan([teks], { l: 512, t: 106, ukuran: 0.66, bulat: 14 }), roughness: 0.35 });
    return {
      papan: new MeshStandardMaterial({
        map: tulisan([toko.nama], { l: 1024, t: 226, ukuran: 0.62, latar: "#17604b", huruf: "#f4f6ef", garis: "#f8c6cf" }),
        roughness: 0.3,
      }),
      ...perProduk((slug) => nama(NAMA_PRODUK[slug])),
    };
  }, []);

  useLayoutEffect(() => {
    for (const slug of slugModel) {
      const m = label.current[slug];
      if (!m) continue;
      letakNama[slug].forEach((mat, i) => m.setMatrixAt(i, mat));
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    }
  }, [letakNama]);

  useEffect(
    () => () => {
      Object.values(bentuk).forEach((g) => g.dispose());
      Object.values(khusus).forEach((b) => {
        b.map?.dispose();
        b.dispose();
      });
    },
    [bentuk, khusus],
  );

  return (
    <group>
      <mesh geometry={bentuk.kayu} material={bahan.kayu} castShadow receiveShadow />
      <mesh geometry={bentuk.kayuTua} material={bahan.kayuTua} receiveShadow />
      <group position={[papan.x, PAPAN_NAMA.y, RUANG.ujung + 0.03]} scale={papan.skala}>
        <mesh geometry={bentuk.papan} material={bahan.hijau} />
        <mesh geometry={bentuk.mukaPapan} material={khusus.papan} />
      </group>
      {slugModel.map((slug) => (
        <instancedMesh
          key={slug}
          ref={(m) => {
            label.current[slug] = m;
          }}
          args={[bentuk.label, khusus[slug], letakNama[slug].length]}
        />
      ))}
      {/* Dipisah per lemari, supaya lemari di belakang pembeli tidak ikut digambar. */}
      {letak.rak.map((isi, i) => (
        <SusunRoti key={i} aset={aset} letak={isi} rinci="mini" bayangan pilihan={pilihan} />
      ))}
      <SusunRoti aset={aset} letak={letak.belakang} rinci="mini" />
    </group>
  );
}
