import { rupiah } from "./format";
import type { Produk, RekapHari } from "./jenis";
import { jumlahkan, type Terjual } from "./pendapatan";
import { angkaTanggal, bulanDari, namaBulan, namaHari, panjangBulan, selisihHari, tambahBulan, tambahHari, tanggalBulan } from "./tanggal";

/** Saran baru disusun setelah ada penjualan di hari sebanyak ini. */
export const HARI_MIN = 14;
/** Dipakai kalau bulan yang berjalan belum punya cukup hari penjualan. */
export const JENDELA = 30;
const HARI_DEPAN = 4;
/** Banyaknya kotak paling panjang dalam satu baris loyang. */
const KOTAK_MAKS = 15;
/** Roti selebihnya disebut dalam satu baris, supaya yang paling mendesak tetap menonjol. */
const LOYANG_MAKS = 3;
/** Hari yang hanya sedikit di atas rata-rata belum disebut ramai. */
const AMBANG_RAMAI = 1.05;
/** Selisih terkecil antara hari ramai dan hari biasa yang masih layak dijadikan saran. */
const BEDA_RAMAI = 1.2;
const BATAS_SEPI = 0.5;

export const HARI_URUT = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

export type Loyang = Pick<Produk, "slug" | "nama" | "foto_url" | "stok"> & {
  hari: { tanggal: string; qty: number }[];
  total: number;
  perlu: number;
  /** Hari saat stoknya habis menurut perkiraan. Null kalau cukup sampai hari terakhir. */
  habis: string | null;
  /** Hari pertama yang stoknya kurang, jadi roti tambahannya harus siap sebelum hari itu. */
  kurangMulai: string | null;
};
export type InsightStok = {
  cukup: boolean;
  hari: string[];
  loyang: Loyang[];
  /** Roti lain yang juga kurang tetapi tidak mendapat loyang sendiri. */
  lainnya: Loyang[];
  /** Banyaknya roti yang diwakili satu kotak. */
  satuan: number;
  teramai: string;
};
export type KelompokHari = { hari: { nama: string; uang: number }[]; ramai: boolean; nama: string; rata: number };
/** Dua kelompok kalau ada hari yang jelas lebih ramai, satu kalau tiap hari hampir sama. */
export type InsightHari = { kelompok: KelompokHari[]; sambung: boolean; puncak: number };
export type InsightSepi = {
  tanggal: string;
  uang: number;
  rata: number;
  banding: { tanggal: string; uang: number }[];
  hilang: string[];
};
type Tawaran = { nama: string; harga: number; qty: number };
export type InsightPorsi = { isi: Terjual[]; laku: Tawaran; tawarkan: Tawaran };

export type Insight = {
  nota: number;
  rentang: string;
  /** "di Desember" atau "selama 30 hari terakhir", untuk menjelaskan asal rata-ratanya. */
  masa: string;
  bulan: string | null;
  judul: string;
  stok: InsightStok | null;
  hari: InsightHari;
  sepi: InsightSepi | null;
  porsi: InsightPorsi | null;
};
export type HasilInsight = { cukup: false; hariTerjual: number } | ({ cukup: true } & Insight);

/**
 * Rentang rekap yang dibutuhkan hitungInsight. Hari ini tidak ikut, karena penjualannya belum selesai dan akan
 * membuat rata-ratanya tampak turun.
 */
export function rentangInsight(kini: string) {
  const sampai = tambahHari(kini, -1);
  const [bulanLalu, duaJendela] = [`${tambahBulan(bulanDari(sampai), -1)}-01`, tambahHari(sampai, 1 - 2 * JENDELA)];
  return { dari: bulanLalu < duaJendela ? bulanLalu : duaJendela, sampai };
}

/** "croissant, brownies, dan cookie cokelat" */
export function gabungKata(kata: string[]): string {
  if (kata.length < 3) return kata.join(" dan ");
  return `${kata.slice(0, -1).join(", ")}, dan ${kata.at(-1)}`;
}

/** "Jumat sampai Minggu" untuk hari yang berurutan, selain itu disebut satu per satu. */
export function namaKelompok(hari: string[]): string {
  const awal = HARI_URUT.indexOf(hari[0]);
  const berurutan = hari.every((h, i) => HARI_URUT[awal + i] === h);
  return berurutan && hari.length > 2 ? `${hari[0]} sampai ${hari.at(-1)}` : gabungKata(hari);
}

/** "1 sampai 23 Desember 2026" */
function rentangPanjang(dari: string, sampai: string): string {
  const [tahunDari, tahun] = [dari.slice(0, 4), sampai.slice(0, 4)];
  if (bulanDari(dari) === bulanDari(sampai)) return `${angkaTanggal(dari)} sampai ${tanggalBulan(sampai)} ${tahun}`;
  return `${tanggalBulan(dari)}${tahunDari === tahun ? "" : ` ${tahunDari}`} sampai ${tanggalBulan(sampai)} ${tahun}`;
}

/** Rata-rata uang dibulatkan ke ribuan terdekat, supaya tidak tampak lebih teliti dari yang sebenarnya. */
const bulatRibuan = (uang: number) => Math.round(uang / 1000) * 1000;
const rata = (nilai: number[]) => (nilai.length ? nilai.reduce((t, n) => t + n, 0) / nilai.length : 0);

export function hitungInsight(rekap: RekapHari[], produk: Produk[], kini: string): HasilInsight {
  const { sampai } = rentangInsight(kini);
  const antara = (dari: string, akhir: string) => rekap.filter((h) => h.nota > 0 && h.tanggal >= dari && h.tanggal <= akhir);

  const bulan = bulanDari(sampai);
  const sebulan = antara(`${bulan}-01`, sampai).length >= HARI_MIN;
  const dari = sebulan ? `${bulan}-01` : tambahHari(sampai, 1 - JENDELA);
  const terjual = antara(dari, sampai);
  if (terjual.length < HARI_MIN) return { cukup: false, hariTerjual: terjual.length };

  // Hari sebelum penjualan pertama dilewati, supaya toko yang baru buka tidak terlihat sepi.
  const pertama = rekap.reduce((t, h) => (h.nota > 0 && h.tanggal < t ? h.tanggal : t), sampai);
  const mulai = pertama > dari ? pertama : dari;
  const harian = Array.from({ length: selisihHari(mulai, sampai) + 1 }, (_, i) => {
    const tanggal = tambahHari(mulai, i);
    return { tanggal, nama: namaHari(tanggal), ...jumlahkan(terjual.filter((h) => h.tanggal === tanggal)) };
  });
  const total = jumlahkan(terjual, produk.map((p) => p.slug));

  const akhirBulan = angkaTanggal(sampai) === panjangBulan(bulan);
  const lalu = sebulan
    ? antara(`${tambahBulan(bulan, -1)}-01`, akhirBulan ? tambahHari(dari, -1) : `${tambahBulan(bulan, -1)}-${sampai.slice(8)}`)
    : antara(tambahHari(dari, -JENDELA), tambahHari(dari, -1));

  return {
    cukup: true,
    nota: total.nota,
    rentang: rentangPanjang(mulai, sampai),
    masa: sebulan ? `di ${namaBulan(bulan, false)}` : `selama ${JENDELA} hari terakhir`,
    bulan: sebulan ? bulan : null,
    judul: judulPembuka(
      sebulan ? `Penjualan ${namaBulan(bulan, false)}` : `Penjualan ${JENDELA} hari terakhir`,
      sebulan
        ? `${akhirBulan ? "" : "tanggal yang sama di "}${namaBulan(tambahBulan(bulan, -1), false)}`
        : `${JENDELA} hari sebelumnya`,
      total.uang,
      // Masa lalu yang penjualannya baru sebentar tidak adil dijadikan pembanding.
      lalu.length >= Math.min(HARI_MIN, terjual.length) ? jumlahkan(lalu).uang : null,
    ),
    stok: hitungStok(harian, produk, kini),
    hari: hitungHari(harian),
    sepi: hitungSepi(harian, sampai),
    porsi: hitungPorsi(total.isi, produk),
  };
}

function judulPembuka(subjek: string, pembanding: string, uang: number, lalu: number | null): string {
  if (lalu === null) return `${subjek} ${rupiah(uang)}`;
  if (uang === lalu) return `${subjek} sama besar dengan ${pembanding}`;
  return `${subjek} ${uang > lalu ? "naik" : "turun"} ${rupiah(Math.abs(uang - lalu))} dibanding ${pembanding}`;
}

type Harian = { tanggal: string; nama: string; uang: number; isi: Terjual[] };
const qtyDari = (h: Harian, slug: string) => h.isi.find((i) => i.slug === slug)?.qty ?? 0;

function hitungStok(harian: Harian[], produk: Produk[], kini: string): InsightStok | null {
  const hari = Array.from({ length: HARI_DEPAN }, (_, i) => tambahHari(kini, i + 1));
  const semua = produk
    .filter((p) => p.aktif)
    .map(({ slug, nama, foto_url, stok }): Loyang => {
      const perkiraan = hari.map((tanggal) => ({
        tanggal,
        qty: Math.ceil(rata(harian.filter((h) => h.nama === namaHari(tanggal)).map((h) => qtyDari(h, slug)))),
      }));
      const jumlah = perkiraan.reduce((t, h) => t + h.qty, 0);
      const terpakai = perkiraan.map((_, i) => perkiraan.slice(0, i + 1).reduce((t, h) => t + h.qty, 0));
      return {
        slug,
        nama,
        foto_url,
        stok,
        hari: perkiraan,
        total: jumlah,
        perlu: Math.max(0, jumlah - stok),
        habis: hari[terpakai.findIndex((n) => n >= stok)] ?? null,
        kurangMulai: hari[terpakai.findIndex((n) => n > stok)] ?? null,
      };
    })
    .filter((l) => l.total > 0);
  if (semua.length === 0) return null;

  const kurang = semua.filter((l) => l.perlu > 0).sort((a, b) => b.perlu - a.perlu);
  const cukup = kurang.length === 0;
  const urut = cukup ? [...semua].sort((a, b) => a.stok - a.total - (b.stok - b.total)) : kurang;
  const loyang = urut.slice(0, LOYANG_MAKS);
  const terpanjang = Math.max(...loyang.flatMap((l) => l.hari.map((h) => h.qty)));
  const perHari = hari.map((tanggal, i) => ({ tanggal, qty: semua.reduce((t, l) => t + l.hari[i].qty, 0) }));
  return {
    cukup,
    hari,
    loyang,
    lainnya: cukup ? [] : urut.slice(LOYANG_MAKS),
    satuan: satuanKotak(terpanjang),
    teramai: perHari.reduce((t, h) => (h.qty > t.qty ? h : t)).tanggal,
  };
}

/** 1, 2, 5, 10, 20, 50, dan seterusnya, yang pertama membuat baris terpanjang muat. */
function satuanKotak(terpanjang: number): number {
  for (let puluhan = 1; ; puluhan *= 10)
    for (const n of [1, 2, 5]) if (Math.ceil(terpanjang / (n * puluhan)) <= KOTAK_MAKS) return n * puluhan;
}

/** Banyak kotak untuk tiap hari. Stok dihabiskan dari hari yang paling dekat. */
export function susunKotak({ hari, stok }: Pick<Loyang, "hari" | "stok">, satuan: number) {
  let sisa = stok;
  return hari.map(({ tanggal, qty }) => {
    const ada = Math.min(sisa, qty);
    sisa -= ada;
    const kotak = Math.ceil(qty / satuan);
    return { tanggal, qty, ada, kotak, penuh: ada === qty ? kotak : Math.floor(ada / satuan) };
  });
}

function hitungHari(harian: Harian[]): InsightHari {
  const uangHari = (nama: string) => harian.filter((h) => h.nama === nama).map((h) => h.uang);
  const semua = HARI_URUT.map((nama) => ({ nama, uang: bulatRibuan(rata(uangHari(nama))) }));
  const kelompok = (hari: typeof semua, ramai: boolean): KelompokHari => ({
    hari,
    ramai,
    nama: namaKelompok(hari.map((h) => h.nama)),
    rata: bulatRibuan(rata(hari.flatMap((h) => uangHari(h.nama)))),
  });
  const puncak = Math.max(...semua.map((h) => h.uang));
  const ambang = rata(semua.map((h) => h.uang)) * AMBANG_RAMAI;
  const [ramai, biasa] = [semua.filter((h) => h.uang > ambang), semua.filter((h) => h.uang <= ambang)];
  if (ramai.length === 0) return { kelompok: [kelompok(semua, true)], sambung: true, puncak };

  const dua = [kelompok(biasa, false), kelompok(ramai, true)];
  if (dua[1].rata < dua[0].rata * BEDA_RAMAI) return { kelompok: [kelompok(semua, true)], sambung: true, puncak };
  if (ramai[0].nama === HARI_URUT[0]) dua.reverse();
  const urutan = dua.flatMap((k) => k.hari.map((h) => h.nama));
  return { kelompok: dua, sambung: urutan.every((h, i) => h === HARI_URUT[i]), puncak };
}

/** Satu hari di dua minggu terakhir yang penjualannya jauh di bawah hari yang sama di minggu lain. */
function hitungSepi(harian: Harian[], sampai: string): InsightSepi | null {
  const calon = harian
    .filter((h) => selisihHari(h.tanggal, sampai) < 14)
    .map((h) => {
      const lain = harian.filter((x) => x.nama === h.nama && x.tanggal !== h.tanggal);
      return { h, lain, rata: rata(lain.map((x) => x.uang)) };
    })
    .filter((c) => c.lain.length >= 2 && c.h.uang < c.rata * BATAS_SEPI)
    .sort((a, b) => b.rata - b.h.uang - (a.rata - a.h.uang));
  if (calon.length === 0) return null;
  const { h, lain, rata: biasanya } = calon[0];
  const roti = jumlahkan(lain.map((x) => ({ tanggal: x.tanggal, nota: 1, isi: x.isi }))).isi;
  return {
    tanggal: h.tanggal,
    uang: h.uang,
    rata: bulatRibuan(biasanya),
    banding: [...lain.slice(-3), h]
      .sort((a, b) => a.tanggal.localeCompare(b.tanggal))
      .map(({ tanggal, uang }) => ({ tanggal, uang })),
    hilang: roti.filter((i) => i.qty / lain.length >= 1 && qtyDari(h, i.slug) === 0).map((i) => i.nama),
  };
}

/** Roti yang paling laku, dan roti termahal selain itu yang bisa ditawarkan bersamanya. */
function hitungPorsi(isi: Terjual[], produk: Produk[]): InsightPorsi | null {
  if (isi.filter((i) => i.qty > 0).length < 2) return null;
  const dijual = produk
    .filter((p) => p.aktif)
    .map(({ slug, nama, harga }) => ({ nama, harga, qty: isi.find((i) => i.slug === slug)?.qty ?? 0 }))
    .sort((a, b) => b.qty - a.qty);
  const [laku, ...lain] = dijual;
  if (!laku?.qty || lain.length === 0) return null;
  return { isi, laku, tawarkan: lain.reduce((t, p) => (p.harga > t.harga ? p : t)) };
}
