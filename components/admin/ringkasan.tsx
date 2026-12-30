import { cn } from "cn";
import { CalendarClock, ChevronRight, Clock, Package, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { nomorNota, rupiah } from "@/lib/format";
import { hitungRoti, isiTeks, satuIsi } from "@/lib/isi-nota";
import { labelCara, type Pesanan, type Produk, type RekapHari } from "@/lib/jenis";
import { jumlahkan } from "@/lib/pendapatan";
import {
  angkaTanggal,
  bulanDari,
  hariPendek,
  labelTanggal,
  namaBulan,
  tambahHari,
  tanggalPanjang,
  tanggalPendek,
  umur,
} from "@/lib/tanggal";
import { tautanPembeli } from "@/lib/whatsapp";
import { FotoRoti } from "./foto-roti";
import { DenganIkon, ikonCara, KotakIkon, LabelStatus, Rincian } from "./label";

type Hari = { pesanan: Pesanan[]; tanggal: string; kini: string };

/** "hari ini", "besok", atau "Jum 25 Des", untuk dipakai di tengah kalimat. */
function sebut(tanggal: string, kini: string) {
  const label = labelTanggal(tanggal, kini);
  return /^(Hari ini|Besok|Kemarin)$/.test(label) ? label.toLowerCase() : label;
}

/** Tujuh hari mulai hari ini. Kalau tanggal yang dipilih di luar itu, deretnya mulai dari tanggal tersebut. */
export function Pekan({ pesanan, tanggal, kini }: Hari) {
  const awal = tanggal < kini || tanggal > tambahHari(kini, 6) ? tanggal : kini;
  return (
    <nav aria-label="Pilih hari" className="relative -mx-5 overflow-x-auto px-5 py-1 lg:mx-0 lg:px-0 lg:py-0 lg:[overflow-x:visible]">
      <ul className="grid min-w-max grid-cols-7 gap-2 lg:min-w-0">
        {Array.from({ length: 7 }, (_, i) => tambahHari(awal, i)).map((t) => {
          const jumlah = pesanan.filter((p) => p.tanggal_terima === t).length;
          return (
            <li key={t}>
              <Link
                href={t === kini ? "/admin" : `/admin?tanggal=${t}`}
                scroll={false}
                aria-current={t === tanggal ? "date" : undefined}
                className={cn(
                  "flex h-23 min-w-19 flex-col items-center justify-center gap-0.75 rounded-[0.625rem] border border-border bg-card text-sm leading-tight font-medium text-muted-foreground transition-colors hover:border-input",
                  "aria-[current=date]:border-primary aria-[current=date]:bg-primary aria-[current=date]:text-primary-foreground",
                )}
              >
                <span className="font-semibold">
                  <span aria-hidden>{hariPendek(t)}</span>
                  <span className="sr-only">{tanggalPanjang(t)}</span>
                </span>
                <span aria-hidden className={cn("text-2xl leading-none font-bold", jumlah > 0 && t !== tanggal && "text-foreground")}>
                  {angkaTanggal(t)}
                </span>
                {jumlah ? `${jumlah} nota` : "Kosong"}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function PerluDibuat({ pesanan, produk, tanggal, kini }: Hari & { produk: Produk[] }) {
  const hariItu = pesanan.filter((p) => p.tanggal_terima === tanggal);
  const dibuat = hariItu.filter((p) => p.status !== "pending");
  const menunggu = hariItu.length - dibuat.length;
  const jumlah = hitungRoti(dibuat);
  const disiapkan = hitungRoti(dibuat.filter((p) => p.status === "disiapkan"));
  const dikirim = hitungRoti(dibuat.filter((p) => p.cara_terima === "kirim"));
  const roti = produk.filter((p) => jumlah.has(p.slug));
  return (
    <Card className="order-1">
      <CardHeader>
        <CardTitle>Perlu dibuat {sebut(tanggal, kini)}</CardTitle>
        <CardDescription>
          {roti.length > 0 ? `Dari ${dibuat.length} nota yang sudah dibayar` : "Hanya nota yang sudah dibayar yang dihitung"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {roti.length === 0 ? (
          <p className="rounded-[0.625rem] bg-muted px-4 py-5">
            Belum ada roti yang perlu dibuat.
            {menunggu > 0 && ` Ada ${menunggu} nota yang masih menunggu pembayaran.`}
          </p>
        ) : (
          <ul className="grid gap-6 @[40rem]:grid-cols-2">
            {roti.map((p) => {
              const total = jumlah.get(p.slug) ?? 0;
              const siap = disiapkan.get(p.slug) ?? 0;
              const kirim = dikirim.get(p.slug) ?? 0;
              return (
                <li key={p.slug} className="flex flex-col gap-3.5">
                  <div className="flex h-32 items-center gap-4.5 rounded-[0.625rem] bg-media pr-4 pl-3.5 text-media-foreground lg:h-37">
                    <FotoRoti segera produk={p} sizes="180px" className="h-full w-[48%] max-w-44" />
                    <p className="min-w-0">
                      <span className="block text-[3.5rem] leading-none font-bold">{total}</span>
                      <span className="mt-1 block text-[1.0625rem] leading-tight font-semibold wrap-anywhere">{p.nama}</span>
                    </p>
                  </div>
                  <div className="space-y-2">
                    <p className="flex justify-between gap-3 text-sm">
                      <span className="font-semibold">{siap} sedang disiapkan</span>
                      <span className="text-muted-foreground">{total - siap} belum mulai</span>
                    </p>
                    <Progress value={siap} max={total} aria-label={`${p.nama} yang sedang disiapkan`} />
                  </div>
                  <p className="flex flex-wrap gap-1.5">
                    {(["kirim", "ambil"] as const).map((cara) => {
                      const n = cara === "kirim" ? kirim : total - kirim;
                      const Ikon = ikonCara[cara];
                      return (
                        n > 0 && (
                          <Badge key={cara} variant="outline">
                            <Ikon aria-hidden />
                            {n} {labelCara[cara].toLowerCase()}
                          </Badge>
                        )
                      );
                    })}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

const SEHARI = 24 * 60 * 60 * 1000;
const PERHATIAN_MAKS = 4;

export function PerluDiperhatikan({
  pesanan,
  produk,
  kini,
}: {
  pesanan: Pesanan[];
  produk: Produk[];
  kini: string;
}) {
  const butuh = hitungRoti(pesanan.filter((p) => p.status === "pending"));
  const bukaNota = (p: Pesanan) => <TombolKecil href={`/admin/pesanan?nota=${p.id}`}>Buka notanya</TombolKecil>;

  const daftar: { kunci: string; Ikon: LucideIcon; judul: string; ket: string; aksi: ReactNode }[] = [
    ...pesanan
      .filter((p) => p.tanggal_terima < kini)
      .map((p) => ({
        kunci: p.id,
        Ikon: CalendarClock,
        judul: `Pesanan ${p.nama_pelanggan} terlewat`,
        ket: `Nota ${nomorNota(p.id)}, seharusnya ${labelCara[p.cara_terima].toLowerCase()} ${tanggalPendek(p.tanggal_terima)}.`,
        aksi: bukaNota(p),
      })),
    ...produk
      .filter((p) => p.aktif && (p.stok === 0 || (butuh.get(p.slug) ?? 0) > p.stok))
      .map((p) => ({
        kunci: p.slug,
        Ikon: Package,
        judul: p.stok === 0 ? `${p.nama} habis` : `${p.nama} tinggal ${p.stok}`,
        ket: butuh.has(p.slug)
          ? `Nota yang belum dibayar butuh ${butuh.get(p.slug)}.`
          : "Pembeli belum bisa memesannya di toko.",
        aksi: <TombolKecil href="/admin/produk">Ubah stok</TombolKecil>,
      })),
    ...pesanan
      .filter((p) => p.status === "pending" && p.tanggal_terima >= kini && umur(p.created_at) > SEHARI)
      .map((p) => ({
        kunci: p.id,
        Ikon: Clock,
        judul: `${p.nama_pelanggan} belum membayar`,
        ket: `Nota ${nomorNota(p.id)}, sudah lebih dari ${Math.floor(umur(p.created_at) / SEHARI)} hari.`,
        aksi: p.no_hp ? (
          <a
            href={tautanPembeli(p)}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Tanya lewat WhatsApp
          </a>
        ) : (
          bukaNota(p)
        ),
      })),
  ];
  const sisa = daftar.length - PERHATIAN_MAKS;

  return (
    <Card className="order-2 gap-4 lg:gap-4">
      <CardHeader>
        <CardTitle>Perlu diperhatikan</CardTitle>
      </CardHeader>
      <CardContent>
        {daftar.length === 0 && <p className="text-muted-foreground">Tidak ada. Stok cukup dan semua nota berjalan lancar.</p>}
        <ul className="divide-y divide-border">
          {daftar.slice(0, PERHATIAN_MAKS).map(({ kunci, Ikon, judul, ket, aksi }) => (
            <li key={kunci} className="flex gap-3 py-4 first:pt-0 last:pb-0">
              <KotakIkon Ikon={Ikon} className="bg-warning-soft text-warning-foreground" />
              <div className="min-w-0 grow wrap-anywhere">
                <p className="leading-snug font-semibold">{judul}</p>
                <p className="mt-0.5 mb-2.5 text-sm text-muted-foreground">{ket}</p>
                {aksi}
              </div>
            </li>
          ))}
        </ul>
        {sisa > 0 && (
          <p className="mt-4 border-t border-border pt-3 text-sm text-muted-foreground">Masih ada {sisa} hal lain setelah ini beres.</p>
        )}
      </CardContent>
    </Card>
  );
}

function TombolKecil({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} className={buttonVariants({ variant: "outline", size: "sm" })}>
      {children}
    </Link>
  );
}

export function BerjalanSekarang({ pesanan }: { pesanan: Pesanan[] }) {
  return (
    <Card className="order-3 gap-2 pb-2 lg:gap-2 lg:pb-3">
      <CardHeader>
        <CardTitle>Pesanan berjalan</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-border">
          {(["pending", "dibayar", "disiapkan"] as const).map((s) => (
            <li key={s}>
              <Link href={`/admin/pesanan?status=${s}`} className="group flex h-12 items-center gap-2.5 rounded-md">
                <LabelStatus status={s} />
                <span className="ml-auto text-lg font-bold tabular-nums">{pesanan.filter((p) => p.status === s).length}</span>
                <ChevronRight aria-hidden className="size-4.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

export function UangMasuk({ rekap, urutan, kini }: { rekap: RekapHari[]; urutan: string[]; kini: string }) {
  const hari = jumlahkan(
    rekap.filter((r) => r.tanggal === kini),
    urutan,
  );
  const bulan = jumlahkan(rekap, urutan);
  return (
    <section aria-labelledby="uang-hari-ini" className="nota-dasbor order-5 space-y-3 px-6 pt-5 pb-4.5">
      <h2 id="uang-hari-ini" className="text-lg leading-snug font-semibold">
        Pendapatan hari ini
      </h2>
      <p className="text-[2rem] leading-none font-bold tabular-nums">{rupiah(hari.uang)}</p>
      <p className="text-sm">{hari.nota ? `Dari ${hari.nota} nota, belum termasuk ongkos kirim` : "Belum ada nota yang dibayar hari ini"}</p>
      {hari.isi.length > 0 && (
        <dl className="putus-putus space-y-1 pt-2.5 text-[0.9375rem]">
          {hari.isi.map((i) => (
            <Rincian key={i.slug} kiri={satuIsi(i)} kanan={rupiah(i.uang)} />
          ))}
        </dl>
      )}
      <Link
        href="/admin/pendapatan"
        className="putus-putus group flex items-center justify-between gap-3 pt-2.5 focus-visible:outline-offset-4"
      >
        <span>
          <span className="block text-sm font-medium">{namaBulan(bulanDari(kini), false)}, sampai hari ini</span>
          <span className="block text-xl leading-snug font-bold tabular-nums">{rupiah(bulan.uang)}</span>
        </span>
        <ChevronRight aria-hidden className="size-5 shrink-0 transition-transform group-hover:translate-x-0.5" />
        <span className="sr-only">Buka Pendapatan</span>
      </Link>
    </section>
  );
}

const urutanJadwal = ["dibayar", "disiapkan", "pending"];

export function Terjadwal({ pesanan, tanggal, kini }: Hari) {
  const daftar = pesanan
    .filter((p) => p.tanggal_terima === tanggal)
    .sort((a, b) => urutanJadwal.indexOf(a.status) - urutanJadwal.indexOf(b.status));
  return (
    <Card className="order-4 gap-0 pb-0 lg:gap-0 lg:pt-4.5 lg:pb-0">
      <CardHeader className="pb-3.5 lg:pr-4">
        <CardTitle className="self-center">Diantar dan diambil {sebut(tanggal, kini)}</CardTitle>
        <CardAction className="row-span-1 max-lg:hidden">
          <Link href="/admin/pesanan" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            Buka papan
            <ChevronRight aria-hidden />
          </Link>
        </CardAction>
      </CardHeader>
      {daftar.length === 0 ? (
        <CardContent className="pb-5 lg:pb-6">
          <p className="text-muted-foreground">Tidak ada pesanan yang masih berjalan untuk tanggal ini.</p>
        </CardContent>
      ) : (
        <>
          <Table className="hidden @[44rem]:table">
            <TableHeader>
              <TableRow>
                <TableHead>Pembeli</TableHead>
                <TableHead>Isi</TableHead>
                <TableHead>Cara</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {daftar.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="wrap-anywhere">
                    <Link href={`/admin/pesanan?nota=${p.id}`} className="block text-base leading-snug font-semibold hover:underline">
                      {p.nama_pelanggan}
                    </Link>
                    <span className="text-sm text-muted-foreground">Nota {nomorNota(p.id)}</span>
                  </TableCell>
                  <TableCell>{isiTeks(p.items)}</TableCell>
                  <TableCell>
                    <DenganIkon Ikon={ikonCara[p.cara_terima]}>{labelCara[p.cara_terima]}</DenganIkon>
                  </TableCell>
                  <TableCell>
                    <LabelStatus status={p.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <ul className="divide-y divide-border px-5 pb-2 @[44rem]:hidden">
            {daftar.map((p) => (
              <li key={p.id}>
                <Link href={`/admin/pesanan?nota=${p.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 py-3">
                  <span className="leading-snug font-semibold wrap-anywhere">{p.nama_pelanggan}</span>
                  <DenganIkon Ikon={ikonCara[p.cara_terima]} className="justify-self-end">
                    {labelCara[p.cara_terima]}
                  </DenganIkon>
                  <span className="text-sm text-muted-foreground">{isiTeks(p.items)}</span>
                  <span className="justify-self-end">
                    <LabelStatus status={p.status} pendek />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}
