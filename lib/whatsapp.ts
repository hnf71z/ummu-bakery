import { nomorNota, rupiah } from "./format";
import { labelCara, type Nota, type Pesanan } from "./jenis";
import { tanggalDipilih } from "./tanggal";
import { toko } from "./toko";

/** Tanpa nomor toko, wa.me membuka daftar kontak pembeli. */
export function tautanWhatsapp(teks: string): string {
  return `https://wa.me/${toko.whatsapp}?text=${encodeURIComponent(teks)}`;
}

/** Dari dashboard: membuka chat ke pembeli dengan nomor dan tautan notanya sudah tertulis. */
export function tautanPembeli(p: Pick<Pesanan, "id" | "nama_pelanggan" | "no_hp" | "total">): string {
  const teks = [
    `Halo ${p.nama_pelanggan}, ini ${toko.nama}. Pesanan nota ${nomorNota(p.id)}, total ${rupiah(p.total)}.`,
    `Status pesanan bisa dilihat di sini: ${toko.url}/pesanan/${p.id}`,
    "",
  ].join("\n");
  return `https://wa.me/${p.no_hp}?text=${encodeURIComponent(teks)}`;
}

type IsiPesan = Pick<Nota, "nama_pelanggan" | "catatan" | "total" | "items" | "cara_terima"> &
  Partial<Pick<Nota, "tanggal_terima" | "created_at">> & {
    id?: string;
    no_hp?: string;
    alamat?: string;
  };

export function pesanPesanan(p: IsiPesan): string {
  const tanggal = tanggalDipilih(p.tanggal_terima, p.created_at);
  return [
    `Halo ${toko.nama}, saya mau pesan.`,
    p.id && `Nota: ${nomorNota(p.id)}`,
    "",
    ...p.items.map((i) => `${i.qty} x ${i.nama} = ${rupiah(i.qty * i.harga_satuan)}`),
    `Total: ${rupiah(p.total)}`,
    "",
    tanggal ? `${labelCara[p.cara_terima]}: ${tanggal}` : `Cara terima: ${labelCara[p.cara_terima]}`,
    `Nama: ${p.nama_pelanggan}`,
    p.no_hp && `HP: ${p.no_hp}`,
    p.alamat && `Alamat: ${p.alamat}`,
    p.catatan && `Catatan: ${p.catatan}`,
  ]
    .filter((baris) => typeof baris === "string")
    .filter((baris, i, semua) => baris !== "" || semua[i - 1] !== "")
    .join("\n");
}
