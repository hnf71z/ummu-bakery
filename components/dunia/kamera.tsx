import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { CatmullRomCurve3, MathUtils, Vector3, type PerspectiveCamera } from "three";
import { bingkai, layarTegak } from "./bingkai";
import { laju, useAdegan } from "./keadaan";
import { langkahKaki } from "./suara";
import { poseMendatar, poseTegak, type Pose, type Stasiun } from "./tata";

/** Detik dari pintu sampai ke depan kasir. Lebih singkat kalau pembeli memilih langsung ke tempat lain. */
const LAMA_JALAN = 6;
const LAMA_LANGSUNG = 2.8;

/** Pegas teredam kritis: berangkat dan berhenti dengan halus, dan boleh berganti tujuan di tengah jalan. */
function pegas(nilai: Vector3, cepat: Vector3, tujuan: Vector3, waktu: number, dt: number) {
  const w = 2 / waktu;
  const redam = Math.exp(-w * dt);
  for (const s of ["x", "y", "z"] as const) {
    const beda = nilai[s] - tujuan[s];
    const dorong = (cepat[s] + w * beda) * dt;
    cepat[s] = (cepat[s] - w * dorong) * redam;
    nilai[s] = tujuan[s] + (beda + dorong) * redam;
  }
}

/** Kemajuan jalan kaki: berangkat pelan (a), melaju tetap, lalu melambat di depan kasir (b). */
function ayunJalan(u: number, a = 0.2, b = 0.34) {
  const v = 1 / (1 - a / 2 - b / 2);
  if (u < a) return (v * u * u) / (2 * a);
  if (u < 1 - b) return v * (u - a / 2);
  return 1 - (v * (1 - u) * (1 - u)) / (2 * b);
}

const jalur = (a: Pose, b: Pose) => ({
  mata: new CatmullRomCurve3([a.mata, new Vector3(0.2, 1.5, 4.4), new Vector3(0.42, 1.5, 0.6), b.mata]),
  lihat: new CatmullRomCurve3([a.lihat, new Vector3(-0.1, 1.36, 0.4), new Vector3(-0.3, 1.2, -3.2), b.lihat]),
});

const kanan = new Vector3();
const mata = new Vector3();
const lihat = new Vector3();

export function Kamera() {
  const tegak = useThree((s) => layarTegak(s.size.width, s.size.height));
  const pose = tegak ? poseTegak : poseMendatar;
  const jalan = useMemo(
    () => new Map((Object.keys(pose) as Stasiun[]).map((s) => [s, jalur(pose.pintu, pose[s])])),
    [pose],
  );

  const k = useRef({
    mata: null as Vector3 | null,
    lihat: new Vector3(),
    fov: 0,
    lajuMata: new Vector3(),
    lajuLihat: new Vector3(),
    dari: "pintu" as Stasiun,
    /** Detik sejak mulai berjalan dari pintu, atau -1 kalau tidak sedang berjalan. */
    jalan: -1,
    lama: LAMA_JALAN,
    langkah: 0,
    geserX: 0,
    geserY: 0,
    /** Geseran lensa yang sedang dipakai. */
    lensaX: 0,
    lensaY: 0,
    /** Isi matriks proyeksi terakhir, supaya hanya dihitung ulang saat berubah. */
    proyeksi: "",
  });

  useFrame(({ camera, size }, delta) => {
    const dt = Math.min(delta, 0.05);
    const s = k.current;
    const { stasiun, sampai } = useAdegan.getState();
    const tuju = pose[stasiun];
    const pas = bingkai(stasiun, size.width, size.height);
    const fov = 2 * MathUtils.RAD2DEG * Math.atan(Math.tan((tuju.fov * MathUtils.DEG2RAD) / 2) / pas.kecil);

    if (!s.mata) {
      s.mata = tuju.mata.clone();
      s.lihat.copy(tuju.lihat);
      s.fov = fov;
      s.lensaX = pas.x;
      s.lensaY = pas.y;
      s.dari = stasiun;
    }
    if (stasiun !== s.dari) {
      s.jalan = s.dari === "pintu" ? 0 : -1;
      s.lama = stasiun === "kasir" ? LAMA_JALAN : LAMA_LANGSUNG;
      s.dari = stasiun;
    }

    let ayun = 0;
    if (s.jalan >= 0) {
      const rute = jalan.get(stasiun)!;
      s.jalan += dt;
      const u = MathUtils.clamp(s.jalan / s.lama, 0, 1);
      const maju = ayunJalan(u);
      const lalu = mata.copy(s.mata);
      rute.mata.getPointAt(maju, s.mata);
      rute.lihat.getPoint(maju, s.lihat);
      s.fov = MathUtils.lerp(pose.pintu.fov, fov, maju);
      s.lensaX = pas.x * maju;
      s.lensaY = pas.y * maju;
      if (dt > 0) s.lajuMata.subVectors(s.mata, lalu).divideScalar(dt);

      const cepat = Math.min(1, s.lajuMata.length() / 1.6);
      const sebelum = Math.floor(s.langkah);
      s.langkah += dt * 1.9 * cepat;
      if (Math.floor(s.langkah) > sebelum) langkahKaki();
      ayun = Math.sin(s.langkah * Math.PI * 2) * 0.014 * cepat;
      if (u >= 1) {
        s.jalan = -1;
        s.lajuMata.set(0, 0, 0);
        s.lajuLihat.set(0, 0, 0);
      }
    } else {
      pegas(s.mata, s.lajuMata, tuju.mata, 0.62, dt);
      pegas(s.lihat, s.lajuLihat, tuju.lihat, 0.52, dt);
      s.fov = MathUtils.damp(s.fov, fov, 4, dt);
      s.lensaX = MathUtils.damp(s.lensaX, pas.x, 4, dt);
      s.lensaY = MathUtils.damp(s.lensaY, pas.y, 4, dt);
    }

    const tiba = s.jalan < 0 && s.mata.distanceTo(tuju.mata) < 0.06;
    if (tiba !== sampai) useAdegan.setState({ sampai: tiba });

    const { x, y, aktif } = laju.pointer;
    s.geserX = MathUtils.damp(s.geserX, aktif ? x : 0, 2.6, dt);
    s.geserY = MathUtils.damp(s.geserY, aktif ? y : 0, 2.6, dt);
    mata.copy(s.mata);
    lihat.copy(s.lihat);
    kanan.subVectors(lihat, mata).cross(camera.up).normalize();
    mata.addScaledVector(kanan, s.geserX * 0.1);
    mata.y += s.geserY * 0.05 + ayun;
    lihat.y += ayun * 0.4;

    camera.position.copy(mata);
    camera.lookAt(lihat);
    const lensa = camera as PerspectiveCamera;
    const lebar = (size.width / size.height) * 2;
    const proyeksi = [s.fov, s.lensaX, s.lensaY, lebar].map((n) => n.toFixed(4)).join();
    if (proyeksi !== s.proyeksi) {
      s.proyeksi = proyeksi;
      lensa.fov = s.fov;
      lensa.setViewOffset(lebar, 2, -s.lensaX, -s.lensaY, lebar, 2);
    }
    camera.updateMatrixWorld();
  });
  return null;
}
