import { Vector3 } from "three";
import type { SlugModel } from "@/lib/model";

type Titik = [number, number, number];

/**
 * Tata letak toko dalam meter. Pembeli masuk dari pintu (z positif) dan berjalan ke arah z negatif:
 * rak roti di kiri, roster di kanan, lalu etalase dan meja kasir berdampingan di ujung.
 */
export const RUANG = { kiri: -1.66, kanan: 1.95, depan: 5.2, ujung: -7.5, tinggi: 3.15 };

/** Tiga jendela roster di dinding kanan. Tiang di antaranya memisahkan berkas cahaya. */
export const ROSTER = { zAwal: -1.6, zAkhir: -7.36, bawah: 0.98, atas: 2.78, balok: 0.36, tebal: 0.07 };
export const JENDELA = [0, 6, 12].map((kolom) => ({
  awal: ROSTER.zAwal - kolom * ROSTER.balok,
  akhir: ROSTER.zAwal - (kolom + 4) * ROSTER.balok,
}));
export const TIANG = [0, 1].map((i) => ({ awal: JENDELA[i].akhir, akhir: JENDELA[i + 1].awal }));

/** Keping tegel 38 cm. Motifnya hanya di tengah lorong, sisanya polos. */
export const KEPING = 0.38;
export const KARPET = { kiri: -0.62, kanan: -0.62 + KEPING * 5, ujung: -4.56 };

/** Arah rambat cahaya matahari sore: masuk dari roster, turun ke lantai di depan etalase. */
export const ARAH_CAHAYA = new Vector3(-0.62, -0.36, 0.7).normalize();
export const ARAH_MATAHARI = ARAH_CAHAYA.clone().negate();
export const PUSAT_ROSTER = new Vector3(
  RUANG.kanan,
  (ROSTER.bawah + ROSTER.atas) / 2,
  (ROSTER.zAwal + ROSTER.zAkhir) / 2,
);
export const POSISI_MATAHARI = PUSAT_ROSTER.clone().addScaledVector(ARAH_CAHAYA, -14);
export const SUDUT_MATAHARI = 0.215;

export const PINTU = { x: 0.15, l: 1.54, t: 2.3 };
/** `dasar` dan `rak` adalah tinggi dua lantai etalase tempat roti diletakkan. */
export const ETALASE = { x: -0.72, z: -4.95, l: 1.68, d: 0.72, dasar: 0.46, rak: 0.93, atas: 1.4 };
/** Jarak tengah loyang dari tengah etalase. */
export const JARAK_LOYANG = 0.405;
/** Loyang tiap produk di etalase, dua di tiap lantai. `x` adalah tengah loyangnya. */
export const LOYANG: Record<SlugModel, { x: number; lantai: "rak" | "dasar" }> = {
  croissant: { x: ETALASE.x - JARAK_LOYANG, lantai: "rak" },
  "bun-keju-stroberi": { x: ETALASE.x + JARAK_LOYANG, lantai: "rak" },
  brownies: { x: ETALASE.x - JARAK_LOYANG, lantai: "dasar" },
  "cookie-cokelat": { x: ETALASE.x + JARAK_LOYANG, lantai: "dasar" },
};
export const MEJA = { x: 0.76, z: -4.95, l: 1.2, d: 0.72, t: 0.98 };
export const KASIR = { x: 0.72, y: 0.05, z: -5.5 };

/**
 * Papan nama di dinding belakang. Tingginya dipilih supaya papannya utuh saat kasir menyapa, dan berada di atas layar
 * di tempat lain. Layar tegak terlalu sempit untuk papan selebar itu, jadi papannya dikecilkan, dan digeser supaya tidak tertutup saklar suara.
 */
export const PAPAN_NAMA = {
  l: 2.3,
  t: 0.54,
  y: 2.66,
  z: RUANG.ujung + 0.05,
  mendatar: { x: 0.15, skala: 1 },
  tegak: { x: 0.95, skala: 0.62 },
};

/** Label harga menempel di bibir lantai etalase, tepat di depan loyangnya. */
const titikHarga = Object.fromEntries(
  Object.entries(LOYANG).map(([slug, { x, lantai }]): [string, Titik] => [
    slug,
    lantai === "rak"
      ? [x, ETALASE.rak - 0.018, ETALASE.z + 0.12]
      : [x, ETALASE.dasar - 0.034, ETALASE.z + ETALASE.d / 2],
  ]),
);

/** Titik dunia yang diikuti elemen HTML di `jangkar`. */
export const TITIK: Record<string, Titik> = {
  ...titikHarga,
  /** Di samping pipi kasir: sisi etalase, dan sisi mesin kasir. */
  kasir: [KASIR.x - 0.2, KASIR.y + 1.5, KASIR.z],
  "kasir-kanan": [KASIR.x + 0.2, KASIR.y + 1.5, KASIR.z],
};

/** Tempat kamera berhenti. */
export type Stasiun = "pintu" | "kasir" | "etalase" | SlugModel | "meja" | "selesai";

export type Pose = { mata: Vector3; lihat: Vector3; fov: number };
const pose = (mata: Titik, lihat: Titik, fov: number): Pose => ({
  mata: new Vector3(...mata),
  lihat: new Vector3(...lihat),
  fov,
});

export const poseMendatar: Record<Stasiun, Pose> = {
  pintu: pose([0.15, 1.5, 9.5], [0.15, 1.44, 5.2], 37),
  kasir: pose([0.5, 1.47, -2.5], [0.24, 1.23, -5.3], 36),
  etalase: pose([-0.4, 1.52, -2.5], [-0.42, 1.08, -4.9], 39),
  croissant: pose([-0.16, 1.44, -2.62], [0.12, 1.13, -4.4], 35),
  brownies: pose([-0.16, 1.44, -2.62], [0.12, 1.11, -4.4], 35),
  "bun-keju-stroberi": pose([-0.16, 1.44, -2.62], [0.12, 1.11, -4.4], 35),
  "cookie-cokelat": pose([-0.16, 1.44, -2.62], [0.12, 1.11, -4.4], 35),
  meja: pose([1.16, 1.46, -3.0], [1.36, 1.14, -5.4], 36),
  selesai: pose([1.1, 1.47, -3.2], [1.3, 1.2, -5.5], 36),
};

export const poseTegak: Record<Stasiun, Pose> = {
  pintu: pose([0.15, 1.5, 10.7], [0.15, 1.58, 5.2], 50),
  kasir: pose([0.6, 1.47, -2.9], [0.66, 0.98, -5.5], 50),
  etalase: pose([-0.72, 1.5, -2.5], [-0.72, 0.62, -4.85], 50),
  croissant: pose([-0.72, 1.4, -2.75], [-0.72, 0.86, -4.4], 50),
  brownies: pose([-0.72, 1.4, -2.75], [-0.72, 0.86, -4.4], 50),
  "bun-keju-stroberi": pose([-0.72, 1.4, -2.75], [-0.72, 0.86, -4.4], 50),
  "cookie-cokelat": pose([-0.72, 1.4, -2.75], [-0.72, 0.86, -4.4], 50),
  meja: pose([0.72, 1.46, -3.25], [0.72, 0.82, -5.5], 50),
  selesai: pose([0.72, 1.46, -3.1], [0.72, 0.9, -5.5], 50),
};

/** Balok di ruangan: [terkecil, terbesar] untuk tiap sumbu. */
export type Kotak = { x: [number, number]; y: [number, number]; z: [number, number] };

const { x: kx, z: kz } = KASIR;
const { x: mx, z: mz, t: mt } = MEJA;
/** Kasir dari sikunya di meja sampai ujung kerudung. */
const BADAN: Kotak = { x: [kx - 0.26, kx + 0.26], y: [mt, 1.76], z: [kz - 0.1, kz + 0.15] };
/** Telapak kasir saat mempersilakan. */
const TELAPAK: Kotak = { x: [kx - 0.52, kx], y: [1.05, 1.25], z: [kz + 0.1, kz + 0.25] };
const NAMPAN: Kotak = { x: [mx - 0.28, mx + 0.24], y: [mt, 1.13], z: [mz + 0.03, mz + 0.35] };
const MESIN: Kotak = { x: [mx + 0.14, mx + 0.66], y: [mt, 1.5], z: [mz - 0.25, mz + 0.19] };
const KACA: Kotak = {
  x: [ETALASE.x - ETALASE.l / 2 - 0.02, ETALASE.x + ETALASE.l / 2],
  y: [ETALASE.dasar - 0.034, ETALASE.atas],
  z: [ETALASE.z - ETALASE.d / 2, ETALASE.z + ETALASE.d / 2],
};
const DI_MEJA = [BADAN, NAMPAN, MESIN];

/**
 * Benda yang tidak boleh terpotong tepi layar atau tertutup panel, di tiap tempat kamera berhenti.
 * Papan nama diatur sendiri di bingkai.ts.
 * Pose di atas dibuat untuk layar laptop dan HP yang umum. Di bentuk lain, bingkai.ts yang menyesuaikan.
 */
export const HARUS_TAMPAK: Record<"mendatar" | "tegak", Partial<Record<Stasiun, readonly Kotak[]>>> = {
  mendatar: { kasir: DI_MEJA, etalase: [KACA, BADAN], meja: DI_MEJA, selesai: DI_MEJA },
  tegak: { kasir: [...DI_MEJA, TELAPAK], meja: DI_MEJA, selesai: DI_MEJA },
};

/**
 * Urutan gambar, dari benda yang menutupi ke benda yang tertutup. Kartu grafis melewati piksel yang sudah tertutup,
 * jadi dinding di balik roti tidak ikut diwarnai. Rupanya sama, hanya bebannya yang berkurang.
 */
export const URUTAN = { roti: -4, alas: -3, loyang: -2, papan: -1, ruangan: 1 };
