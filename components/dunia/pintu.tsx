import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BoxGeometry, MathUtils, MeshStandardMaterial, PlaneGeometry, type BufferGeometry, type Group } from "three";
import { toko } from "@/lib/toko";
import { useBahan } from "./bahan";
import { batang, gabung, kotak, kotakGambar, putar, rusuk, taruh } from "./geometri";
import { laju } from "./keadaan";
import { lidahMertua, POT } from "./tanaman";
import { PINTU, RUANG } from "./tata";
import { tulisan } from "./tekstur";

const X0 = PINTU.x - PINTU.l / 2;
const X1 = PINTU.x + PINTU.l / 2;
const MUKA = RUANG.depan + 0.12;
const LUAR = { kiri: -4.6, kanan: 4.9, tinggi: 5 };
const LIS = 0.98;
const DAUN = { l: PINTU.l / 2 - 0.006, t: PINTU.t - 0.02 };
const JENDELA_DEPAN = [-1.56, 1.86];
const POT_DEPAN: [number, number, number][] = [
  [X0 - 0.3, 0, MUKA + 0.32],
  [X1 + 0.3, 0, MUKA + 0.32],
];
const PAPAN = { l: 1.46, t: 0.34, y: 2.6 };

const balok = (x0: number, x1: number, y0: number, y1: number, tebal = 0.12, z = RUANG.depan + 0.06) =>
  taruh(new BoxGeometry(x1 - x0, y1 - y0, tebal), [(x0 + x1) / 2, (y0 + y1) / 2, z]);

/** Jendela krepyak: dua daun dengan bilah miring. */
function krepyak(x: number): BufferGeometry[] {
  const [l, t, y] = [0.96, 1.16, 1.68];
  const bagian = [
    taruh(kotak(l + 0.12, 0.06, 0.06, 0.012), [x, y + t / 2 + 0.03, MUKA + 0.02]),
    taruh(kotak(l + 0.18, 0.05, 0.1, 0.012), [x, y - t / 2 - 0.025, MUKA + 0.04]),
    ...[-1, 1].map((s) => taruh(kotak(0.06, t, 0.06, 0.012), [x + s * (l / 2 + 0.03), y, MUKA + 0.02])),
  ];
  for (const s of [-1, 1]) {
    const tengah = x + (s * l) / 4;
    for (const dx of [-1, 1]) bagian.push(taruh(kotak(0.05, t - 0.02, 0.035, 0.008), [tengah + dx * (l / 4 - 0.03), y, MUKA + 0.015]));
    for (const dy of [-1, 0, 1]) bagian.push(taruh(kotak(l / 2 - 0.02, 0.05, 0.035, 0.008), [tengah, y + dy * (t / 2 - 0.035), MUKA + 0.015]));
    for (let i = 0; i < 18; i++) {
      bagian.push(taruh(new BoxGeometry(l / 2 - 0.1, 0.05, 0.008), [tengah, y - t / 2 + 0.085 + i * 0.0582, MUKA + 0.012], [-0.62]));
    }
  }
  return bagian;
}

/** Daun pintu kiri dengan engsel di x = 0. Daun kanan adalah cerminnya. */
function daunPintu() {
  const { l, t } = DAUN;
  return {
    kayu: gabung([
      ...[0.045, l - 0.045].map((x) => taruh(kotak(0.09, t, 0.045, 0.008), [x, t / 2, 0])),
      taruh(kotak(l - 0.02, 0.1, 0.045, 0.008), [l / 2, t - 0.05, 0]),
      taruh(kotak(l - 0.02, 0.1, 0.045, 0.008), [l / 2, 0.92, 0]),
      taruh(kotak(l - 0.02, 0.18, 0.045, 0.008), [l / 2, 0.09, 0]),
      taruh(kotak(l - 0.14, 0.72, 0.02, 0.004), [l / 2, 0.52, 0]),
      taruh(kotak(l - 0.28, 0.52, 0.036, 0.012), [l / 2, 0.525, 0]),
      taruh(kotak(0.03, 1.24, 0.032, 0.006), [l / 2, 1.56, 0]),
      ...[1.37, 1.77].map((y) => taruh(kotak(l - 0.14, 0.03, 0.032, 0.006), [l / 2, y, 0])),
    ]),
    gagang: gabung(
      [-1, 1].flatMap((s) => [
        taruh(batang(0.011, 0.3, 12), [l - 0.047, 1.14, s * 0.056]),
        ...[1.02, 1.26].map((y) => rusuk([l - 0.047, y, 0], [l - 0.047, y, s * 0.056], 0.008)),
      ]),
    ),
    kaca: taruh(new BoxGeometry(l - 0.16, 1.22, 0.006), [l / 2, 1.57, 0]),
  };
}

function buatBentuk() {
  const kusen = 0.1;
  return {
    plester: gabung([
      balok(LUAR.kiri, X0 - kusen, LIS, LUAR.tinggi),
      balok(X1 + kusen, LUAR.kanan, LIS, LUAR.tinggi),
      balok(X0 - kusen, X1 + kusen, PINTU.t + kusen, LUAR.tinggi),
    ]),
    keramik: gabung([balok(LUAR.kiri, X0 - kusen, 0, LIS), balok(X1 + kusen, LUAR.kanan, 0, LIS)]),
    cat: gabung([
      balok(X0 - kusen, X0, 0, PINTU.t + kusen, 0.2),
      balok(X1, X1 + kusen, 0, PINTU.t + kusen, 0.2),
      balok(X0, X1, PINTU.t, PINTU.t + kusen, 0.2),
      taruh(kotak(X0 - kusen - LUAR.kiri, 0.06, 0.04, 0.012), [(LUAR.kiri + X0 - kusen) / 2, LIS, MUKA]),
      taruh(kotak(LUAR.kanan - X1 - kusen, 0.06, 0.04, 0.012), [(LUAR.kanan + X1 + kusen) / 2, LIS, MUKA]),
      ...JENDELA_DEPAN.flatMap(krepyak),
    ]),
    gelap: gabung(JENDELA_DEPAN.map((x) => taruh(new PlaneGeometry(0.98, 1.18), [x, 1.68, MUKA + 0.003]))),
    teras: gabung([
      taruh(new PlaneGeometry(LUAR.kanan - LUAR.kiri, 7), [(LUAR.kanan + LUAR.kiri) / 2, -0.002, RUANG.depan + 3.5], [-Math.PI / 2]),
      taruh(kotak(PINTU.l + 0.3, 0.05, 0.34, 0.012), [PINTU.x, 0, MUKA + 0.04]),
    ]),
    papan: taruh(kotakGambar(PAPAN.l, PAPAN.t, 0.035, 0.015), [PINTU.x, PAPAN.y, MUKA + 0.03]),
    mukaPapan: taruh(new PlaneGeometry(PAPAN.l - 0.03, PAPAN.t - 0.03), [PINTU.x, PAPAN.y, MUKA + 0.0485]),
    pot: gabung(POT_DEPAN.map((p) => taruh(putar(POT, 30), p))),
    daun: lidahMertua(POT_DEPAN.map(([x, , z]) => [x, 0.24, z])),
    ...daunPintu(),
    buka: taruh(kotakGambar(0.3, 0.14, 0.012, 0.006), [0, 0, 0]),
    mukaBuka: new PlaneGeometry(0.29, 0.13).translate(0, 0, 0.0068),
    tali: gabung([rusuk([-0.1, 0.07, 0], [0, 0.17, 0], 0.0022, 6), rusuk([0.1, 0.07, 0], [0, 0.17, 0], 0.0022, 6)]),
  };
}

/** Muka toko dan pintunya. Daun pintu terbuka ke dalam mengikuti `laju.pintu`. */
export function Pintu() {
  const bahan = useBahan();
  const bentuk = useMemo(() => buatBentuk(), []);
  const kiri = useRef<Group>(null);
  const kanan = useRef<Group>(null);
  const akar = useRef<Group>(null);
  const buka = useRef(0);
  const khusus = useMemo(
    () => ({
      papan: new MeshStandardMaterial({
        map: tulisan([toko.nama], { l: 1024, t: 232, ukuran: 0.6, latar: "#f4f6ef", huruf: "#0f4637", garis: "#17604b" }),
        roughness: 0.75,
      }),
      buka: new MeshStandardMaterial({
        map: tulisan(["Buka"], { l: 384, t: 172, ukuran: 0.62, latar: "#f8c6cf", huruf: "#96263f", garis: "#96263f", bulat: 20 }),
        roughness: 0.35,
      }),
      daun: new MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }),
    }),
    [],
  );

  useEffect(
    () => () => {
      Object.values(bentuk).forEach((g) => g.dispose());
      khusus.papan.map?.dispose();
      khusus.buka.map?.dispose();
      Object.values(khusus).forEach((b) => b.dispose());
    },
    [bentuk, khusus],
  );

  useFrame(({ camera }, delta) => {
    buka.current = MathUtils.damp(buka.current, laju.pintu, 2.7, Math.min(delta, 0.05));
    if (kiri.current) kiri.current.rotation.y = buka.current * 1.52;
    if (kanan.current) kanan.current.rotation.y = -buka.current * 1.46;
    // Muka toko tidak perlu digambar lagi setelah pembeli jauh di dalam.
    if (akar.current) akar.current.visible = camera.position.z > -1.5;
  });

  const daun = (
    <>
      <mesh geometry={bentuk.kayu} material={bahan.cat} castShadow receiveShadow />
      <mesh geometry={bentuk.gagang} material={bahan.kuningan} />
      <mesh geometry={bentuk.kaca} material={bahan.bening} renderOrder={2} />
    </>
  );

  return (
    <group ref={akar}>
      <mesh geometry={bentuk.plester} material={bahan.plester} />
      <mesh geometry={bentuk.keramik} material={bahan.keramik} />
      <mesh geometry={bentuk.cat} material={bahan.cat} />
      <mesh geometry={bentuk.gelap} material={bahan.gelap} />
      <mesh geometry={bentuk.teras} material={bahan.semen} />
      <mesh geometry={bentuk.papan} material={bahan.hijau} />
      <mesh geometry={bentuk.mukaPapan} material={khusus.papan} />
      <mesh geometry={bentuk.pot} material={bahan.merahMuda} />
      <mesh geometry={bentuk.daun} material={khusus.daun} />
      <group ref={kiri} position={[X0 + 0.003, 0.01, RUANG.depan + 0.06]}>
        {daun}
      </group>
      <group ref={kanan} position={[X1 - 0.003, 0.01, RUANG.depan + 0.06]}>
        <group scale-x={-1}>{daun}</group>
        <group position={[-DAUN.l / 2, 1.56, 0.032]}>
          <mesh geometry={bentuk.buka} material={bahan.merahMuda} />
          <mesh geometry={bentuk.mukaBuka} material={khusus.buka} />
          <mesh geometry={bentuk.tali} material={bahan.kertas} />
        </group>
      </group>
    </group>
  );
}
