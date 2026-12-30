import { z } from "zod";
import { HARGA_MAKS, HARI_MAKS, QTY_MAKS, STOK_MAKS } from "./batas";
import { daftarCara, daftarStatus } from "./jenis";
import { hariIni, selisihHari, tanggalSah } from "./tanggal";

/** "0812-3456-7890" dan "+62 812 3456 7890" sama-sama menjadi "6281234567890". */
export function rapikanHp(nilai: string): string {
  const angka = nilai.replace(/[^\d+]/g, "").replace(/^\+/, "");
  if (angka.startsWith("0")) return `62${angka.slice(1)}`;
  if (angka.startsWith("8")) return `62${angka}`;
  return angka;
}

const HP_LENGKAP = /^62\d{8,13}$/;
const HP_KURANG = "Nomor HP belum lengkap. Tulis seperti ini: 0812 3456 7890.";

const items = z
  .array(z.object({ slug: z.string().min(1).max(60), qty: z.number().int().min(1).max(QTY_MAKS) }))
  .max(20, "Terlalu banyak jenis roti dalam satu pesanan.");

const tanggal = z
  .string()
  .refine(tanggalSah, "Pilih tanggalnya dulu.")
  .refine((t) => !tanggalSah(t) || selisihHari(hariIni(), t) >= 0, "Tanggal ini sudah lewat. Pilih tanggal lain.")
  .refine((t) => !tanggalSah(t) || selisihHari(hariIni(), t) <= HARI_MAKS, `Paling jauh ${HARI_MAKS} hari dari sekarang.`);

const alamat = z.string().trim().max(400, "Alamat paling panjang 400 huruf.");

/** Alamat hanya diperiksa kalau pesanannya dikirim. Kalau diambil, alamat yang terlanjur diisi dibuang. */
const cekAlamat = (min: number, pesan: string) => (m: { cara: string; alamat: string }, ctx: z.RefinementCtx) => {
  if (m.cara === "kirim" && m.alamat.length < min) ctx.addIssue({ code: "custom", path: ["alamat"], message: pesan });
};
const buangAlamat = <T extends { cara: string; alamat: string }>(m: T): T => (m.cara === "ambil" ? { ...m, alamat: "" } : m);

export const skemaPesanan = z
  .object({
    nama: z.string().trim().min(2, "Isi nama penerima.").max(80, "Nama paling panjang 80 huruf."),
    no_hp: z.string().transform(rapikanHp).pipe(z.string().regex(HP_LENGKAP, HP_KURANG)),
    cara: z.enum(daftarCara, "Pilih dikirim atau ambil di toko."),
    alamat,
    catatan: z.string().trim().max(300, "Catatan paling panjang 300 huruf."),
    items: items.min(1, "Keranjang masih kosong."),
  })
  .superRefine(cekAlamat(10, "Tulis alamat lengkap: jalan, nomor rumah, dan kecamatan."))
  .transform(buangAlamat);

export type MasukanPesanan = z.output<typeof skemaPesanan>;

/** Pesanan yang dicatat admin: nomor HP boleh kosong, dan alamatnya boleh singkat. */
export const skemaCatat = z
  .object({
    nama: z.string().trim().min(2, "Isi nama pembeli.").max(80, "Nama paling panjang 80 huruf."),
    no_hp: z
      .string()
      .transform(rapikanHp)
      .refine((hp) => hp === "" || HP_LENGKAP.test(hp), HP_KURANG),
    cara: z.enum(daftarCara),
    tanggal,
    alamat,
    catatan: z.string().trim().max(300, "Catatan paling panjang 300 huruf."),
    asal: z.enum(["whatsapp", "telepon", "toko"]),
    status: z.enum(["pending", "dibayar", "selesai"]),
    items: items.min(1, "Tambahkan rotinya dulu."),
  })
  .superRefine(cekAlamat(3, "Isi alamat pengirimannya."))
  .transform(buangAlamat);

export type IsianCatat = z.input<typeof skemaCatat>;
export type MasukanCatat = z.output<typeof skemaCatat>;

export const skemaProduk = z.object({
  slug: z.string().min(1).max(60),
  harga: z.number("Isi harganya.").int().min(0).max(HARGA_MAKS, "Harganya terlalu besar."),
  stok: z.number("Isi stoknya.").int().min(0).max(STOK_MAKS, "Stoknya terlalu besar."),
  stokLama: z.number().int().min(0),
  aktif: z.boolean(),
});
export type MasukanProduk = z.output<typeof skemaProduk>;

export const skemaStatus = z.object({ id: z.uuid(), status: z.enum(daftarStatus) });
export const skemaId = z.uuid();
