import { Gantari } from "next/font/google";
import localFont from "next/font/local";

/**
 * Bagel Fat One adalah huruf Korea. Lewat next/font/google, 90 potongan Hangul ikut didaftarkan di CSS semua halaman
 * dan menahan tampilan pertamanya. Karena itu hanya potongan Latinnya yang disimpan di sini.
 */
const bagel = localFont({ src: "./bagel-fat-one-latin.woff2", weight: "400", variable: "--font-bagel" });
const gantari = Gantari({ subsets: ["latin"], variable: "--font-gantari" });

/** Kelas untuk <html>. Dipakai layout utama dan global-error, yang punya <html> sendiri. */
export const huruf = `${bagel.variable} ${gantari.variable} antialiased`;
