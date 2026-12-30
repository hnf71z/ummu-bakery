import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { opsiKuki, pakaiSupabase, supabaseKunci, supabaseUrl } from "@/lib/supabase/konfigurasi";

/**
 * Memperbarui sesi admin yang hampir habis, karena Server Component tidak bisa menulis cookie.
 * Pemeriksaan hak akses tidak dilakukan di sini, tapi oleh cekAkses() di halaman dan aksi admin.
 */
export async function proxy(request: NextRequest) {
  if (!pakaiSupabase) return NextResponse.next();

  let jawaban = NextResponse.next({ request });
  const db = createServerClient(supabaseUrl, supabaseKunci, {
    cookieOptions: opsiKuki,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(daftar, kepala) {
        daftar.forEach(({ name, value }) => request.cookies.set(name, value));
        jawaban = NextResponse.next({ request });
        daftar.forEach(({ name, value, options }) => jawaban.cookies.set(name, value, options));
        Object.entries(kepala).forEach(([nama, nilai]) => jawaban.headers.set(nama, nilai));
      },
    },
  });
  await db.auth.getClaims();
  return jawaban;
}

export const config = { matcher: "/admin/:path*" };
