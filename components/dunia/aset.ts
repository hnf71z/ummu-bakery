import {
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshPhysicalMaterial,
  SRGBColorSpace,
  Texture,
  type MeshPhysicalMaterialParameters,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { ambil, namaRoti, type NamaRoti } from "./berkas";
import { tegel } from "./tekstur";

/** Bagian model rinci yang bahannya lain dari badan rotinya. Namanya sama dengan nama bahan di berkas GLB. */
type BagianKhusus = "bola" | "krim" | "selai" | "taburan";
export type NamaBahanRoti = NamaRoti | BagianKhusus;
export type BagianRoti = { geometri: BufferGeometry; bahan: NamaBahanRoti };
export type BagianKasir = "wajah" | "kerudung" | "ciput" | "badan" | "celemek" | "tangan";

export type Aset = {
  tegel: Texture;
  warna: Record<NamaRoti, Texture>;
  /** Model ringan: "kecil" untuk etalase, "mini" untuk rak yang jauh. */
  kecil: Record<NamaRoti, Record<"kecil" | "mini", BufferGeometry>>;
  kasir: Record<BagianKasir, BufferGeometry>;
};

/** Tetap disimpan walau gagal. Kalau dikosongkan, React mengunduh semuanya lagi tanpa henti. */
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
  const isi = await ambil(`${nama}.glb`);
  const { scene } = await gltf.parseAsync(await isi.arrayBuffer(), "");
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

/** Tekstur tiap roti. Isinya gambar kecil dulu, lalu gambar penuhnya menyusul bersama model rinci. */
const warna = Object.fromEntries(
  namaRoti.map((nama) => {
    const t = new Texture<ImageBitmap>();
    t.colorSpace = SRGBColorSpace;
    t.flipY = false;
    t.anisotropy = 8;
    return [nama, t];
  }),
) as Record<NamaRoti, Texture<ImageBitmap>>;

async function pasangWarna(nama: NamaRoti, berkas: string) {
  // Dibuka di luar jalur utama, supaya halamannya tidak tersendat saat gambar penuhnya datang.
  const gambar = await createImageBitmap(await ambil(berkas));
  const t = warna[nama];
  // Ukurannya lain dari gambar sebelumnya, jadi tempatnya di kartu grafis dibuat ulang.
  t.dispose();
  t.image?.close();
  t.image = gambar;
  t.needsUpdate = true;
}

/** Model rinci yang sudah terunduh, untuk roti yang sedang didekati. */
export const rinci = new Map<NamaRoti, BagianRoti[]>();
const janjiRinci = new Map<NamaRoti, Promise<BagianRoti[]>>();

/** Model rinci dan tekstur penuhnya lebih berat daripada semua berkas lain digabung, jadi baru diunduh saat perlu. */
export function muatRinci(nama: NamaRoti): Promise<BagianRoti[]> {
  let j = janjiRinci.get(nama);
  if (!j) {
    j = Promise.all([muatBagian(nama), pasangWarna(nama, `${nama}.webp`)]).then(([semua]) => {
      const isi = semua.map(({ geometri, bahan }) => ({
        geometri,
        bahan: bahan === "badan" ? nama : (bahan as BagianKhusus),
      }));
      rinci.set(nama, isi);
      return isi;
    });
    j.catch(() => janjiRinci.delete(nama));
    janjiRinci.set(nama, j);
  }
  return j;
}

let antrean: Promise<unknown> = Promise.resolve();

/** Seperti muatRinci, tetapi bergiliran, supaya tidak berebut jaringan dengan roti yang sedang didatangi. */
export function antreRinci(nama: NamaRoti): Promise<BagianRoti[]> {
  const giliran = antrean.then(() => muatRinci(nama));
  antrean = giliran.catch(() => {});
  return giliran;
}

/**
 * Memuat semua yang diperlukan untuk menampilkan toko, sekali saja. `dekat` adalah roti yang langsung dipajang karena
 * halamannya dibuka langsung, jadi model rincinya ikut ditunggu. Daftar berkasnya harus sama dengan pesanAwal().
 */
export function muatAset(saatMaju: (bagian: number) => void, dekat: NamaRoti[]): Promise<Aset> {
  if (!janji) {
    let selesai = 0;
    // Tegel dan kasir, lalu tekstur dan model ringan tiap roti.
    const total = 2 + namaRoti.length * 2;
    const hitung = <T>(p: Promise<T>) =>
      p.then((hasil) => {
        saatMaju(++selesai / total);
        return hasil;
      });

    const bernama = async <K extends string>(nama: string) =>
      Object.fromEntries((await muatBagian(nama)).map((b) => [b.nama, b.geometri])) as Record<K, BufferGeometry>;
    const semuaRoti = async <T>(muat: (nama: NamaRoti) => Promise<T>) =>
      Object.fromEntries(await Promise.all(namaRoti.map(async (n) => [n, await hitung(muat(n))]))) as Record<
        NamaRoti,
        T
      >;

    const gambarKecil = (n: NamaRoti) => pasangWarna(n, `${n}-kecil.webp`);

    janji = Promise.all([
      hitung(tegel()),
      semuaRoti((n) => bernama<"kecil" | "mini">(`${n}-kecil`)),
      hitung(bernama<BagianKasir>("kasir")),
      // Tanpa model rinci, rotinya tetap tampil dengan model ringan.
      semuaRoti((n) => (dekat.includes(n) ? muatRinci(n).then(() => {}, () => gambarKecil(n)) : gambarKecil(n))),
      document.fonts.ready,
    ]).then(([lantai, kecil, kasir]) => ({ tegel: lantai, warna, kecil, kasir }));
  }
  return janji;
}

/** Rupa tiap bahan roti. `dari` adalah model yang teksturnya dipakai. */
const RUPA: Record<NamaBahanRoti, { dari: NamaRoti } & MeshPhysicalMaterialParameters> = {
  croissant: { dari: "croissant", bumpScale: 2.2, roughness: 0.42, clearcoat: 0.25 },
  // Remah cokelat berongga, jadi pantulannya separuh dari permukaan biasa. Dengan pantulan penuh cokelatnya tampak abu-abu.
  "brownies-bola": { dari: "brownies-bola", bumpScale: 1.1, roughness: 0.72, specularIntensity: 0.5 },
  /** Bola cokelat dan lapisan glasir di atas brownies. */
  bola: { dari: "brownies-bola", bumpScale: 0, roughness: 0.2, clearcoat: 0.6, emissiveIntensity: 0.05 },
  "bun-keju-stroberi": { dari: "bun-keju-stroberi", bumpScale: 1.1, roughness: 0.8, emissiveIntensity: 0.16 },
  krim: { dari: "bun-keju-stroberi", bumpScale: 0.4, roughness: 0.4, clearcoat: 0.3, emissiveIntensity: 0.12 },
  selai: {
    dari: "bun-keju-stroberi",
    bumpScale: 0.6,
    roughness: 0.16,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    emissiveIntensity: 0.12,
  },
  "cookie-cokelat": { dari: "cookie-cokelat", bumpScale: 1.1, roughness: 0.78, specularIntensity: 0.5 },
  /** Potongan cokelat dan garam di atas cookie. */
  taburan: { dari: "cookie-cokelat", bumpScale: 0.4, roughness: 0.38, clearcoat: 0.35, emissiveIntensity: 0.2 },
};

function bahanRoti(nama: NamaBahanRoti, warna: Aset["warna"]) {
  const { dari, ...rupa } = RUPA[nama];
  const foto = warna[dari];
  return new MeshPhysicalMaterial({
    map: foto,
    bumpMap: foto,
    clearcoatRoughness: 0.3,
    // Sisi yang membelakangi matahari tetap menampilkan warna asli fotonya.
    emissive: "#ffffff",
    emissiveMap: foto,
    emissiveIntensity: 0.3,
    ...rupa,
  });
}

export const semuaBahanRoti = (warna: Aset["warna"]) =>
  Object.fromEntries((Object.keys(RUPA) as NamaBahanRoti[]).map((nama) => [nama, bahanRoti(nama, warna)])) as Record<
    NamaBahanRoti,
    MeshPhysicalMaterial
  >;
