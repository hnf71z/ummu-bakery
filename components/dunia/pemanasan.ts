import {
  BackSide,
  DataTexture,
  DoubleSide,
  FrontSide,
  Group,
  InstancedMesh,
  Light,
  Mesh,
  MeshDepthMaterial,
  OrthographicCamera,
  PlaneGeometry,
  Points,
  SkinnedMesh,
  type Camera,
  type Material,
  type MeshStandardMaterial,
  type Object3D,
  type Scene,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from "three";

/** Layer khusus pemanasan. Kamera toko hanya melihat layer 0, jadi gambar ujinya tidak pernah terlihat. */
const LAYER_UJI = 1;

/**
 * Gambar putih satu titik untuk bahan yang warnanya polos. Rupanya tidak berubah, tetapi shader untuk bahan polos dan
 * bahan bergambar jadi satu. Merakit shader adalah bagian terlama di kunjungan pertama.
 */
const POLOS = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
POLOS.needsUpdate = true;

/** Memberi browser kesempatan menggambar halaman dan menanggapi sentuhan. */
export const napas = () => new Promise<void>((lanjut) => setTimeout(lanjut, 0));

/** Menunggu kartu grafis menyelesaikan semua perintahnya, tanpa menahan halaman. */
function tungguKartuGrafis(gl: WebGLRenderer): Promise<void> {
  const c = gl.getContext() as WebGL2RenderingContext;
  const tanda = c.fenceSync(c.SYNC_GPU_COMMANDS_COMPLETE, 0);
  c.flush();
  return new Promise((selesai) => {
    const periksa = () => {
      if (tanda && !c.isContextLost() && c.getSyncParameter(tanda, c.SYNC_STATUS) !== c.SIGNALED) {
        setTimeout(periksa, 4);
        return;
      }
      c.deleteSync(tanda);
      selesai();
    };
    setTimeout(periksa, 0);
  });
}

/**
 * Milidetik yang diperlukan untuk satu gambar, atau null kalau halamannya sedang tidak dibuka. Dipakai yang tercepat,
 * karena hitungannya ikut panjang kalau halaman sedang sibuk.
 */
export async function timbang(gl: WebGLRenderer, gambar: () => void): Promise<number | null> {
  // Gambar pertama masih menyiapkan bahan, jadi tidak dihitung.
  gambar();
  await tungguKartuGrafis(gl);
  let tercepat = Infinity;
  let total = 0;
  for (let jumlah = 2; jumlah <= 8 && total < 60; jumlah *= 2) {
    const mulai = performance.now();
    for (let i = 0; i < jumlah; i++) gambar();
    await tungguKartuGrafis(gl);
    const lama = performance.now() - mulai;
    total += lama;
    tercepat = Math.min(tercepat, lama / jumlah);
  }
  return document.hidden ? null : tercepat;
}

/**
 * Merakit shader di belakang layar. Yang dititipkan bersamaan dikerjakan kartu grafis sekaligus, sedangkan shader
 * yang belum dititipkan membekukan halaman saat pertama kali dipakai. `tujuan` ikut menentukan isi shadernya.
 */
export function rakit(gl: WebGLRenderer, benda: Object3D, kamera: Camera, tujuan: WebGLRenderTarget | null, scene?: Scene) {
  gl.setRenderTarget(tujuan);
  const siap = gl.compileAsync(benda, kamera, scene);
  gl.setRenderTarget(null);
  return siap;
}

/** Seperti `rakit`, untuk bahan yang menutup seluruh layar seperti efek dan salinan gambar. */
export function rakitLayar(gl: WebGLRenderer, bahan: Material[], tujuan: WebGLRenderTarget | null) {
  // Tanpa arah permukaan, seperti segitiga yang dipakai postprocessing. Kalau tidak, shadernya dianggap lain.
  const persegi = new PlaneGeometry(2, 2).deleteAttribute("normal");
  return rakit(gl, new Group().add(...bahan.map((b) => new Mesh(persegi, b))), new OrthographicCamera(), tujuan);
}

/** Sisi benda yang digambar three.js ke peta bayangan. */
const SISI_BAYANGAN = { [FrontSide]: BackSide, [BackSide]: FrontSide, [DoubleSide]: DoubleSide };

type Pemanasan = {
  gl: WebGLRenderer;
  scene: Scene;
  camera: Camera;
  /** Harus sejenis dengan kanvas utama. Kartu grafis menyiapkan bahan sendiri-sendiri untuk tiap jenis kanvas. */
  tujuan: WebGLRenderTarget;
  saatMaju: (bagian: number) => void;
  batal: () => boolean;
};

/**
 * Kartu grafis baru menyiapkan sebuah bahan saat bahan itu pertama kali digambar. Di kunjungan pertama, menyiapkan
 * semuanya dalam satu gambar membekukan halaman beberapa detik. Karena itu tiap bahan digambar sekali di balik layar,
 * bergantian, begitu shadernya selesai dirakit. Cahaya dan scene.environment harus sudah terpasang.
 */
export async function panaskan({ gl, scene, camera, tujuan, saatMaju, batal }: Pemanasan): Promise<void> {
  const kelompok = new Map<string, Object3D[]>();
  const bayangan = new Map<string, Mesh>();
  scene.traverse((o) => {
    if (o instanceof Light) o.layers.enable(LAYER_UJI);
    if (!(o instanceof Mesh || o instanceof Points)) return;
    const bahan = o.material as MeshStandardMaterial;
    if (bahan.map === null) bahan.map = POLOS;
    const cara = `${o instanceof InstancedMesh} ${o instanceof SkinnedMesh}`;
    const isi = kelompok.get(`${bahan.uuid} ${cara}`);
    if (isi) isi.push(o);
    else kelompok.set(`${bahan.uuid} ${cara}`, [o]);

    // Shader bayangan dibuat sendiri oleh three.js, baru saat dipakai. Kembarannya dititipkan lebih dulu di sini.
    const jenis = `${bahan.side} ${cara}`;
    if (!o.castShadow || bayangan.has(jenis)) return;
    const kembaran = o.clone(false) as Mesh;
    kembaran.material = new MeshDepthMaterial({ map: POLOS, side: SISI_BAYANGAN[bahan.side] });
    bayangan.set(jenis, kembaran);
  });
  rakit(gl, new Group().add(...bayangan.values()), camera, tujuan, scene);
  rakit(gl, scene, camera, tujuan);

  // Kotak pandang selebar toko, supaya tidak ada benda yang dilewati karena berada di luar layar.
  const uji = new OrthographicCamera(-40, 40, 40, -40, -40, 40);
  uji.layers.set(LAYER_UJI);
  let selesai = 0;
  // Selama kartu grafisnya cepat, misalnya di kunjungan berikutnya, jumlah yang digambar sekali jalan digandakan.
  let [jatah, sisa] = [1, 1];
  for (const isi of kelompok.values()) {
    await rakit(gl, isi[0], camera, tujuan, scene);
    if (batal()) return;

    const tersembunyi: Object3D[] = [];
    for (const benda of isi) {
      benda.layers.enable(LAYER_UJI);
      for (let b: Object3D | null = benda; b; b = b.parent) {
        if (b.visible) continue;
        b.visible = true;
        tersembunyi.push(b);
      }
    }
    gl.shadowMap.needsUpdate = true;
    gl.setRenderTarget(tujuan);
    gl.render(scene, uji);
    gl.setRenderTarget(null);
    for (const benda of isi) benda.layers.disable(LAYER_UJI);
    for (const b of tersembunyi) b.visible = false;

    selesai++;
    if (--sisa > 0) continue;
    const mulai = performance.now();
    await tungguKartuGrafis(gl);
    if (batal()) return;
    jatah = performance.now() - mulai < 20 ? jatah * 2 : 1;
    sisa = jatah;
    saatMaju(selesai / kelompok.size);
  }
  for (const b of bayangan.values()) (b.material as Material).dispose();
}
