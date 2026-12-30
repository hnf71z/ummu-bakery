import { cn } from "cn";
import { CalendarDays, ChartColumn, ChevronLeft, ChevronRight, Minus, TrendingDown, TrendingUp } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GrafikHarian } from "@/components/admin/grafik-harian";
import { Halaman } from "@/components/admin/halaman";
import { Kosong } from "@/components/admin/kosong";
import { Rincian } from "@/components/admin/label";
import { PieProduk } from "@/components/admin/pie-produk";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { produkAdmin, rekapHarian, wajibAdmin } from "@/lib/dasbor";
import { rupiah } from "@/lib/format";
import { isiTeks, satuIsi } from "@/lib/isi-nota";
import { daftarKolom, gabungkan, hariSebulan, jumlahkan, jumlahKolom, type Ringkas } from "@/lib/pendapatan";
import { angkaTanggal, bulanDari, bulanSah, hariIni, namaBulan, panjangBulan, tambahBulan } from "@/lib/tanggal";

export const metadata: Metadata = { title: "Pendapatan" };

const kembali = { href: "/admin", label: "Kembali ke Ringkasan", hanyaHp: true } as const;
/** Banyaknya bulan lama yang tampil di bawah grafik. */
const BULAN_LALU = 6;

export default function HalamanPendapatan({ searchParams }: PageProps<"/admin/pendapatan">) {
  return (
    <Suspense
      fallback={
        <Halaman judul="Pendapatan" kembali={kembali}>
          <Kerangka />
        </Halaman>
      }
    >
      <Isi alamat={searchParams} />
    </Suspense>
  );
}

async function Isi({ alamat }: { alamat: PageProps<"/admin/pendapatan">["searchParams"] }) {
  await wajibAdmin();
  const kini = hariIni();
  const bulanIni = bulanDari(kini);
  const { bulan: diminta } = await alamat;
  const bulan = bulanSah(diminta) && diminta <= bulanIni ? diminta : bulanIni;
  const berjalan = bulan === bulanIni;
  const akhir = berjalan ? kini : `${bulan}-${panjangBulan(bulan)}`;

  const [rekap, produk] = await Promise.all([
    rekapHarian(`${tambahBulan(bulan, -BULAN_LALU)}-01`, akhir),
    produkAdmin(),
  ]);
  const urutan = produk.map((p) => p.slug);
  const sebulan = (b: string, sampaiTanggal = 31) =>
    jumlahkan(
      rekap.filter((h) => bulanDari(h.tanggal) === b && angkaTanggal(h.tanggal) <= sampaiTanggal),
      urutan,
    );
  const ini = sebulan(bulan);
  const nama = namaBulan(bulan);
  const lama = Array.from({ length: BULAN_LALU }, (_, i) => tambahBulan(bulan, -1 - i))
    .map((b) => ({ bulan: b, ...sebulan(b) }))
    .filter((b) => b.nota > 0);

  return (
    <Halaman
      judul="Pendapatan"
      kembali={kembali}
      alat={
        <div className="max-lg:hidden">
          <PilihBulan bulan={bulan} bulanIni={bulanIni} />
        </div>
      }
    >
      <div className="lg:hidden">
        <PilihBulan bulan={bulan} bulanIni={bulanIni} />
      </div>
      {/* Di layar sempit kedua kolom melebur jadi satu. */}
      <div className="flex grow flex-col gap-4 lg:gap-6 @[58rem]:flex-row @[58rem]:items-start">
        <div className="contents @[58rem]:flex @[58rem]:min-w-0 @[58rem]:flex-[364] @[58rem]:flex-col @[58rem]:gap-6">
          <NotaBulan nama={nama} ini={ini} berjalan={berjalan} />
          {ini.nota > 0 && (
            <Card className="order-3">
              <CardHeader>
                <CardTitle>Produk paling laku</CardTitle>
                <CardDescription>Jumlah terjual, {nama}</CardDescription>
              </CardHeader>
              <CardContent>
                <PieProduk isi={gabungkan(ini.isi, urutan)} urutan={urutan} />
              </CardContent>
            </Card>
          )}
          <Banding
            bulan={bulan}
            ini={ini}
            lalu={sebulan(tambahBulan(bulan, -1), berjalan ? angkaTanggal(kini) : 31)}
            sampai={berjalan ? angkaTanggal(kini) : 0}
          />
        </div>
        <div className="contents @[58rem]:flex @[58rem]:min-w-0 @[58rem]:flex-[740] @[58rem]:flex-col @[58rem]:gap-6">
          {ini.nota > 0 ? (
            <GrafikHarian
              key={bulan}
              namaBulan={nama}
              hari={hariSebulan(bulan, rekap, urutan)}
              sampai={akhir}
              kolom={daftarKolom(ini.isi)}
            />
          ) : (
            <div className="order-2 flex flex-col">
              <Kosong
                Ikon={ChartColumn}
                judul="Belum ada pendapatan di bulan ini"
                aksi={
                  <Link href="/admin/pesanan" className={buttonVariants({ variant: "outline", size: "isian" })}>
                    Buka papan Pesanan
                  </Link>
                }
              >
                Pendapatan muncul setelah ada nota yang ditandai sudah dibayar.
              </Kosong>
            </div>
          )}
          {lama.length > 0 && <BulanSebelumnya daftar={lama} />}
        </div>
      </div>
    </Halaman>
  );
}

function PilihBulan({ bulan, bulanIni }: { bulan: string; bulanIni: string }) {
  const panah = "grid size-11 shrink-0 place-items-center rounded-lg hover:bg-accent hover:text-accent-foreground lg:size-10";
  const ke = (b: string) => (b === bulanIni ? "/admin/pendapatan" : `/admin/pendapatan?bulan=${b}`);
  return (
    <nav aria-label="Pilih bulan" className="flex items-center rounded-lg border border-border bg-card shadow-kartu">
      <Link href={ke(tambahBulan(bulan, -1))} scroll={false} aria-label={`Bulan sebelumnya, ${namaBulan(tambahBulan(bulan, -1))}`} className={panah}>
        <ChevronLeft aria-hidden className="size-4" />
      </Link>
      <p aria-live="polite" className="flex grow items-center justify-center gap-2 px-2 text-[0.9375rem] font-semibold whitespace-nowrap">
        <CalendarDays aria-hidden className="size-4" />
        {namaBulan(bulan)}
      </p>
      {bulan < bulanIni ? (
        <Link href={ke(tambahBulan(bulan, 1))} scroll={false} aria-label={`Bulan berikutnya, ${namaBulan(tambahBulan(bulan, 1))}`} className={panah}>
          <ChevronRight aria-hidden className="size-4" />
        </Link>
      ) : (
        <span aria-hidden className="grid size-11 shrink-0 place-items-center text-icon-disabled lg:size-10">
          <ChevronRight className="size-4" />
        </span>
      )}
    </nav>
  );
}

function NotaBulan({ nama, ini, berjalan }: { nama: string; ini: Ringkas; berjalan: boolean }) {
  return (
    <section aria-labelledby="uang-bulan" className="nota-dasbor order-1 space-y-3 px-6 pt-5.5 pb-6">
      <h2 id="uang-bulan" className="text-lg leading-snug font-semibold">
        Pendapatan {nama}
      </h2>
      <p className={cn("leading-none font-bold tabular-nums", ini.uang < 100_000_000 ? "text-[clamp(1.75rem,11vw,2.5rem)] lg:text-[2.75rem]" : "text-[clamp(1.5rem,8.5vw,2.125rem)]")}>
        {rupiah(ini.uang)}
      </p>
      <p className="text-sm">
        {ini.nota === 0
          ? "Belum ada nota yang dibayar"
          : `${berjalan ? "Sampai hari ini, dari" : "Dari"} ${ini.nota.toLocaleString("id-ID")} nota yang sudah dibayar`}
      </p>
      {ini.isi.length > 0 && (
        <dl className="putus-putus space-y-1 pt-3">
          {ini.isi.map((i) => (
            <Rincian key={i.slug} kiri={satuIsi(i)} kanan={rupiah(i.uang)} />
          ))}
        </dl>
      )}
      <p className="putus-putus pt-3 text-sm">
        Ongkos kirim, nota yang belum dibayar, dan nota yang dibatalkan tidak dihitung.
      </p>
    </section>
  );
}

/** `sampai` berisi tanggal hari ini kalau bulannya masih berjalan, supaya yang dibandingkan sama panjang. */
function Banding({ bulan, ini, lalu, sampai }: { bulan: string; ini: Ringkas; lalu: Ringkas; sampai: number }) {
  if (ini.uang === 0 && lalu.uang === 0) return null;
  const bulanLalu = tambahBulan(bulan, -1);
  const [nama, namaLalu] = [namaBulan(bulan, false), namaBulan(bulanLalu, false)];
  const puncak = Math.max(ini.uang, lalu.uang);
  const selisih = ini.uang - lalu.uang;
  const Ikon = selisih > 0 ? TrendingUp : selisih < 0 ? TrendingDown : Minus;
  const batas = Math.min(sampai, panjangBulan(bulanLalu));
  return (
    <Card className="order-4 gap-4.5 lg:gap-4.5">
      <CardHeader>
        <CardTitle>Dibanding {namaLalu}</CardTitle>
        <CardDescription>
          {sampai === 0 ? "Sama-sama satu bulan penuh" : batas === 1 ? "Sama-sama tanggal 1" : `Sama-sama tanggal 1 sampai ${batas}`}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4.5">
        <dl className="space-y-3.5">
          {[
            { nama, uang: ini.uang, warna: "bg-chart-bar" },
            { nama: namaLalu, uang: lalu.uang, warna: "bg-chart-bar-past" },
          ].map((b) => (
            <div key={b.nama} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 text-[0.9375rem]">
              <dt className="font-medium">{b.nama}</dt>
              <dd className="font-semibold tabular-nums">{rupiah(b.uang)}</dd>
              <dd aria-hidden className={cn("col-span-2 h-2.5 min-w-0.5 rounded-[3px]", b.warna)} style={{ width: `${(100 * b.uang) / puncak}%` }} />
            </div>
          ))}
        </dl>
        <p className="flex items-center gap-2 text-[0.9375rem] font-semibold text-accent-foreground">
          <Ikon aria-hidden className="size-4.5" />
          {selisih === 0 ? "Sama besar" : `${selisih > 0 ? "Naik" : "Turun"} ${rupiah(Math.abs(selisih))}`}
        </p>
      </CardContent>
    </Card>
  );
}

function BulanSebelumnya({ daftar }: { daftar: (Ringkas & { bulan: string })[] }) {
  const kolom = daftarKolom(jumlahkan(daftar.map((b) => ({ tanggal: b.bulan, nota: b.nota, isi: b.isi }))).isi);
  return (
    <Card className="order-5 gap-0 pb-0 lg:gap-0 lg:pt-4.5 lg:pb-0">
      <CardHeader className="pb-1 @[44rem]:pb-3.5">
        <CardTitle>Bulan sebelumnya</CardTitle>
      </CardHeader>
      <Table className="hidden @[44rem]:table">
        <TableHeader>
          <TableRow>
            <TableHead>Bulan</TableHead>
            <TableHead className="text-right">Nota</TableHead>
            {kolom.map((k) => (
              <TableHead key={k.slug} className="text-right">
                {k.nama}
              </TableHead>
            ))}
            <TableHead className="text-right">Pendapatan</TableHead>
            <TableHead className="pl-0">
              <span className="sr-only">Buka</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {daftar.map((b) => (
            <TableRow key={b.bulan} className="relative transition-colors hover:bg-muted/60">
              <TableCell className="py-3.5 font-semibold whitespace-nowrap">
                <Link href={`/admin/pendapatan?bulan=${b.bulan}`} className="after:absolute after:inset-0">
                  {namaBulan(b.bulan)}
                </Link>
              </TableCell>
              <TableCell className="text-right tabular-nums">{b.nota.toLocaleString("id-ID")}</TableCell>
              {kolom.map((k) => (
                <TableCell key={k.slug} className="text-right tabular-nums">
                  {jumlahKolom(k.slug, kolom, b.isi).toLocaleString("id-ID")}
                </TableCell>
              ))}
              <TableCell className="text-right font-semibold tabular-nums">{rupiah(b.uang)}</TableCell>
              <TableCell className="pl-0">
                <ChevronRight aria-hidden className="ml-auto size-4.5 text-muted-foreground" />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <ul className="divide-y divide-border px-5 pb-1.5 @[44rem]:hidden">
        {daftar.map((b) => (
          <li key={b.bulan}>
            <Link href={`/admin/pendapatan?bulan=${b.bulan}`} className="flex items-center gap-2.5 py-3">
              <span className="min-w-0 grow">
                <span className="block leading-snug font-semibold">{namaBulan(b.bulan)}</span>
                <span className="block text-sm text-muted-foreground">
                  {b.nota.toLocaleString("id-ID")} nota<span className="sr-only">: {isiTeks(b.isi)}</span>
                </span>
              </span>
              <span className="font-semibold tabular-nums">{rupiah(b.uang)}</span>
              <ChevronRight aria-hidden className="size-4.5 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Kerangka() {
  return (
    <>
      <p role="status" className="sr-only">
        Menghitung pendapatan.
      </p>
      <Skeleton className="h-11.5 rounded-lg lg:hidden" />
      <div className="grid gap-4 lg:gap-6 @[58rem]:grid-cols-[364fr_740fr]">
        <Skeleton className="h-76 rounded-kartu" />
        <Skeleton className="h-106 rounded-kartu" />
      </div>
    </>
  );
}
