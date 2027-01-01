import { z } from "zod";
import { rupiah } from "./format";
import { gabungKata, HARI_URUT, type Insight, type InsightHari, type InsightPorsi, type InsightSepi, type InsightStok } from "./insight";
import { namaBulan, namaHari, tanggalBulan } from "./tanggal";

export const daftarTopik = ["stok", "sepi", "tawaran"] as const;
export type Topik = (typeof daftarTopik)[number];

const KALIMAT_MAKS = 150;

/** Kalimat AI yang tersimpan. `kunci` mencatat keadaan yang dibahas, supaya kalimat lama tidak dipakai untuk keadaan baru. */
export const skemaSaran = z.partialRecord(z.enum(daftarTopik), z.object({ kunci: z.string(), kalimat: z.string() }));
export type Saran = z.output<typeof skemaSaran>;
export type SaranTersimpan = { isi: Saran; disusun_at: string };

/** Judulnya selalu ditulis dashboard. AI hanya menulis kalimat di bawahnya. */
export type Bahan = {
  kunci: string;
  judul: string;
  /** Hanya ini dan judulnya yang dikirim ke AI. Isinya rekap per roti dan per hari, tanpa data pembeli. */
  fakta: Record<string, unknown>;
  /** Dipakai selama AI belum menulis, atau kalau tulisannya tidak cocok dengan angkanya. */
  bawaan: string;
};
export type DaftarBahan = Partial<Record<Topik, Bahan>>;

const kecil = (nama: string) => nama.toLowerCase();

/** Bahan untuk tiap saran yang memang ada datanya. */
export function siapkanBahan({ stok, sepi, porsi }: Insight): DaftarBahan {
  return {
    ...(stok && { stok: bahanStok(stok) }),
    ...(sepi && { sepi: bahanSepi(sepi) }),
    ...(porsi && { tawaran: bahanTawaran(porsi) }),
  };
}

export function judulHari({ kelompok }: InsightHari): string {
  const ramai = kelompok.length > 1 && kelompok.find((k) => k.ramai);
  return ramai ? `Tambah produksi setiap ${ramai.nama}` : "Jaga jumlah produksi yang sama setiap hari";
}

function bahanStok(stok: InsightStok): Bahan {
  const akhir = namaHari(stok.hari.at(-1)!);
  const teramai = namaHari(stok.teramai);
  const roti = [...stok.loyang, ...stok.lainnya];
  const fakta = {
    roti: roti.map((l) => ({
      nama: kecil(l.nama),
      stok_sekarang: l.stok,
      perkiraan_terjual: Object.fromEntries(l.hari.map((h) => [namaHari(h.tanggal), h.qty])),
      ...(l.perlu > 0 && {
        perlu_dibuat: l.perlu,
        stok_habis: l.stok === 0 ? "sudah habis" : namaHari(l.habis!),
        harus_siap_sebelum: namaHari(l.kurangMulai!),
      }),
    })),
    hari_penjualan_terbanyak: teramai,
  };
  if (stok.cukup) {
    return {
      kunci: `cukup:${stok.hari.at(-1)}`,
      judul: `Stok semua roti cukup sampai ${akhir}`,
      fakta: { ...fakta, keadaan: "Tidak ada roti yang perlu dibuat." },
      bawaan: `Penjualan terbanyak diperkirakan hari ${teramai}. Periksa lagi stoknya setelah hari itu.`,
    };
  }

  const kosong = roti.filter((l) => l.stok === 0);
  const dibahas = kosong.length ? kosong : roti;
  const nama = dibahas.length > 2 ? `${dibahas.length} roti` : gabungKata(dibahas.map((l) => kecil(l.nama)));
  const habis = dibahas.map((l) => l.habis!).sort();
  const siap = dibahas.map((l) => l.kurangMulai!).sort()[0];
  return {
    kunci: `${kosong.length ? "kosong" : `habis:${habis[0]}`}:${dibahas.map((l) => l.slug).sort().join(",")}`,
    judul: kosong.length
      ? `Stok ${nama} sudah habis`
      : `Stok ${nama} bisa habis ${habis[0] === habis.at(-1) ? "hari" : "mulai"} ${namaHari(habis[0])}`,
    fakta,
    bawaan:
      namaHari(siap) === teramai
        ? `Buat roti tambahan sebelum ${teramai}, hari yang diperkirakan paling ramai.`
        : `Buat roti tambahan sebelum ${namaHari(siap)}. Penjualan terbanyak diperkirakan hari ${teramai}.`,
  };
}

function bahanSepi(sepi: InsightSepi): Bahan {
  const tanggal = `${namaHari(sepi.tanggal)} ${tanggalBulan(sepi.tanggal)}`;
  const hilang = sepi.hilang.map(kecil);
  const tutup = sepi.uang === 0;
  const tanpa = hilang.length > 2 ? `${hilang.length} jenis roti` : hilang.join(" atau ");
  return {
    kunci: `${sepi.tanggal}:${tutup ? "kosong" : sepi.hilang.join(",")}`,
    judul: `Cari tahu kenapa ${tanggal} sepi`,
    fakta: {
      pendapatan_hari_itu: rupiah(sepi.uang),
      pendapatan_biasanya: rupiah(sepi.rata),
      ...(tutup && { keadaan: "Tidak ada nota yang dibayar hari itu." }),
      ...(!tutup && hilang.length > 0 && { tidak_terjual_hari_itu: hilang }),
    },
    bawaan: tutup
      ? "Tidak ada nota yang dibayar hari itu."
      : !tanpa
        ? `Biasanya sekitar ${rupiah(sepi.rata)}.`
        : hilang.length > 2
          ? `Ada ${tanpa} yang tidak terjual sama sekali hari itu.`
          : `Tidak ada ${tanpa} yang terjual hari itu.`,
  };
}

function bahanTawaran({ laku, tawarkan, isi }: InsightPorsi): Bahan {
  const total = isi.reduce((t, i) => t + i.qty, 0);
  const bagian = (qty: number) => `${Math.round((100 * qty) / total)}%`;
  const [a, b] = [kecil(laku.nama), kecil(tawarkan.nama)];
  return {
    kunci: `${a}:${b}`,
    judul: `Tawarkan ${b} ke pembeli ${a}`,
    fakta: {
      paling_laku: { nama: a, harga: rupiah(laku.harga), bagian_dari_semua_roti_terjual: bagian(laku.qty) },
      ditawarkan: { nama: b, harga: rupiah(tawarkan.harga), bagian_dari_semua_roti_terjual: bagian(tawarkan.qty) },
    },
    bawaan:
      tawarkan.harga > laku.harga
        ? `Harganya ${rupiah(tawarkan.harga)}, ${a} ${rupiah(laku.harga)}.`
        : `Baru ${bagian(tawarkan.qty)} dari semua roti yang terjual.`,
  };
}

const BULAN = Array.from({ length: 12 }, (_, i) => namaBulan(`2026-${String(i + 1).padStart(2, "0")}`, false));
/** Saran dibaca lagi di hari lain, jadi penanda waktu seperti ini cepat salah. */
const CEPAT_BASI = ["hari ini", "besok", "kemarin", "lusa"];
const angka = (teks: string) => (teks.match(/\d+(?:[.,]\d+)*/g) ?? []).map((n) => n.replace(/[.,]/g, ""));
const memuat = (teks: string, kata: string) =>
  new RegExp(`(?<!\\p{L})${kata.replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&")}(?!\\p{L})`, "iu").test(teks);

/**
 * Tulisan AI hanya dipakai kalau setiap angka, hari, bulan, dan nama roti di dalamnya ada di faktanya.
 * Diperiksa saat diterima, dan lagi setiap kali ditampilkan karena angkanya bisa sudah berubah.
 */
export function cocok(kalimat: string, { fakta, judul }: Bahan, namaRoti: string[]): boolean {
  const sumber = JSON.stringify([fakta, judul]);
  const angkaSah = new Set(angka(sumber));
  return (
    kalimat.length > 0 &&
    kalimat.length <= KALIMAT_MAKS &&
    !/[\u2013\u2014*_#<>!\n]|\p{Extended_Pictographic}/u.test(kalimat) &&
    !CEPAT_BASI.some((w) => memuat(kalimat, w)) &&
    [...HARI_URUT, ...BULAN, ...namaRoti].every((n) => !memuat(kalimat, n) || memuat(sumber, n)) &&
    angka(kalimat).every((n) => angkaSah.has(n))
  );
}

/** Huruf besar di awal kalimat, titik di akhir, tanda hubung biasa, dan titik menggantikan titik koma. */
export const rapikanKalimat = (kalimat: string): string =>
  kalimat
    .trim()
    .replace(/[\u2010\u2011]/g, "-")
    .replace(/;\s*/g, ". ")
    .replace(/[^.?]$/, "$&.")
    .replace(/(^|\. )(\p{Ll})/gu, (_, awal: string, huruf: string) => awal + huruf.toUpperCase());

export type SaranTampil = Partial<Record<Topik, { judul: string; kalimat: string; dariAi: boolean }>>;

/** Kalimat yang ditampilkan: tulisan AI selama masih cocok dengan angka terbaru, selain itu kalimat bawaan. */
export function pilihSaran(insight: Insight, tersimpan: Saran, namaRoti: string[]): SaranTampil {
  const tampil: SaranTampil = {};
  for (const [topik, bahan] of Object.entries(siapkanBahan(insight)) as [Topik, Bahan][]) {
    const lama = tersimpan[topik];
    const dariAi = lama?.kunci === bahan.kunci && cocok(lama.kalimat, bahan, namaRoti);
    tampil[topik] = { judul: bahan.judul, kalimat: dariAi ? lama.kalimat : bahan.bawaan, dariAi };
  }
  return tampil;
}
