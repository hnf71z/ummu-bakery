import "server-only";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { cache } from "react";
import { modeLokal, pakaiSupabase } from "./supabase/konfigurasi";
import { supabaseSesi } from "./supabase/sesi";

export type Akses = "admin" | "lokal" | "bukan-admin" | "tamu" | "belum-diatur";

/**
 * Dipanggil di setiap halaman dan aksi admin, bukan hanya di proxy.ts. Dalam satu permintaan hanya bertanya sekali.
 * Melempar galat kalau Supabase tidak menjawab, supaya admin tidak dikira tamu atau akun biasa.
 */
export const cekAkses = cache(async (): Promise<Akses> => {
  if (!pakaiSupabase) return modeLokal ? "lokal" : "belum-diatur";
  const db = await supabaseSesi();
  // getUser bertanya ke server Auth, jadi akun yang sudah dihapus langsung kehilangan akses.
  const { data, error: galatSesi } = await db.auth.getUser();
  if (isAuthRetryableFetchError(galatSesi)) throw new Error(`Sesi gagal diperiksa: ${galatSesi.message}`);
  if (!data.user) return "tamu";
  const { data: baris, error } = await db
    .from("admin_users")
    .select("user_id")
    .eq("user_id", data.user.id)
    .maybeSingle();
  if (error) throw new Error(`Hak admin gagal diperiksa: ${error.message}`);
  return baris ? "admin" : "bukan-admin";
});

/** Untuk aksi admin: pesan penolakan, atau null kalau boleh. */
export async function tolakAksi(): Promise<string | null> {
  try {
    const akses = await cekAkses();
    if (akses === "admin" || akses === "lokal") return null;
    return "Sesi sudah habis. Muat ulang halaman ini, lalu masuk lagi.";
  } catch (galat) {
    console.error(galat);
    return "Belum tersimpan karena ada gangguan. Coba lagi.";
  }
}
