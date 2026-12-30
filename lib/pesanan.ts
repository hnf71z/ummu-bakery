import "server-only";
import { gantiStatusLokal, bacaLokal, ubahLokal } from "./data-lokal";
import type { ItemPesanan, Nota, Pesanan } from "./jenis";
import { ambilProduk } from "./produk";
import { modeLokal, pakaiSupabase } from "./supabase/konfigurasi";
import { supabasePublik } from "./supabase/publik";
import { supabaseSesi } from "./supabase/sesi";
import { hariIni } from "./tanggal";
import type { MasukanCatat, MasukanPesanan } from "./validasi";
import { pesanPesanan, tautanWhatsapp } from "./whatsapp";

type Hasil = { id: string } | { galat: string; belumSiap?: true };

const GALAT_UMUM = "Pesanan belum tersimpan karena ada gangguan. Coba kirim lagi sebentar lagi.";

const pesanGalat: Record<string, (rincian: string) => string> = {
  produk_tidak_ada: () => "Salah satu roti di keranjang sudah tidak dijual. Hapus dulu dari keranjang, lalu kirim lagi.",
  stok_kurang: (rincian) => `Stok tidak cukup: ${rincian}. Kurangi jumlahnya di keranjang.`,
  terlalu_sering: () => "Nomor HP ini baru saja membuat beberapa pesanan. Tunggu satu jam, atau hubungi toko.",
};

const pesanGalatCatat: Record<string, (rincian: string) => string> = {
  produk_tidak_ada: () => "Salah satu roti sudah tidak dijual. Muat ulang halaman ini.",
  stok_kurang: (rincian) => `${rincian}. Tambah stoknya di menu Produk, atau simpan sebagai belum dibayar.`,
  tanggal_tidak_valid: () => "Tanggal ini tidak bisa dipilih lagi. Pilih tanggal lain.",
  bukan_admin: () => "Sesi sudah habis. Muat ulang halaman ini, lalu masuk lagi.",
};

/** Menghitung harga dari data produk, bukan dari angka kiriman browser. */
async function susunItem(items: MasukanPesanan["items"], cekStok: boolean): Promise<ItemPesanan[] | { galat: string }> {
  const produk = new Map((await ambilProduk()).map((p) => [p.slug, p]));
  const hasil: ItemPesanan[] = [];
  for (const { slug, qty } of items) {
    const p = produk.get(slug);
    if (!p) return { galat: pesanGalat.produk_tidak_ada("") };
    if (cekStok && qty > p.stok) return { galat: pesanGalat.stok_kurang(`${p.nama} tersisa ${p.stok}`) };
    hasil.push({ slug, nama: p.nama, qty, harga_satuan: p.harga });
  }
  return hasil;
}

const jumlahkan = (items: ItemPesanan[]) => items.reduce((t, i) => t + i.qty * i.harga_satuan, 0);

/** Pembeli tidak memilih tanggal. Pesanannya dicatat untuk hari pesanan dibuat. */
export async function buatPesanan(m: MasukanPesanan): Promise<Hasil> {
  if (pakaiSupabase) {
    const { data, error } = await supabasePublik().rpc("buat_pesanan", {
      p_nama: m.nama,
      p_no_hp: m.no_hp,
      p_alamat: m.alamat,
      p_catatan: m.catatan,
      p_items: m.items,
      p_cara: m.cara,
      p_tanggal: hariIni(),
    });
    if (error) {
      const jelas = pesanGalat[error.message];
      if (!jelas) console.error("buat_pesanan gagal:", error.code, error.message);
      return { galat: jelas ? jelas(error.details ?? "") : GALAT_UMUM };
    }
    return { id: data as string };
  }

  const items = await susunItem(m.items, true);
  if ("galat" in items) return items;
  if (!modeLokal) {
    return { galat: "Penyimpanan pesanan di situs ini belum aktif. Kirim pesananmu langsung lewat WhatsApp.", belumSiap: true };
  }
  const baru = pesananBaru({ ...m, tanggal: hariIni() }, items, "situs");
  await ubahLokal((isi) => {
    isi.pesanan.unshift(baru);
    return null;
  });
  return { id: baru.id };
}

function pesananBaru(m: Omit<MasukanPesanan, "items"> & { tanggal: string }, items: ItemPesanan[], asal: Pesanan["asal"]): Pesanan {
  return {
    id: crypto.randomUUID(),
    nama_pelanggan: m.nama,
    no_hp: m.no_hp,
    alamat: m.alamat,
    catatan: m.catatan,
    items,
    total: jumlahkan(items),
    status: "pending",
    cara_terima: m.cara,
    tanggal_terima: m.tanggal,
    asal,
    dibayar_at: null,
    ditutup_at: null,
    created_at: new Date().toISOString(),
  };
}

/** Pesanan yang dicatat admin. Hak aksesnya diperiksa oleh pemanggil dan sekali lagi oleh database. */
export async function catatPesanan(m: MasukanCatat): Promise<{ id: string; total: number } | { galat: string }> {
  if (pakaiSupabase) {
    const { data, error } = await (await supabaseSesi()).rpc("catat_pesanan", {
      p_nama: m.nama,
      p_no_hp: m.no_hp,
      p_alamat: m.alamat,
      p_catatan: m.catatan,
      p_items: m.items,
      p_cara: m.cara,
      p_tanggal: m.tanggal,
      p_asal: m.asal,
      p_status: m.status,
    });
    if (error) {
      const jelas = pesanGalatCatat[error.message];
      if (!jelas) console.error("catat_pesanan gagal:", error.code, error.message);
      return { galat: jelas ? jelas(error.details ?? "") : "Pesanan belum tersimpan karena ada gangguan. Coba lagi." };
    }
    const items = await susunItem(m.items, false);
    return { id: data as string, total: "galat" in items ? 0 : jumlahkan(items) };
  }

  const items = await susunItem(m.items, false);
  if ("galat" in items) return { galat: pesanGalatCatat.produk_tidak_ada("") };
  const baru = pesananBaru(m, items, m.asal);
  const galat = await ubahLokal((isi) => {
    isi.pesanan.unshift(baru);
    return gantiStatusLokal(isi, baru, m.status);
  });
  return galat ? { galat: pesanGalatCatat.stok_kurang(galat) } : { id: baru.id, total: baru.total };
}

/** Dipakai kalau situs online sebelum Supabase diatur: seluruh isi pesanan dititipkan ke pesan WhatsApp. */
export async function tautanTanpaPenyimpanan(m: MasukanPesanan): Promise<string | undefined> {
  const items = await susunItem(m.items, true);
  if ("galat" in items) return undefined;
  return tautanWhatsapp(
    pesanPesanan({
      nama_pelanggan: m.nama,
      no_hp: m.no_hp,
      alamat: m.alamat,
      catatan: m.catatan,
      cara_terima: m.cara,
      items,
      total: jumlahkan(items),
    }),
  );
}

/** Nota untuk pemegang tautan. Nomor HP dan alamat tidak ikut dikirim. */
export async function lihatNota(id: string): Promise<Nota | null> {
  if (pakaiSupabase) {
    const { data, error } = await supabasePublik().rpc("lihat_pesanan", { p_id: id });
    if (error) throw new Error(`Nota gagal dimuat: ${error.message}`);
    return data as Nota | null;
  }
  if (!modeLokal) return null;
  const p = (await bacaLokal()).pesanan.find((x) => x.id === id);
  if (!p) return null;
  return {
    id: p.id,
    nama_pelanggan: p.nama_pelanggan,
    catatan: p.catatan,
    total: p.total,
    status: p.status,
    cara_terima: p.cara_terima,
    tanggal_terima: p.tanggal_terima,
    created_at: p.created_at,
    items: p.items,
  };
}
