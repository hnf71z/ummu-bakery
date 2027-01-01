import "server-only";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Pesanan, Produk, StatusPesanan } from "./jenis";
import { produkContoh } from "./produk-contoh";
import type { SaranTersimpan } from "./saran";
import { tanggalWib } from "./tanggal";

/** Penyimpanan sementara untuk mencoba alur pesanan di komputer sendiri, sebelum Supabase diatur. */
const folder = path.join(process.cwd(), ".data");

type Isi = { pesanan: Pesanan[]; produk: Produk[] };

async function baca<T>(nama: string, kosong: T): Promise<T> {
  try {
    return JSON.parse(await readFile(path.join(folder, nama), "utf8")) as T;
  } catch (galat) {
    if ((galat as NodeJS.ErrnoException).code === "ENOENT") return kosong;
    throw galat;
  }
}

/** Berkas lama baru diganti setelah yang baru selesai ditulis. */
async function tulis(nama: string, isi: unknown) {
  const berkas = path.join(folder, nama);
  await writeFile(`${berkas}.baru`, JSON.stringify(isi, null, 2));
  await rename(`${berkas}.baru`, berkas);
}

/** Pesanan yang dibuat sebelum ada tanggal terima dianggap dikirim di hari pemesanannya. */
function lengkapi(p: Pesanan): Pesanan {
  return {
    ...p,
    cara_terima: p.cara_terima ?? "kirim",
    tanggal_terima: p.tanggal_terima ?? tanggalWib(p.created_at),
    asal: p.asal ?? "situs",
    dibayar_at: p.dibayar_at ?? (terbayar(p.status) ? p.created_at : null),
    ditutup_at: p.ditutup_at ?? (p.status === "selesai" || p.status === "batal" ? p.created_at : null),
  };
}

export const produkLokal = () => baca<Produk[]>("produk.json", produkContoh);

export async function bacaLokal(): Promise<Isi> {
  const [pesanan, produk] = await Promise.all([baca<Pesanan[]>("pesanan.json", []), produkLokal()]);
  return { pesanan: pesanan.map(lengkapi), produk: structuredClone(produk) };
}

export const saranLokal = () => baca<SaranTersimpan | null>("saran.json", null);

export async function simpanSaranLokal(saran: SaranTersimpan) {
  await mkdir(folder, { recursive: true });
  await tulis("saran.json", saran);
}

let antrean: Promise<unknown> = Promise.resolve();

/**
 * Perubahan dijalankan bergiliran. `ubah` boleh mengubah isinya langsung.
 * Kalau hasilnya pesan galat, tidak ada yang ditulis.
 */
export function ubahLokal(ubah: (isi: Isi) => string | null): Promise<string | null> {
  const giliran = antrean.then(async () => {
    const isi = await bacaLokal();
    const galat = ubah(isi);
    if (galat) return galat;
    await mkdir(folder, { recursive: true });
    await tulis("produk.json", isi.produk);
    await tulis("pesanan.json", isi.pesanan);
    return null;
  });
  antrean = giliran.catch(() => {});
  return giliran;
}

const terbayar = (s: StatusPesanan) => s === "dibayar" || s === "disiapkan" || s === "selesai";

/** Aturan yang sama dengan trigger atur_stok di database. Mengembalikan "Brownies tersisa 3" kalau stoknya kurang. */
export function gantiStatusLokal(isi: Isi, p: Pesanan, status: StatusPesanan): string | null {
  const [dulu, kini] = [terbayar(p.status), terbayar(status)];
  const barang = p.items.map((i) => ({ qty: i.qty, produk: isi.produk.find((x) => x.slug === i.slug) }));
  if (kini && !dulu) {
    const kurang = barang.filter((b) => b.produk && b.qty > b.produk.stok);
    if (kurang.length) return kurang.map((b) => `${b.produk?.nama} tersisa ${b.produk?.stok}`).join(", ");
  }
  if (kini !== dulu) for (const b of barang) if (b.produk) b.produk.stok += kini ? -b.qty : b.qty;

  const sekarang = new Date().toISOString();
  if (kini) p.dibayar_at ??= sekarang;
  else if (status === "pending") p.dibayar_at = null;
  p.ditutup_at = status === "selesai" || status === "batal" ? sekarang : null;
  p.status = status;
  return null;
}
