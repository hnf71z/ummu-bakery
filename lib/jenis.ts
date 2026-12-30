export type Produk = {
  id: string;
  slug: string;
  nama: string;
  deskripsi: string;
  harga: number;
  /** Berkas di folder public atau di bucket "products". Kosong kalau produknya belum difoto. */
  foto_url: string;
  kategori: string;
  stok: number;
  aktif: boolean;
};

export const daftarStatus = ["pending", "dibayar", "disiapkan", "selesai", "batal"] as const;
export type StatusPesanan = (typeof daftarStatus)[number];

export const labelStatus: Record<StatusPesanan, string> = {
  pending: "Menunggu pembayaran",
  dibayar: "Sudah dibayar",
  disiapkan: "Sedang disiapkan",
  selesai: "Selesai",
  batal: "Dibatalkan",
};

export const daftarCara = ["kirim", "ambil"] as const;
export type CaraTerima = (typeof daftarCara)[number];
export const labelCara: Record<CaraTerima, string> = { kirim: "Dikirim", ambil: "Diambil" };

export const daftarAsal = ["situs", "whatsapp", "telepon", "toko"] as const;
export type AsalPesanan = (typeof daftarAsal)[number];
export const labelAsal: Record<AsalPesanan, string> = {
  situs: "Situs",
  whatsapp: "WhatsApp",
  telepon: "Telepon",
  toko: "Datang ke toko",
};

export type ItemPesanan = {
  slug: string;
  nama: string;
  qty: number;
  harga_satuan: number;
};

/** Yang boleh dilihat siapa pun yang memegang tautan nota. Nomor HP dan alamat sengaja tidak ada. */
export type Nota = {
  id: string;
  nama_pelanggan: string;
  catatan: string;
  total: number;
  status: StatusPesanan;
  cara_terima: CaraTerima;
  /** Tanggal dikirim atau diambil menurut WIB, misalnya "2026-12-24". */
  tanggal_terima: string;
  created_at: string;
  items: ItemPesanan[];
};

/** Yang dilihat admin. */
export type Pesanan = Nota & {
  /** Boleh kosong untuk pesanan yang dicatat admin. */
  no_hp: string;
  /** Kosong kalau diambil di toko. */
  alamat: string;
  asal: AsalPesanan;
  dibayar_at: string | null;
  /** Saat pesanan selesai atau dibatalkan. */
  ditutup_at: string | null;
};

/** Penjualan satu hari menurut tanggal bayar. */
export type RekapHari = {
  tanggal: string;
  nota: number;
  isi: { slug: string; nama: string; qty: number; uang: number }[];
};
