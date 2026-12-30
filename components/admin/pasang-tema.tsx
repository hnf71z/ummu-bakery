"use client";

import { useServerInsertedHTML } from "next/navigation";
import { useEffect, useRef } from "react";
import { SKRIP_TEMA, useTemaGelap } from "@/lib/tema";

/** Memasang kelas "dark" di <html> sebelum halaman tergambar, dan melepasnya saat admin pindah ke halaman toko. */
export function PasangTema() {
  const sudah = useRef(false);
  useServerInsertedHTML(() => {
    if (sudah.current) return null;
    sudah.current = true;
    return <script dangerouslySetInnerHTML={{ __html: SKRIP_TEMA }} />;
  });

  const gelap = useTemaGelap();
  useEffect(() => {
    document.documentElement.classList.toggle("dark", gelap);
  }, [gelap]);
  useEffect(() => () => document.documentElement.classList.remove("dark"), []);
  return null;
}
