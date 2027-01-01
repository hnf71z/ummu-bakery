"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { tolakAksi } from "@/lib/admin";
import { simpanProduk, ubahStatus } from "@/lib/dasbor";
import type { Pesanan, StatusPesanan } from "@/lib/jenis";
import { catatPesanan } from "@/lib/pesanan";
import { pakaiSupabase } from "@/lib/supabase/konfigurasi";
import { supabaseSesi } from "@/lib/supabase/sesi";
import { susunSaran } from "@/lib/susun-saran";
import { skemaCatat, skemaProduk, skemaStatus, type IsianCatat, type MasukanProduk } from "@/lib/validasi";

/** Pesan galat, atau null kalau berhasil. */
export type HasilAksi = string | null;

/** Stok ikut berubah bersama status, jadi angka di toko juga harus baru. */
function segarkan() {
  updateTag("produk");
  refresh();
}

export async function gantiStatus(id: string, status: StatusPesanan): Promise<HasilAksi> {
  const tolak = await tolakAksi();
  if (tolak) return tolak;
  const cek = skemaStatus.safeParse({ id, status });
  if (!cek.success) return "Status ini tidak dikenal. Muat ulang halamannya.";
  const galat = await ubahStatus(cek.data.id, cek.data.status);
  if (!galat) segarkan();
  return galat;
}

export async function simpanPerubahanProduk(masukan: MasukanProduk): Promise<HasilAksi> {
  const tolak = await tolakAksi();
  if (tolak) return tolak;
  const cek = skemaProduk.safeParse(masukan);
  if (!cek.success) return cek.error.issues[0].message;
  const galat = await simpanProduk(cek.data);
  // Kalau stoknya bentrok, angka terbaru juga perlu tampil.
  segarkan();
  return galat;
}

export type KolomCatat = keyof IsianCatat;
export type HasilCatat =
  | { pesanan: Pick<Pesanan, "id" | "nama_pelanggan" | "no_hp" | "total"> }
  | { galat: Partial<Record<KolomCatat, string>>; umum?: string };

export async function simpanCatatan(isian: IsianCatat): Promise<HasilCatat> {
  const tolak = await tolakAksi();
  if (tolak) return { galat: {}, umum: tolak };
  const cek = skemaCatat.safeParse(isian);
  if (!cek.success) {
    const galat: Partial<Record<KolomCatat, string>> = {};
    for (const { path, message } of cek.error.issues) galat[path[0] as KolomCatat] ??= message;
    return { galat };
  }
  const hasil = await catatPesanan(cek.data);
  if ("galat" in hasil) return { galat: {}, umum: hasil.galat };
  segarkan();
  return { pesanan: { id: hasil.id, nama_pelanggan: cek.data.nama, no_hp: cek.data.no_hp, total: hasil.total } };
}

/** Menghubungi AI, jadi hanya dijalankan saat admin menekan tombolnya. */
export async function perbaruiSaran(): Promise<HasilAksi> {
  const tolak = await tolakAksi();
  if (tolak) return tolak;
  const galat = await susunSaran();
  if (!galat) refresh();
  return galat;
}

export type HasilMasuk = { email: string; galat: string } | null;

const pesanMasuk: Record<string, string> = {
  invalid_credentials: "Email atau kata sandi salah.",
  email_not_confirmed: "Email ini belum dikonfirmasi. Konfirmasi dulu di Supabase, menu Authentication.",
  over_request_rate_limit: "Terlalu banyak percobaan. Tunggu beberapa menit, lalu coba lagi.",
};

export async function masuk(_: HasilMasuk, form: FormData): Promise<HasilMasuk> {
  const email = String(form.get("email") ?? "").trim();
  const sandi = String(form.get("sandi") ?? "");
  if (!pakaiSupabase) return { email, galat: "Supabase belum diatur, jadi belum ada akun admin." };
  if (!email || !sandi) return { email, galat: "Isi email dan kata sandi." };

  const { error } = await (await supabaseSesi()).auth.signInWithPassword({ email, password: sandi });
  if (error) {
    const jelas = pesanMasuk[error.code ?? ""];
    if (!jelas) console.error("masuk gagal:", error.code, error.message);
    return { email, galat: jelas ?? "Belum bisa masuk karena ada gangguan. Coba lagi sebentar lagi." };
  }
  redirect("/admin");
}

/** Hanya mengeluarkan perangkat ini. Perangkat lain dengan akun yang sama tetap masuk. */
export async function keluar() {
  if (pakaiSupabase) await (await supabaseSesi()).auth.signOut({ scope: "local" });
  redirect("/admin/masuk");
}
