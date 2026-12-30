"use client";

import { ChevronRight, History, MessageCircle, Search, SearchX, TriangleAlert, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { gantiStatus } from "@/app/admin/aksi";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { RadioSegments } from "@/components/ui/radio-group";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { nomorNota, rupiah, tampilHp } from "@/lib/format";
import { isiTeks, satuIsi } from "@/lib/isi-nota";
import { labelAsal, labelCara, type Pesanan, type StatusPesanan } from "@/lib/jenis";
import { tanggalPendek, waktuLengkap } from "@/lib/tanggal";
import { tautanPembeli } from "@/lib/whatsapp";
import { Kosong } from "./kosong";
import { DenganIkon, ikonAsal, ikonCara, LabelStatus, Rincian } from "./label";
import { kabarStatus } from "./pemberitahuan";
import { PilihRentang } from "./pilih-tanggal";

type Saringan = "semua" | "selesai" | "batal";

/** Nomor HP bisa dicari dengan awalan 0 maupun 62, dan spasi atau tanda hubungnya diabaikan. */
function cocok(p: Pesanan, cari: string) {
  const teks = cari.trim().toLowerCase();
  if (!teks) return true;
  if (p.nama_pelanggan.toLowerCase().includes(teks) || nomorNota(p.id).toLowerCase().includes(teks)) return true;
  const angka = teks.replace(/[\s+-]/g, "").replace(/^0/, "62");
  return /^\d{3,}$/.test(angka) && p.no_hp.includes(angka);
}

type Props = { pesanan: Pesanan[]; dari: string; sampai: string; kini: string; penuh: boolean };

export function DaftarRiwayat({ pesanan, dari, sampai, kini, penuh }: Props) {
  const router = useRouter();
  const [cari, setCari] = useState("");
  const [status, setStatus] = useState<Saringan>("semua");
  const [memuat, mulai] = useTransition();
  const [buka, setBuka] = useState(false);
  const [dibuka, setDibuka] = useState<Pesanan>();

  const tampil = pesanan.filter((p) => (status === "semua" || p.status === status) && cocok(p, cari));
  const selesai = tampil.filter((p) => p.status === "selesai");
  const ringkas = `${tampil.length.toLocaleString("id-ID")} nota, ${selesai.length.toLocaleString("id-ID")} selesai`;
  const total = rupiah(selesai.reduce((t, p) => t + p.total, 0));
  /** Tombol yang membuka rincian, supaya fokus kembali ke sana setelah rinciannya ditutup. */
  const pembuka = useRef<HTMLElement>(null);
  const daftar = useRef<HTMLDivElement>(null);
  const lihat = (p: Pesanan, tombol: HTMLElement) => {
    pembuka.current = tombol;
    setDibuka(p);
    setBuka(true);
  };

  return (
    <>
      <div className="flex flex-col gap-3 @[54rem]:flex-row @[54rem]:items-center">
        <search className="relative grow">
          <Search aria-hidden className="absolute top-1/2 left-3 size-4.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Cari nama, nomor HP, atau nomor nota"
            placeholder="Cari nama, nomor HP, atau nota"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            className="pl-10 font-normal lg:h-10"
          />
        </search>
        <PilihRentang
          kini={kini}
          dari={dari}
          sampai={sampai}
          className="@max-[54rem]:justify-start @max-[54rem]:[&>svg:last-child]:ml-auto"
          onPilih={(a, b) => mulai(() => router.push(`/admin/riwayat?dari=${a}&sampai=${b}`, { scroll: false }))}
        />
        <RadioSegments
          aria-label="Status"
          className="max-sm:flex max-sm:w-full lg:h-10"
          value={status}
          onValueChange={(s) => setStatus(s as Saringan)}
          pilihan={[
            { nilai: "semua", label: "Semua" },
            { nilai: "selesai", label: "Selesai" },
            { nilai: "batal", label: "Dibatalkan" },
          ]}
        />
      </div>
      {penuh && (
        <p className="text-sm text-muted-foreground">
          Hanya {pesanan.length.toLocaleString("id-ID")} nota terbaru yang ditampilkan. Pilih rentang tanggal yang lebih
          pendek untuk melihat sisanya.
        </p>
      )}

      <div ref={daftar} tabIndex={-1} aria-busy={memuat} className="flex grow flex-col gap-3 transition-opacity aria-busy:opacity-60">
        {pesanan.length === 0 ? (
          <Kosong Ikon={History} judul="Belum ada riwayat di rentang ini">
            Nota muncul di sini setelah ditandai selesai atau dibatalkan. Pilih rentang tanggal lain untuk melihat yang
            lebih lama.
          </Kosong>
        ) : tampil.length === 0 ? (
          <Kosong
            Ikon={SearchX}
            judul="Tidak ada nota yang cocok"
            aksi={
              <Button
                variant="outline"
                onClick={() => {
                  setCari("");
                  setStatus("semua");
                }}
              >
                Hapus pencarian
              </Button>
            }
          >
            Periksa ejaan nama atau nomornya, atau pilih rentang tanggal yang lebih panjang.
          </Kosong>
        ) : (
          <>
            <p role="status" className="flex items-baseline justify-between gap-3 @[54rem]:sr-only">
              <span className="text-sm text-muted-foreground">{ringkas}</span>
              <span className="text-[0.9375rem] font-semibold tabular-nums">{total}</span>
            </p>

            <Card className="hidden gap-0 py-0 lg:gap-0 lg:py-0 @[54rem]:flex">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Pembeli</TableHead>
                    <TableHead>Isi</TableHead>
                    <TableHead>Diterima</TableHead>
                    <TableHead className="max-[78rem]:hidden">Dipesan lewat</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="pl-0">
                      <span className="sr-only">Rincian</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tampil.map((p) => (
                    <TableRow key={p.id} className="relative transition-colors hover:bg-muted/60">
                      <TableCell className="min-w-40 wrap-anywhere">
                        {/* Tombolnya melebar ke seluruh baris, jadi menekan di mana saja membuka rinciannya. */}
                        <button
                          type="button"
                          onClick={(e) => lihat(p, e.currentTarget)}
                          className="block cursor-pointer text-left text-base leading-snug font-semibold after:absolute after:inset-0"
                        >
                          {p.nama_pelanggan}
                        </button>
                        <span className="text-sm text-muted-foreground">Nota {nomorNota(p.id)}</span>
                      </TableCell>
                      <TableCell>{isiTeks(p.items)}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Diterima pesanan={p} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap max-[78rem]:hidden">
                        <DenganIkon Ikon={ikonAsal[p.asal]} className="font-normal">
                          {labelAsal[p.asal]}
                        </DenganIkon>
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">{rupiah(p.total)}</TableCell>
                      <TableCell>
                        <LabelStatus status={p.status} />
                      </TableCell>
                      <TableCell className="pl-0">
                        <ChevronRight aria-hidden className="ml-auto size-4.5 text-muted-foreground" />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <p className="flex h-13 items-center justify-between gap-4 border-t border-border px-6">
                <span className="text-sm text-muted-foreground">{ringkas}</span>
                <span className="text-[0.9375rem] font-semibold tabular-nums">Total yang selesai {total}</span>
              </p>
            </Card>

            <Card className="gap-0 py-1 lg:py-1 @[54rem]:hidden">
              <ul className="divide-y divide-border px-4.5">
                {tampil.map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={(e) => lihat(p, e.currentTarget)} className="grid w-full cursor-pointer gap-px py-3 text-left">
                      <span className="flex justify-between gap-3 leading-snug font-semibold">
                        <span className="min-w-0 wrap-anywhere">{p.nama_pelanggan}</span>
                        <span className="shrink-0 tabular-nums">{rupiah(p.total)}</span>
                      </span>
                      <span className="text-sm text-muted-foreground">{isiTeks(p.items)}</span>
                      <span className="mt-1 flex items-center justify-between gap-3">
                        <Diterima pesanan={p} />
                        <LabelStatus status={p.status} />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          </>
        )}
      </div>

      <Sheet open={buka} onOpenChange={setBuka}>
        <SheetContent
          aria-describedby={undefined}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            // Nota yang dikembalikan ke papan hilang dari daftar, jadi fokusnya pindah ke daftarnya.
            (pembuka.current?.isConnected ? pembuka.current : daftar.current)?.focus();
          }}
        >
          <SheetHeader>
            <SheetTitle>Rincian pesanan</SheetTitle>
          </SheetHeader>
          {dibuka && <RincianPesanan key={dibuka.id} pesanan={dibuka} onKembali={() => setBuka(false)} />}
        </SheetContent>
      </Sheet>
    </>
  );
}

function Diterima({ pesanan: p }: { pesanan: Pesanan }) {
  if (p.status === "batal") {
    return (
      <DenganIkon Ikon={X} className="text-muted-foreground">
        Tidak jadi
      </DenganIkon>
    );
  }
  return (
    <DenganIkon Ikon={ikonCara[p.cara_terima]}>
      {labelCara[p.cara_terima]} {tanggalPendek(p.tanggal_terima)}
    </DenganIkon>
  );
}

function RincianPesanan({ pesanan: p, onKembali }: { pesanan: Pesanan; onKembali: () => void }) {
  const [menyimpan, mulai] = useTransition();
  const [galat, setGalat] = useState<string>();
  /** Yang selesai kembali ke Sedang disiapkan. Yang batal kembali ke tahap sebelum dibatalkan. */
  const tujuan: StatusPesanan = p.status === "selesai" ? "disiapkan" : p.dibayar_at ? "dibayar" : "pending";

  function kembalikan() {
    if (menyimpan) return;
    setGalat(undefined);
    mulai(async () => {
      const pesan = await gantiStatus(p.id, tujuan).catch(() => "Belum tersimpan karena sinyal putus. Coba lagi.");
      if (pesan) return setGalat(pesan);
      kabarStatus(`Nota ${nomorNota(p.id)} kembali ke papan Pesanan`);
      onKembali();
    });
  }

  return (
    <>
      <article className="nota-dasbor space-y-3.5 px-6 pt-5 pb-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-judul text-[1.5625rem] leading-tight">Nota {nomorNota(p.id)}</h3>
            <p className="text-sm">Dipesan {p.asal === "toko" ? "langsung di toko" : `lewat ${p.asal === "whatsapp" ? "WhatsApp" : p.asal}`}</p>
          </div>
          <LabelStatus status={p.status} />
        </div>
        <dl className="putus-putus space-y-1 pt-3.5">
          {p.items.map((i) => (
            <Rincian key={i.slug} kiri={satuIsi(i)} kanan={rupiah(i.qty * i.harga_satuan)} />
          ))}
          <Rincian kiri="Total" kanan={rupiah(p.total)} tebal />
        </dl>
        <dl className="putus-putus space-y-1 pt-3.5 text-[0.9375rem]">
          <Rincian kiri="Masuk" kanan={waktuLengkap(p.created_at)} />
          {p.dibayar_at && <Rincian kiri="Dibayar" kanan={waktuLengkap(p.dibayar_at)} />}
          {p.ditutup_at && <Rincian kiri={p.status === "batal" ? "Dibatalkan" : "Selesai"} kanan={waktuLengkap(p.ditutup_at)} />}
        </dl>
        <div className="putus-putus pt-3.5 text-[0.9375rem] wrap-anywhere">
          <p className="flex justify-between gap-4 text-base font-bold">
            <span>{p.nama_pelanggan}</span>
            <span className="shrink-0">
              {labelCara[p.cara_terima]} {tanggalPendek(p.tanggal_terima)}
            </span>
          </p>
          {p.alamat && <p className="whitespace-pre-line">{p.alamat}</p>}
          {p.no_hp && <p>{tampilHp(p.no_hp)}</p>}
          {p.catatan && <p className="mt-2">Catatan: {p.catatan}</p>}
        </div>
      </article>
      {galat && (
        <p role="alert" className="flex gap-2 rounded-lg bg-destructive-soft px-3 py-2.5 text-sm font-semibold text-destructive">
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {galat}
        </p>
      )}
      <div className="grid gap-2.5">
        {p.no_hp && (
          <a href={tautanPembeli(p)} target="_blank" rel="noopener noreferrer" className={buttonVariants({ size: "isian" })}>
            <MessageCircle aria-hidden />
            Chat lewat WhatsApp
          </a>
        )}
        <Button variant="outline" size="isian" aria-busy={menyimpan} onClick={kembalikan}>
          {menyimpan ? "Menyimpan" : "Kembalikan ke papan Pesanan"}
        </Button>
      </div>
    </>
  );
}
