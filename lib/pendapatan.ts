import type { RekapHari } from "./jenis";
import { panjangBulan } from "./tanggal";

export type Terjual = { slug: string; nama: string; qty: number; uang: number };
export type Ringkas = { uang: number; nota: number; isi: Terjual[] };

/** Menjumlahkan beberapa hari menjadi satu ringkasan. Urutan rotinya mengikuti `urutan`. */
export function jumlahkan(hari: RekapHari[], urutan: string[] = []): Ringkas {
  const isi = new Map<string, Terjual>();
  let nota = 0;
  for (const h of hari) {
    nota += h.nota;
    for (const i of h.isi) {
      const t = isi.get(i.slug) ?? { slug: i.slug, nama: i.nama, qty: 0, uang: 0 };
      t.qty += i.qty;
      t.uang += i.uang;
      isi.set(i.slug, t);
    }
  }
  const letak = (slug: string) => (urutan.includes(slug) ? urutan.indexOf(slug) : urutan.length);
  const daftar = [...isi.values()].sort((a, b) => letak(a.slug) - letak(b.slug));
  return { uang: daftar.reduce((t, i) => t + i.uang, 0), nota, isi: daftar };
}

/** Satu baris untuk setiap tanggal di bulan itu, termasuk hari yang kosong. */
export function hariSebulan(bulan: string, hari: RekapHari[], urutan: string[]) {
  return Array.from({ length: panjangBulan(bulan) }, (_, i) => {
    const tanggal = `${bulan}-${String(i + 1).padStart(2, "0")}`;
    return { tanggal, ...jumlahkan(hari.filter((h) => h.tanggal === tanggal), urutan) };
  });
}

/** Membulatkan persen dengan sisa terbesar, supaya jumlahnya selalu 100. */
export function persen(nilai: number[]): number[] {
  const total = nilai.reduce((t, n) => t + n, 0);
  if (total === 0) return nilai.map(() => 0);
  const tepat = nilai.map((n) => (n * 100) / total);
  const bulat = tepat.map(Math.floor);
  const sisa = 100 - bulat.reduce((t, n) => t + n, 0);
  tepat
    .map((n, i) => [n % 1, i] as const)
    .sort((a, b) => b[0] - a[0])
    .slice(0, sisa)
    .forEach(([, i]) => (bulat[i] += 1));
  return bulat;
}

/** Paling banyak empat roti yang punya warna sendiri. Sisanya digabung. */
export const WARNA_MAKS = 4;
export const LAINNYA = "lainnya";

/** Warna mengikuti urutan produk di katalog, bukan peringkat, supaya satu roti selalu berwarna sama di bulan mana pun. */
export function warnaProduk(slug: string, urutan: string[]): string {
  const i = urutan.indexOf(slug);
  return i >= 0 && i < WARNA_MAKS ? `var(--chart-${i + 1})` : "var(--chart-lain)";
}

/** Menggabungkan roti yang tidak punya warna sendiri menjadi "Lainnya". */
export function gabungkan(isi: Terjual[], urutan: string[]): Terjual[] {
  const punya = isi.filter((i) => urutan.indexOf(i.slug) >= 0 && urutan.indexOf(i.slug) < WARNA_MAKS);
  const sisa = isi.filter((i) => !punya.includes(i));
  if (sisa.length === 0) return punya;
  return [
    ...punya,
    {
      slug: LAINNYA,
      nama: "Lainnya",
      qty: sisa.reduce((t, i) => t + i.qty, 0),
      uang: sisa.reduce((t, i) => t + i.uang, 0),
    },
  ];
}

const KOLOM_MAKS = 3;

/** Kolom roti di tabel: paling banyak tiga yang paling laku, sisanya dijumlahkan di kolom Lainnya. */
export function daftarKolom(isi: Terjual[]): { slug: string; nama: string }[] {
  if (isi.length <= KOLOM_MAKS) return isi.map(({ slug, nama }) => ({ slug, nama }));
  const laku = [...isi].sort((a, b) => b.qty - a.qty).slice(0, KOLOM_MAKS - 1);
  return [...isi.filter((i) => laku.includes(i)).map(({ slug, nama }) => ({ slug, nama })), { slug: LAINNYA, nama: "Lainnya" }];
}

export function jumlahKolom(slug: string, kolom: { slug: string }[], isi: Terjual[]): number {
  return isi
    .filter((i) => (slug === LAINNYA ? !kolom.some((k) => k.slug === i.slug) : i.slug === slug))
    .reduce((t, i) => t + i.qty, 0);
}
