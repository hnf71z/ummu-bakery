import { BufferAttribute, BufferGeometry, Float32BufferAttribute, Matrix4, Quaternion, Vector3 } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

/**
 * Pembaca GLB untuk berkas di `public/dunia`, yang semuanya dibuat dengan perintah di DESIGN.md. GLTFLoader milik
 * three.js membaca semua jenis GLB, termasuk animasi dan bahan, dan ukurannya belasan kali lipat.
 */

/** Bagian format glTF 2.0 yang dipakai berkas itu. */
type Gltf = {
  scene?: number;
  scenes: { nodes: number[] }[];
  nodes: {
    name?: string;
    mesh?: number;
    children?: number[];
    matrix?: number[];
    translation?: [number, number, number];
    rotation?: [number, number, number, number];
    scale?: [number, number, number];
  }[];
  meshes: { primitives: { attributes: Record<string, number>; indices: number; material?: number }[] }[];
  materials?: { name?: string }[];
  accessors: {
    bufferView: number;
    byteOffset?: number;
    componentType: keyof typeof ANGKA;
    normalized?: boolean;
    count: number;
    type: keyof typeof LEBAR;
  }[];
  bufferViews: {
    byteStride?: number;
    extensions: {
      EXT_meshopt_compression: {
        byteOffset?: number;
        byteLength: number;
        byteStride: number;
        count: number;
        mode: string;
        filter?: string;
      };
    };
  }[];
};

const LEBAR = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const ANGKA = {
  5120: Int8Array,
  5121: Uint8Array,
  5122: Int16Array,
  5123: Uint16Array,
  5125: Uint32Array,
  5126: Float32Array,
};
/** Pembagi bilangan bulat yang mewakili -1 sampai 1. */
const PENUH: Record<number, number> = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };
const NAMA: Record<string, string> = { POSITION: "position", NORMAL: "normal", TEXCOORD_0: "uv", COLOR_0: "color" };

export type BagianGlb = { nama: string; bahan: string; geometri: BufferGeometry };

export async function bacaGlb(isi: ArrayBuffer): Promise<BagianGlb[]> {
  const kepala = new DataView(isi);
  const panjang = kepala.getUint32(12, true);
  const gltf: Gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(isi, 20, panjang)));
  const awalData = 20 + panjang + 8;

  await MeshoptDecoder.ready;
  const potongan = gltf.bufferViews.map(({ extensions: { EXT_meshopt_compression: k } }) => {
    const hasil = new Uint8Array(k.count * k.byteStride);
    const asal = new Uint8Array(isi, awalData + (k.byteOffset ?? 0), k.byteLength);
    MeshoptDecoder.decodeGltfBuffer(hasil, k.count, k.byteStride, asal, k.mode, k.filter);
    return hasil.buffer;
  });

  /** Nilai sebuah atribut sebagai Float32, karena kasir lebih tinggi daripada jangkauan bilangan terkompresinya. */
  const atribut = (nomor: number) => {
    const a = gltf.accessors[nomor];
    const Jenis = ANGKA[a.componentType];
    const lebar = LEBAR[a.type];
    const asal = new Jenis(potongan[a.bufferView], a.byteOffset ?? 0);
    const langkah = (gltf.bufferViews[a.bufferView].byteStride ?? lebar * Jenis.BYTES_PER_ELEMENT) / Jenis.BYTES_PER_ELEMENT;
    const pembagi = a.normalized ? PENUH[a.componentType] : 1;
    const hasil = new Float32Array(a.count * lebar);
    for (let i = 0; i < a.count; i++) {
      for (let k = 0; k < lebar; k++) {
        const n = asal[i * langkah + k] / pembagi;
        hasil[i * lebar + k] = a.normalized ? Math.max(n, -1) : n;
      }
    }
    return new Float32BufferAttribute(hasil, lebar);
  };
  const urutan = (nomor: number) => {
    const a = gltf.accessors[nomor];
    return new BufferAttribute(new ANGKA[a.componentType](potongan[a.bufferView], a.byteOffset ?? 0, a.count), 1);
  };

  const hasil: BagianGlb[] = [];
  const telusuri = (nomor: number, induk: Matrix4) => {
    const n = gltf.nodes[nomor];
    const letak = n.matrix
      ? new Matrix4().fromArray(n.matrix)
      : new Matrix4().compose(
          new Vector3(...(n.translation ?? [0, 0, 0])),
          new Quaternion(...(n.rotation ?? [0, 0, 0, 1])),
          new Vector3(...(n.scale ?? [1, 1, 1])),
        );
    letak.premultiply(induk);
    for (const p of n.mesh === undefined ? [] : gltf.meshes[n.mesh].primitives) {
      const geometri = new BufferGeometry().setIndex(urutan(p.indices));
      for (const [nama, a] of Object.entries(p.attributes)) geometri.setAttribute(NAMA[nama], atribut(a));
      hasil.push({
        nama: n.name ?? "",
        bahan: gltf.materials?.[p.material ?? 0]?.name ?? "",
        geometri: geometri.applyMatrix4(letak),
      });
    }
    n.children?.forEach((anak) => telusuri(anak, letak));
  };
  gltf.scenes[gltf.scene ?? 0].nodes.forEach((n) => telusuri(n, new Matrix4()));
  return hasil;
}
