import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { opsiKuki, supabaseKunci, supabaseUrl } from "./konfigurasi";

/** Klien dengan sesi admin dari cookie. Buat yang baru di setiap permintaan. */
export async function supabaseSesi() {
  // Supabase membaca jam untuk memeriksa sesi. Next.js menolaknya saat menyiapkan halaman lebih awal (prefetch).
  await io();
  const kuki = await cookies();
  return createServerClient(supabaseUrl, supabaseKunci, {
    cookieOptions: opsiKuki,
    cookies: {
      getAll: () => kuki.getAll(),
      setAll(daftar) {
        try {
          daftar.forEach(({ name, value, options }) => kuki.set(name, value, options));
        } catch {
          // Server Component tidak boleh menulis cookie. Sesi diperbarui oleh proxy.ts.
        }
      },
    },
  });
}
