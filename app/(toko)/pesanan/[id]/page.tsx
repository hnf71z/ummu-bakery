import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NotaJadi } from "@/components/belanja/nota-jadi";
import { DiStasiun } from "@/components/dunia/di-stasiun";
import { Latar } from "@/components/dunia/latar";
import { Celetuk } from "@/components/kasir/celetuk";
import { Panel } from "@/components/panel";
import { nomorNota, rupiah, tanggal } from "@/lib/format";
import { labelCara, labelStatus } from "@/lib/jenis";
import { lihatNota } from "@/lib/pesanan";
import { tanggalDipilih } from "@/lib/tanggal";
import { toko } from "@/lib/toko";
import { skemaId } from "@/lib/validasi";
import { pesanPesanan, tautanWhatsapp } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Nota pesanan",
  robots: { index: false, follow: false },
};

export default function HalamanNota({ params }: PageProps<"/pesanan/[id]">) {
  return (
    <>
      <Latar stasiun="selesai" />
      <DiStasiun stasiun="selesai" gestur="salam" selama={6} />
      <Panel judul="judul-nota">
        <Suspense fallback={<Memuat />}>
          {params.then(({ id }) => (
            <IsiNota id={id} />
          ))}
        </Suspense>
      </Panel>
    </>
  );
}

function Memuat() {
  return (
    <div className="plat px-6 py-6">
      <h1 id="judul-nota" className="font-judul text-sedang text-pandan-800">
        Nota pesanan
      </h1>
      <p role="status" className="mt-2">
        Mengambil nota.
      </p>
    </div>
  );
}

async function IsiNota({ id }: { id: string }) {
  const nota = skemaId.safeParse(id).success ? await lihatNota(id) : null;

  if (!nota) {
    return (
      <div className="plat space-y-4 px-6 py-6">
        <h1 id="judul-nota" className="font-judul text-sedang text-pandan-800">
          Nota ini tidak ditemukan
        </h1>
        <p>Periksa lagi tautannya. Nomor di belakang alamat harus lengkap.</p>
        <Link href="/menu" className="tombol tombol-utama w-full">
          Pilih roti di etalase
        </Link>
      </div>
    );
  }

  const hari = tanggalDipilih(nota.tanggal_terima, nota.created_at);
  const dikirim = nota.cara_terima === "kirim";
  return (
    <div className="space-y-4">
      <NotaJadi />
      <Celetuk teks={`Terima kasih, ${nota.nama_pelanggan}.`} />
      <div className="nota space-y-4 px-6 pt-8 pb-9">
        <div>
          <h1 id="judul-nota" className="font-judul text-sedang text-pandan-900">
            Nota {nomorNota(nota.id)}
          </h1>
          <p>
            {nota.nama_pelanggan}, {tanggal(nota.created_at)}
          </p>
          <p className="mt-1 font-semibold">{labelStatus[nota.status]}</p>
        </div>
        <table className="w-full border-y-2 border-dashed border-pandan-900/40 text-left">
          <caption className="sr-only">Isi pesanan</caption>
          <thead className="sr-only">
            <tr>
              <th scope="col">Jumlah dan nama roti</th>
              <th scope="col">Harga</th>
            </tr>
          </thead>
          <tbody>
            {nota.items.map((i) => (
              <tr key={i.slug}>
                <td className="py-2 pr-3">
                  <span className="font-bold tabular-nums">{i.qty}</span> {i.nama}
                </td>
                <td className="py-2 text-right tabular-nums">{rupiah(i.qty * i.harga_satuan)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="flex items-baseline justify-between gap-3">
          <span className="font-semibold">Total{dikirim && ", belum termasuk ongkos kirim"}</span>
          <span className="font-judul text-2xl tabular-nums">{rupiah(nota.total)}</span>
        </p>
        <div>
          <p>
            <span className="font-semibold">{hari ? labelCara[nota.cara_terima] : "Cara terima"}:</span>{" "}
            {hari ?? labelCara[nota.cara_terima]}
          </p>
          {!dikirim && (
            <p>
              {toko.alamat}. Buka {toko.jamBuka}.
            </p>
          )}
          {nota.catatan && <p>Catatan: {nota.catatan}</p>}
        </div>
      </div>

      <div className="plat space-y-3 px-6 py-5">
        {nota.status === "pending" && (
          <>
            <a
              href={tautanWhatsapp(pesanPesanan(nota))}
              target="_blank"
              rel="noopener noreferrer"
              className="tombol tombol-utama w-full"
            >
              Kirim nota ke WhatsApp toko
            </a>
            <p>
              {toko.whatsapp
                ? `Rekening tujuan${dikirim ? " dan ongkos kirim" : ""} dibalas di WhatsApp.`
                : "Nomor WhatsApp toko belum diisi, jadi WhatsApp akan meminta kamu memilih kontak."}
            </p>
          </>
        )}
        <p>Simpan alamat halaman ini. Status pesanan diperbarui di sini.</p>
      </div>
    </div>
  );
}
