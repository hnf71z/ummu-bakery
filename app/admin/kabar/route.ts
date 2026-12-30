import { io } from "next/cache";
import type { PesananBaru } from "@/components/admin/pemberitahuan";
import { cekAkses } from "@/lib/admin";
import { pesananAktif } from "@/lib/dasbor";

export type KabarPesanan = {
  /** Berubah setiap kali ada pesanan yang masuk, pindah status, atau hilang dari papan. */
  sidik: string;
  /** Pesanan dari situs yang belum dibayar. */
  baru: PesananBaru[];
};

const tanpaSimpan = { headers: { "Cache-Control": "no-store" } };

export async function GET() {
  await io();
  const akses = await cekAkses();
  if (akses !== "admin" && akses !== "lokal") return new Response(null, { status: 401, ...tanpaSimpan });

  const pesanan = await pesananAktif();
  const kabar: KabarPesanan = {
    sidik: pesanan.map((p) => p.id.slice(0, 8) + p.status[0] + p.status[2]).join(),
    baru: pesanan
      .filter((p) => p.asal === "situs" && p.status === "pending")
      .map(({ id, nama_pelanggan, total, cara_terima, tanggal_terima }) => ({
        id,
        nama_pelanggan,
        total,
        cara_terima,
        tanggal_terima,
      })),
  };
  return Response.json(kabar, tanpaSimpan);
}
