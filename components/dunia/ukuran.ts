import type { CSSProperties } from "react";
import { PerspectiveCamera, Vector3 } from "three";
import { punyaModel, type SlugModel } from "@/lib/model";
import type { Batas, Ukuran } from "./cocokkan";
import { HARUS_TAMPAK, PAPAN_NAMA, poseMendatar, poseTegak, TITIK, type Kotak, type Pose, type Stasiun } from "./tata";

/** Setengah tinggi label harga plus tepinya, dalam piksel. Label di rak bawah tidak boleh terpotong tepi layar. */
export const TEPI_LABEL = 34;

/** Tinggi bilah atas dalam piksel, dan bagian layar yang sudah diperhitungkan saat pose dibuat. */
export const KEPALA = { tinggi: 100, bagian: 0.123 };

/** Roti yang dipajang di poseMendatar, termasuk tepinya. Letaknya mengikuti layar, jadi tidak diukur dari ruangan. */
const ROTI: Batas = { kiri: -1.73, kanan: -0.24, bawah: -0.62, atas: 0.45 };

/** Sama, tetapi di poseTegak. Ruangnya lebih sempit, jadi tiap roti diukur sendiri supaya tidak dikecilkan sia-sia. */
const ROTI_TEGAK: Record<SlugModel, Batas> = {
  croissant: { kiri: -0.43, kanan: 0.43, bawah: 0.08, atas: 0.65 },
  brownies: { kiri: -0.43, kanan: 0.43, bawah: 0.06, atas: 0.62 },
  "bun-keju-stroberi": { kiri: -0.43, kanan: 0.43, bawah: -0.08, atas: 0.64 },
  "cookie-cokelat": { kiri: -0.43, kanan: 0.43, bawah: -0.07, atas: 0.64 },
};

const titik = new Vector3();

function kameraDi({ mata, lihat, fov }: Pose) {
  const kamera = new PerspectiveCamera(fov, 1);
  kamera.position.copy(mata);
  kamera.lookAt(lihat);
  kamera.updateMatrixWorld();
  return kamera;
}

function ukur(pose: Pose, kotak: readonly Kotak[]): Batas {
  const kamera = kameraDi(pose);
  const b: Batas = { kiri: Infinity, kanan: -Infinity, bawah: Infinity, atas: -Infinity };
  for (const { x, y, z } of kotak) {
    for (let i = 0; i < 8; i++) {
      titik.set(x[i & 1], y[(i >> 1) & 1], z[i >> 2]).project(kamera);
      b.kiri = Math.min(b.kiri, titik.x);
      b.kanan = Math.max(b.kanan, titik.x);
      b.bawah = Math.min(b.bawah, titik.y);
      b.atas = Math.max(b.atas, titik.y);
    }
  }
  return b;
}

/** Papan nama, dengan tepi 3 cm. */
function kotakPapan(tegak: boolean): Kotak {
  const { x, skala } = PAPAN_NAMA[tegak ? "tegak" : "mendatar"];
  const [l, t] = [(PAPAN_NAMA.l * skala) / 2 + 0.03, (PAPAN_NAMA.t * skala) / 2 + 0.03];
  return {
    x: [x - l, x + l],
    y: [PAPAN_NAMA.y - t, PAPAN_NAMA.y + t],
    z: [PAPAN_NAMA.z, PAPAN_NAMA.z],
  };
}

const gabung = (a: Batas, b: Batas): Batas => ({
  kiri: Math.min(a.kiri, b.kiri),
  kanan: Math.max(a.kanan, b.kanan),
  bawah: Math.min(a.bawah, b.bawah),
  atas: Math.max(a.atas, b.atas),
});

const tersimpan = new Map<string, Ukuran>();

/** Ukuran benda di sebuah pose tidak pernah berubah, jadi cukup dihitung sekali. */
export function ukuran(stasiun: Stasiun, tegak: boolean): Ukuran {
  const kunci = `${stasiun} ${tegak}`;
  let u = tersimpan.get(kunci);
  if (!u) {
    const pose = (tegak ? poseTegak : poseMendatar)[stasiun];
    const kotak = HARUS_TAMPAK[tegak ? "tegak" : "mendatar"][stasiun];
    const roti = punyaModel(stasiun) ? (tegak ? ROTI_TEGAK[stasiun] : ROTI) : null;
    const isi = kotak ? ukur(pose, kotak) : roti;
    const papan = ukur(pose, [kotakPapan(tegak)]);
    const umum = { label: stasiun === "etalase" ? TEPI_LABEL : 0, balon: false, kepala: KEPALA };
    if (stasiun === "kasir" && isi) {
      // Di layar melebar papannya boleh berada di atas balon sapaan, jadi hanya tingginya yang dihitung.
      const semua = tegak ? gabung(isi, papan) : { ...isi, atas: papan.atas };
      u = { ...umum, isi: semua, papan: null, utuh: null, balon: !tegak };
    } else {
      // Di HP yang dipegang mendatar tempatnya tidak cukup, jadi di meja kasir papannya ditampilkan seluruhnya.
      // Etalase tidak ikut dikecilkan, karena rotinya akan tertutup label harga.
      const utuh = isi && stasiun !== "etalase" && !punyaModel(stasiun) ? gabung(isi, papan) : null;
      u = { ...umum, isi, papan: papan.bawah, utuh };
    }
    tersimpan.set(kunci, u);
  }
  return u;
}

/** Letak sebuah titik di foto tempat itu, untuk kelas `titik-foto`. */
export function letakTitik(stasiun: Stasiun, nama: string): CSSProperties {
  const di = (pose: Pose) => titik.set(...TITIK[nama]).project(kameraDi(pose));
  const { x: datarX, y: datarY } = di(poseMendatar[stasiun]);
  const { x: tegakX, y: tegakY } = di(poseTegak[stasiun]);
  return Object.fromEntries(
    Object.entries({ "--datar-x": datarX, "--datar-y": datarY, "--tegak-x": tegakX, "--tegak-y": tegakY }).map(
      ([kunci, n]) => [kunci, n.toFixed(4)],
    ),
  );
}
