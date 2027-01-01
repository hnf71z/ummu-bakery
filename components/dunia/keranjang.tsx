import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  Group,
  InstancedMesh,
  MathUtils,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type BufferGeometry,
  type Material,
  type PerspectiveCamera,
} from "three";
import { dindingRotan, gagangRotan, ROTAN, serbet } from "./anyaman";
import { rinci, type Aset } from "./aset";
import { useBahan, type Bahan } from "./bahan";
import { namaRoti, type NamaRoti } from "./berkas";
import { tempat } from "./etalase";
import { layarTegak } from "./bingkai";
import { useAdegan, type SlugModel } from "./keadaan";
import { ANGKA_KERANJANG, BABAK, MUAT, perjalanan, type Perjalanan } from "./perjalanan";
import { pajangan } from "./roti";
import { letakkan } from "./susun-roti";
import { kotakKain } from "./tekstur";

type Tempat = { p: [number, number, number]; skala: number; lompat: number };

/** Keranjang muncul tepat di depan roti yang sedang dipajang. `lompat` adalah tinggi lompatan rotinya. */
const DI_DEPAN: Record<"mendatar" | "tegak", Record<SlugModel, Tempat>> = {
  mendatar: {
    croissant: { p: [-0.33, 1.02, -3.76], skala: 0.95, lompat: 0.17 },
    brownies: { p: [-0.33, 1.02, -3.74], skala: 0.95, lompat: 0.16 },
    "bun-keju-stroberi": { p: [-0.33, 1.02, -3.74], skala: 0.95, lompat: 0.16 },
    "cookie-cokelat": { p: [-0.33, 1.02, -3.74], skala: 0.95, lompat: 0.16 },
  },
  tegak: {
    croissant: { p: [-0.72, 1.095, -3.85], skala: 0.8, lompat: 0.1 },
    brownies: { p: [-0.72, 1.095, -3.85], skala: 0.8, lompat: 0.1 },
    "bun-keju-stroberi": { p: [-0.72, 1.095, -3.85], skala: 0.8, lompat: 0.1 },
    "cookie-cokelat": { p: [-0.72, 1.095, -3.85], skala: 0.8, lompat: 0.1 },
  },
};

/** Lebar roti di dalam keranjang, dalam meter. */
const LEBAR = 0.165;
/** Letak roti di keranjang menurut urutan masuknya: x, y, z, arah hadap, dan kemiringannya. */
const TUMPUK: [number, number, number, number, number][] = [
  [0, 0.078, 0.03, 0.16, 0.35],
  [-0.072, 0.1, -0.052, -0.32, 0.18],
  [0.076, 0.104, -0.046, 0.36, 0.18],
  [-0.084, 0.088, 0.058, -0.52, 0.5],
  [0.088, 0.09, 0.054, 0.56, 0.5],
  [0.004, 0.166, -0.008, 0.1, 0.42],
];
const SUSUNAN = Object.fromEntries(
  namaRoti.map((n) => [
    n,
    TUMPUK.map(([x, y, z, hadap, rebah]) => letakkan(n, [x, y, z], LEBAR, { hadap, rebah, tegak: true })),
  ]),
) as Record<NamaRoti, Matrix4[]>;

/** Gagang terlipat ke depan selama keranjang diisi, dalam radian. */
const TERLIPAT = 1.86;
/** Lebar keranjang saat sampai di bilah atas, dalam piksel. */
const LEBAR_AKHIR = 34;

type Letak = { p: Vector3; q: Quaternion; s: number };
type Penumpang = {
  wadah: Group;
  /** `dekat` untuk roti yang melompat dari depan kamera. Isinya baru dibuat saat pertama kali diperlukan. */
  rupa: Record<NamaRoti, { dekat: Group; jauh: InstancedMesh }>;
  dari: Letak | null;
};
type Anyaman = { rotan: Material; kain: Material };
type Bentuk = { dinding: BufferGeometry; gagang: BufferGeometry; kain: BufferGeometry };
/** `tampak` false berarti kamera sudah pergi, jadi hanya angkanya yang bertambah. */
type Rute = { tampak: boolean; x: number; y: number; jauh: number; tx: number; ty: number; akhir: number };

const SUMBU_X = new Vector3(1, 0, 0);
const titik = new Vector3();
const ukuran = new Vector3();
const arah = new Quaternion();
const salto = new Quaternion();
const matriks = new Matrix4();

function satuRoti(geometri: BufferGeometry, bahan: Material) {
  const roti = new InstancedMesh(geometri, bahan, 1);
  roti.castShadow = roti.receiveShadow = true;
  roti.frustumCulled = false;
  return roti;
}

class KeranjangRotan {
  readonly akar = new Group();
  private readonly badan = new Group();
  private readonly gagang: Mesh;
  private readonly penumpang: Penumpang[];
  private readonly bahan: Bahan;
  private nomor = -1;
  /** Titik berangkat dan tujuan di layar, dicatat saat keranjang mulai terbang. */
  private rute: Rute | null = null;

  constructor(aset: Aset, bentuk: Bentuk, { rotan, kain }: Anyaman, bahan: Bahan) {
    this.bahan = bahan;
    this.gagang = new Mesh(bentuk.gagang, rotan);
    this.gagang.position.y = ROTAN.tinggi - 0.006;
    this.badan.add(new Mesh(bentuk.dinding, rotan), new Mesh(bentuk.kain, kain), this.gagang);
    for (const bagian of this.badan.children) {
      bagian.castShadow = bagian.receiveShadow = true;
      bagian.frustumCulled = false;
    }

    this.penumpang = TUMPUK.slice(0, MUAT).map(() => {
      const wadah = new Group();
      wadah.matrixAutoUpdate = false;
      const rupa = Object.fromEntries(
        namaRoti.map((n) => {
          const [dekat, jauh] = [new Group(), satuRoti(aset.kecil[n].kecil, bahan[n])];
          wadah.add(dekat, jauh);
          return [n, { dekat, jauh }];
        }),
      ) as Penumpang["rupa"];
      return { wadah, rupa, dari: null };
    });

    this.akar.add(this.badan, ...this.penumpang.map((r) => r.wadah));
  }

  /** Digambar di bawah lantai selama toko masih dimuat, supaya tidak tersendat saat pertama kali dipakai. */
  panaskan() {
    this.akar.visible = true;
    this.badan.position.y = -8;
    for (const { wadah } of this.penumpang) {
      wadah.matrix.makeTranslation(0, -8, 0);
      wadah.matrixWorldNeedsUpdate = true;
    }
  }

  perbarui(p: Perjalanan | undefined, kini: number, kamera: PerspectiveCamera, layar: { width: number; height: number }) {
    this.akar.visible = p !== undefined && kini < p.tiba;
    if (!p || !this.akar.visible) return;
    if (this.nomor !== p.nomor) {
      this.nomor = p.nomor;
      this.rute = null;
      for (const r of this.penumpang) {
        r.dari = null;
        r.wadah.visible = false;
      }
    }

    const tempat = DI_DEPAN[layarTegak(layar.width, layar.height) ? "tegak" : "mendatar"][p.slug];
    this.taruh(p, kini, tempat);
    const terbang = (kini - p.berangkat) / BABAK.pergi;
    if (terbang > 0) this.terbang(terbang, tempat.skala, kamera, layar);
    this.badan.updateMatrix();

    p.roti.forEach(({ nama, lepas }, i) => {
      if (kini < lepas) return;
      const r = this.penumpang[i];
      r.dari ??= this.lepaskan(r, nama, i);
      matriks.multiplyMatrices(this.badan.matrix, SUSUNAN[nama][i]);
      const u = (kini - lepas) / BABAK.terbang;
      if (u < 1) lengkungkan(r.dari, matriks, u, tempat.lompat);
      r.wadah.matrix.copy(matriks);
      r.wadah.matrixWorldNeedsUpdate = true;
    });
  }

  /** Muncul dari bawah layar, lalu memantul sedikit setiap kali ada roti yang mendarat. */
  private taruh({ mulai, roti }: Perjalanan, kini: number, { p: [x, y, z], skala }: Tempat) {
    const { badan, gagang } = this;
    const u = MathUtils.clamp((kini - mulai) / 380, 0, 1) - 1;
    const naik = 1 + 2.4 * u ** 3 + 1.4 * u ** 2;
    let tekan = 0;
    for (const { lepas } of roti) {
      const sejak = (kini - lepas - BABAK.terbang) / 1000;
      if (sejak > 0) tekan += Math.exp(-sejak * 10) * Math.cos(sejak * 28) * 0.13;
    }
    badan.position.set(x, y - (1 - naik) * 0.45 * skala - tekan * 0.05, z);
    badan.rotation.set(0, 0.22, (1 - naik) * -0.35);
    badan.scale.set(1 + tekan * 0.4, 1 - tekan, 1 + tekan * 0.4).multiplyScalar(skala);
    gagang.rotation.x = TERLIPAT + tekan * 0.9;
  }

  /** Terbang di bidang layar menuju angka di tautan Keranjang, dari bawah, sambil mengecil. */
  private terbang(u: number, skala: number, kamera: PerspectiveCamera, layar: { width: number; height: number }) {
    const { badan, gagang } = this;
    this.rute ??= bidik(badan.position, kamera, layar);
    const { tampak, x, y, jauh, tx, ty, akhir } = this.rute;
    this.akar.visible = tampak;
    const t = u * u * (1.6 - 0.6 * u);
    const lengkung = (a: number, b: number, c: number, d: number) =>
      (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t ** 2 * c + t ** 3 * d;

    titik.set(lengkung(x, x + (tx - x) * 0.2, tx, tx), lengkung(y, ty - 0.12, ty - 0.24, ty), 0.5);
    titik.applyMatrix4(kamera.projectionMatrixInverse);
    badan.position.copy(titik.multiplyScalar(jauh / -titik.z).applyMatrix4(kamera.matrixWorld));
    badan.scale.setScalar(MathUtils.lerp(skala, akhir, 1 - (1 - t) ** 1.25));
    // Menunduk ke arah kamera, supaya isinya tetap terlihat walau keranjangnya naik melewati mata.
    badan.rotation.set(0.85 * MathUtils.smoothstep(u, 0, 0.6), 0.22 + t * 0.5, -0.42 * Math.sin(Math.PI * Math.min(1, u * 1.1)));
    gagang.rotation.x = TERLIPAT * Math.exp(-7 * u) * Math.cos(9 * u);
  }

  /** Roti yang sedang dipajang melompat lebih dulu. Berikutnya diambil dari loyangnya di etalase, menurut `urutan`. */
  private lepaskan({ wadah, rupa }: Penumpang, nama: NamaRoti, urutan: number): Letak {
    const pajang = pajangan.get(nama);
    const terpajang = pajang !== undefined && pajang.tampil() > 0.35;
    const isi = terpajang ? rinci.get(nama) : undefined;
    const { dekat } = rupa[nama];
    if (isi && dekat.children.length === 0) {
      dekat.add(...isi.map((b) => satuRoti(b.geometri, this.bahan[b.bahan])));
    }
    for (const n of namaRoti) {
      rupa[n].dekat.visible = n === nama && isi !== undefined;
      rupa[n].jauh.visible = n === nama && isi === undefined;
    }
    wadah.visible = true;

    if (terpajang) {
      const { position, quaternion, scale } = pajang.akar;
      const dari = { p: position.clone(), q: quaternion.clone(), s: scale.x };
      pajang.pulang();
      return dari;
    }
    const { p, lebar } = tempat(nama, urutan);
    const [pos, putar] = [new Vector3(), new Quaternion()];
    letakkan(nama, p, lebar, { rebah: 0.42 }).decompose(pos, putar, ukuran);
    return { p: pos, q: putar, s: lebar };
  }
}

/** Titik awal dan tujuan dalam koordinat layar (-1 sampai 1). Tujuannya angka di tautan Keranjang. */
function bidik(dari: Vector3, kamera: PerspectiveCamera, layar: { width: number; height: number }): Rute {
  titik.copy(dari).applyMatrix4(kamera.matrixWorldInverse);
  const jauh = -titik.z;
  titik.applyMatrix4(kamera.projectionMatrix);
  const { x, y } = titik;
  const kotak = document.querySelector(ANGKA_KERANJANG)?.getBoundingClientRect();
  const pikselPerMeter = ((layar.height / 2) * kamera.projectionMatrix.elements[5]) / jauh;
  return {
    tampak: kotak !== undefined && jauh > 0.4 && Math.abs(x) < 1.1 && Math.abs(y) < 1.3,
    x,
    y,
    jauh,
    tx: kotak ? ((kotak.left + kotak.width / 2) / layar.width) * 2 - 1 : x,
    ty: kotak ? 1 - ((kotak.top + kotak.height / 2) / layar.height) * 2 : y,
    akhir: LEBAR_AKHIR / (ROTAN.atas * 2) / pikselPerMeter,
  };
}

/** Lintasan lompatan: gerak mendatar halus, gerak tegak mengikuti gravitasi, dengan satu kali salto. */
function lengkungkan(dari: Letak, tuju: Matrix4, u: number, lompat: number) {
  tuju.decompose(titik, arah, ukuran);
  const maju = MathUtils.smoothstep(u, 0, 1);
  const puncak = Math.max(dari.p.y, titik.y) + lompat;
  const [naik, turun] = [Math.sqrt(puncak - dari.p.y), Math.sqrt(puncak - titik.y)];
  const y = dari.p.y + (naik + turun) * u * (2 * naik - (naik + turun) * u);
  titik.lerpVectors(dari.p, titik, maju).setY(y);
  arah.slerpQuaternions(dari.q, arah.clone(), maju).multiply(salto.setFromAxisAngle(SUMBU_X, maju * Math.PI * 2));
  tuju.compose(titik, arah, ukuran.setScalar(MathUtils.lerp(dari.s, ukuran.x, maju)));
}

/** Dua keranjang bergantian: yang kedua bisa mulai diisi saat yang pertama masih terbang ke bilah atas. */
export function Keranjang({ aset }: { aset: Aset }) {
  const bahan = useBahan();
  const { keranjang, buang } = useMemo(() => {
    const bentuk: Bentuk = { dinding: dindingRotan(), gagang: gagangRotan(), kain: serbet() };
    const kain = new MeshStandardMaterial({ map: kotakKain(), roughness: 0.95 });
    const rotan = new MeshStandardMaterial({ vertexColors: true, roughness: 0.58 });
    return {
      keranjang: [0, 1].map(() => new KeranjangRotan(aset, bentuk, { rotan, kain }, bahan)),
      buang: () => {
        Object.values(bentuk).forEach((g) => g.dispose());
        kain.map?.dispose();
        [rotan, kain].forEach((b) => b.dispose());
      },
    };
  }, [aset, bahan]);
  useEffect(() => buang, [buang]);

  useFrame(({ camera, size }) => {
    if (useAdegan.getState().status !== "siap") {
      keranjang.forEach((k) => k.panaskan());
      return;
    }
    const kini = performance.now();
    keranjang.forEach((k, i) =>
      k.perbarui(
        perjalanan.find((p) => p.nomor % 2 === i),
        kini,
        camera as PerspectiveCamera,
        size,
      ),
    );
  });

  return keranjang.map((k, i) => <primitive key={i} object={k.akar} />);
}
