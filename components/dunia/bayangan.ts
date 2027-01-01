import { SkinnedMesh, type Object3D, type Scene } from "three";

/** Geseran terkecil yang dihitung, dalam meter. Satu titik peta bayangan lebarnya 3 sampai 6 milimeter. */
const GESERAN = 0.0025;
/** Jarak titik uji dari pusat benda, dalam satuan benda itu sendiri, supaya putaran juga terasa. */
const LENGAN = 0.3;

function catat(daftar: number[], { id, matrixWorld: { elements: e } }: Object3D) {
  // Nomornya ikut dicatat, supaya benda yang diganti di tempat yang sama juga terbaca.
  daftar.push(id);
  for (let s = 0; s < 3; s++) daftar.push(e[12 + s], e[12 + s] + e[s] * LENGAN, e[12 + s] + e[4 + s] * LENGAN);
}

/**
 * Menggambar peta bayangan sama beratnya dengan menggambar seluruh toko, padahal hampir semua bendanya diam.
 * Penjaga ini mencatat letak semua benda yang berbayang, lalu memberi tahu kapan petanya perlu digambar ulang.
 * Lampunya ikut dicatat, karena lampu baru membawa peta yang masih kosong. Geometri yang diubah titiknya tidak
 * terbaca. Lengan baju kasir tetap benar karena telapaknya ikut bergerak.
 */
export class PenjagaBayangan {
  private lama: number[] = [];
  private kini: number[] = [];
  private baruSaja = false;

  /** True kalau ada yang muncul, hilang, atau bergeser sejak terakhir kali true. Matriks dunia harus sudah dihitung. */
  berubah(adegan: Scene): boolean {
    // Paling sering di tiap gambar kedua. Bayangan yang terlambat satu gambar tidak terlihat.
    if (this.baruSaja) {
      this.baruSaja = false;
      return false;
    }
    const { lama, kini } = this;
    kini.length = 0;
    adegan.traverseVisible((o) => {
      if (!o.castShadow) return;
      if (o instanceof SkinnedMesh) o.skeleton.bones.forEach((tulang) => catat(kini, tulang));
      else catat(kini, o);
    });
    if (kini.length === lama.length && kini.every((n, i) => Math.abs(n - lama[i]) < GESERAN)) return false;
    [this.lama, this.kini] = [kini, lama];
    this.baruSaja = true;
    return true;
  }
}
