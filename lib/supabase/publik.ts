import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseKunci, supabaseUrl } from "./konfigurasi";

/** Klien tanpa sesi, dengan hak pengunjung biasa (role anon). */
export function supabasePublik() {
  return createClient(supabaseUrl, supabaseKunci, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
