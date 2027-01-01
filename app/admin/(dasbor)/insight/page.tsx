import { Telescope } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Halaman } from "@/components/admin/halaman";
import { KartuHari, KartuPorsi, KartuSepi, SorotanStok } from "@/components/admin/insight";
import { Kosong } from "@/components/admin/kosong";
import { GalatSaran, PenyusunSaran, TombolSusun } from "@/components/admin/susun-saran";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { bacaSaran, produkAdmin, rekapHarian, TABEL_SARAN_KOSONG, wajibAdmin } from "@/lib/dasbor";
import { adaKunciGroq } from "@/lib/groq";
import { HARI_MIN, hitungInsight, JENDELA, rentangInsight } from "@/lib/insight";
import { pilihSaran, type SaranTampil, type SaranTersimpan, type Topik } from "@/lib/saran";
import { KUNCI_KOSONG } from "@/lib/susun-saran";
import { hariIni, jam, tambahHari, tanggalPendek, tanggalWib } from "@/lib/tanggal";

export const metadata: Metadata = { title: "AI Insight" };

/** Aksi "Perbarui saran" bisa memanggil AI dua kali. */
export const maxDuration = 60;

const kembali = { href: "/admin", label: "Kembali ke Ringkasan", hanyaHp: true } as const;

export default function HalamanInsight() {
  return (
    <Suspense
      fallback={
        <Halaman judul="AI Insight" kembali={kembali}>
          <Kerangka />
        </Halaman>
      }
    >
      <Isi />
    </Suspense>
  );
}

async function Isi() {
  await wajibAdmin();
  const kini = hariIni();
  const { dari, sampai } = rentangInsight(kini);
  const [rekap, produk, hasilSaran] = await Promise.all([rekapHarian(dari, sampai), produkAdmin(), bacaSaran()]);
  const insight = hitungInsight(rekap, produk, kini);

  if (!insight.cukup) {
    return (
      <Halaman judul="AI Insight" kembali={kembali}>
        <Kosong
          Ikon={Telescope}
          judul="Notanya belum cukup untuk saran"
          aksi={
            <Link href="/admin/pesanan" className={buttonVariants({ variant: "outline", size: "isian" })}>
              Buka papan Pesanan
            </Link>
          }
        >
          Saran muncul setelah ada penjualan di {HARI_MIN} hari dalam {JENDELA} hari terakhir.{" "}
          {insight.hariTerjual === 0 ? "Sekarang belum ada" : `Sekarang baru ${insight.hariTerjual} hari`}, belum termasuk hari ini.
        </Kosong>
      </Halaman>
    );
  }

  const tersimpan = hasilSaran === "belum-ada-tabel" ? null : hasilSaran;
  const saran = pilihSaran(insight, tersimpan?.isi ?? {}, produk.map((p) => p.nama));
  const keterangan = labelSusun(tersimpan, saran, kini);
  const galatAwal = hasilSaran === "belum-ada-tabel" ? TABEL_SARAN_KOSONG : adaKunciGroq ? null : KUNCI_KOSONG;
  const dariAi = Object.values(saran).some((s) => s.dariAi);
  const { stok, sepi, porsi } = insight;
  const kanan = [sepi, porsi].filter(Boolean).length;

  return (
    <PenyusunSaran nota={insight.nota} galatAwal={galatAwal}>
      <Halaman judul="AI Insight" kembali={kembali} alat={<TombolSusun keterangan={keterangan} className="max-lg:hidden" />}>
        <TombolSusun keterangan={keterangan} className="lg:hidden" />
        <GalatSaran />
        <div className="space-y-1">
          <p className="text-[1.1875rem] leading-snug font-semibold text-balance text-heading lg:text-[1.375rem]">{insight.judul}</p>
          <p className="text-[0.9375rem] text-muted-foreground">
            Dihitung dari {insight.nota.toLocaleString("id-ID")} nota yang sudah dibayar, {insight.rentang}
          </p>
        </div>
        {stok && saran.stok && <SorotanStok stok={stok} saran={saran.stok} masa={insight.masa} />}
        <div className={`flex flex-col gap-4 lg:gap-6 @[58rem]:flex-row ${kanan === 1 ? "@[58rem]:items-start" : ""}`}>
          <div className="flex min-w-0 flex-col @[58rem]:flex-[664]">
            <KartuHari insight={insight} />
          </div>
          {kanan > 0 && (
            <div className="flex min-w-0 flex-col gap-4 lg:gap-6 @[58rem]:flex-[440]">
              {sepi && saran.sepi && <KartuSepi sepi={sepi} saran={saran.sepi} />}
              {porsi && saran.tawaran && <KartuPorsi porsi={porsi} saran={saran.tawaran} urutan={produk.map((p) => p.slug)} />}
            </div>
          )}
        </div>
        <p className="max-w-3xl text-sm text-pretty text-muted-foreground">
          Angkanya dihitung dashboard dari nota yang sudah dibayar, belum termasuk hari ini.{" "}
          {dariAi
            ? "Kalimat sarannya ditulis AI, jadi periksa dulu sebelum dijalankan."
            : "Kalimat sarannya masih bawaan dashboard. Tekan Perbarui saran supaya ditulis AI."}{" "}
          Nama, nomor HP, dan alamat pembeli tidak dikirim ke AI.
        </p>
      </Halaman>
    </PenyusunSaran>
  );
}

function labelSusun(tersimpan: SaranTersimpan | null, saran: SaranTampil, kini: string): string {
  if (!tersimpan) return "Belum disusun AI";
  const tanggal = tanggalWib(tersimpan.disusun_at);
  const hari = tanggal === kini ? "hari ini" : tanggal === tambahHari(kini, -1) ? "kemarin" : tanggalPendek(tanggal);
  const berubah = (Object.keys(saran) as Topik[]).some((t) => tersimpan.isi[t] && !saran[t]?.dariAi);
  return `${berubah ? "Angkanya berubah sejak" : "Disusun"} ${hari}, ${jam(tersimpan.disusun_at)}`;
}

function Kerangka() {
  return (
    <>
      <p role="status" className="sr-only">
        Menghitung penjualan.
      </p>
      <Skeleton className="h-14 max-w-xl" />
      <Skeleton className="h-98 rounded-kartu" />
      <div className="grid gap-4 lg:gap-6 @[58rem]:grid-cols-[664fr_440fr]">
        <Skeleton className="h-140 rounded-kartu" />
        <Skeleton className="h-140 rounded-kartu" />
      </div>
    </>
  );
}
