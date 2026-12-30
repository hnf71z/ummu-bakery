import type { MetadataRoute } from "next";
import { ambilProduk } from "@/lib/produk";
import { toko } from "@/lib/toko";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const produk = await ambilProduk();
  return ["/", "/menu", ...produk.map((p) => `/produk/${p.slug}`), "/cara-pesan"].map((jalur) => ({
    url: new URL(jalur, toko.url).href,
  }));
}
