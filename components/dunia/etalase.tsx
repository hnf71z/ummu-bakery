import { useEffect, useMemo } from "react";
import { BoxGeometry, Color, MeshStandardMaterial, PlaneGeometry, Shape } from "three";
import { slugModel, type SlugModel } from "@/lib/model";
import type { Aset } from "./aset";
import { useBahan } from "./bahan";
import { namaRoti, type NamaRoti } from "./berkas";
import { gabung, kotak, lembar, rusuk, taruh } from "./geometri";
import { letakkan, letakKosong, NAMA_PRODUK, perProduk, sentuhan, SusunRoti, type Pilihan } from "./susun-roti";
import { ETALASE, JARAK_LOYANG, LOYANG, URUTAN } from "./tata";
import { acak, tulisan } from "./tekstur";

const { x, z, l, d, dasar, rak, atas } = ETALASE;
const DEPAN = z + d / 2;
const BELAKANG = z - d / 2;
/** Kaca depan tegak sampai tinggi ini, lalu miring ke belakang. */
const TEKUK = 1.13;
const DEPAN_ATAS = z + 0.12;
const RAK_D = 0.42;
const DEPAN_RAK = BELAKANG + 0.03 + RAK_D;
/** Jarak antarkolom roti di loyang. */
const KOLOM = 0.24;

/** Isi loyang tiap roti. `kolom` adalah urutan pengisiannya. */
const ISI: Record<NamaRoti, { slug: SlugModel; lebar: number; kolom: number[] }> = {
  croissant: { slug: "croissant", lebar: 0.2, kolom: [0, -1, 1] },
  "brownies-bola": { slug: "brownies", lebar: 0.2, kolom: [0, -1, 1] },
  "bun-keju-stroberi": { slug: "bun-keju-stroberi", lebar: 0.19, kolom: [0, -1, 1] },
  "cookie-cokelat": { slug: "cookie-cokelat", lebar: 0.18, kolom: [0, -1, 1] },
};
const LANTAI = {
  rak: { y: rak + 0.015, z: DEPAN_RAK - 0.11, baris: 2, jarak: 0.18 },
  dasar: { y: dasar + 0.021, z: DEPAN - 0.15, baris: 3, jarak: 0.2 },
};
const banyakTempat = (nama: NamaRoti) => ISI[nama].kolom.length * LANTAI[LOYANG[ISI[nama].slug].lantai].baris;

/** Tempat roti ke-`i` dari sebuah jenis, mulai dari baris depan. Yang pertama adalah roti yang bisa diambil. */
export function tempat(nama: NamaRoti, i = 0) {
  const { slug, lebar, kolom } = ISI[nama];
  const { x: tengah, lantai } = LOYANG[slug];
  const { y, z: depan, baris, jarak } = LANTAI[lantai];
  const p: [number, number, number] = [
    tengah + kolom[i % kolom.length] * KOLOM,
    y,
    depan - (Math.floor(i / kolom.length) % baris) * jarak,
  ];
  return { p, lebar };
}

function buatBentuk() {
  const [x0, x1] = [x - l / 2 + 0.01, x + l / 2 - 0.01];
  const samping = new Shape();
  samping.moveTo(-DEPAN, dasar);
  samping.lineTo(-DEPAN, TEKUK);
  samping.lineTo(-DEPAN_ATAS, atas);
  samping.lineTo(-BELAKANG, atas);
  samping.lineTo(-BELAKANG, dasar);
  const miring = Math.hypot(atas - TEKUK, DEPAN - DEPAN_ATAS);

  return {
    hijau: gabung([taruh(kotak(l, dasar - 0.1, d, 0.025), [x, (dasar + 0.08) / 2, z])]),
    putih: gabung([
      taruh(kotak(l + 0.012, 0.05, d + 0.012, 0.012), [x, dasar - 0.035, z]),
      taruh(new BoxGeometry(l - 0.02, atas - dasar, 0.012), [x, (atas + dasar) / 2, BELAKANG + 0.008]),
    ]),
    kayu: gabung([
      taruh(kotak(l - 0.02, 0.016, d - 0.02, 0.004), [x, dasar - 0.002, z]),
      taruh(kotak(l - 0.03, 0.02, RAK_D, 0.005), [x, rak - 0.01, DEPAN_RAK - RAK_D / 2]),
      taruh(kotak(l + 0.05, 0.034, DEPAN_ATAS - BELAKANG + 0.05, 0.012), [x, atas + 0.017, (DEPAN_ATAS + BELAKANG) / 2]),
    ]),
    kaki: gabung([taruh(kotak(l - 0.06, 0.09, d - 0.1, 0.01), [x, 0.045, z - 0.02])]),
    logam: gabung([
      ...[x0, x1].flatMap((sx) => [
        rusuk([sx, dasar, DEPAN], [sx, TEKUK, DEPAN], 0.009),
        rusuk([sx, TEKUK, DEPAN], [sx, atas, DEPAN_ATAS], 0.009),
        rusuk([sx, dasar, BELAKANG], [sx, atas, BELAKANG], 0.009),
      ]),
      rusuk([x0, TEKUK, DEPAN], [x1, TEKUK, DEPAN], 0.009),
      rusuk([x0, atas - 0.004, DEPAN_ATAS], [x1, atas - 0.004, DEPAN_ATAS], 0.009),
      ...[-1, 1].flatMap((s) => [
        taruh(kotak(0.79, 0.012, 0.36, 0.005), [x + s * JARAK_LOYANG, rak + 0.006, DEPAN_RAK - RAK_D / 2 + 0.01]),
        taruh(kotak(0.79, 0.012, 0.6, 0.005), [x + s * JARAK_LOYANG, dasar + 0.012, z + 0.01]),
      ]),
    ]),
    alas: gabung(
      [-1, 1].flatMap((s) => [
        taruh(new BoxGeometry(0.75, 0.003, 0.32), [x + s * JARAK_LOYANG, rak + 0.0135, DEPAN_RAK - RAK_D / 2 + 0.01]),
        taruh(new BoxGeometry(0.75, 0.003, 0.56), [x + s * JARAK_LOYANG, dasar + 0.0195, z + 0.01]),
      ]),
    ),
    kaca: gabung([
      taruh(new PlaneGeometry(l - 0.02, TEKUK - dasar), [x, (TEKUK + dasar) / 2, DEPAN]),
      taruh(new PlaneGeometry(l - 0.02, miring), [x, (atas + TEKUK) / 2, (DEPAN + DEPAN_ATAS) / 2], [-Math.atan2(DEPAN - DEPAN_ATAS, atas - TEKUK)]),
      ...[x0, x1].map((sx) => taruh(lembar(samping), [sx, 0, 0], [0, Math.PI / 2])),
    ]),
    lampu: gabung([
      taruh(new BoxGeometry(l - 0.08, 0.01, 0.018), [x, atas - 0.016, DEPAN_ATAS - 0.03]),
      taruh(new BoxGeometry(l - 0.08, 0.008, 0.014), [x, rak - 0.025, DEPAN_RAK - 0.02]),
    ]),
    kartu: new PlaneGeometry(0.2, 0.058),
  };
}

function susun() {
  const r = acak(31);
  const isi = letakKosong();
  const geser = (besar: number) => (r() - 0.5) * besar;
  for (const nama of namaRoti) {
    // Tempat pertama milik roti yang bisa diambil, di roti.tsx.
    for (let i = 1; i < banyakTempat(nama); i++) {
      const { p, lebar } = tempat(nama, i);
      p[0] += geser(0.014);
      isi[nama].push(letakkan(nama, p, lebar, { hadap: geser(0.36), rebah: 0.42, putar: geser(0.24) }));
    }
  }
  return isi;
}

export function Etalase({ aset, pilihan }: { aset: Aset; pilihan: Pilihan }) {
  const bahan = useBahan();
  const bentuk = useMemo(() => buatBentuk(), []);
  const letak = useMemo(() => susun(), []);
  const khusus = useMemo(() => {
    const kartu = (teks: string) =>
      new MeshStandardMaterial({ map: tulisan([teks], { l: 384, t: 111, ukuran: 0.66, bulat: 14 }), roughness: 0.4 });
    return {
      lampu: new MeshStandardMaterial({ color: "#fff4dc", emissive: new Color("#ffd08a"), emissiveIntensity: 3.4 }),
      ...perProduk((slug) => kartu(NAMA_PRODUK[slug])),
    };
  }, []);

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
      <mesh geometry={bentuk.hijau} material={bahan.hijau} castShadow receiveShadow />
      <mesh geometry={bentuk.putih} material={bahan.putih} castShadow receiveShadow />
      <mesh geometry={bentuk.kayu} material={bahan.kayu} renderOrder={URUTAN.papan} castShadow receiveShadow />
      <mesh geometry={bentuk.kaki} material={bahan.kayuTua} />
      <mesh geometry={bentuk.logam} material={bahan.logam} renderOrder={URUTAN.loyang} castShadow />
      <mesh geometry={bentuk.alas} material={bahan.nota} renderOrder={URUTAN.alas} receiveShadow />
      <mesh geometry={bentuk.lampu} material={khusus.lampu} />
      {slugModel.map((slug) => {
        const { x: tengah, lantai } = LOYANG[slug];
        const p = lantai === "rak" ? ([rak - 0.018, DEPAN_RAK + 0.006] as const) : ([dasar - 0.034, DEPAN + 0.0085] as const);
        return <mesh key={slug} geometry={bentuk.kartu} material={khusus[slug]} position={[tengah, ...p]} />;
      })}
      {[-0.44, 0.44].map((dx) => (
        <pointLight key={dx} position={[x + dx, atas - 0.05, DEPAN_ATAS]} color="#ffcf94" intensity={0.85} distance={1.7} decay={1.6} />
      ))}
      <SusunRoti aset={aset} letak={letak} rinci="kecil" bayangan />
      <mesh geometry={bentuk.kaca} material={bahan.bening} renderOrder={2} />
      {/* Bidang sentuh yang lebih lapang dari rotinya. */}
      {slugModel.map((slug) => {
        const { x: tengah, lantai } = LOYANG[slug];
        const [bawah, tinggi] = lantai === "rak" ? [rak, atas - rak] : [dasar - 0.1, rak - dasar + 0.1];
        return (
          <mesh key={slug} visible={false} position={[tengah, bawah + tinggi / 2, z]} {...sentuhan(slug, pilihan)}>
            <boxGeometry args={[l / 2, tinggi, d]} />
          </mesh>
        );
      })}
    </group>
  );
}
