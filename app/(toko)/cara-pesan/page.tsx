import type { Metadata } from "next";
import Link from "next/link";
import { DiStasiun } from "@/components/dunia/di-stasiun";
import { Latar } from "@/components/dunia/latar";
import { Panel } from "@/components/panel";
import { toko } from "@/lib/toko";
import { tautanWhatsapp } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Cara pesan",
  description: `Cara memesan roti di ${toko.nama}, alamat toko, dan jam buka.`,
};

const langkah = [
  "Tekan roti di etalase, atur jumlahnya, lalu masukkan ke keranjang.",
  "Di meja kasir, pilih dikirim atau ambil di toko, lalu isi nama dan nomor WhatsApp.",
  "Kirim notanya ke WhatsApp toko.",
  "Transfer sesuai balasan toko. Status pesanan berubah di halaman nota.",
];

export default function HalamanCaraPesan() {
  return (
    <>
      <Latar stasiun="meja" />
      <DiStasiun stasiun="meja" gestur="silakan" selama={5} />
      <Panel judul="judul-cara">
        <div className="plat space-y-5 px-6 py-6 sm:px-7">
          <h1 id="judul-cara" className="font-judul text-besar text-pandan-800">
            Cara pesan
          </h1>
          <ol className="list-decimal space-y-2 pl-5 marker:font-judul marker:text-nota-700">
            {langkah.map((teks) => (
              <li key={teks} className="pl-1.5">
                {teks}
              </li>
            ))}
          </ol>
          <Link href="/menu" className="tombol tombol-utama w-full">
            Pilih roti di etalase
          </Link>
          <dl className="space-y-2 border-t-2 border-enamel-200 pt-4">
            <div>
              <dt className="font-semibold">Alamat toko</dt>
              <dd>{toko.alamat}</dd>
            </div>
            <div>
              <dt className="font-semibold">Jam buka</dt>
              <dd>{toko.jamBuka}</dd>
            </div>
            {toko.whatsapp && (
              <div>
                <dt className="font-semibold">WhatsApp</dt>
                <dd>
                  <a
                    href={tautanWhatsapp(`Halo ${toko.nama}, saya mau tanya.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tautan inline-flex min-h-11 items-center font-semibold"
                  >
                    +{toko.whatsapp}
                  </a>
                </dd>
              </div>
            )}
          </dl>
        </div>
      </Panel>
    </>
  );
}
