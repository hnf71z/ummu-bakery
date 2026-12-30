"use server";

import { redirect } from "next/navigation";
import { buatPesanan, tautanTanpaPenyimpanan } from "@/lib/pesanan";
import { skemaPesanan } from "@/lib/validasi";

const kolom = ["cara", "nama", "no_hp", "alamat", "catatan"] as const;
type Kolom = (typeof kolom)[number];

export type HasilCheckout = {
  /** Isian terakhir, supaya formulir tidak kosong lagi setelah gagal. */
  isian: Record<Kolom, string>;
  galat: Partial<Record<Kolom, string>>;
  /** Masalah di luar isian: stok, keranjang, atau penyimpanan. */
  umum?: string;
  /** Tautan WhatsApp berisi pesanan lengkap, dipakai kalau penyimpanan pesanan belum aktif. */
  wa?: string;
} | null;

function bacaItem(nilai: FormDataEntryValue | null): unknown {
  try {
    return JSON.parse(String(nilai));
  } catch {
    return [];
  }
}

export async function kirimPesanan(_: HasilCheckout, form: FormData): Promise<HasilCheckout> {
  const isian = Object.fromEntries(kolom.map((k) => [k, String(form.get(k) ?? "")])) as Record<Kolom, string>;
  const cek = skemaPesanan.safeParse({ ...isian, items: bacaItem(form.get("items")) });

  if (!cek.success) {
    const galat: Partial<Record<Kolom, string>> = {};
    let umum: string | undefined;
    for (const { path, message } of cek.error.issues) {
      const k = kolom.find((x) => x === path[0]);
      if (k) galat[k] ??= message;
      else umum ??= path.length > 1 ? "Isi keranjang tidak terbaca. Buka etalase dan pilih rotinya lagi." : message;
    }
    return { isian, galat, umum };
  }

  const hasil = await buatPesanan(cek.data);
  if ("galat" in hasil) {
    return {
      isian,
      galat: {},
      umum: hasil.galat,
      wa: hasil.belumSiap ? await tautanTanpaPenyimpanan(cek.data) : undefined,
    };
  }
  redirect(`/pesanan/${hasil.id}`);
}
