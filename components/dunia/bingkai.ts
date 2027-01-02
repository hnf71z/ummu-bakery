import { punyaModel } from "@/lib/model";
import { cocokkan, type Ruang } from "./cocokkan";
import { laju } from "./keadaan";
import type { Stasiun } from "./tata";
import { KEPALA, ukuran } from "./ukuran";

/** Sudut pandang tegak dipakai di layar HP. */
export const layarTegak = (lebar: number, tinggi: number) => lebar < tinggi * 0.95;

/** Tinggi deretan roti di halaman produk, dalam piksel. Sama dengan --baris-atas di globals.css. */
const BARIS_ATAS = 100;

/** Bagian layar yang tidak tertutup bilah atas dan panel. */
function ruangKosong(stasiun: Stasiun, lebar: number, tinggi: number, tegak: boolean): Ruang | null {
  if (laju.jendela) return laju.jendela;
  // Kamera berangkat sebelum halamannya datang, jadi letak panelnya ditaksir dari nilai bawaan components/panel.tsx.
  const diRoti = punyaModel(stasiun);
  if (!diRoti && stasiun !== "meja" && stasiun !== "selesai") return null;
  return {
    kiri: 0,
    kanan: tegak ? lebar : lebar - Math.min(416, lebar / 2) - 24,
    atas: KEPALA.tinggi,
    bawah: tegak ? KEPALA.tinggi + tinggi * 0.46 - (diRoti ? BARIS_ATAS : 0) : tinggi,
  };
}

/** Menyesuaikan pose dengan bentuk layar, supaya semua benda di HARUS_TAMPAK muat di ruang yang kosong. */
export function bingkai(stasiun: Stasiun, lebar: number, tinggi: number) {
  // Foto pintu diambil tanpa geseran, jadi stasiun itu dibiarkan.
  if (stasiun === "pintu") return { x: 0, y: 0, kecil: 1 };
  const tegak = layarTegak(lebar, tinggi);
  return cocokkan(ukuran(stasiun, tegak), ruangKosong(stasiun, lebar, tinggi, tegak), lebar, tinggi);
}
