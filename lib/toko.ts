/**
 * Data toko. Ganti isi berkas ini dengan data asli, lalu ubah `contoh` menjadi false
 * supaya pemberitahuan "situs contoh" hilang.
 */
export const toko = {
  contoh: true,
  nama: "Ummu Bakery",
  /**
   * Nomor WhatsApp penerima pesanan, format internasional tanpa "+" dan tanpa 0 di depan (62812...).
   * Selama kosong, tombol WhatsApp membuka daftar kontak pembeli dan tidak menghubungi siapa pun.
   */
  whatsapp: "62895384997890",
  alamat: "[Alamat toko]",
  jamBuka: "[Hari dan jam buka]",
  /** Alamat situs setelah online, dipakai untuk pratinjau tautan dan peta situs. */
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
} as const;
