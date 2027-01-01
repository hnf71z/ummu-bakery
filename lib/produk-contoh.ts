import type { Produk } from "./jenis";

/**
 * Dipakai selama Supabase belum diatur. Isinya sama dengan data awal di
 * supabase/migrations/0001_init.sql, termasuk id, supaya keranjang tetap cocok setelah pindah.
 * Harga dan stok hanya contoh.
 */
export const produkContoh: Produk[] = [
  {
    id: "5b0c1f0e-6a55-4c3e-9d57-0a4f5f6d1a01",
    slug: "croissant",
    nama: "Croissant",
    deskripsi:
      "Berlapis-lapis, kulitnya cokelat keemasan dan mengilap. Ujungnya digulung rapat, bagian tengahnya gemuk.",
    harga: 18000,
    foto_url: "/roti/croissant-potong.webp",
    kategori: "Roti",
    stok: 24,
    aktif: true,
  },
  {
    id: "5b0c1f0e-6a55-4c3e-9d57-0a4f5f6d1a02",
    slug: "brownies",
    nama: "Brownies",
    deskripsi:
      "Cokelat pekat dengan remah yang padat. Di atasnya ada lapisan cokelat, taburan kacang, dan satu bola cokelat.",
    harga: 25000,
    foto_url: "/roti/brownies-bola-potong.webp",
    kategori: "Kue",
    stok: 16,
    aktif: true,
  },
  {
    id: "5b0c1f0e-6a55-4c3e-9d57-0a4f5f6d1a03",
    slug: "bun-keju-stroberi",
    nama: "Bun Keju Stroberi",
    deskripsi:
      "Bun lembut berbalut taburan remah mentega. Tengahnya cekung berisi krim keju putih dan selai stroberi merah mengilap.",
    harga: 20000,
    foto_url: "/roti/bun-keju-stroberi.webp",
    kategori: "Roti",
    stok: 20,
    aktif: true,
  },
  {
    id: "5b0c1f0e-6a55-4c3e-9d57-0a4f5f6d1a04",
    slug: "cookie-cokelat",
    nama: "Cookie Cokelat",
    deskripsi:
      "Cookie cokelat tebal dengan permukaan retak. Di atasnya ada potongan cokelat susu dan taburan garam laut.",
    harga: 15000,
    foto_url: "/roti/cookie-cokelat.webp",
    kategori: "Kue",
    stok: 24,
    aktif: true,
  },
];
