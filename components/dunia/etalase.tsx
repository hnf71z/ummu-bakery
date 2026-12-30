import { useEffect, useMemo } from "react";
import { BoxGeometry, Color, MeshStandardMaterial, PlaneGeometry, Shape } from "three";
import type { Aset } from "./aset";
import { useBahan } from "./bahan";
import { gabung, kotak, lembar, rusuk, taruh } from "./geometri";
import { letakkan, letakKosong, sentuhan, SusunRoti, type Pilihan } from "./susun-roti";
import { ETALASE, URUTAN } from "./tata";
import { acak, tulisan } from "./tekstur";

const { x, z, l, d, dasar, rak, atas } = ETALASE;
const DEPAN = z + d / 2;
const BELAKANG = z - d / 2;
/** Kaca depan tegak sampai tinggi ini, lalu miring ke belakang. */
const TEKUK = 1.13;
const DEPAN_ATAS = z + 0.12;
const RAK_D = 0.42;
const DEPAN_RAK = BELAKANG + 0.03 + RAK_D;
const LANGKAH = 0.225;

/** Tempat tiga roti yang bisa diambil. Letaknya di baris depan, di tengah etalase. */
export const TEMPAT = {
  croissant: { p: [x, rak + 0.015, DEPAN_RAK - 0.11], lebar: 0.2 },
  "brownies-bola": { p: [x, dasar + 0.021, DEPAN - 0.17], lebar: 0.2 },
  "brownies-panjang": { p: [x + LANGKAH, dasar + 0.021, DEPAN - 0.17], lebar: 0.198 },
} satisfies Record<string, { p: [number, number, number]; lebar: number }>;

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
        taruh(kotak(0.79, 0.012, 0.36, 0.005), [x + s * 0.405, rak + 0.006, DEPAN_RAK - RAK_D / 2 + 0.01]),
        taruh(kotak(0.79, 0.012, 0.6, 0.005), [x + s * 0.405, dasar + 0.012, z + 0.01]),
      ]),
    ]),
    alas: gabung(
      [-1, 1].flatMap((s) => [
        taruh(new BoxGeometry(0.75, 0.003, 0.32), [x + s * 0.405, rak + 0.0135, DEPAN_RAK - RAK_D / 2 + 0.01]),
        taruh(new BoxGeometry(0.75, 0.003, 0.56), [x + s * 0.405, dasar + 0.0195, z + 0.01]),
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
  const acakan = () => ({ hadap: (r() - 0.5) * 0.36, rebah: 0.42, putar: (r() - 0.5) * 0.24 });
  for (let k = -3; k <= 3; k++) {
    const gx = x + k * LANGKAH;
    const goyang = () => (r() - 0.5) * 0.014;
    if (k !== 0) isi.croissant.push(letakkan("croissant", [gx + goyang(), rak + 0.015, DEPAN_RAK - 0.11], 0.198, acakan()));
    isi.croissant.push(letakkan("croissant", [gx + goyang(), rak + 0.015, DEPAN_RAK - 0.29], 0.2, acakan()));
    for (let b = 0; b < 3; b++) {
      const jenis = k <= 0 ? "brownies-bola" : "brownies-panjang";
      if (b === 0 && (k === 0 || k === 1)) continue;
      isi[jenis].push(letakkan(jenis, [gx + goyang(), dasar + 0.021, DEPAN - 0.17 - b * 0.17], 0.198, acakan()));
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
      croissant: kartu("Croissant"),
      brownies: kartu("Brownies"),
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
      <mesh geometry={bentuk.kartu} material={khusus.croissant} position={[x, rak - 0.018, DEPAN_RAK + 0.006]} />
      <mesh geometry={bentuk.kartu} material={khusus.brownies} position={[x, dasar - 0.034, DEPAN + 0.0085]} />
      {[-0.44, 0.44].map((dx) => (
        <pointLight key={dx} position={[x + dx, atas - 0.05, DEPAN_ATAS]} color="#ffcf94" intensity={0.85} distance={1.7} decay={1.6} />
      ))}
      <SusunRoti aset={aset} letak={letak} rinci="kecil" bayangan />
      <mesh geometry={bentuk.kaca} material={bahan.bening} renderOrder={2} />
      {/* Bidang sentuh yang lebih lapang dari rotinya. */}
      <mesh visible={false} position={[x, (rak + atas) / 2, z]} {...sentuhan("croissant", pilihan)}>
        <boxGeometry args={[l, atas - rak, d]} />
      </mesh>
      <mesh visible={false} position={[x, (rak + dasar) / 2 - 0.05, z]} {...sentuhan("brownies", pilihan)}>
        <boxGeometry args={[l, rak - dasar + 0.1, d]} />
      </mesh>
    </group>
  );
}
