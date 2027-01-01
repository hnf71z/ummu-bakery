import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { Euler, MathUtils, Quaternion, Vector3, type Group, type InstancedMesh } from "three";
import { antreRinci, muatRinci, rinci, type Aset } from "./aset";
import { useBahan } from "./bahan";
import { namaRoti, slugRoti, type NamaRoti } from "./berkas";
import { tempat } from "./etalase";
import { laju, useAdegan } from "./keadaan";
import { layarTegak } from "./bingkai";
import { sedangDiisi } from "./perjalanan";
import { letakkan } from "./susun-roti";
import { URUTAN, type Stasiun } from "./tata";

/** Letak roti saat dipajang di depan kamera: posisi, putaran (radian, urutan YXZ), dan lebar dalam meter. */
type Pajang = { p: [number, number, number]; r: [number, number, number]; s: number };

const PAJANG: Record<NamaRoti, { mendatar: Pajang; tegak: Pajang }> = {
  croissant: {
    mendatar: { p: [-0.33, 1.17, -3.9], r: [0.16, 0.22, 0.5], s: 0.46 },
    tegak: { p: [-0.72, 1.2, -4.0], r: [0.16, 0.05, 0.48], s: 0.4 },
  },
  "brownies-bola": {
    mendatar: { p: [-0.33, 1.17, -3.9], r: [0.24, 0.26, 0.03], s: 0.46 },
    tegak: { p: [-0.72, 1.2, -4.0], r: [0.24, 0.1, 0.03], s: 0.4 },
  },
  "bun-keju-stroberi": {
    mendatar: { p: [-0.33, 1.15, -3.9], r: [-0.62, 0.2, 0], s: 0.48 },
    tegak: { p: [-0.72, 1.17, -4.0], r: [-0.62, 0.05, 0], s: 0.42 },
  },
  "cookie-cokelat": {
    mendatar: { p: [-0.33, 1.15, -3.9], r: [-0.5, 0.2, 0], s: 0.46 },
    tegak: { p: [-0.72, 1.17, -4.0], r: [-0.5, 0.05, 0], s: 0.4 },
  },
};

type DiPanggung = {
  akar: Group;
  /** 0 di etalase, 1 terpajang di depan kamera. */
  tampil: () => number;
  /** Pindah seketika ke etalase. Dipanggil saat roti ini digantikan oleh yang melompat ke keranjang. */
  pulang: () => void;
};

/** Roti yang bisa didekati, supaya keranjang tahu dari mana roti pertamanya melompat. */
export const pajangan = new Map<NamaRoti, DiPanggung>();

const p = new Vector3();
const q = new Quaternion();
const e = new Euler(0, 0, 0, "YXZ");

/** Dari tempat ini rotinya belum bisa didekati, jadi model rincinya belum perlu diunduh. */
const JAUH: Stasiun[] = ["pintu", "meja", "selesai"];

/** Model rinci sebuah roti. Selama belum terunduh, atau kalau unduhannya gagal, rotinya memakai model ringan. */
function useRinci(nama: NamaRoti) {
  const perlu = useAdegan((s) => s.status === "siap" && !JAUH.includes(s.stasiun));
  const didatangi = useAdegan((s) => s.stasiun === slugRoti(nama));
  const [isi, setIsi] = useState(() => rinci.get(nama));
  useEffect(() => {
    if (!perlu || isi) return;
    let batal = false;
    (didatangi ? muatRinci : antreRinci)(nama).then(
      (hasil) => !batal && setIsi(hasil),
      () => {},
    );
    return () => {
      batal = true;
    };
  }, [perlu, didatangi, isi, nama]);
  return isi;
}

type Props = { nama: NamaRoti; aset: Aset; irama: number };

/** Satu roti yang bisa diambil: diam di etalase, terangkat saat ditunjuk, lalu terbang ke depan saat dipilih. */
function RotiPilihan({ nama, aset, irama }: Props) {
  const slug = slugRoti(nama);
  const bahan = useBahan();
  const isi = useRinci(nama);
  const wadah = useRef<Group>(null);
  const dekat = useRef<Group>(null);
  const jauh = useRef<InstancedMesh>(null);

  const rak = useMemo(() => {
    const { p: titik, lebar } = tempat(nama);
    const [pos, putar, skala] = [new Vector3(), new Quaternion(), new Vector3()];
    letakkan(nama, titik, lebar, { rebah: 0.42 }).decompose(pos, putar, skala);
    return { p: pos, q: putar, s: lebar };
  }, [nama]);

  /** `mulai` false sampai frame pertama, supaya roti di alamat yang dibuka langsung sudah berada di depan. */
  const keadaan = useRef({ waktu: irama * 7, putar: 0, angkat: 0, tampil: 0, mulai: false });

  useEffect(() => {
    const akar = wadah.current;
    if (!akar) return;
    const s = keadaan.current;
    pajangan.set(nama, {
      akar,
      tampil: () => s.tampil,
      pulang: () => {
        s.tampil = 0;
      },
    });
    return () => void pajangan.delete(nama);
  }, [nama]);

  useFrame(({ size }, delta) => {
    const g = wadah.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const s = keadaan.current;
    const { stasiun, sorot } = useAdegan.getState();
    const dipilih = stasiun === slug && !sedangDiisi(slug, performance.now());
    if (!s.mulai) {
      s.mulai = true;
      s.tampil = dipilih ? 1 : 0;
    }

    s.waktu += dt;
    s.tampil = MathUtils.damp(s.tampil, dipilih ? 1 : 0, dipilih ? 3.6 : 5, dt);
    s.angkat = MathUtils.damp(s.angkat, sorot === slug && !dipilih ? 1 : 0, 9, dt);
    if (!dipilih && s.tampil < 0.05) laju.putar[slug] = 0;
    s.putar = MathUtils.damp(s.putar, laju.putar[slug], 8, dt);

    // Selama masih di etalase, model ringannya tidak bisa dibedakan dari model rinci.
    const didekati = isi !== undefined && s.tampil > 0.02;
    if (dekat.current) dekat.current.visible = didekati;
    if (jauh.current) jauh.current.visible = !didekati;

    const pajang = PAJANG[nama][layarTegak(size.width, size.height) ? "tegak" : "mendatar"];
    const t = MathUtils.smootherstep(s.tampil, 0, 1);

    // Terbang lewat atas supaya tidak menabrak kaca etalase.
    p.set(...pajang.p);
    p.y += Math.sin(s.waktu * 0.9 + irama) * 0.012;
    g.position.lerpVectors(rak.p, p, t);
    g.position.y += Math.sin(t * Math.PI) * 0.16 + s.angkat * 0.045 * (1 - t);

    e.set(
      pajang.r[0] + Math.sin(s.waktu * 0.7) * 0.03,
      pajang.r[1] + Math.sin(s.waktu * 0.46 + irama) * 0.16 + s.putar,
      pajang.r[2],
      "YXZ",
    );
    q.setFromEuler(e);
    g.quaternion.slerpQuaternions(rak.q, q, t);
    g.scale.setScalar(MathUtils.lerp(rak.s * (1 + s.angkat * 0.1), pajang.s, t));
  });

  return (
    <group ref={wadah}>
      <instancedMesh
        ref={jauh}
        args={[aset.kecil[nama].kecil, bahan[nama], 1]}
        renderOrder={URUTAN.roti}
        castShadow
        receiveShadow
      />
      <group ref={dekat} visible={false}>
        {isi?.map((b, i) => (
          <instancedMesh
            key={i}
            args={[b.geometri, bahan[b.bahan], 1]}
            renderOrder={URUTAN.roti}
            castShadow
            receiveShadow
          />
        ))}
      </group>
    </group>
  );
}

export function RotiPilihanSemua({ aset }: { aset: Aset }) {
  return namaRoti.map((nama, i) => <RotiPilihan key={nama} nama={nama} aset={aset} irama={i * 1.7} />);
}
