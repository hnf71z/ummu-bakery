import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

/** Sidik isi sebuah folder. Ikut berubah setiap kali ada berkasnya yang diganti. */
function sidik(folder: string): string {
  const hasil = createHash("sha256");
  for (const nama of readdirSync(folder).sort()) hasil.update(nama).update(readFileSync(`${folder}/${nama}`));
  return hasil.digest("hex").slice(0, 12);
}

const nextConfig: NextConfig = {
  // Dipakai di alamat berkas toko 3D, lihat components/dunia/berkas.ts.
  env: { SIDIK_DUNIA: sidik("public/dunia") },
  // Alamat yang memuat sidik tidak pernah berganti isi, jadi browser boleh menyimpannya. Saat pengembangan sidiknya
  // hanya dihitung sekali, jadi simpanannya bisa basi.
  headers: async () =>
    process.env.NODE_ENV === "production"
      ? [
          {
            source: "/dunia/:berkas",
            has: [{ type: "query", key: "v" }],
            headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
          },
        ]
      : [],
  images: {
    // Foto latar toko sepertiga lebih kecil dengan AVIF. Browser yang tidak mengenalnya tetap mendapat WebP.
    formats: ["image/avif", "image/webp"],
    // Foto yang diunggah admin ke bucket "products" di Supabase Storage.
    remotePatterns: supabaseUrl ? [new URL("/storage/v1/object/public/products/**", supabaseUrl)] : [],
  },
  // Lambang N di pojok menutupi saklar Suara saat `npm run dev`. Pesan galatnya tetap muncul.
  devIndicators: false,
  experimental: {
    agentFeedback: true,
    // CSS toko hanya 9 KB, jadi ikut di HTML-nya. Tampilan pertama tidak menunggu satu unduhan lagi.
    inlineCss: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
