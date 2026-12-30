import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { produkLokal } from "./data-lokal";
import type { Produk } from "./jenis";
import { produkContoh } from "./produk-contoh";
import { modeLokal, pakaiSupabase } from "./supabase/konfigurasi";
import { supabasePublik } from "./supabase/publik";

/** Produk aktif. Perubahan lewat dashboard langsung terlihat, perubahan di Supabase setelah sekitar satu menit. */
export async function ambilProduk(): Promise<Produk[]> {
  "use cache";
  cacheTag("produk");
  if (!pakaiSupabase) {
    cacheLife("max");
    return modeLokal ? (await produkLokal()).filter((p) => p.aktif) : produkContoh;
  }
  cacheLife("minutes");
  const { data, error } = await supabasePublik()
    .from("products")
    .select("id, slug, nama, deskripsi, harga, foto_url, kategori, stok, aktif")
    .eq("aktif", true)
    .order("created_at")
    .returns<Produk[]>();
  if (error) throw new Error(`Produk gagal dimuat: ${error.message}`);
  return data;
}

export async function ambilProdukSatu(slug: string): Promise<Produk | undefined> {
  return (await ambilProduk()).find((p) => p.slug === slug);
}
