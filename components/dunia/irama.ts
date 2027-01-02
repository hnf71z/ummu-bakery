import type { RootState } from "@react-three/fiber";
import { laju, useAdegan } from "./keadaan";

/** Detik tanpa gerakan sampai tokonya dianggap diam. Lebih lama daripada perjalanan roti ke keranjang. */
const TENANG = 4;
/** Detik antargambar saat diam. Kurang sedikit dari 1/30, supaya layar 30 gambar per detik tidak ikut dikurangi. */
const JEDA = 0.03;
/**
 * Detik antargambar terpendek di HP. Layar 120 kali per detik jadi digambar tiap kali kedua, karena selebihnya hanya
 * membuat HP panas. Layar 90 kali per detik tidak ikut dikurangi.
 */
const TERSINGKAT = 0.0105;

/**
 * Selagi pembeli membaca, yang bergerak di toko tinggal debu, napas kasir, dan ayunan pelan rotinya. Saat itu cukup
 * 30 gambar per detik, supaya HP tidak panas dan baterainya tidak cepat habis. Begitu kamera bergerak atau ada yang
 * ditekan, lajunya kembali penuh.
 */
export class Irama {
  private readonly mata = new Float32Array(16);
  private ciri: unknown[] = [];
  private diam = 0;
  private tunda = 0;
  private dpr = 0;

  constructor(private readonly sentuh: boolean) {}

  /** Sudah cukup lama tidak ada yang bergerak. */
  get tenang() {
    return this.diam > TENANG;
  }

  /** Detik sejak gambar terakhir, atau 0 kalau gambar yang ini boleh dilewati. */
  lewat({ camera, size, viewport }: RootState, delta: number): number {
    const adegan = useAdegan.getState();
    const { elements } = camera.matrixWorld;
    const ciri = [adegan, size, ...Object.values(laju.putar)];
    const sama =
      ciri.every((c, i) => c === this.ciri[i]) && this.mata.every((n, i) => Math.abs(n - elements[i]) < 1e-4);
    if (!sama) {
      this.ciri = ciri;
      this.mata.set(elements);
    }
    this.diam = sama ? this.diam + delta : 0;
    this.tunda += delta;
    // Kanvas yang baru berganti ketajaman masih kosong, jadi tidak boleh dilewati.
    const kosong = viewport.dpr !== this.dpr;
    this.dpr = viewport.dpr;
    const jeda = this.tenang ? JEDA : this.sentuh ? TERSINGKAT : 0;
    if (this.tunda < jeda && !kosong) return 0;
    const lewat = this.tunda;
    this.tunda = 0;
    return lewat;
  }
}
