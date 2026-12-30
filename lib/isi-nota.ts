import type { ItemPesanan, Pesanan } from "./jenis";

type Isi = Pick<ItemPesanan, "qty" | "nama">;

/** "2 croissant" */
export const satuIsi = ({ qty, nama }: Isi) => `${qty.toLocaleString("id-ID")} ${nama.toLowerCase()}`;

/** "2 croissant, 1 brownies" */
export const isiTeks = (items: Isi[]) => items.map(satuIsi).join(", ");

/** Jumlah tiap roti dari beberapa nota, dengan slug sebagai kuncinya. */
export function hitungRoti(pesanan: Pick<Pesanan, "items">[]): Map<string, number> {
  const jumlah = new Map<string, number>();
  for (const p of pesanan) for (const i of p.items) jumlah.set(i.slug, (jumlah.get(i.slug) ?? 0) + i.qty);
  return jumlah;
}
