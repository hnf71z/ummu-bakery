import { useEffect, useMemo, useRef } from "react";
import {
  CatmullRomCurve3,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
  type Group,
} from "three";
import { useBahan } from "./bahan";
import { batang, gabung, kotak, putar, taruh } from "./geometri";
import { lidahMertua, POT } from "./tanaman";
import { RUANG } from "./tata";

/** Bangku panjang di bawah roster, berisi barang dapur. */
const BANGKU = { x: RUANG.kanan - 0.24, y: 0.46, z: -0.5, l: 0.36, p: 3.3 };
const ATAS = BANGKU.y + 0.02;
const TEKO = 0.75;
const KALENG = 0.15;
const LOYANG = -0.75;
const KARUNG_BANGKU = -1.7;
const POT_DALAM: [number, number, number][] = [
  [RUANG.kanan - 0.26, 0, 3.7],
  [RUANG.kanan - 0.24, 0, -3.3],
];
const JAM = { y: 2.02, z: 0.55 };

/** Karung tepung: benda putar yang menggembung di bawah dan diikat di atas. */
const karung = (p: [number, number, number], s: number) =>
  taruh(
    putar(
      [
        [0, 0],
        [0.17, 0],
        [0.205, 0.05],
        [0.21, 0.2],
        [0.185, 0.34],
        [0.12, 0.42],
        [0.055, 0.45],
        [0.075, 0.5],
        [0.03, 0.52],
        [0, 0.51],
      ],
      26,
    ).scale(0.86 * s, s, 1.1 * s),
    p,
  );

function buatBentuk() {
  const { x, y, z, l, p } = BANGKU;
  const cerat = new CatmullRomCurve3([
    new Vector3(-0.07, 0.07, 0),
    new Vector3(-0.13, 0.1, 0),
    new Vector3(-0.155, 0.16, 0),
    new Vector3(-0.19, 0.19, 0),
  ]);
  const pegangan = new CatmullRomCurve3([
    new Vector3(0.08, 0.17, 0),
    new Vector3(0.15, 0.175, 0),
    new Vector3(0.165, 0.11, 0),
    new Vector3(0.09, 0.055, 0),
  ]);
  const diTeko = <G extends BufferGeometry>(g: G) => taruh(g, [x, ATAS, TEKO], [0, 2.2, 0]);

  return {
    kayu: gabung([
      taruh(kotak(l, 0.04, p, 0.012), [x, y, z]),
      taruh(kotak(0.03, 0.05, p - 0.3, 0.01), [x, 0.16, z]),
      ...[-1, 1].flatMap((s) =>
        [-0.13, 0.13].map((dx) => taruh(kotak(0.05, y, 0.05, 0.01), [x + dx, y / 2, z + s * (p / 2 - 0.12)])),
      ),
    ]),
    putih: gabung([
      // Kaleng kerupuk: kotak dengan bingkai jendela bundar.
      taruh(kotak(0.27, 0.34, 0.27, 0.02), [x, ATAS + 0.17, KALENG]),
      taruh(putar([[0.19, 0], [0.19, 0.02], [0.17, 0.028], [0, 0.028]], 48), [RUANG.kanan - 0.001, JAM.y, JAM.z], [0, 0, Math.PI / 2]),
    ]),
    hijau: gabung([
      diTeko(putar([[0, 0], [0.098, 0], [0.112, 0.02], [0.112, 0.07], [0.088, 0.16], [0.07, 0.195], [0.074, 0.2]], 32)),
      diTeko(putar([[0.076, 0.2], [0.06, 0.215], [0.018, 0.232], [0.012, 0.245], [0.02, 0.262], [0, 0.27]], 24)),
      diTeko(new TubeGeometry(cerat, 14, 0.018, 8)),
      diTeko(new TubeGeometry(pegangan, 16, 0.0095, 8)),
      taruh(kotak(0.2, 0.035, 0.2, 0.015), [x, ATAS + 0.352, KALENG]),
      taruh(new TorusGeometry(0.19, 0.014, 10, 48), [RUANG.kanan - 0.02, JAM.y, JAM.z], [0, Math.PI / 2, 0]),
    ]),
    logam: gabung([
      ...Array.from({ length: 6 }, (_, i) =>
        taruh(kotak(0.3, 0.02, 0.44, 0.008), [
          x + Math.sin(i * 2.1) * 0.008,
          ATAS + 0.012 + i * 0.026,
          LOYANG + Math.cos(i * 1.7) * 0.012,
        ]),
      ),
      taruh(new TorusGeometry(0.088, 0.01, 8, 28), [x - 0.138, ATAS + 0.18, KALENG], [0, Math.PI / 2, 0]),
    ]),
    gelap: gabung([
      taruh(new SphereGeometry(0.084, 20, 14).scale(0.1, 1, 1), [x - 0.135, ATAS + 0.18, KALENG]),
      ...Array.from({ length: 12 }, (_, i) => {
        const s = (i / 12) * Math.PI * 2;
        const panjang = i % 3 === 0 ? 0.03 : 0.016;
        return taruh(
          kotak(0.003, panjang, 0.007, 0.001),
          [RUANG.kanan - 0.0305, JAM.y + Math.cos(s) * 0.148, JAM.z - Math.sin(s) * 0.148],
          [-s, 0, 0],
        );
      }),
    ]),
    karung: gabung([
      karung([x, ATAS, KARUNG_BANGKU], 1),
      karung([RUANG.kanan - 0.3, 0, 2.2], 1.35),
      karung([RUANG.kanan - 0.27, 0, 2.78], 1.2),
      karung([RUANG.kanan - 0.62, 0, 2.55], 1.1),
    ]),
    pot: gabung(POT_DALAM.map((titik) => taruh(putar(POT, 30), titik))),
    daun: lidahMertua(POT_DALAM.map(([px, , pz]) => [px, 0.24, pz])),
    jarumJam: gabung([kotak(0.004, 0.095, 0.011, 0.002)]).translate(0, 0.04, 0),
    jarumMenit: gabung([kotak(0.004, 0.145, 0.007, 0.002)]).translate(0, 0.062, 0),
    poros: batang(0.009, 0.01, 12).rotateZ(Math.PI / 2),
  };
}

export function Perabot() {
  const bahan = useBahan();
  const bentuk = useMemo(() => buatBentuk(), []);
  const jam = useRef<Group>(null);
  const menit = useRef<Group>(null);
  const khusus = useMemo(
    () => ({
      karung: new MeshStandardMaterial({ color: "#e9dfc6", roughness: 0.95 }),
      daun: new MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }),
    }),
    [],
  );

  useEffect(
    () => () => {
      Object.values(bentuk).forEach((g) => g.dispose());
      Object.values(khusus).forEach((b) => b.dispose());
    },
    [bentuk, khusus],
  );

  // Jam dinding menunjukkan waktu di perangkat pembeli.
  useEffect(() => {
    const atur = () => {
      const kini = new Date();
      const m = kini.getMinutes() + kini.getSeconds() / 60;
      if (jam.current) jam.current.rotation.x = -((kini.getHours() % 12) + m / 60) * (Math.PI / 6);
      if (menit.current) menit.current.rotation.x = -m * (Math.PI / 30);
    };
    atur();
    const id = setInterval(atur, 20_000);
    return () => clearInterval(id);
  }, []);

  return (
    <group>
      <mesh geometry={bentuk.kayu} material={bahan.kayu} castShadow receiveShadow />
      <mesh geometry={bentuk.putih} material={bahan.putih} castShadow receiveShadow />
      <mesh geometry={bentuk.hijau} material={bahan.hijau} castShadow receiveShadow />
      <mesh geometry={bentuk.logam} material={bahan.logam} castShadow />
      <mesh geometry={bentuk.gelap} material={bahan.gelap} />
      <mesh geometry={bentuk.karung} material={khusus.karung} castShadow receiveShadow />
      <mesh geometry={bentuk.pot} material={bahan.merahMuda} castShadow receiveShadow />
      <mesh geometry={bentuk.daun} material={khusus.daun} castShadow receiveShadow />
      <group position={[RUANG.kanan - 0.034, JAM.y, JAM.z]}>
        <group ref={jam}>
          <mesh geometry={bentuk.jarumJam} material={bahan.gelap} />
        </group>
        <group ref={menit} position-x={-0.005}>
          <mesh geometry={bentuk.jarumMenit} material={bahan.gelap} />
        </group>
        <mesh geometry={bentuk.poros} material={bahan.kuningan} />
      </group>
    </group>
  );
}
