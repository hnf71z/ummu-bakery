import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import { huruf } from "@/lib/huruf";
import { toko } from "@/lib/toko";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(toko.url),
  title: { default: `${toko.nama}: croissant, brownies, bun, dan cookie`, template: `%s | ${toko.nama}` },
  description: `Masuk ke toko ${toko.nama}, pilih croissant, brownies, bun, atau cookie di etalase, lalu pesan lewat WhatsApp.`,
  openGraph: { type: "website", locale: "id_ID", siteName: toko.nama },
};

export const viewport: Viewport = { themeColor: "#0b3327" };

/** Tanpa bilah "situs contoh", bagian atas halaman lebih pendek. */
const tinggiKepala = toko.contoh ? undefined : ({ "--tinggi-kepala": "4.5rem" } as CSSProperties);

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Dashboard menambahkan kelas "dark" di <html> sebelum React berjalan. Perbedaan itu disengaja.
    <html lang="id" className={huruf} style={tinggiKepala} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
