import type { RootState } from "@react-three/fiber";
import { laju, useAdegan } from "./keadaan";

/** Detik tanpa gerakan sampai tokonya dianggap diam. Lebih lama daripada perjalanan roti ke keranjang. */
const TENANG = 4;
/** Detik antargambar saat diam. Kurang sedikit dari 1/30, supaya layar 30 gambar per detik tidak ikut dikurangi. */
const JEDA = 0.03;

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

  /** Detik sejak gambar terakhir, atau 0 kalau gambar yang ini boleh dilewati. */
  lewat({ camera, size, viewport }: RootState, delta: number): number {
    const adegan = useAdegan.getState();
    const { elements } = camera.matrixWorld;
    const ciri = [adegan, size, viewport.dpr, ...Object.values(laju.putar)];
    const sama =
      ciri.every((c, i) => c === this.ciri[i]) && this.mata.every((n, i) => Math.abs(n - elements[i]) < 1e-4);
    if (!sama) {
      this.ciri = ciri;
      this.mata.set(elements);
    }
    this.diam = sama ? this.diam + delta : 0;
    this.tunda += delta;
    if (this.diam > TENANG && this.tunda < JEDA) return 0;
    const lewat = this.tunda;
    this.tunda = 0;
    return lewat;
  }
}
