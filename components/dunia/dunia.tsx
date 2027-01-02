"use client";

import { useThree } from "@react-three/fiber";
import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Object3D, type Group, type Points } from "three";
import { muatAset, type Aset } from "./aset";
import { PenyediaBahan } from "./bahan";
import { namaRoti, slugRoti } from "./berkas";
import "./cahaya";
import { Debu } from "./debu";
import { Efek, PENGATURAN, type Mutu } from "./efek";
import { Etalase } from "./etalase";
import { Kamera } from "./kamera";
import { Kanvas } from "./kanvas";
import { Kasir } from "./kasir";
import { useAdegan } from "./keadaan";
import { Keranjang } from "./keranjang";
import { Ketajaman } from "./ketajaman";
import { Matahari } from "./matahari";
import { Meja } from "./meja";
import { Pantulan } from "./pantulan";
import { Penunjuk } from "./penunjuk";
import { Perabot } from "./perabot";
import { Pintu } from "./pintu";
import { Rak } from "./rak";
import { RotiPilihanSemua } from "./roti";
import { Ruang } from "./ruang";
import type { Pilihan } from "./susun-roti";
import { ETALASE, MEJA, PINTU, POSISI_MATAHARI, PUSAT_ROSTER, SUDUT_MATAHARI } from "./tata";

export type PropsDunia = {
  terlihat: boolean;
  /** slug ke harga, untuk layar mesin kasir. */
  harga: Record<string, number>;
  pilihan: Pilihan;
  onMuat: (bagian: number) => void;
  /** Kartu grafis mencabut kanvas ini, misalnya karena HP kehabisan memori. */
  onHilang: () => void;
};

/**
 * Membangun toko begitu semua berkasnya terunduh. Kegagalannya dilempar, supaya halaman beralih ke foto.
 * startTransition: pekerjaannya dicicil, jadi halaman tetap menanggapi sentuhan di HP yang lambat.
 */
function SetelahMuat({ onMuat, ...isi }: Omit<PropsIsi, "aset"> & Pick<PropsDunia, "onMuat">) {
  const [hasil, setHasil] = useState<{ aset: Aset } | { galat: unknown } | null>(null);
  useEffect(() => {
    let batal = false;
    const { stasiun } = useAdegan.getState();
    muatAset(onMuat, namaRoti.filter((n) => slugRoti(n) === stasiun)).then(
      (aset) => !batal && startTransition(() => setHasil({ aset })),
      (galat) => !batal && setHasil({ galat }),
    );
    return () => {
      batal = true;
    };
  }, [onMuat]);
  if (hasil && "galat" in hasil) throw hasil.galat;
  return hasil && <Isi aset={hasil.aset} {...isi} />;
}

type PropsIsi = { aset: Aset; mutu: Mutu; ketajaman: Ketajaman; onKencang: () => void } & Pick<
  PropsDunia,
  "harga" | "pilihan"
>;

function Isi({ aset, mutu, ketajaman, onKencang, harga, pilihan }: PropsIsi) {
  const matahari = useMemo(() => new Matahari(), []);
  const pantulan = useMemo(() => new Pantulan(), []);
  const lantai = useRef<Group>(null);
  const debu = useRef<Points>(null);
  const sasaran = useMemo(() => {
    const o = new Object3D();
    o.position.copy(PUSAT_ROSTER);
    o.updateMatrixWorld();
    return o;
  }, []);
  const atur = PENGATURAN[mutu];

  useEffect(() => () => pantulan.buang(), [pantulan]);

  return (
    <PenyediaBahan aset={aset}>
      <spotLight
        key={atur.bayangan}
        position={POSISI_MATAHARI}
        target={sasaran}
        angle={SUDUT_MATAHARI}
        penumbra={0}
        decay={0}
        intensity={46}
        color="#ffc182"
        map={matahari.tekstur}
        castShadow
        shadow-mapSize={[atur.bayangan, atur.bayangan]}
        shadow-camera-near={12}
        shadow-camera-far={27}
        shadow-bias={-0.0006}
        shadow-normalBias={0.012}
        shadow-radius={2}
      />
      <hemisphereLight args={["#fff0dc", "#40584a", 0.42]} />
      {/* Cahaya siang yang lebih dingin dari pintu depan, di belakang pembeli. */}
      <directionalLight position={[1.6, 2.6, 6]} color="#eef5ee" intensity={0.9} />
      {/* Lampu di atas meja kasir, menerangi wajah kasir. */}
      <pointLight position={[MEJA.x - 0.35, 2, MEJA.z + 1.05]} color="#ffe6c8" intensity={4.6} distance={4.4} decay={1.8} />
      <pointLight position={[ETALASE.x + 0.4, 2.25, -6.6]} color="#ffd9ab" intensity={5} distance={3.6} decay={1.8} />
      {/* Langit siang di depan toko. Jangkauannya berhenti sebelum masuk ke ruangan. */}
      <pointLight position={[PINTU.x - 1.2, 4.2, 10.5]} color="#fff4e2" intensity={46} distance={8} decay={1.5} />
      {/* Kamera bergerak lebih dulu, supaya benda lain membaca letaknya di frame yang sama. */}
      <Kamera />
      <Pintu />
      <Ruang tegel={aset.tegel} pantulan={pantulan} lantaiRef={lantai} />
      <Rak aset={aset} pilihan={pilihan} />
      <Perabot />
      <Etalase aset={aset} pilihan={pilihan} />
      <Meja aset={aset} harga={harga} />
      <Kasir aset={aset} />
      <RotiPilihanSemua aset={aset} />
      <Keranjang aset={aset} />
      <Debu matahari={matahari} jumlah={atur.debu} debuRef={debu} />
      <Penunjuk />
      <Efek
        matahari={matahari}
        pantulan={pantulan}
        lantaiRef={lantai}
        debuRef={debu}
        mutu={mutu}
        ketajaman={ketajaman}
        onKencang={onKencang}
      />
    </PenyediaBahan>
  );
}

/**
 * Safari tidak pernah melaporkan memori, dan di iPhone ia selalu menyebut 4 inti atau kurang, sebaru apa pun HP-nya.
 * Angka itu diabaikan. Kalau perangkatnya ternyata lambat, PantauLaju yang menurunkan mutunya.
 */
function mutuAwal(sentuh: boolean): Mutu {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const tersamar = sentuh && nav.deviceMemory === undefined;
  if (!tersamar && ((nav.hardwareConcurrency ?? 4) <= 4 || (nav.deviceMemory ?? 8) <= 3)) return 0;
  return sentuh ? 1 : 2;
}

/**
 * Turunkan mutu kalau rata-rata di bawah dua pertiga laju layar selama dua detik, 40 gambar per detik di layar biasa.
 * Mode hemat daya di HP dan laptop membatasi layar ke 30 gambar per detik. Itu bukan tanda perangkat lambat, jadi
 * laju layarnya diukur dulu selagi memuat, waktu belum ada adegan yang digambar.
 */
function PantauLaju({ mutu, ketajaman, onTurun }: { mutu: Mutu; ketajaman: Ketajaman; onTurun: () => void }) {
  const siap = useAdegan((s) => s.status === "siap");
  const dalam = useThree((s) => s.internal);
  /** Jarak antargambar terpendek, dalam milidetik. */
  const jeda = useRef(Infinity);

  useEffect(() => {
    if (siap) return;
    const waktu: number[] = [];
    let id = 0;
    const ukur = (t: number) => {
      const awal = waktu.push(t) > 4 ? waktu.shift() : undefined;
      if (awal !== undefined) jeda.current = Math.min(jeda.current, (t - awal) / 4);
      id = requestAnimationFrame(ukur);
    };
    id = requestAnimationFrame(ukur);
    return () => cancelAnimationFrame(id);
  }, [siap]);

  useEffect(() => {
    if (!siap || ketajaman.mentok(mutu)) return;
    const batas = (2 / 3) * Math.min(60, 1000 / jeda.current);
    let [jumlah, awal, id, lambat] = [0, performance.now(), 0, 0];
    const hitung = () => {
      jumlah++;
      const kini = performance.now();
      const lama = kini - awal;
      if (lama > 1000) {
        // Tab yang baru dibuka lagi memberi jeda panjang, itu bukan tanda perangkat lambat.
        if (dalam.active && lama < 1600) lambat = (jumlah * 1000) / lama < batas ? lambat + 1 : 0;
        if (lambat >= 2) {
          onTurun();
          if (ketajaman.mentok(mutu)) return;
          lambat = 0;
        }
        [jumlah, awal] = [0, kini];
      }
      id = requestAnimationFrame(hitung);
    };
    id = requestAnimationFrame(hitung);
    return () => cancelAnimationFrame(id);
  }, [siap, mutu, ketajaman, onTurun, dalam]);
  return null;
}

function JagaKonteks({ onHilang }: Pick<PropsDunia, "onHilang">) {
  const kanvas = useThree((s) => s.gl.domElement);
  useEffect(() => {
    kanvas.addEventListener("webglcontextlost", onHilang);
    return () => kanvas.removeEventListener("webglcontextlost", onHilang);
  }, [kanvas, onHilang]);
  return null;
}

export default function Dunia({ terlihat, harga, pilihan, onMuat, onHilang }: PropsDunia) {
  const [sentuh] = useState(() => matchMedia("(pointer: coarse)").matches);
  const [mutu, setMutu] = useState<Mutu>(() => mutuAwal(sentuh));
  const [ketajaman] = useState(() => new Ketajaman(mutu, sentuh));
  const turun = useCallback(() => {
    const baru = Math.max(0, mutu - 1) as Mutu;
    ketajaman.turun(baru);
    setMutu(baru);
  }, [mutu, ketajaman]);
  const naik = useCallback(() => setMutu(2), []);

  return (
    <Kanvas
      flat
      shadows="percentage"
      dpr={ketajaman.rentang}
      frameloop={terlihat ? "always" : "never"}
      camera={{ fov: 37, near: 0.08, far: 30, position: [0.15, 1.5, 9.5] }}
      gl={{ antialias: false, alpha: false, stencil: false, depth: false, powerPreference: "high-performance" }}
    >
      <SetelahMuat
        mutu={mutu}
        ketajaman={ketajaman}
        onKencang={naik}
        harga={harga}
        pilihan={pilihan}
        onMuat={onMuat}
      />
      <PantauLaju mutu={mutu} ketajaman={ketajaman} onTurun={turun} />
      <JagaKonteks onHilang={onHilang} />
    </Kanvas>
  );
}
