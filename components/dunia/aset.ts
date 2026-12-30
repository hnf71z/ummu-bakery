import {
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshPhysicalMaterial,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { tegel } from "./tekstur";

export type BagianRoti = { geometri: BufferGeometry; bola: boolean };
export const namaRoti = ["croissant", "brownies-bola", "brownies-panjang"] as const;
export type NamaRoti = (typeof namaRoti)[number];
export type BagianKasir = "wajah" | "kerudung" | "ciput" | "badan" | "celemek" | "tangan";

export type Aset = {
  tegel: Texture;
  warna: Record<NamaRoti, Texture>;
  /** Model ringan: "kecil" untuk etalase, "mini" untuk rak yang jauh. */
  kecil: Record<NamaRoti, Record<"kecil" | "mini", BufferGeometry>>;
  kasir: Record<BagianKasir, BufferGeometry>;
};

let janji: Promise<Aset> | null = null;

/**
 * Berkas terkompresi menyimpan posisi sebagai bilangan bulat antara -1 dan 1.
 * Kasir lebih tinggi dari itu, jadi nilainya diubah ke Float32 sebelum dipindahkan.
 */
function jadiFloat(asal: BufferGeometry): BufferGeometry {
  const hasil = new BufferGeometry().setIndex(asal.getIndex());
  for (const [nama, a] of Object.entries(asal.attributes)) {
    const isi = new Float32Array(a.count * a.itemSize);
    for (let i = 0; i < a.count; i++) {
      for (let k = 0; k < a.itemSize; k++) isi[i * a.itemSize + k] = a.getComponent(i, k);
    }
    hasil.setAttribute(nama, new Float32BufferAttribute(isi, a.itemSize));
  }
  return hasil;
}

const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

async function muatBagian(nama: string) {
  const { scene } = await gltf.loadAsync(`/dunia/${nama}.glb`);
  const hasil: { nama: string; bahan: string; geometri: BufferGeometry }[] = [];
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const bahan = o.material as MeshPhysicalMaterial;
    hasil.push({
      nama: o.name,
      bahan: bahan.name,
      geometri: jadiFloat(o.geometry).applyMatrix4(o.matrixWorld),
    });
    bahan.dispose();
  });
  return hasil;
}

/** Model rinci yang sudah terunduh, untuk roti yang sedang didekati. */
export const rinci = new Map<NamaRoti, BagianRoti[]>();
const janjiRinci = new Map<NamaRoti, Promise<BagianRoti[]>>();

/** Model rinci lebih berat daripada semua model lain digabung, jadi baru diunduh setelah toko tampil. */
export function muatRinci(nama: NamaRoti): Promise<BagianRoti[]> {
  let j = janjiRinci.get(nama);
  if (!j) {
    j = muatBagian(nama).then((semua) => {
      const isi = semua.map(({ geometri, bahan }) => ({ geometri, bola: bahan === "bola" }));
      rinci.set(nama, isi);
      return isi;
    });
    j.catch(() => janjiRinci.delete(nama));
    janjiRinci.set(nama, j);
  }
  return j;
}

/**
 * Memuat semua yang diperlukan untuk menampilkan toko, sekali saja. `dekat` adalah roti yang langsung dipajang karena
 * halamannya dibuka langsung, jadi model rincinya ikut ditunggu.
 */
export function muatAset(saatMaju: (bagian: number) => void, dekat: NamaRoti[]): Promise<Aset> {
  if (!janji) {
    let selesai = 0;
    const total = 8 + dekat.length;
    const hitung = <T>(p: Promise<T>) =>
      p.then((hasil) => {
        saatMaju(++selesai / total);
        return hasil;
      });

    const bernama = async <K extends string>(nama: string) =>
      Object.fromEntries((await muatBagian(nama)).map((b) => [b.nama, b.geometri])) as Record<K, BufferGeometry>;
    const warna = async (nama: NamaRoti) => {
      const t = await new TextureLoader().loadAsync(`/dunia/${nama}.webp`);
      t.colorSpace = SRGBColorSpace;
      t.flipY = false;
      t.anisotropy = 8;
      return t;
    };
    const semuaRoti = async <T>(muat: (nama: NamaRoti) => Promise<T>) =>
      Object.fromEntries(await Promise.all(namaRoti.map(async (n) => [n, await hitung(muat(n))]))) as Record<
        NamaRoti,
        T
      >;

    janji = Promise.all([
      hitung(tegel()),
      semuaRoti(warna),
      semuaRoti((n) => bernama<"kecil" | "mini">(`${n}-kecil`)),
      hitung(bernama<BagianKasir>("kasir")),
      // Tanpa model rinci, rotinya tetap tampil dengan model ringan.
      Promise.all(dekat.map((n) => hitung(muatRinci(n).catch(() => null)))),
      document.fonts.ready,
    ]).then(([lantai, foto, kecil, kasir]) => ({ tegel: lantai, warna: foto, kecil, kasir }));
    janji.catch(() => {
      janji = null;
    });
  }
  return janji;
}

export function bahanRoti(nama: NamaRoti, warna: Texture, bola = false) {
  const cokelat = nama !== "croissant";
  return new MeshPhysicalMaterial({
    map: warna,
    bumpMap: warna,
    bumpScale: bola ? 0 : cokelat ? 1.1 : 2.2,
    roughness: bola ? 0.2 : cokelat ? 0.72 : 0.42,
    clearcoat: bola ? 0.6 : cokelat ? 0 : 0.25,
    clearcoatRoughness: 0.3,
    // Sisi yang membelakangi matahari tetap menampilkan warna asli fotonya.
    emissive: "#ffffff",
    emissiveMap: warna,
    emissiveIntensity: bola ? 0.05 : 0.3,
  });
}
