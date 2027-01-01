import type { SlugModel } from "@/lib/model";
import type { Stasiun } from "./tata";

/**
 * Berkas toko 3D di `public/dunia`. Modul ini tidak memakai three.js, supaya unduhannya bisa dimulai selagi browser
 * masih menerima kode 3D-nya.
 */

export const namaRoti = ["croissant", "brownies-bola", "bun-keju-stroberi", "cookie-cokelat"] as const;
export type NamaRoti = (typeof namaRoti)[number];

export const slugRoti = (nama: NamaRoti): SlugModel => (nama === "brownies-bola" ? "brownies" : nama);

/**
 * Jaringan HP bisa putus sebentar, jadi tiap berkas dicoba tiga kali. Setelah itu halaman memakai foto, atau model
 * ringan kalau yang gagal hanya model rincinya.
 *
 * Alamatnya memuat sidik isi foldernya (lihat next.config.ts), jadi di kunjungan berikutnya browser langsung memakai
 * simpanannya tanpa bertanya ke server.
 */
async function unduh(berkas: string): Promise<Blob> {
  for (let sisa = 2; ; sisa--) {
    try {
      const jawaban = await fetch(`/dunia/${berkas}?v=${process.env.SIDIK_DUNIA}`, { priority: "low" });
      if (!jawaban.ok) throw new Error(`${berkas}: ${jawaban.status}`);
      return await jawaban.blob();
    } catch (e) {
      if (sisa === 0) throw e;
      await new Promise((lanjut) => setTimeout(lanjut, 1200));
    }
  }
}

const pesanan = new Map<string, Promise<Blob>>();

/** Mengambil berkas yang sudah dipesan, atau mengunduhnya sekarang. */
export function ambil(berkas: string): Promise<Blob> {
  const isi = pesanan.get(berkas) ?? unduh(berkas);
  pesanan.delete(berkas);
  return isi;
}

let sudahDipesan = false;

/** Mengunduh lebih dulu semua yang akan diminta muatAset() untuk toko yang dibuka di `stasiun`. Cukup sekali. */
export function pesanAwal(stasiun: Stasiun) {
  if (sudahDipesan) return;
  sudahDipesan = true;
  const roti = namaRoti.flatMap((n) => [
    `${n}-kecil.glb`,
    ...(slugRoti(n) === stasiun ? [`${n}.glb`, `${n}.webp`] : [`${n}-kecil.webp`]),
  ]);
  for (const berkas of ["tegel.svg", "kasir.glb", ...roti]) {
    const isi = unduh(berkas);
    // Kegagalannya ditangani oleh yang mengambil.
    isi.catch(() => {});
    pesanan.set(berkas, isi);
  }
}
