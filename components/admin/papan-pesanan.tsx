"use client";

import { cn } from "cn";
import { Calendar, CalendarDays, Ellipsis, MessageCircle, MessageSquareText, TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { gantiStatus } from "@/app/admin/aksi";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { RadioSegments } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { nomorNota, rupiah } from "@/lib/format";
import { satuIsi } from "@/lib/isi-nota";
import { daftarStatus, labelAsal, labelCara, labelStatus, type Pesanan, type StatusPesanan } from "@/lib/jenis";
import { labelTanggal, waktuPendek } from "@/lib/tanggal";
import { tautanPembeli } from "@/lib/whatsapp";
import { ikonCara, Rincian, rupaStatus } from "./label";
import { kabarStatus } from "./pemberitahuan";

const daftarTahap = ["pending", "dibayar", "disiapkan"] as const;
export type Tahap = (typeof daftarTahap)[number];

/** Nota pindah ke kolom berikutnya lewat satu tombol. */
const lanjut: Record<Tahap, { status: StatusPesanan; tombol: string; kosong: string }> = {
  pending: { status: "dibayar", tombol: "Tandai sudah dibayar", kosong: "Tidak ada yang menunggu pembayaran." },
  dibayar: { status: "disiapkan", tombol: "Mulai siapkan", kosong: "Tidak ada yang menunggu disiapkan." },
  disiapkan: { status: "selesai", tombol: "Tandai selesai", kosong: "Tidak ada yang sedang disiapkan." },
};

const SEMUA = "semua";
const TERLEWAT = "terlewat";
/** Lebih dari ini, deretan tanggalnya tidak muat dan diganti daftar pilihan. */
const TANGGAL_MAKS = 6;

type Props = {
  pesanan: Pesanan[];
  /** Nota dari situs yang masuk kurang dari satu jam lalu. */
  baru: string[];
  kini: string;
  dituju?: string;
  tahapAwal: Tahap;
};

export function PapanPesanan({ pesanan, baru, kini, dituju, tahapAwal }: Props) {
  const [saringan, setSaringan] = useState(SEMUA);
  const [tahap, setTahap] = useState<Tahap>(tahapAwal);
  const [menyimpan, mulai] = useTransition();
  const [diubah, setDiubah] = useState<string>();
  const [galat, setGalat] = useState<{ id: string; pesan: string }>();
  const fokus = useRef<{ id: string; dari: string }>(undefined);

  const terlewat = pesanan.filter((p) => p.tanggal_terima < kini).length;
  const mendatang = [...new Set(pesanan.map((p) => p.tanggal_terima).filter((t) => t >= kini))].sort();
  const pilihan = [
    { nilai: SEMUA, label: "Semua tanggal", jumlah: pesanan.length },
    ...(terlewat ? [{ nilai: TERLEWAT, label: "Terlewat", jumlah: terlewat }] : []),
    ...mendatang.map((t) => ({
      nilai: t,
      label: labelTanggal(t, kini),
      jumlah: pesanan.filter((p) => p.tanggal_terima === t).length,
    })),
  ];
  // Tanggal yang notanya sudah habis hilang dari pilihan, jadi saringannya kembali ke semua.
  const dipakai = pilihan.some((p) => p.nilai === saringan) ? saringan : SEMUA;
  const tampil = pesanan.filter(
    (p) => dipakai === SEMUA || (dipakai === TERLEWAT ? p.tanggal_terima < kini : p.tanggal_terima === dipakai),
  );

  useEffect(() => {
    if (!dituju) return;
    const kartu = document.getElementById(`nota-${dituju}`);
    kartu?.scrollIntoView({ block: "center" });
    kartu?.focus({ preventScroll: true });
  }, [dituju]);

  // Nota yang baru dipindahkan tetap memegang fokus, supaya keyboard tidak kembali ke awal halaman.
  useEffect(() => {
    if (!fokus.current) return;
    const { id, dari } = fokus.current;
    fokus.current = undefined;
    const kartu = document.getElementById(`nota-${id}`);
    (kartu?.checkVisibility() ? kartu : document.getElementById(`kolom-${dari}`))?.focus({ preventScroll: true });
  }, [pesanan]);

  function ubah(p: Pesanan, status: StatusPesanan, kabar = true) {
    if (menyimpan) return;
    setDiubah(p.id);
    setGalat(undefined);
    mulai(async () => {
      const pesan = await gantiStatus(p.id, status).catch(() => "Belum tersimpan karena sinyal putus. Coba lagi.");
      if (pesan) return setGalat({ id: p.id, pesan });
      fokus.current = { id: p.id, dari: p.status };
      if (!kabar) return;
      const hilang = status === "selesai" || status === "batal";
      kabarStatus(
        `Nota ${nomorNota(p.id)}: ${labelStatus[status].toLowerCase()}`,
        hilang ? () => ubah({ ...p, status }, p.status, false) : undefined,
      );
    });
  }

  return (
    <>
      <div className="flex flex-col gap-3 @[54rem]:flex-row @[54rem]:items-center @[54rem]:justify-between">
        <RadioSegments
          aria-label="Status"
          className="flex w-full @[54rem]:hidden [&>button]:flex-1"
          value={tahap}
          onValueChange={(t) => setTahap(t as Tahap)}
          pilihan={daftarTahap.map((s) => ({
            nilai: s,
            label: rupaStatus[s].pendek,
            jumlah: tampil.filter((p) => p.status === s).length,
          }))}
        />
        {pilihan.length <= TANGGAL_MAKS && (
          <RadioSegments
            aria-label="Tanggal terima"
            className="hidden h-10 @[54rem]:inline-flex"
            value={dipakai}
            onValueChange={setSaringan}
            pilihan={pilihan}
          />
        )}
        <Select value={dipakai} onValueChange={setSaringan}>
          <SelectTrigger
            aria-label="Tanggal terima"
            className={cn("@[54rem]:w-72", pilihan.length <= TANGGAL_MAKS && "@[54rem]:hidden")}
          >
            <CalendarDays aria-hidden />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {pilihan.map(({ nilai, label, jumlah }) => (
              <SelectItem key={nilai} value={nilai}>
                {label} ({jumlah})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="hidden text-sm text-muted-foreground @[60rem]:block">Diurutkan dari tanggal terima yang paling dekat</p>
      </div>

      <div className="grid grow gap-3 @[54rem]:grid-cols-3">
        {daftarTahap.map((s) => {
          const isi = tampil.filter((p) => p.status === s);
          const { Ikon } = rupaStatus[s];
          return (
            <section
              key={s}
              aria-labelledby={`kolom-${s}`}
              className={cn(
                "flex-col gap-3 @[54rem]:flex @[54rem]:rounded-kartu @[54rem]:bg-column @[54rem]:px-3 @[54rem]:pt-2.5 @[54rem]:pb-3",
                s === tahap ? "flex" : "hidden",
              )}
            >
              <h2
                id={`kolom-${s}`}
                tabIndex={-1}
                className="sr-only items-center gap-2 leading-8 font-semibold @[54rem]:not-sr-only @[54rem]:flex @[54rem]:px-1.5"
              >
                <Ikon aria-hidden className="size-4.5" />
                {labelStatus[s]}
                <span className="ml-auto text-[0.9375rem] text-muted-foreground tabular-nums">{isi.length}</span>
              </h2>
              {isi.length === 0 ? (
                <p className="rounded-kartu border border-dashed border-input px-4 py-5 text-[0.9375rem] text-muted-foreground">
                  {lanjut[s].kosong}
                </p>
              ) : (
                <ul className="grid items-start gap-3 @[38rem]:grid-cols-2 @[54rem]:grid-cols-1">
                  {isi.map((p) => (
                    <li key={p.id} id={`nota-${p.id}`} tabIndex={-1} className="min-w-0 scroll-mt-24 rounded-kartu">
                      <KartuPesanan
                        pesanan={p}
                        tahap={s}
                        baru={baru.includes(p.id)}
                        kini={kini}
                        sibuk={menyimpan && diubah === p.id}
                        galat={galat?.id === p.id ? galat.pesan : undefined}
                        onUbah={(status) => ubah(p, status)}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}

type KartuProps = {
  pesanan: Pesanan;
  tahap: Tahap;
  baru: boolean;
  kini: string;
  sibuk: boolean;
  galat?: string;
  onUbah: (status: StatusPesanan) => void;
};

function KartuPesanan({ pesanan: p, tahap, baru, kini, sibuk, galat, onUbah }: KartuProps) {
  const jarak = labelTanggal(p.tanggal_terima, kini);
  const terlewat = p.tanggal_terima < kini;
  const IkonCara = ikonCara[p.cara_terima];
  const waktu = waktuPendek(p.created_at, kini);
  const lewat = { whatsapp: "Lewat WhatsApp", telepon: "Lewat telepon", toko: labelAsal.toko, situs: "" }[p.asal];
  return (
    <Card className="gap-3 overflow-visible px-4 pt-3.5 pb-4 lg:pt-3.5 lg:pb-4" role="article" aria-labelledby={`judul-${p.id}`}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 grow">
          <h3 id={`judul-${p.id}`} className="flex flex-wrap items-center gap-x-2 leading-snug font-bold">
            Nota {nomorNota(p.id)}
            {baru && <Badge variant="cta">Baru</Badge>}
          </h3>
          <p className="text-sm text-muted-foreground">{lewat ? `${lewat}, ${waktu}` : `Masuk ${waktu}`}</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="-mr-1.5 data-[state=open]:bg-secondary"
              aria-label={`Ubah nota ${nomorNota(p.id)} ke status lain`}
            >
              <Ellipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {daftarStatus
              .filter((s) => s !== p.status && s !== "batal")
              .map((s) => {
                const { Ikon } = rupaStatus[s];
                return (
                  <DropdownMenuItem key={s} onSelect={() => onUbah(s)}>
                    <Ikon />
                    {labelStatus[s]}
                  </DropdownMenuItem>
                );
              })}
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => onUbah("batal")}>
              <rupaStatus.batal.Ikon />
              Batalkan pesanan
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <p className="flex flex-wrap gap-1.5">
        <Badge variant={terlewat ? "destructive" : jarak === "Hari ini" ? "accent" : "outline"}>
          <Calendar aria-hidden />
          {terlewat ? `Terlewat, ${jarak === "Kemarin" ? "kemarin" : jarak}` : jarak}
        </Badge>
        <Badge variant="outline">
          <IkonCara aria-hidden />
          {labelCara[p.cara_terima]}
        </Badge>
      </p>

      <dl className="space-y-0.5 border-b border-border pb-3 text-[0.9375rem]">
        {p.items.map((i) => (
          <Rincian key={i.slug} kiri={satuIsi(i)} kanan={rupiah(i.qty * i.harga_satuan)} />
        ))}
        <Rincian kiri="Total" kanan={rupiah(p.total)} tebal className="pt-1" />
      </dl>

      <div className="wrap-anywhere">
        <p className="leading-snug font-semibold">{p.nama_pelanggan}</p>
        {p.alamat && <p className="mt-0.5 text-sm whitespace-pre-line text-muted-foreground">{p.alamat}</p>}
        {p.catatan && (
          <p className="mt-1.5 flex gap-2 rounded-md bg-muted px-2.5 py-2 text-sm font-medium">
            <MessageSquareText aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <span>
              <span className="sr-only">Catatan: </span>
              {p.catatan}
            </span>
          </p>
        )}
      </div>

      {galat && (
        <p role="alert" className="flex gap-2 rounded-lg bg-destructive-soft px-3 py-2.5 text-sm font-semibold text-destructive">
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {galat}
        </p>
      )}

      <div className="flex gap-2">
        {p.no_hp && (
          <a
            href={tautanPembeli(p)}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "outline" })}
          >
            <MessageCircle aria-hidden />
            <span className="max-[22.5rem]:sr-only">Chat</span>
            <span className="sr-only"> {p.nama_pelanggan} lewat WhatsApp</span>
          </a>
        )}
        <Button className="min-w-0 grow" aria-busy={sibuk} onClick={() => onUbah(lanjut[tahap].status)}>
          {sibuk ? "Menyimpan" : lanjut[tahap].tombol}
        </Button>
      </div>
    </Card>
  );
}
