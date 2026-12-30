"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Jendela } from "@/components/dunia/jendela";
import { laju, tempel, useAdegan } from "@/components/dunia/keadaan";
import { lonceng } from "@/components/dunia/suara";
import { toko } from "@/lib/toko";
import { Ketikan } from "./ketikan";

/** Spasi di nama toko tidak boleh patah, supaya namanya selalu utuh dalam satu baris. */
const SAPAAN = `Selamat datang di ${toko.nama.replaceAll(" ", "\u00a0")}.`;

/**
 * Halaman depan, berjalan sendiri dari awal sampai akhir: pintu terbuka, kamera berjalan ke kasir, kasir menyapa,
 * lalu mengantar ke etalase. Kalau pembeli kembali ke sini dari halaman lain, kasir langsung menyapa.
 */
export function Sambutan() {
  const status = useAdegan((s) => s.status);
  const kemajuan = useAdegan((s) => s.kemajuan);
  const diKasir = useAdegan((s) => s.stasiun === "kasir" && s.sampai);
  const bertemu = status === "gagal" || (status === "siap" && diKasir);

  useEffect(() => {
    if (useAdegan.getState().stasiun !== "pintu") useAdegan.setState({ stasiun: "kasir", gestur: "salam" });
  }, []);

  useEffect(() => {
    if (status !== "siap" || useAdegan.getState().stasiun !== "pintu") return;
    const jadwal = [
      setTimeout(() => {
        laju.pintu = 1;
        lonceng();
      }, 500),
      setTimeout(() => useAdegan.setState({ stasiun: "kasir" }), 1300),
      setTimeout(() => useAdegan.setState({ gestur: "lambai" }), 3400),
    ];
    return () => jadwal.forEach(clearTimeout);
  }, [status]);

  return (
    <section
      tabIndex={-1}
      aria-labelledby="judul-sambutan"
      className="flex grow flex-col px-3 pb-[max(1rem,env(safe-area-inset-bottom))] lebar:px-6 lebar:pb-6"
    >
      <h1 id="judul-sambutan" className="sr-only">
        {SAPAAN}
      </h1>
      <Jendela className="grow" />
      {bertemu ? <Balon /> : <Menunggu memuat={status === "memuat"} kemajuan={kemajuan} />}
    </section>
  );
}

function Menunggu({ memuat, kemajuan }: { memuat: boolean; kemajuan: number }) {
  return (
    <div className="pointer-events-auto plat mx-auto flex w-full max-w-md flex-col gap-3 px-5 py-4 text-center">
      <p role="status" className="font-semibold">
        {memuat ? "Membuka pintu toko" : "Silakan masuk"}
      </p>
      {memuat && (
        <div aria-hidden className="h-2.5 overflow-hidden rounded-full bg-enamel-200">
          <div
            className="h-full origin-left bg-pandan-600 transition-transform duration-300"
            style={{ transform: `scaleX(${Math.max(kemajuan, 0.04)})` }}
          />
        </div>
      )}
      <Link href="/menu" className="tombol tombol-garis text-pandan-800">
        Langsung ke etalase
      </Link>
    </div>
  );
}

/**
 * Dua kalimat kasir. Setelah selesai, kasir selalu mengantar ke etalase. Tombolnya hanya mempercepat.
 * Balon menempel di samping wajahnya pada layar melebar, dan duduk di bawahnya pada layar tegak.
 */
function Balon() {
  const router = useRouter();
  const [ucapan, setUcapan] = useState(0);
  const mengantar = useAdegan((s) => s.status === "siap") && ucapan > 1;

  useEffect(() => {
    useAdegan.setState({ gestur: ucapan > 0 ? "silakan" : "salam" });
  }, [ucapan]);

  return (
    <div
      ref={tempel("kasir")}
      className="dunia:lebar:pointer-events-none dunia:lebar:fixed dunia:lebar:top-0 dunia:lebar:left-0"
    >
      {/* Balonnya lebih rendah daripada di etalase, supaya papan nama di atasnya tidak tertutup. */}
      <div className="dunia:lebar:di-kiri-titik [--naik:40%] pendek:[--naik:55%]">
        <div className="balon pointer-events-auto mx-auto w-full max-w-lg animate-[masuk_420ms_var(--ease-oven)] space-y-3 p-5 after:hidden sm:p-6 dunia:after:block pendek:space-y-2 pendek:p-4 dunia:lebar:mr-0 dunia:lebar:w-[min(27rem,40vw)]">
          <p aria-hidden className="font-judul text-sedang text-pandan-800 pendek:text-xl">
            <Ketikan teks={SAPAAN} mulai onSelesai={() => setUcapan(1)} />
          </p>
          <p className="text-lg pendek:text-base">
            <Ketikan
              teks="Rotinya ada di etalase sebelah sini. Silakan pilih."
              mulai={ucapan > 0}
              onSelesai={() => setUcapan(2)}
            />
          </p>
          <Link href="/menu" className="tombol tombol-utama relative w-full overflow-hidden">
            {mengantar && (
              <span
                aria-hidden
                className="absolute inset-0 origin-left animate-[terisi_3200ms_linear] bg-[#ffd98a]"
                // replace: tombol Kembali di browser tidak boleh terjebak di halaman yang mengantar sendiri.
                onAnimationEnd={() => router.replace("/menu")}
              />
            )}
            <span className="relative">Lihat etalase</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
