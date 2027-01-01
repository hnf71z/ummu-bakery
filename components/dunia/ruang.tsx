import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import {
  BoxGeometry,
  Color,
  InstancedMesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  type BufferGeometry,
  type Group,
  type Texture,
} from "three";
import { useBahan } from "./bahan";
import { batang, gabung, kotak, putar, taruh } from "./geometri";
import { balokRoster, matriksRoster } from "./matahari";
import type { Pantulan } from "./pantulan";
import { JENDELA, KARPET, ROSTER, RUANG, TIANG, URUTAN } from "./tata";
import { kebun, tegelPolos } from "./tekstur";

const { kiri, kanan, depan, ujung, tinggi } = RUANG;
const PANJANG = depan - ujung;
const LEBAR = kanan - kiri;
const Z_TENGAH = (depan + ujung) / 2;
const X_TENGAH = (kanan + kiri) / 2;
const Z_ROSTER = (ROSTER.zAwal + ROSTER.zAkhir) / 2;
const P_ROSTER = ROSTER.zAwal - ROSTER.zAkhir;
/** Lebar garis hijau di sekeliling karpet tegel. */
const GARIS = 0.095;
const LIS_KIRI = 1.76;
const LIS_KANAN = 0.92;
const LIS_UJUNG = 1.2;
const LAMPU = [3, 1, -1, -3];
const TINGGI_LAMPU = 2.36;

const balok = (l: number, t: number, d: number, x: number, y: number, z: number) =>
  taruh(new BoxGeometry(l, t, d), [x, y, z]);

/** Balok dinding dari tinggi y0 ke y1 dan dari z0 ke z1, di sisi luar x. */
const dinding = (x: number, y0: number, y1: number, z0: number, z1: number) =>
  balok(0.1, y1 - y0, Math.abs(z1 - z0), x + Math.sign(x) * 0.05, (y0 + y1) / 2, (z0 + z1) / 2);

const KAP: [number, number][] = [
  [0.215, 0],
  [0.2, 0.012],
  [0.095, 0.085],
  [0.055, 0.125],
  [0.045, 0.175],
  [0.012, 0.19],
];

/** Sisi dalam kap lampu: urutan titik dibalik supaya permukaannya menghadap ke dalam. */
const KAP_DALAM = KAP.map(([r, y]): [number, number] => [r * 0.97, y - 0.004]).reverse();

/** Lembar lantai dari x0 ke x1 dan z0 ke z1. */
const datar = (x0: number, x1: number, z0: number, z1: number) =>
  taruh(new PlaneGeometry(x1 - x0, z1 - z0), [(x0 + x1) / 2, 0, (z0 + z1) / 2], [-Math.PI / 2]);

function buatBentuk() {
  const perLampu = <T,>(buat: (z: number) => T) => LAMPU.map(buat);
  const balokLangit: BufferGeometry[] = [];
  for (let z = depan - 0.5; z > ujung; z -= 1.3) {
    balokLangit.push(balok(LEBAR, 0.17, 0.11, X_TENGAH, tinggi - 0.085, z));
  }

  return {
    keramik: gabung([
      dinding(kiri, 0, LIS_KIRI, depan, ujung),
      dinding(kanan, 0, LIS_KANAN, depan, ujung),
      balok(LEBAR, LIS_UJUNG, 0.1, X_TENGAH, LIS_UJUNG / 2, ujung - 0.05),
    ]),
    lis: gabung([
      taruh(kotak(0.03, 0.06, PANJANG, 0.012), [kiri + 0.008, LIS_KIRI + 0.03, Z_TENGAH]),
      taruh(kotak(0.03, 0.06, PANJANG, 0.012), [kanan - 0.008, LIS_KANAN + 0.03, Z_TENGAH]),
      taruh(kotak(LEBAR, 0.06, 0.03, 0.012), [X_TENGAH, LIS_UJUNG + 0.03, ujung + 0.008]),
      ...perLampu((z) => taruh(putar(KAP, 40), [0, TINGGI_LAMPU, z])),
    ]),
    plester: gabung([
      dinding(kiri, LIS_KIRI + 0.06, tinggi, depan, ujung),
      dinding(kanan, LIS_KANAN + 0.06, tinggi, depan, ROSTER.zAwal),
      dinding(kanan, LIS_KANAN + 0.06, tinggi, ROSTER.zAkhir, ujung),
      dinding(kanan, ROSTER.atas, tinggi, ROSTER.zAwal, ROSTER.zAkhir),
      ...TIANG.map(({ awal, akhir }) => dinding(kanan, ROSTER.bawah, ROSTER.atas, awal, akhir)),
      balok(LEBAR, tinggi - LIS_UJUNG - 0.06, 0.1, X_TENGAH, (tinggi + LIS_UJUNG + 0.06) / 2, ujung - 0.05),
    ]),
    semen: gabung([
      balok(LEBAR + 0.2, 0.08, PANJANG, X_TENGAH, tinggi + 0.04, Z_TENGAH),
      taruh(kotak(0.2, 0.05, P_ROSTER + 0.16, 0.012), [kanan + 0.03, ROSTER.bawah - 0.005, Z_ROSTER]),
      taruh(kotak(0.15, 0.06, P_ROSTER + 0.16, 0.012), [kanan + 0.05, ROSTER.atas + 0.02, Z_ROSTER]),
      ...JENDELA.flatMap(({ awal, akhir }) => [awal + 0.03, akhir - 0.03]).map((z) =>
        taruh(kotak(0.15, ROSTER.atas - ROSTER.bawah + 0.08, 0.06, 0.012), [
          kanan + 0.05,
          (ROSTER.atas + ROSTER.bawah) / 2,
          z,
        ]),
      ),
    ]),
    balokLangit: gabung([
      ...balokLangit,
      balok(0.12, 0.1, PANJANG, kiri + 0.06, tinggi - 0.05, Z_TENGAH),
      balok(0.12, 0.1, PANJANG, kanan - 0.06, tinggi - 0.05, Z_TENGAH),
    ]),
    karpet: gabung([datar(KARPET.kiri, KARPET.kanan, KARPET.ujung, depan)]),
    garis: gabung([
      datar(KARPET.kiri - GARIS, KARPET.kiri, KARPET.ujung - GARIS, depan),
      datar(KARPET.kanan, KARPET.kanan + GARIS, KARPET.ujung - GARIS, depan),
      datar(KARPET.kiri, KARPET.kanan, KARPET.ujung - GARIS, KARPET.ujung),
    ]),
    polos: gabung([
      datar(kiri, KARPET.kiri - GARIS, ujung, depan),
      datar(KARPET.kanan + GARIS, kanan, ujung, depan),
      datar(KARPET.kiri - GARIS, KARPET.kanan + GARIS, ujung, KARPET.ujung - GARIS),
    ]),
    kapDalam: gabung(perLampu((z) => taruh(putar(KAP_DALAM, 40), [0, TINGGI_LAMPU, z]))),
    kabel: gabung(
      perLampu((z) => taruh(batang(0.007, tinggi - TINGGI_LAMPU - 0.18, 6), [0, (tinggi + TINGGI_LAMPU + 0.18) / 2, z])),
    ),
    bohlam: gabung(perLampu((z) => taruh(new SphereGeometry(0.05, 18, 14), [0, TINGGI_LAMPU + 0.035, z]))),
    roster: balokRoster(),
    kebun: new PlaneGeometry(12, 5),
  };
}

type Props = {
  tegel: Texture;
  pantulan: Pantulan;
  lantaiRef: RefObject<Group | null>;
};

export function Ruang({ tegel, pantulan, lantaiRef }: Props) {
  const bahan = useBahan();
  const roster = useRef<InstancedMesh>(null);
  const bentuk = useMemo(() => buatBentuk(), []);
  const letak = useMemo(() => matriksRoster(), []);
  const khusus = useMemo(() => {
    const karpet = new MeshStandardMaterial({ map: tegel, roughness: 0.34 });
    const polos = new MeshStandardMaterial({ map: tegelPolos(), roughness: 0.34 });
    const garis = new MeshStandardMaterial({ color: "#17604b", roughness: 0.3 });
    [karpet, polos, garis].forEach((b) => pantulan.pasang(b));
    return {
      karpet,
      polos,
      garis,
      kebun: new MeshBasicMaterial({ map: kebun(), color: new Color("#fff").multiplyScalar(4.5) }),
      bohlam: new MeshStandardMaterial({ color: "#fff3da", emissive: new Color("#ffc67a"), emissiveIntensity: 5 }),
      // Kembaran semen khusus InstancedMesh, dengan alasan yang sama seperti bahan roti di bahan.tsx.
      roster: bahan.semen.clone(),
    };
  }, [tegel, pantulan, bahan]);

  useLayoutEffect(() => {
    const m = roster.current;
    if (!m) return;
    letak.forEach((mat, i) => m.setMatrixAt(i, mat));
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [letak]);

  useEffect(
    () => () => {
      Object.values(bentuk).forEach((g) => g.dispose());
      khusus.kebun.map?.dispose();
      khusus.polos.map?.dispose();
      Object.values(khusus).forEach((b) => b.dispose());
    },
    [bentuk, khusus],
  );

  return (
    <group renderOrder={URUTAN.ruangan}>
      <group ref={lantaiRef} renderOrder={URUTAN.ruangan}>
        <mesh name="karpet" geometry={bentuk.karpet} material={khusus.karpet} receiveShadow />
        <mesh geometry={bentuk.polos} material={khusus.polos} receiveShadow />
        <mesh geometry={bentuk.garis} material={khusus.garis} receiveShadow />
      </group>
      <mesh geometry={bentuk.keramik} material={bahan.keramik} receiveShadow />
      <mesh geometry={bentuk.lis} material={bahan.hijau} receiveShadow />
      <mesh geometry={bentuk.plester} material={bahan.plester} receiveShadow />
      <mesh geometry={bentuk.semen} material={bahan.semen} receiveShadow />
      <mesh geometry={bentuk.balokLangit} material={bahan.kayuTua} />
      <mesh geometry={bentuk.kapDalam} material={bahan.putih} />
      <mesh geometry={bentuk.kabel} material={bahan.besi} />
      <mesh geometry={bentuk.bohlam} material={khusus.bohlam} />
      <instancedMesh ref={roster} args={[bentuk.roster, khusus.roster, letak.length]} />
      <mesh
        geometry={bentuk.kebun}
        material={khusus.kebun}
        position={[kanan + 1.6, 1.9, Z_ROSTER]}
        rotation-y={-Math.PI / 2}
      />
    </group>
  );
}
