import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

const nextConfig: NextConfig = {
  images: {
    // Foto yang diunggah admin ke bucket "products" di Supabase Storage.
    remotePatterns: supabaseUrl ? [new URL("/storage/v1/object/public/products/**", supabaseUrl)] : [],
  },
  // Lambang N di pojok menutupi saklar Suara saat `npm run dev`. Pesan galatnya tetap muncul.
  devIndicators: false,
  experimental: {
    agentFeedback: true,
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
