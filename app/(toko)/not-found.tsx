import Link from "next/link";
import { DiStasiun } from "@/components/dunia/di-stasiun";
import { Latar } from "@/components/dunia/latar";
import { Panel } from "@/components/panel";

export default function RotiTidakAda() {
  return (
    <>
      <Latar stasiun="etalase" />
      <DiStasiun stasiun="etalase" />
      <Panel judul="judul-tidak-ada">
        <div className="plat space-y-5 px-6 py-6 sm:px-7">
          <h1 id="judul-tidak-ada" className="font-judul text-besar text-pandan-800">
            Roti ini tidak ada di etalase
          </h1>
          <p>Mungkin sudah tidak dijual, atau alamat halamannya salah ketik.</p>
          <Link href="/menu" className="tombol tombol-utama w-full">
            Lihat roti yang ada
          </Link>
        </div>
      </Panel>
    </>
  );
}
