/** Selama dua nilai ini kosong, situs memakai produk contoh dan tidak menyimpan pesanan ke mana pun. */
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKunci = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
export const pakaiSupabase = Boolean(supabaseUrl && supabaseKunci);

/** Sesi admin hanya dipakai di server, jadi skrip di browser tidak perlu bisa membaca cookie-nya. */
export const opsiKuki = { httpOnly: true, secure: process.env.NODE_ENV === "production" };

/** Hanya saat `npm run dev`: pesanan ditulis ke .data/pesanan.json supaya alurnya bisa dicoba. */
export const modeLokal = !pakaiSupabase && process.env.NODE_ENV === "development";
