import type { MetadataRoute } from "next";
import { toko } from "@/lib/toko";

export default function robots(): MetadataRoute.Robots {
  // Selama isinya masih contoh, situs ini belum pantas muncul di hasil pencarian.
  if (toko.contoh) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/pesanan/"] },
    sitemap: new URL("/sitemap.xml", toko.url).href,
  };
}
