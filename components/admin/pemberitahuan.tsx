"use client";

import { Bell, Check, MessageCircle } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { nomorNota, rupiah } from "@/lib/format";
import { labelCara, type Pesanan } from "@/lib/jenis";
import { labelTanggal } from "@/lib/tanggal";
import { tautanPembeli } from "@/lib/whatsapp";

function Kabar({
  ikon,
  warna,
  judul,
  keterangan,
  aksi,
  bawah,
}: {
  ikon: ReactNode;
  warna: string;
  judul: string;
  keterangan?: string;
  aksi?: ReactNode;
  bawah?: ReactNode;
}) {
  return (
    <div className="grid w-full gap-3.5 rounded-[0.625rem] border border-border bg-popover p-4 text-popover-foreground shadow-melayang">
      <div className="flex items-center gap-3">
        <span aria-hidden className={`grid size-10 shrink-0 place-items-center rounded-lg [&>svg]:size-5 ${warna}`}>
          {ikon}
        </span>
        <div className="min-w-0 grow wrap-anywhere">
          <p className="text-[0.9375rem] leading-snug font-semibold">{judul}</p>
          {keterangan && <p className="text-sm text-muted-foreground">{keterangan}</p>}
        </div>
        {aksi}
      </div>
      {bawah}
    </div>
  );
}

export type PesananBaru = Pick<Pesanan, "id" | "nama_pelanggan" | "total" | "cara_terima" | "tanggal_terima">;

export function kabarPesananBaru(p: PesananBaru, kini: string) {
  const tanggal = labelTanggal(p.tanggal_terima, kini);
  toast.custom(
    (id) => (
      <Kabar
        ikon={<Bell />}
        warna="bg-warning-soft text-warning-foreground"
        judul={`Pesanan baru dari ${p.nama_pelanggan}`}
        keterangan={`${rupiah(p.total)}, ${labelCara[p.cara_terima].toLowerCase()} ${/^(Hari|Besok)/.test(tanggal) ? tanggal.toLowerCase() : tanggal}`}
        aksi={
          <Link
            href={`/admin/pesanan?nota=${p.id}`}
            onClick={() => toast.dismiss(id)}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Lihat nota
          </Link>
        }
      />
    ),
    { id: p.id, duration: 20_000 },
  );
}

export function kabarTersimpan(p: Pick<Pesanan, "id" | "nama_pelanggan" | "no_hp" | "total">) {
  const judul = `Nota ${nomorNota(p.id)} tersimpan`;
  const centang = { ikon: <Check />, warna: "bg-accent text-accent-foreground", judul };
  if (!p.no_hp) {
    toast.custom(() => <Kabar {...centang} />, { duration: 6_000 });
    return;
  }
  toast.custom(
    (id) => (
      <Kabar
        {...centang}
        keterangan={`Kirim notanya supaya ${p.nama_pelanggan} bisa melihat status pesanan.`}
        bawah={
          <div className="flex gap-2">
            <a
              href={tautanPembeli(p)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => toast.dismiss(id)}
              className={buttonVariants({ size: "isian", className: "grow" })}
            >
              <MessageCircle />
              Kirim lewat WhatsApp
            </a>
            <Button variant="ghost" size="isian" onClick={() => toast.dismiss(id)}>
              Nanti
            </Button>
          </div>
        }
      />
    ),
    { duration: Infinity },
  );
}

/** Nota yang hilang dari papan masih bisa dikembalikan dari sini, supaya salah tekan tidak merepotkan. */
export function kabarStatus(judul: string, urungkan?: () => void) {
  toast.custom(
    (id) => (
      <Kabar
        ikon={<Check />}
        warna="bg-accent text-accent-foreground"
        judul={judul}
        aksi={
          urungkan && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                toast.dismiss(id);
                urungkan();
              }}
            >
              Urungkan
            </Button>
          )
        }
      />
    ),
    { duration: urungkan ? 10_000 : 5_000 },
  );
}
