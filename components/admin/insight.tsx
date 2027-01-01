import { cn } from "cn";
import { Croissant } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ringkas, rupiah } from "@/lib/format";
import { HARI_URUT, susunKotak, type Insight, type InsightPorsi, type InsightSepi, type InsightStok, type Loyang } from "@/lib/insight";
import { satuIsi } from "@/lib/isi-nota";
import { gabungkan, persen, warnaProduk } from "@/lib/pendapatan";
import { judulHari } from "@/lib/saran";
import { hariPendek, namaHari, tanggalPendek } from "@/lib/tanggal";
import { Tulisan } from "./susun-saran";

type Kalimat = { judul: string; kalimat: string };

const kotakKosong = "border-[1.25px] border-current";

export function SorotanStok({ stok, saran, masa }: { stok: InsightStok; saran: Kalimat; masa: string }) {
  const { loyang, lainnya, cukup, satuan } = stok;
  // Dua loyang pas di sebelah kalimatnya. Tiga loyang sebaris di bawahnya.
  const sebelah = loyang.length < 3;
  const terpanjang = Math.max(...loyang.flatMap((l) => l.hari.map((h) => Math.ceil(h.qty / satuan))));
  return (
    <section
      aria-labelledby="saran-stok"
      className={cn(
        "flex flex-col gap-6 rounded-kartu bg-sorotan px-5 pt-6 pb-5 text-sorotan-foreground @[40rem]:px-8 @[40rem]:pt-8 @[40rem]:pb-6.5",
        sebelah && "@[66rem]:flex-row @[66rem]:gap-10 @[66rem]:pt-9 @[66rem]:pr-7 @[66rem]:pl-9",
      )}
    >
      <div
        className={cn(
          "flex flex-col gap-4 @[40rem]:flex-row @[40rem]:items-end @[40rem]:justify-between @[40rem]:gap-8",
          sebelah && "@[66rem]:min-w-0 @[66rem]:flex-[336] @[66rem]:flex-col @[66rem]:items-start",
        )}
      >
        <div className="max-w-2xl space-y-2.5 lg:space-y-3.5">
          <h2 id="saran-stok" className="text-[1.5625rem] leading-[1.18] font-bold text-balance @[40rem]:text-[1.75rem] @[66rem]:text-[2rem]">
            {saran.judul}
          </h2>
          <p className="leading-normal text-pretty text-sorotan-redup">
            <Tulisan balok="bg-sorotan-foreground/20">{saran.kalimat}</Tulisan>
          </p>
        </div>
        <Link
          href="/admin/produk"
          className={cn(
            "inline-flex h-11 shrink-0 items-center self-start rounded-lg bg-sorotan-foreground px-5 text-[0.9375rem] font-semibold text-sorotan transition-[background-color,translate] duration-150 hover:bg-sorotan-foreground/88 active:translate-y-px @[40rem]:self-end",
            sebelah && "@[66rem]:self-start",
          )}
        >
          Ubah stok
        </Link>
      </div>
      <div className={cn("flex flex-col gap-6 @[40rem]:gap-4.5", sebelah && "@[66rem]:min-w-0 @[66rem]:flex-[688]")}>
        <div className="order-2 flex flex-col gap-x-6 gap-y-2 text-sm @[40rem]:flex-row @[40rem]:flex-wrap">
          <ul className="flex gap-5 font-medium">
            <li className="flex items-center gap-2">
              <span aria-hidden className="size-3 rounded-[3px] bg-current" />
              Sudah ada
            </li>
            {!cukup && (
              <li className="flex items-center gap-2">
                <span aria-hidden className={cn("size-3 rounded-[3px]", kotakKosong)} />
                Perlu dibuat
              </li>
            )}
          </ul>
          <p className="text-sorotan-redup">
            Satu kotak {satuan === 1 ? "satu" : satuan} roti, dari rata-rata hari yang sama {masa}
          </p>
          {lainnya.length > 0 && (
            <p className="basis-full text-sorotan-redup">
              Juga perlu dibuat: {lainnya.map((l) => satuIsi({ qty: l.perlu, nama: l.nama })).join(", ")}
            </p>
          )}
        </div>
        {/* Di HP arti kotaknya dibaca dulu, karena loyangnya bertumpuk panjang. */}
        <ul
          className={cn(
            "order-3 grid gap-x-4 gap-y-9 pt-5 @[40rem]:order-1 @[40rem]:pt-4",
            sebelah && "@[66rem]:pt-0",
            loyang.length > 1 && "@[40rem]:grid-cols-2",
            loyang.length === 3 && "@[40rem]:*:last:col-span-2 @[56rem]:grid-cols-3 @[56rem]:*:last:col-span-1",
          )}
        >
          {loyang.map((l) => (
            <LoyangRoti key={l.slug} loyang={l} cukup={cukup} satuan={satuan} kolom={terpanjang} />
          ))}
        </ul>
      </div>
    </section>
  );
}

type PropsLoyang = { loyang: Loyang; cukup: boolean; satuan: number; kolom: number };

/** Satu kotak mewakili `satuan` roti: penuh kalau stoknya sudah ada, garis tepi kalau masih perlu dibuat. */
function LoyangRoti({ loyang: l, cukup, satuan, kolom }: PropsLoyang) {
  const jumlah = (cukup ? l.stok - l.total : l.perlu).toLocaleString("id-ID");
  return (
    // Tiga barisnya mengikuti baris milik daftar, supaya loyang yang bersebelahan tetap sejajar walau nama rotinya panjang.
    <li className="row-span-3 grid min-w-0 grid-rows-subgrid gap-y-4.5 rounded-[0.625rem] bg-media p-4 text-media-foreground @[40rem]:p-5">
      <div className="flex items-end gap-3.5">
        {/* Fotonya lebih tinggi dari tempatnya, jadi tepi atasnya keluar dari loyang. */}
        <div className="relative h-25 w-43 shrink-0">
          {l.foto_url ? (
            <Image
              src={l.foto_url}
              alt=""
              width={172}
              height={144}
              sizes="172px"
              loading="eager"
              className="absolute bottom-0 left-0 h-36 w-full object-contain object-left-bottom drop-shadow-[0_8px_8px_rgb(6_32_25/0.28)]"
            />
          ) : (
            <Croissant aria-hidden className="absolute bottom-0 left-0 size-20 stroke-1" />
          )}
        </div>
        <p className="min-w-0 leading-snug">
          <span className={cn("block leading-none font-bold tabular-nums", jumlah.length > 2 ? "text-[2.5rem]" : "text-6xl")}>{jumlah}</span>
          <span className="block font-semibold wrap-anywhere">{l.nama.toLowerCase()}</span>
          <span className="block text-sm font-medium">{cukup ? "perkiraan sisa" : "perlu dibuat"}</span>
        </p>
      </div>
      <ul className="max-w-80 space-y-2 text-sm">
        {susunKotak(l, satuan).map((h) => (
          <li key={h.tanggal} className="flex items-center gap-1.5">
            <span aria-hidden className="w-9 shrink-0 font-medium">
              {hariPendek(h.tanggal)}
            </span>
            <span aria-hidden className="grid max-w-[14.5rem] min-w-0 grow gap-0.75" style={{ gridTemplateColumns: `repeat(${kolom}, minmax(0, 0.75rem))` }}>
              {Array.from({ length: h.kotak }, (_, i) => (
                <span key={i} className={cn("aspect-square rounded-[3px]", i < h.penuh ? "bg-current" : `opacity-70 ${kotakKosong}`)} />
              ))}
            </span>
            <span aria-hidden className="ml-auto shrink-0 pl-1 text-right font-semibold tabular-nums">
              {h.qty.toLocaleString("id-ID")}
            </span>
            <span className="sr-only">
              {namaHari(h.tanggal)}: perkiraan terjual {h.qty}, sudah ada {h.ada}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-sm font-medium">
        Perkiraan terjual {l.total.toLocaleString("id-ID")}, stok sekarang {l.stok.toLocaleString("id-ID")}
      </p>
    </li>
  );
}

const warnaHari = (ramai: boolean) => (ramai ? "bg-chart-bar" : "bg-chart-bar-past");

export function KartuHari({ insight }: { insight: Insight }) {
  const { hari } = insight;
  const { kelompok, sambung, puncak } = hari;
  const tautan = (
    <Link
      href={insight.bulan ? `/admin/pendapatan?bulan=${insight.bulan}` : "/admin/pendapatan"}
      className={buttonVariants({ variant: "outline", size: "sm" })}
    >
      Lihat pendapatan
    </Link>
  );
  const ramai = new Set(kelompok.filter((k) => k.ramai).flatMap((k) => k.hari.map((h) => h.nama)));
  // Kelompok yang harinya tidak berurutan tetap digambar Senin sampai Minggu, jadi rata-ratanya ditulis di bawah.
  const semua = kelompok.flatMap((k) => k.hari).sort((a, b) => HARI_URUT.indexOf(a.nama) - HARI_URUT.indexOf(b.nama));
  const kolom = sambung ? kelompok.map((k) => k.hari) : [semua];
  const rataRata = kelompok.map((k) => (
    <div key={k.nama} className="min-w-0">
      <div aria-hidden className={cn("h-0.75 rounded-[2px]", warnaHari(k.ramai))} />
      <p className="mt-2.5 text-lg leading-tight font-bold text-heading tabular-nums @[40rem]:text-2xl">{rupiah(k.rata)}</p>
      <p className="text-sm text-muted-foreground">rata-rata {k.nama}</p>
    </div>
  ));
  return (
    <Card className="grow">
      <CardHeader className="max-lg:has-data-[slot=card-action]:grid-cols-1">
        <CardTitle>{judulHari(hari)}</CardTitle>
        <CardDescription>Rata-rata pendapatan per hari, {insight.rentang}</CardDescription>
        <CardAction className="max-lg:hidden">{tautan}</CardAction>
      </CardHeader>
      <CardContent className="flex grow flex-col gap-5">
        <ul className="sr-only">
          {semua.map((h) => (
            <li key={h.nama}>
              {h.nama}: {rupiah(h.uang)}
            </li>
          ))}
        </ul>
        <div
          className="grid grow grid-flow-col grid-rows-[minmax(12.25rem,1fr)_auto_auto] gap-x-4 @[40rem]:grid-rows-[minmax(19.75rem,1fr)_auto_auto] @[40rem]:gap-x-7"
          style={{ gridTemplateColumns: kolom.map((k) => `minmax(0, ${k.length}fr)`).join(" ") }}
        >
          {kolom.map((k, i) => [
            <div key={`batang-${i}`} aria-hidden className="grid auto-cols-fr grid-flow-col border-b border-border">
              {k.map((h) => (
                <div key={h.nama} className="flex h-full flex-col items-center justify-end">
                  <span className="text-[0.8125rem] leading-7 font-semibold whitespace-nowrap tabular-nums @[40rem]:text-[0.9375rem]">
                    {ringkas(h.uang)}
                  </span>
                  <span
                    className={cn("w-[72%] max-w-14 rounded-t-md", warnaHari(ramai.has(h.nama)))}
                    style={{ height: `calc((100% - 1.75rem) * ${puncak ? h.uang / puncak : 0})` }}
                  />
                </div>
              ))}
            </div>,
            <div key={`nama-${i}`} aria-hidden className="grid auto-cols-fr grid-flow-col pt-2.5 text-center text-[0.8125rem] @[40rem]:text-[0.9375rem]">
              {k.map((h) => (
                <span key={h.nama} className={ramai.has(h.nama) ? "font-semibold" : "font-medium"}>
                  <span className="@[40rem]:hidden">{h.nama.slice(0, 3)}</span>
                  <span className="hidden @[40rem]:inline">{h.nama}</span>
                </span>
              ))}
            </div>,
            sambung && (
              <div key={`rata-${i}`} className="pt-3.5">
                {rataRata[i]}
              </div>
            ),
          ])}
        </div>
        {!sambung && <div className="grid grid-cols-2 gap-x-4 @[40rem]:gap-x-7">{rataRata}</div>}
        <div className="lg:hidden">{tautan}</div>
      </CardContent>
    </Card>
  );
}

export function KartuSepi({ sepi, saran }: { sepi: InsightSepi; saran: Kalimat }) {
  const puncak = Math.max(...sepi.banding.map((b) => b.uang));
  return (
    <Card>
      <CardHeader>
        <CardTitle>{saran.judul}</CardTitle>
        <CardDescription>
          <Tulisan>{saran.kalimat}</Tulisan>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <dl className="grid grid-cols-[auto_1fr_auto] items-center gap-x-2.5 gap-y-3 text-sm">
          {sepi.banding.map(({ tanggal, uang }) => {
            const ini = tanggal === sepi.tanggal;
            return (
              <div key={tanggal} className="contents">
                <dt className={ini ? "font-semibold" : "font-medium"}>{tanggalPendek(tanggal)}</dt>
                <dd aria-hidden>
                  <div className={cn("h-3.5 min-w-0.5 rounded-sm", warnaHari(ini))} style={{ width: `${(100 * uang) / puncak}%` }} />
                </dd>
                <dd className="text-right font-semibold tabular-nums">{rupiah(uang)}</dd>
              </div>
            );
          })}
        </dl>
        <Link
          href={`/admin/riwayat?dari=${sepi.tanggal}&sampai=${sepi.tanggal}`}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          Buka riwayat
        </Link>
      </CardContent>
    </Card>
  );
}

/** Bagian yang lebih kecil dari ini tidak muat memuat tulisan. */
const PERSEN_MIN = 10;

export function KartuPorsi({ porsi, saran, urutan }: { porsi: InsightPorsi; saran: Kalimat; urutan: string[] }) {
  const isi = gabungkan(porsi.isi, urutan).filter((i) => i.qty > 0);
  const pita = [
    { label: "Dari semua roti yang terjual", bagian: persen(isi.map((i) => i.qty)) },
    { label: "Dari semua pendapatan", bagian: persen(isi.map((i) => i.uang)) },
  ];
  const warna = (slug: string) => warnaProduk(slug, urutan);
  return (
    <Card className="grow">
      <CardHeader>
        <CardTitle>{saran.judul}</CardTitle>
        <CardDescription>
          <Tulisan>{saran.kalimat}</Tulisan>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3.5">
        {pita.map(({ label, bagian }) => (
          <div key={label} className="space-y-1.5">
            <p className="text-sm font-medium">{label}</p>
            <ul className="flex gap-0.5 overflow-hidden rounded-md">
              {isi.map((i, ke) => (
                <li
                  key={i.slug}
                  className="flex h-8.5 min-w-1 items-center text-[0.9375rem] font-bold tabular-nums"
                  style={{ flex: `${bagian[ke]} 1 0`, background: warna(i.slug), color: warna(i.slug).replace(")", "-foreground)") }}
                >
                  <span className="sr-only">{i.nama} </span>
                  <span className={bagian[ke] < PERSEN_MIN ? "sr-only" : "px-2 @[40rem]:px-3"}>{bagian[ke]}%</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <ul aria-hidden className="flex flex-wrap gap-x-5 gap-y-1 pt-0.5 text-sm font-semibold">
          {isi.map((i) => (
            <li key={i.slug} className="flex items-center gap-2">
              <span className="size-3 rounded-[3px]" style={{ background: warna(i.slug) }} />
              {i.nama}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
