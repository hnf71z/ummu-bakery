"use client";

import { Check, TriangleAlert } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { simpanPerubahanProduk } from "@/app/admin/aksi";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { HARGA_MAKS, STOK_MAKS } from "@/lib/batas";
import type { Produk } from "@/lib/jenis";
import { FotoRoti } from "./foto-roti";
import { IsianRupiah, Penambah } from "./isian";
import { kabarStatus } from "./pemberitahuan";

type Barang = Produk & { dipesan: number };

const kolom = "@[62rem]:grid @[62rem]:grid-cols-[minmax(0,1fr)_8.625rem_9.25rem_12rem_6.5rem_7rem] @[62rem]:items-center @[62rem]:gap-4";

export function DaftarProduk({ produk }: { produk: Barang[] }) {
  return (
    <Card className="gap-0 py-0 lg:gap-0 lg:py-0 @max-[62rem]:contents">
      <div aria-hidden className={`hidden h-10.5 bg-muted px-6 text-sm font-semibold text-muted-foreground ${kolom}`}>
        <span>Produk</span>
        <span>Harga</span>
        <span>Stok</span>
        <span>Kebutuhan</span>
        <span>Di toko</span>
      </div>
      <ul className="grid gap-4 @[40rem]:grid-cols-2 @[62rem]:block @[62rem]:divide-y @[62rem]:divide-border">
        {produk.map((p) => (
          <li key={p.slug}>
            <BarisProduk produk={p} />
          </li>
        ))}
      </ul>
    </Card>
  );
}

function BarisProduk({ produk: p }: { produk: Barang }) {
  const id = useId();
  /** Hanya yang diubah. Selebihnya mengikuti data terbaru, juga saat halaman diperbarui di tengah pengisian. */
  const [ubahan, setUbahan] = useState<Partial<Pick<Produk, "harga" | "stok" | "aktif">>>({});
  /** Stok yang dilihat admin saat mulai mengubahnya. */
  const [stokLama, setStokLama] = useState(p.stok);
  const [bentrok, setBentrok] = useState(false);
  const [galat, setGalat] = useState<string>();
  const [menyimpan, mulai] = useTransition();

  const kini = { harga: p.harga, stok: p.stok, aktif: p.aktif, ...ubahan };
  const berubah = kini.harga !== p.harga || kini.stok !== p.stok || kini.aktif !== p.aktif;
  const kurang = p.dipesan - p.stok;

  function ubah(isi: typeof ubahan) {
    if (isi.stok !== undefined && ubahan.stok === undefined) setStokLama(p.stok);
    setUbahan((u) => ({ ...u, ...isi }));
    setGalat(undefined);
  }

  function simpan() {
    if (menyimpan) return;
    mulai(async () => {
      const pesan = await simpanPerubahanProduk({
        slug: p.slug,
        ...kini,
        stokLama: ubahan.stok === undefined || bentrok ? p.stok : stokLama,
      }).catch(() => "Belum tersimpan karena sinyal putus. Coba lagi.");
      if (pesan) {
        setGalat(pesan);
        // Setelah bentrok, simpan berikutnya dibandingkan dengan stok terbaru yang baru saja dibaca admin.
        setBentrok(true);
        return;
      }
      setUbahan({});
      setBentrok(false);
      kabarStatus(`${p.nama} tersimpan`);
    });
  }

  return (
    <section
      aria-labelledby={`${id}-nama`}
      className={`flex h-full flex-col gap-4 rounded-kartu border border-border bg-card p-4.5 shadow-kartu @[62rem]:rounded-none @[62rem]:border-0 @[62rem]:px-6 @[62rem]:py-5.5 @[62rem]:shadow-none ${kolom}`}
    >
      <div className="flex items-center gap-3.5 @[62rem]:gap-4">
        <FotoRoti produk={p} sizes="92px" className="h-16.5 w-19 @[62rem]:h-20 @[62rem]:w-23" />
        <div className="min-w-0 grow wrap-anywhere">
          <h2 id={`${id}-nama`} className="text-lg leading-snug font-semibold">
            {p.nama}
          </h2>
          <p className="text-[0.9375rem] text-muted-foreground">{p.kategori}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 @[62rem]:contents">
        <div className="flex min-w-32 flex-1 flex-col gap-1.5 @[62rem]:min-w-0">
          <Label htmlFor={`${id}-harga`} className="@[62rem]:sr-only">
            Harga
          </Label>
          <IsianRupiah id={`${id}-harga`} nilai={kini.harga} maks={HARGA_MAKS} onUbah={(harga) => ubah({ harga })} />
        </div>
        <div className="flex flex-col gap-1.5">
          <span aria-hidden className="text-[0.9375rem] leading-snug font-semibold @[62rem]:hidden">
            Stok
          </span>
          <Penambah label={`Stok ${p.nama}`} nilai={kini.stok} maks={STOK_MAKS} onUbah={(stok) => ubah({ stok })} />
        </div>
      </div>

      <div className="space-y-1.5">
        {p.stok === 0 && p.dipesan === 0 ? (
          <Badge variant="destructive">
            <TriangleAlert aria-hidden />
            Habis
          </Badge>
        ) : kurang > 0 ? (
          <Badge variant="destructive">
            <TriangleAlert aria-hidden />
            Stok {p.stok}, kurang {kurang}
          </Badge>
        ) : (
          <Badge variant="accent">
            <Check aria-hidden />
            Stok cukup
          </Badge>
        )}
        <p className="text-sm text-muted-foreground">
          {p.dipesan ? `${p.dipesan} dipesan, belum dibayar` : "Tidak ada yang menunggu dibayar"}
        </p>
      </div>

      <Label className="gap-2.5 font-medium">
        <Switch checked={kini.aktif} onCheckedChange={(aktif) => ubah({ aktif })} aria-label={`Jual ${p.nama} di toko`} />
        <span aria-hidden>{kini.aktif ? "Dijual" : "Tidak dijual"}</span>
      </Label>

      <Button size="isian" className="mt-auto @[62rem]:mt-0" disabled={!berubah} aria-busy={menyimpan} onClick={simpan}>
        {menyimpan ? "Menyimpan" : berubah ? "Simpan" : "Tersimpan"}
        <span className="sr-only"> {p.nama}</span>
      </Button>

      {galat && (
        <p
          role="alert"
          className="col-span-full flex gap-2 rounded-lg bg-destructive-soft px-3 py-2.5 text-sm font-semibold text-destructive"
        >
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {galat}
        </p>
      )}
    </section>
  );
}
