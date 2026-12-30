import { Bagel_Fat_One, Gantari } from "next/font/google";

const bagel = Bagel_Fat_One({ weight: "400", subsets: ["latin"], variable: "--font-bagel" });
const gantari = Gantari({ subsets: ["latin"], variable: "--font-gantari" });

/** Kelas untuk <html>. Dipakai layout utama dan global-error, yang punya <html> sendiri. */
export const huruf = `${bagel.variable} ${gantari.variable} antialiased`;
