import type { RootState } from "@react-three/fiber";
import type { Mutu } from "./efek";

/**
 * Milidetik yang boleh dipakai HP untuk satu gambar. Saat kamera bergerak jaraknya 16,7 milidetik, saat toko diam 33
 * (lihat irama.ts). Sisanya untuk halaman, sudut pandang yang lebih berat, dan supaya HP tidak panas.
 */
const JATAH = { gerak: 11, diam: 16 };
/** HP secepat ini di ketajaman tertinggi masih punya tempat untuk semua yang ada di mutu penuh. */
const KENCANG = 14;
/** Beban mutu penuh dibanding mutu sedang di layar HP. */
const BEBAN_PENUH = 1.15;

/** Layar HP punya 2,6 sampai 3 titik per titik halaman. Di atas 2,5 bedanya tidak terlihat. */
const TERTAJAM = 2.5;
/** Titik kanvas terbanyak di layar sentuh, masih di bawah kanvas laptop. Membatasi tablet yang layarnya lebar. */
const TITIK_TERBANYAK = 2.3e6;
/** Ketajaman terendah yang diberikan timbangan, juga dipakai kalau HP gagal ditimbang. Urut mutu awal. */
const BIASA = [1, 1.5, 1.5] as const;

/** Di atas 1,5 bedanya tidak terlihat di laptop, padahal bebannya bertambah sepertiga. Urut mutu. */
const LAPTOP = [0.85, 1.2, 1.5] as const;

/**
 * Titik kanvas per titik halaman. Di laptop hanya mengikuti mutu. Di HP ditimbang dulu sebelum toko tampil, lalu
 * dibagi dua: setajam yang masih lancar selagi kamera bergerak, dan lebih tajam lagi begitu tokonya diam.
 */
export class Ketajaman {
  /** Untuk `dpr` di Kanvas. Isinya diganti di tempat, jadi React selalu membaca nilai yang sedang dipakai. */
  readonly rentang: [number, number];
  private gerak: number;
  private diam: number;

  constructor(
    private readonly awal: Mutu,
    readonly sentuh: boolean,
  ) {
    const muat = Math.sqrt(TITIK_TERBANYAK / (innerWidth * innerHeight));
    const puncak = Math.max(BIASA[awal], Math.min(awal === 0 ? 2 : TERTAJAM, muat));
    this.gerak = this.diam = sentuh ? Math.min(puncak, devicePixelRatio) : LAPTOP[awal];
    this.rentang = [1, this.gerak];
  }

  /**
   * `lama` adalah milidetik per gambar di ketajaman tertinggi dan mutu sedang, atau null kalau gagal ditimbang.
   * Hasilnya true kalau HP ini cukup kencang untuk mutu penuh.
   */
  timbang(lama: number | null): boolean {
    const kencang = this.awal > 0 && lama !== null && lama <= KENCANG;
    const puncak = this.diam;
    const biasa = Math.min(puncak, BIASA[this.awal]);
    const beban = lama === null ? Infinity : lama * (kencang ? BEBAN_PENUH : 1);
    const muat = (jatah: number) => Math.min(puncak, Math.max(biasa, puncak * Math.sqrt(jatah / beban)));
    this.gerak = muat(JATAH.gerak);
    this.diam = muat(JATAH.diam);
    return kencang;
  }

  /** Dipanggil saat toko ternyata tersendat, dengan mutu yang baru. */
  turun(mutu: Mutu) {
    if (this.sentuh) {
      this.gerak = Math.max(1, this.gerak * 0.75);
      this.diam = Math.max(this.gerak, this.diam * 0.8);
    } else {
      this.gerak = this.diam = LAPTOP[mutu];
    }
  }

  /** Tidak ada lagi yang bisa dikurangi. */
  mentok(mutu: Mutu) {
    return mutu === 0 && (!this.sentuh || this.diam <= 1);
  }

  /** Dipanggil tepat sebelum menggambar. Kanvas yang berganti ukuran menjadi kosong sampai digambar lagi. */
  pakai({ viewport, setDpr }: Pick<RootState, "viewport" | "setDpr">, tenang: boolean) {
    this.rentang[1] = tenang ? this.diam : this.gerak;
    if (viewport.dpr !== Math.min(Math.max(1, devicePixelRatio), this.rentang[1])) setDpr(this.rentang);
  }
}
