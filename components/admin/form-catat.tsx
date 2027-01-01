"use client";

import { cn } from "cn";
import { TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type ReactNode } from "react";
import { simpanCatatan, type HasilCatat, type KolomCatat } from "@/app/admin/aksi";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { RadioCard, RadioGroup, RadioSegments } from "@/components/ui/radio-group";
import { HARI_MAKS, QTY_MAKS } from "@/lib/batas";
import { rupiah } from "@/lib/format";
import { satuIsi } from "@/lib/isi-nota";
import { labelCara, type CaraTerima, type Produk } from "@/lib/jenis";
import { labelTanggal, tambahHari } from "@/lib/tanggal";
import type { IsianCatat } from "@/lib/validasi";
import { FotoRoti } from "./foto-roti";
import { ariaGalat, Kolom, Penambah } from "./isian";
import { Rincian } from "./label";
import { kabarTersimpan } from "./pemberitahuan";
import { PilihTanggal } from "./pilih-tanggal";

const pilihanBayar = [
  { nilai: "pending", judul: "Belum dibayar", keterangan: "Masuk kolom Menunggu pembayaran." },
  { nilai: "dibayar", judul: "Sudah dibayar", keterangan: "Stok langsung berkurang." },
  { nilai: "selesai", judul: "Dibayar dan sudah dibawa", keterangan: "Langsung masuk Riwayat, stok berkurang." },
] as const;

const pilihanAsal = [
  { nilai: "whatsapp", label: "WhatsApp", nota: "Lewat WhatsApp" },
  { nilai: "telepon", label: "Telepon", nota: "Lewat telepon" },
  { nilai: "toko", label: "Datang ke toko", nota: "Datang ke toko" },
] as const;

/** Urutan di layar, supaya fokus pindah ke galat yang paling atas. */
const urutan: KolomCatat[] = ["items", "nama", "no_hp", "tanggal", "alamat", "catatan"];

export function FormCatat({ produk, kini }: { produk: Produk[]; kini: string }) {
  const router = useRouter();
  const [menyimpan, mulai] = useTransition();
  const [jumlah, setJumlah] = useState<Record<string, number>>({});
  const [isian, setIsian] = useState<Omit<IsianCatat, "items">>({
    nama: "",
    no_hp: "",
    cara: "kirim",
    tanggal: kini,
    alamat: "",
    catatan: "",
    asal: "whatsapp",
    status: "pending",
  });
  const [hasil, setHasil] = useState<Extract<HasilCatat, { galat: object }>>();
  const form = useRef<HTMLFormElement>(null);

  const items = produk.filter((p) => jumlah[p.slug] > 0).map((p) => ({ ...p, qty: jumlah[p.slug] }));
  const total = items.reduce((t, i) => t + i.qty * i.harga, 0);
  const galat = hasil?.galat ?? {};
  const asal = pilihanAsal.find((a) => a.nilai === isian.asal)!;
  const bayar = pilihanBayar.find((b) => b.nilai === isian.status)!;
  const label = labelTanggal(isian.tanggal, kini);

  function isi<K extends keyof typeof isian>(kolom: K, nilai: (typeof isian)[K]) {
    setIsian((lama) => ({ ...lama, [kolom]: nilai }));
    if (galat[kolom]) setHasil((h) => h && { ...h, galat: { ...h.galat, [kolom]: undefined } });
  }

  function kirim() {
    if (menyimpan) return;
    mulai(async () => {
      const jawaban: HasilCatat = await simpanCatatan({
        ...isian,
        items: items.map(({ slug, qty }) => ({ slug, qty })),
      }).catch(() => ({ galat: {}, umum: "Pesanan belum tersimpan karena sinyal putus. Coba lagi." }));
      if ("pesanan" in jawaban) {
        kabarTersimpan(jawaban.pesanan);
        router.push(isian.status === "selesai" ? "/admin/riwayat" : "/admin/pesanan");
        return;
      }
      setHasil(jawaban);
      const pertama = urutan.find((k) => jawaban.galat[k]);
      if (pertama) requestAnimationFrame(() => document.getElementById(`catat-${pertama}`)?.focus());
    });
  }

  const tombol = (teks: string) => (menyimpan ? "Menyimpan" : teks);
  const galatUmum = hasil?.umum && (
    <p role="alert" className="flex gap-2 rounded-lg bg-destructive-soft px-3 py-2.5 text-sm font-semibold text-destructive">
      <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      {hasil.umum}
    </p>
  );

  return (
    <form
      ref={form}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        kirim();
      }}
      className="grid items-start gap-4 max-lg:pb-14 lg:gap-6 @[58rem]:grid-cols-[minmax(0,740fr)_minmax(0,364fr)]"
    >
      <div className="grid gap-4">
        <Kelompok judul="Roti">
          <div id="catat-items" tabIndex={-1} role="group" aria-label="Roti yang dipesan" {...ariaGalat("catat-items", galat.items)}>
            <ul className="divide-y divide-border">
              {produk.map((p) => {
                const qty = jumlah[p.slug] ?? 0;
                return (
                  <li key={p.slug} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-4 first:pt-0 last:pb-0 @[40rem]:gap-x-4">
                    <FotoRoti produk={p} sizes="72px" className="h-14 w-16 @[40rem]:h-15.75 @[40rem]:w-18" />
                    <div className="min-w-18 flex-1 wrap-anywhere">
                      <h3 className="leading-snug font-semibold">{p.nama}</h3>
                      <p className="text-sm text-muted-foreground">
                        <span className="block @[40rem]:inline">
                          {rupiah(p.harga)}
                          <span className="hidden @[40rem]:inline">, </span>
                        </span>
                        <span className="@[40rem]:lowercase">Stok {p.stok}</span>
                      </p>
                    </div>
                    <Penambah
                      label={`Jumlah ${p.nama}`}
                      nilai={qty}
                      maks={QTY_MAKS}
                      className="max-sm:w-35"
                      onUbah={(n) => {
                        setJumlah((j) => ({ ...j, [p.slug]: n }));
                        if (galat.items) setHasil((h) => h && { ...h, galat: { ...h.galat, items: undefined } });
                      }}
                    />
                    <p className="hidden w-25 text-right font-semibold tabular-nums @[40rem]:block">{rupiah(qty * p.harga)}</p>
                    {qty > p.stok && (
                      <p
                        role="status"
                        className={cn(
                          "w-full rounded-lg px-3 py-2 text-sm font-medium",
                          isian.status === "pending"
                            ? "bg-warning-soft text-warning-foreground"
                            : "bg-destructive-soft text-destructive",
                        )}
                      >
                        {isian.status === "pending"
                          ? `Stoknya tinggal ${p.stok}. Pesanan yang belum dibayar tetap bisa disimpan.`
                          : `Stoknya tinggal ${p.stok}. Tambah stoknya di menu Produk dulu.`}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
            {galat.items && (
              <p id="catat-items-galat" className="mt-3 text-sm font-semibold text-destructive">
                {galat.items}
              </p>
            )}
          </div>
        </Kelompok>

        <Kelompok judul="Pembeli">
          <Kolom id="catat-asal" label="Dipesan lewat">
            <RadioSegments
              id="catat-asal"
              aria-labelledby="catat-asal-label"
              className="max-sm:flex max-sm:w-full"
              value={isian.asal}
              onValueChange={(a) => isi("asal", a as IsianCatat["asal"])}
              pilihan={[...pilihanAsal]}
            />
          </Kolom>
          <div className="grid gap-4 @[40rem]:grid-cols-2">
            <Kolom id="catat-nama" label="Nama" galat={galat.nama}>
              <Input
                id="catat-nama"
                autoComplete="off"
                maxLength={80}
                value={isian.nama}
                onChange={(e) => isi("nama", e.target.value)}
                {...ariaGalat("catat-nama", galat.nama)}
              />
            </Kolom>
            <Kolom id="catat-no_hp" label="Nomor WhatsApp (boleh kosong)" galat={galat.no_hp}>
              <Input
                id="catat-no_hp"
                type="tel"
                autoComplete="off"
                value={isian.no_hp}
                onChange={(e) => isi("no_hp", e.target.value)}
                {...ariaGalat("catat-no_hp", galat.no_hp)}
              />
            </Kolom>
          </div>
        </Kelompok>

        <Kelompok judul="Penerimaan">
          <div className="grid gap-4 @[44rem]:grid-cols-[auto_minmax(0,1fr)]">
            <Kolom id="catat-cara" label="Cara terima">
              <RadioSegments
                id="catat-cara"
                aria-labelledby="catat-cara-label"
                className="max-sm:flex max-sm:w-full"
                value={isian.cara}
                onValueChange={(c) => isi("cara", c as CaraTerima)}
                pilihan={[
                  { nilai: "kirim", label: "Dikirim" },
                  { nilai: "ambil", label: "Ambil di toko" },
                ]}
              />
            </Kolom>
            <Kolom id="catat-tanggal" label="Tanggal" galat={galat.tanggal}>
              <div className="grid grid-cols-2 gap-2 @[40rem]:flex">
                {[kini, tambahHari(kini, 1)].map((t) => (
                  <Button
                    key={t}
                    size="isian"
                    variant={isian.tanggal === t ? "default" : "outline"}
                    aria-pressed={isian.tanggal === t}
                    onClick={() => isi("tanggal", t)}
                  >
                    {labelTanggal(t, kini)}
                  </Button>
                ))}
                <PilihTanggal
                  id="catat-tanggal"
                  rupa="isian"
                  className="col-span-2 @[40rem]:w-auto @[40rem]:flex-1"
                  kini={kini}
                  nilai={isian.tanggal}
                  min={kini}
                  maks={tambahHari(kini, HARI_MAKS)}
                  onPilih={(t) => isi("tanggal", t)}
                  aria-describedby={galat.tanggal ? "catat-tanggal-galat" : undefined}
                />
              </div>
            </Kolom>
          </div>
          {isian.cara === "kirim" && (
            <Kolom id="catat-alamat" label="Alamat pengiriman" galat={galat.alamat}>
              <Input
                id="catat-alamat"
                autoComplete="off"
                maxLength={400}
                value={isian.alamat}
                onChange={(e) => isi("alamat", e.target.value)}
                {...ariaGalat("catat-alamat", galat.alamat)}
              />
            </Kolom>
          )}
          <Kolom id="catat-catatan" label="Catatan (boleh kosong)" galat={galat.catatan}>
            <Input
              id="catat-catatan"
              autoComplete="off"
              maxLength={300}
              placeholder="Misalnya: dipisah dua kotak"
              value={isian.catatan}
              onChange={(e) => isi("catatan", e.target.value)}
              {...ariaGalat("catat-catatan", galat.catatan)}
            />
          </Kolom>
        </Kelompok>

        <Kelompok judul="Pembayaran">
          <RadioGroup
            aria-label="Pembayaran"
            className="@[40rem]:grid-cols-3"
            value={isian.status}
            onValueChange={(s) => isi("status", s as IsianCatat["status"])}
          >
            {pilihanBayar.map(({ nilai, judul, keterangan }) => (
              <RadioCard key={nilai} value={nilai} judul={judul} keterangan={keterangan} />
            ))}
          </RadioGroup>
        </Kelompok>
      </div>

      <div className="grid gap-3.5 max-lg:hidden @[58rem]:sticky @[58rem]:top-24">
        <section aria-label="Nota baru" className="nota-dasbor space-y-3.5 px-6 pt-5 pb-6">
          <div>
            <h2 className="font-judul text-[1.5625rem] leading-tight">Nota baru</h2>
            <p className="text-sm">
              {asal.nota}, {bayar.judul.toLowerCase()}
            </p>
          </div>
          {items.length === 0 ? (
            <p className="putus-putus pt-3.5">Belum ada roti yang dipilih.</p>
          ) : (
            <dl className="putus-putus space-y-1 pt-3.5">
              {items.map((i) => (
                <Rincian key={i.slug} kiri={satuIsi(i)} kanan={rupiah(i.qty * i.harga)} />
              ))}
              <Rincian kiri="Total" kanan={rupiah(total)} tebal />
            </dl>
          )}
          <div className="putus-putus pt-3.5 text-[0.9375rem] wrap-anywhere">
            <p className="flex justify-between gap-4 text-base font-bold">
              <span>{isian.nama.trim() || "Nama pembeli"}</span>
              <span className="shrink-0">
                {labelCara[isian.cara]} {/^(Hari|Besok)/.test(label) ? label.toLowerCase() : label}
              </span>
            </p>
            {isian.cara === "kirim" && isian.alamat && <p>{isian.alamat}</p>}
            {isian.no_hp && <p>{isian.no_hp}</p>}
            {isian.catatan && <p className="mt-1">Catatan: {isian.catatan}</p>}
          </div>
        </section>
        {galatUmum}
        <Button type="submit" size="lg" aria-busy={menyimpan}>
          {tombol(items.length ? `Simpan pesanan, ${rupiah(total)}` : "Simpan pesanan")}
        </Button>
        {isian.cara === "kirim" && <p className="text-sm text-muted-foreground">Ongkos kirim belum termasuk.</p>}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 grid gap-2.5 border-t border-border bg-card px-5 pt-3.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:hidden">
        {galatUmum}
        <p className="flex items-baseline justify-between gap-4">
          <span className="text-sm text-muted-foreground">Total{isian.cara === "kirim" && ", belum termasuk ongkir"}</span>
          <span className="text-lg font-bold tabular-nums">{rupiah(total)}</span>
        </p>
        <Button type="submit" size="lg" aria-busy={menyimpan}>
          {tombol("Simpan pesanan")}
        </Button>
      </div>
    </form>
  );
}

function Kelompok({ judul, children }: { judul: string; children: ReactNode }) {
  return (
    <Card role="group" aria-label={judul} className="gap-4 lg:gap-4 lg:pt-5">
      <CardHeader>
        <CardTitle>{judul}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  );
}
