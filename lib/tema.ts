"use client";

import { useSyncExternalStore } from "react";

export const daftarTema = ["terang", "gelap", "perangkat"] as const;
export type Tema = (typeof daftarTema)[number];

const KUNCI = "tema-dasbor";
const GELAP = "(prefers-color-scheme: dark)";

/**
 * Dijalankan sebelum halaman tergambar, supaya dashboard gelap tidak berkedip putih dulu.
 * Aturannya harus sama dengan pasang() di bawah.
 */
export const SKRIP_TEMA = `(function(){var t;try{t=localStorage.getItem("${KUNCI}")}catch(e){}document.documentElement.classList.toggle("dark",t==="gelap"||(t!=="terang"&&matchMedia("${GELAP}").matches))})()`;

/** Dipakai kalau browser memblokir localStorage. Pilihannya hilang saat halaman ditutup. */
let sementara: Tema | null = null;

function baca(): Tema {
  try {
    const simpanan = localStorage.getItem(KUNCI);
    if (simpanan === "terang" || simpanan === "gelap") return simpanan;
    if (simpanan === "perangkat") return "perangkat";
  } catch {
    // Diblokir lewat pengaturan browser.
  }
  return sementara ?? "perangkat";
}

const gelap = () => {
  const tema = baca();
  return tema === "gelap" || (tema === "perangkat" && matchMedia(GELAP).matches);
};

const pendengar = new Set<() => void>();
const pasang = () => {
  document.documentElement.classList.toggle("dark", gelap());
  pendengar.forEach((beri) => beri());
};

export function pilihTema(tema: Tema) {
  sementara = tema;
  try {
    localStorage.setItem(KUNCI, tema);
  } catch {
    // Tetap berlaku sampai halaman ditutup.
  }
  pasang();
}

/** Mengikuti pilihan di tab lain dan perubahan tema perangkat. */
function langganan(beri: () => void) {
  if (pendengar.size === 0) {
    window.addEventListener("storage", pasang);
    matchMedia(GELAP).addEventListener("change", pasang);
  }
  pendengar.add(beri);
  return () => {
    pendengar.delete(beri);
    if (pendengar.size === 0) {
      window.removeEventListener("storage", pasang);
      matchMedia(GELAP).removeEventListener("change", pasang);
    }
  };
}

/** Kosong saat dirender di server, karena server tidak tahu pilihan di perangkat ini. */
export const useTema = () => useSyncExternalStore<Tema | null>(langganan, baca, () => null);
export const useTemaGelap = () => useSyncExternalStore(langganan, gelap, () => false);
