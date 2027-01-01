import "server-only";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { cache } from "react";
import { cekAkses, type Akses } from "./admin";
import { bacaLokal, gantiStatusLokal, saranLokal, simpanSaranLokal, ubahLokal } from "./data-lokal";
import type { Pesanan, Produk, RekapHari, StatusPesanan } from "./jenis";
import { skemaSaran, type Saran, type SaranTersimpan } from "./saran";
import { pakaiSupabase } from "./supabase/konfigurasi";
import { supabaseSesi } from "./supabase/sesi";
import { awalHari, tambahHari, tanggalWib } from "./tanggal";
import type { MasukanProduk } from "./validasi";

/** Batas baris sekali ambil di Supabase. */
export const RIWAYAT_MAKS = 1000;

/** Dipanggil oleh semua fungsi baca di berkas ini. Yang bukan admin dipindahkan, jadi datanya tidak pernah sampai. */
export const wajibAdmin = cache(async (): Promise<Extract<Akses, "admin" | "lokal">> => {
  await io();
  const akses = await cekAkses();
  if (akses === "tamu") redirect("/admin/masuk");
  if (akses === "bukan-admin" || akses === "belum-diatur") redirect("/admin/akses");
  return akses;
});

const KOLOM =
  "id, nama_pelanggan, no_hp, alamat, catatan, total, status, cara_terima, tanggal_terima, asal, dibayar_at, ditutup_at, created_at, order_items(qty, harga_satuan, products(slug, nama))";

type BarisPesanan = Omit<Pesanan, "items"> & {
  order_items: { qty: number; harga_satuan: number; products: { slug: string; nama: string } }[];
};

const rapikan = ({ order_items, ...p }: BarisPesanan): Pesanan => ({
  ...p,
  items: order_items.map((i) => ({
    slug: i.products.slug,
    nama: i.products.nama,
    qty: i.qty,
    harga_satuan: i.harga_satuan,
  })),
});

const aktif: StatusPesanan[] = ["pending", "dibayar", "disiapkan"];

/** Semua pesanan yang masih berjalan, yang paling dulu diterima di depan. */
export const pesananAktif = cache(async (): Promise<Pesanan[]> => {
  await wajibAdmin();
  if (!pakaiSupabase) {
    const urutan = (p: Pesanan) => p.tanggal_terima + p.created_at;
    return (await bacaLokal()).pesanan
      .filter((p) => aktif.includes(p.status))
      .sort((a, b) => urutan(a).localeCompare(urutan(b)));
  }
  const { data, error } = await (await supabaseSesi())
    .from("orders")
    .select(KOLOM)
    .in("status", aktif)
    .order("tanggal_terima")
    .order("created_at")
    .returns<BarisPesanan[]>();
  if (error) throw new Error(`Pesanan gagal dimuat: ${error.message}`);
  return data.map(rapikan);
});

/** Pesanan yang selesai atau dibatalkan di antara dua tanggal, yang terbaru di depan. */
export async function riwayatPesanan(dari: string, sampai: string): Promise<Pesanan[]> {
  await wajibAdmin();
  const [awal, akhir] = [awalHari(dari), awalHari(tambahHari(sampai, 1))];
  if (!pakaiSupabase) {
    return (await bacaLokal()).pesanan
      .filter((p) => p.ditutup_at && p.ditutup_at >= awal && p.ditutup_at < akhir)
      .sort((a, b) => b.ditutup_at!.localeCompare(a.ditutup_at!));
  }
  const { data, error } = await (await supabaseSesi())
    .from("orders")
    .select(KOLOM)
    .gte("ditutup_at", awal)
    .lt("ditutup_at", akhir)
    .order("ditutup_at", { ascending: false })
    .limit(RIWAYAT_MAKS)
    .returns<BarisPesanan[]>();
  if (error) throw new Error(`Riwayat gagal dimuat: ${error.message}`);
  return data.map(rapikan);
}

/** Penjualan per hari menurut tanggal bayar. Hari tanpa penjualan tidak ada di daftar. */
export async function rekapHarian(dari: string, sampai: string): Promise<RekapHari[]> {
  await wajibAdmin();
  if (pakaiSupabase) {
    const { data, error } = await (await supabaseSesi())
      .rpc("rekap_harian", { p_dari: dari, p_sampai: sampai })
      .returns<RekapHari[]>();
    if (error) throw new Error(`Pendapatan gagal dimuat: ${error.message}`);
    return data as RekapHari[];
  }
  const hari = new Map<string, RekapHari>();
  const { pesanan, produk } = await bacaLokal();
  for (const p of pesanan) {
    if (!p.dibayar_at || p.status === "batal" || p.status === "pending") continue;
    const tanggal = tanggalWib(p.dibayar_at);
    if (tanggal < dari || tanggal > sampai) continue;
    const h = hari.get(tanggal) ?? { tanggal, nota: 0, isi: [] };
    hari.set(tanggal, h);
    h.nota += 1;
    for (const i of p.items) {
      const lama = h.isi.find((x) => x.slug === i.slug);
      const uang = i.qty * i.harga_satuan;
      if (lama) {
        lama.qty += i.qty;
        lama.uang += uang;
      } else h.isi.push({ slug: i.slug, nama: i.nama, qty: i.qty, uang });
    }
  }
  const urutan = produk.map((p) => p.slug);
  for (const h of hari.values()) h.isi.sort((a, b) => urutan.indexOf(a.slug) - urutan.indexOf(b.slug));
  return [...hari.values()].sort((a, b) => a.tanggal.localeCompare(b.tanggal));
}

/** Semua produk, termasuk yang sedang tidak dijual. Tidak memakai cache supaya stoknya selalu terbaru. */
export const produkAdmin = cache(async (): Promise<Produk[]> => {
  await wajibAdmin();
  if (!pakaiSupabase) return (await bacaLokal()).produk;
  const { data, error } = await (await supabaseSesi())
    .from("products")
    .select("id, slug, nama, deskripsi, harga, foto_url, kategori, stok, aktif")
    .order("created_at")
    .returns<Produk[]>();
  if (error) throw new Error(`Produk gagal dimuat: ${error.message}`);
  return data;
});

/** Mengembalikan pesan galat, atau null kalau berhasil. Hak aksesnya diperiksa oleh pemanggil. */
export async function ubahStatus(id: string, status: StatusPesanan): Promise<string | null> {
  const kurang = (rincian: string) => `${rincian}. Tambah stoknya di menu Produk dulu.`;
  const hilang = "Pesanan tidak ditemukan. Muat ulang halaman ini.";
  if (!pakaiSupabase) {
    return ubahLokal((isi) => {
      const p = isi.pesanan.find((x) => x.id === id);
      if (!p) return hilang;
      const rincian = gantiStatusLokal(isi, p, status);
      return rincian && kurang(rincian);
    });
  }
  const { data, error } = await (await supabaseSesi()).from("orders").update({ status }).eq("id", id).select("id");
  if (error) {
    if (error.message === "stok_kurang") return kurang(error.details);
    console.error("ubah status gagal:", error.code, error.message);
    return "Status belum berubah karena ada gangguan. Coba lagi.";
  }
  return data.length ? null : hilang;
}

const bentrok = (stok: number) =>
  `Stoknya baru saja berubah menjadi ${stok}, misalnya karena ada nota yang dibayar. Periksa lagi angkanya, lalu simpan.`;

/**
 * Menyimpan harga, stok, dan saklar Dijual. `stokLama` adalah stok yang dilihat admin saat mengubahnya.
 * Kalau stoknya sudah berubah karena ada nota yang dibayar, perubahannya ditolak supaya angkanya tidak tertimpa.
 */
export async function simpanProduk({ slug, harga, stok, stokLama, aktif }: MasukanProduk): Promise<string | null> {
  if (!pakaiSupabase) {
    return ubahLokal((isi) => {
      const p = isi.produk.find((x) => x.slug === slug);
      if (!p) return "Produk tidak ditemukan. Muat ulang halaman ini.";
      if (stok !== stokLama && p.stok !== stokLama) return bentrok(p.stok);
      Object.assign(p, { harga, aktif }, stok !== stokLama && { stok });
      return null;
    });
  }
  const db = await supabaseSesi();
  const ubah = { harga, aktif, ...(stok !== stokLama && { stok }) };
  let perintah = db.from("products").update(ubah).eq("slug", slug);
  if (stok !== stokLama) perintah = perintah.eq("stok", stokLama);
  const { data, error } = await perintah.select("id");
  if (error) {
    console.error("simpan produk gagal:", error.code, error.message);
    return "Produk belum tersimpan karena ada gangguan. Coba lagi.";
  }
  if (data.length) return null;
  const { data: kini } = await db.from("products").select("stok").eq("slug", slug).maybeSingle();
  return kini ? bentrok(kini.stok) : "Produk tidak ditemukan. Muat ulang halaman ini.";
}

export const TABEL_SARAN_KOSONG =
  "Tempat menyimpan saran belum ada di Supabase. Jalankan supabase/migrations/0003_saran_ai.sql di SQL Editor.";

/** Saran AI yang terakhir disimpan. Null kalau belum pernah disusun. */
export async function bacaSaran(): Promise<SaranTersimpan | "belum-ada-tabel" | null> {
  await wajibAdmin();
  let baris: { isi: unknown; disusun_at: string } | null;
  if (pakaiSupabase) {
    const { data, error } = await (await supabaseSesi()).from("saran_ai").select("isi, disusun_at").maybeSingle();
    if (error && ["PGRST205", "42P01"].includes(error.code)) return "belum-ada-tabel";
    if (error) throw new Error(`Saran gagal dimuat: ${error.message}`);
    baris = data;
  } else baris = await saranLokal();
  const isi = skemaSaran.safeParse(baris?.isi);
  return baris && isi.success ? { isi: isi.data, disusun_at: baris.disusun_at } : null;
}

/** Saran baru menggantikan yang lama. Hak aksesnya diperiksa oleh pemanggil. */
export async function simpanSaran(isi: Saran): Promise<string | null> {
  const baris = { isi, disusun_at: new Date().toISOString() };
  if (!pakaiSupabase) {
    await simpanSaranLokal(baris);
    return null;
  }
  const { error } = await (await supabaseSesi()).from("saran_ai").upsert({ id: 1, ...baris });
  if (!error) return null;
  console.error("simpan saran gagal:", error.code, error.message);
  return "Saran sudah ditulis tetapi belum tersimpan karena ada gangguan.";
}
