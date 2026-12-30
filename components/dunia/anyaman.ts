import { BufferGeometry, Color, Float32BufferAttribute, MathUtils, SRGBColorSpace, Vector3 } from "three";
import { duaSisi } from "./geometri";
import { acak } from "./tekstur";

/** Keranjang rotan dalam meter. Titik nolnya di tengah alas. */
export const ROTAN = { atas: 0.175, bawah: 0.132, tinggi: 0.145 };
const { atas, bawah, tinggi } = ROTAN;

/** Batang tegak harus genap, supaya lilitannya bergantian di depan dan di belakang. */
const TEGAK = 24;
const LILIT = 9;
const SISI = 6;

const jariJari = (y: number) => MathUtils.lerp(bawah, atas, (Math.max(0, y) / tinggi) ** 0.8);
const keluar = (t: Vector3) => new Vector3(t.x, 0, t.z).normalize();
const keliling = (n: number, titik: (sudut: number) => Vector3) =>
  Array.from({ length: n }, (_, i) => titik((i / n) * Math.PI * 2));
const melingkar = (sudut: number, r: number, y: number) => new Vector3(Math.cos(sudut) * r, y, Math.sin(sudut) * r);

class Jalinan {
  private readonly posisi: number[] = [];
  private readonly warna: number[] = [];
  private readonly urut: number[] = [];
  private readonly r = acak(17);

  /** Tiap batang rotan sedikit berbeda warnanya. */
  rona() {
    return new Color().setHSL(0.082 + this.r() * 0.018, 0.5 + this.r() * 0.12, 0.54 + this.r() * 0.11, SRGBColorSpace);
  }

  /** Satu batang sepanjang `titik`. Penampangnya lonjong: `tebal` ke arah `luar`, `lebar` ke arah tegak lurusnya. */
  batang(
    titik: Vector3[],
    tutup: boolean,
    luar: (t: Vector3) => Vector3,
    [tebal, lebar]: [number, number],
    terang: (i: number) => number = () => 1,
  ) {
    const n = titik.length;
    const awal = this.posisi.length / 3;
    const rona = this.rona();
    const [arah, samping] = [new Vector3(), new Vector3()];
    titik.forEach((t, i) => {
      const sebelum = titik[tutup ? (i - 1 + n) % n : Math.max(0, i - 1)];
      const sesudah = titik[tutup ? (i + 1) % n : Math.min(n - 1, i + 1)];
      arah.subVectors(sesudah, sebelum).normalize();
      const tegak = luar(t);
      tegak.addScaledVector(arah, -tegak.dot(arah)).normalize();
      samping.crossVectors(arah, tegak);
      const k = terang(i);
      for (let j = 0; j < SISI; j++) {
        const a = (j / SISI) * Math.PI * 2;
        const [c, s] = [Math.cos(a) * tebal, Math.sin(a) * lebar];
        this.posisi.push(t.x + tegak.x * c + samping.x * s, t.y + tegak.y * c + samping.y * s, t.z + tegak.z * c + samping.z * s);
        this.warna.push(rona.r * k, rona.g * k, rona.b * k, 1);
      }
    });
    for (let i = 0; i < (tutup ? n : n - 1); i++) {
      for (let j = 0; j < SISI; j++) {
        const [a, b] = [awal + i * SISI + j, awal + i * SISI + ((j + 1) % SISI)];
        const lanjut = (((i + 1) % n) - i) * SISI;
        this.urut.push(a, b, a + lanjut, b, b + lanjut, a + lanjut);
      }
    }
  }

  jadi() {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.posisi, 3));
    // Empat angka seperti warna di model kasir, supaya shadernya sama.
    g.setAttribute("color", new Float32BufferAttribute(this.warna, 4));
    g.setIndex(this.urut);
    g.computeVertexNormals();
    return g;
  }
}

/** Dinding anyaman, batang tegaknya, dan pinggiran yang dipilin. */
export function dindingRotan(): BufferGeometry {
  const j = new Jalinan();
  for (let baris = 0; baris < LILIT; baris++) {
    const y = 0.01 + (baris / (LILIT - 1)) * (tinggi - 0.02);
    const gelombang = (sudut: number) => Math.cos((TEGAK / 2) * sudut + baris * Math.PI);
    const n = TEGAK * 6;
    j.batang(
      keliling(n, (sudut) => melingkar(sudut, jariJari(y) + gelombang(sudut) * 0.0052, y)),
      true,
      keluar,
      [0.0032, 0.0086],
      // Bagian yang lewat di belakang batang tegak lebih gelap.
      (i) => MathUtils.lerp(0.5, 1, 0.5 + 0.5 * gelombang((i / n) * Math.PI * 2)),
    );
  }
  for (let i = 0; i < TEGAK; i++) {
    const sudut = (i / TEGAK) * Math.PI * 2;
    const titik = Array.from({ length: 8 }, (_, k) => melingkar(sudut, jariJari((k / 7) * tinggi), (k / 7) * tinggi));
    j.batang(titik, false, keluar, [0.0032, 0.0044], () => 0.8);
  }
  for (const [r, y, tebal, pilin] of [
    [atas + 0.002, tinggi + 0.003, 0.0066, 20],
    [bawah + 0.004, 0.005, 0.005, 16],
  ]) {
    for (const fase of [0, Math.PI]) {
      j.batang(
        keliling(pilin * 10, (s) => melingkar(s, r + Math.cos(pilin * s + fase) * tebal * 0.8, y + Math.sin(pilin * s + fase) * tebal * 0.8)),
        true,
        keluar,
        [tebal, tebal],
        (i) => 0.82 + 0.18 * Math.sin((i / 10) * Math.PI * 2 + fase),
      );
    }
  }
  return j.jadi();
}

/** Gagang setengah lingkaran dari dua batang yang dipilin. Titik nolnya di engselnya. */
export function gagangRotan(): BufferGeometry {
  const j = new Jalinan();
  const r = atas + 0.017;
  const depan = () => new Vector3(0, 0, 1);
  for (const fase of [0, Math.PI]) {
    const titik = Array.from({ length: 73 }, (_, i) => {
      const s = (i / 72) * Math.PI;
      const p = s * 15 + fase;
      const lebar = r + Math.cos(p) * 0.0048;
      return new Vector3(Math.cos(s) * lebar, Math.sin(s) * lebar, Math.sin(p) * 0.0048);
    });
    j.batang(titik, false, depan, [0.0056, 0.0056], (i) => 0.84 + 0.16 * Math.sin((i / 72) * Math.PI * 15 + fase));
  }
  // Ikatan di kedua ujungnya.
  for (const s of [-1, 1]) {
    for (const y of [-0.004, 0.006, 0.016]) {
      j.batang(
        keliling(16, (a) => new Vector3(s * r + Math.cos(a) * 0.0125, y, Math.sin(a) * 0.0125)),
        true,
        (t) => new Vector3(t.x - s * r, 0, t.z).normalize(),
        [0.004, 0.0052],
        () => 0.72,
      );
    }
  }
  return j.jadi();
}

/** Serbet persegi di dalam keranjang. Keempat sudutnya terjuntai melewati pinggiran. */
export function serbet(): BufferGeometry {
  const dalam: [number, number][] = [
    [0, 0.026],
    [0.05, 0.026],
    [0.1, 0.029],
    [0.124, 0.042],
    [0.141, 0.08],
    [0.157, 0.12],
    [0.166, 0.147],
    [0.173, 0.1575],
    [0.182, 0.1595],
    [0.19, 0.154],
  ];
  const JUNTAI = 6;
  const KELILING = 112;
  const baris = dalam.length + JUNTAI;
  const posisi: number[] = [];
  const uv: number[] = [];
  const urut: number[] = [];

  for (let k = 0; k < baris; k++) {
    for (let i = 0; i < KELILING; i++) {
      const s = (i / KELILING) * Math.PI * 2;
      // 0 di pinggiran, 1 di ujung kain. Sudut serbet ada di antara dua gagang.
      const turun = Math.max(0, (k - dalam.length + 1) / JUNTAI);
      const panjang = 0.014 + 0.066 * Math.abs(Math.sin(2 * s)) ** 1.7;
      const lipit = turun * (0.0062 * Math.sin(9 * s) + 0.0034 * Math.sin(14 * s + 1.3));
      const [r0, y0] = dalam[Math.min(k, dalam.length - 1)];
      const r = r0 + (turun > 0 ? 0.0035 * Math.sqrt(turun) + lipit : 0);
      const y = y0 - turun * panjang;
      posisi.push(Math.cos(s) * r, y, Math.sin(s) * r);
      // Jarak dari tengah kain, supaya kotak-kotaknya lurus seperti kain yang dilipat.
      const jarak = r0 + Math.max(0, y0 - 0.03) * 0.9 + turun * panjang;
      uv.push(Math.cos(s) * jarak, Math.sin(s) * jarak);
      const [a, b] = [k * KELILING + i, k * KELILING + ((i + 1) % KELILING)];
      if (k < baris - 1) urut.push(a, a + KELILING, b, b, a + KELILING, b + KELILING);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(posisi, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(urut);
  g.computeVertexNormals();
  return duaSisi(g);
}
