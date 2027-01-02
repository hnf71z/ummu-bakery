"use client";

import Link from "next/link";
import { unstable_isUnrecognizedActionError, unstable_rethrow } from "next/navigation";
import { useActionState, useEffect, useRef, useState, type ComponentProps } from "react";
import { kirimPesanan, type HasilCheckout } from "@/app/(toko)/checkout/aksi";
import { QTY_MAKS } from "@/lib/batas";
import { rupiah } from "@/lib/format";
import type { CaraTerima, Produk } from "@/lib/jenis";
import { useKeranjang } from "@/lib/keranjang";
import { toko } from "@/lib/toko";
import { Jumlah } from "./jumlah";
import { useKeranjangSiap } from "./muat-keranjang";

type Barang = Pick<Produk, "slug" | "nama" | "harga" | "stok">;
type Baris = Barang & { qty: number };

export function Checkout({ produk }: { produk: Barang[] }) {
  const siap = useKeranjangSiap();
  const isi = useKeranjang((s) => s.isi);
  const baris = produk.filter((p) => isi[p.slug] > 0).map((p) => ({ ...p, qty: isi[p.slug] }));

  if (!siap) {
    return (
      <div className="plat px-6 py-6">
        <h1 id="judul-checkout" className="font-judul text-sedang text-pandan-800">
          Nota pesanan
        </h1>
        <p role="status" className="mt-2">
          Membuka keranjang.
        </p>
      </div>
    );
  }
  if (baris.length === 0) {
    return (
      <div className="plat space-y-4 px-6 py-6">
        <h1 id="judul-checkout" className="font-judul text-sedang text-pandan-800">
          Nampannya masih kosong
        </h1>
        <p>Ambil roti dari etalase dulu. Setelah itu notanya bisa diisi di sini.</p>
        <Link href="/menu" className="tombol tombol-utama w-full">
          Pilih roti di etalase
        </Link>
      </div>
    );
  }
  return <Formulir baris={baris} />;
}

/** `ke` menghitung berapa kali formulirnya dikirim dan ditolak. */
type Hasil = (NonNullable<HasilCheckout> & { ke: number }) | null;

/**
 * Kalau sinyal putus saat mengirim, pesannya muncul di formulir. Tanpa ini, halaman galat menggantikan formulir
 * dan semua isian pembeli hilang.
 */
async function kirimDenganJaga(lama: Hasil, form: FormData): Promise<Hasil> {
  const ke = (lama?.ke ?? 0) + 1;
  try {
    const hasil = await kirimPesanan(lama, form);
    return hasil && { ...hasil, ke };
  } catch (galat) {
    // Perpindahan ke halaman nota juga sampai di sini sebagai galat. Itu diteruskan ke Next.js.
    unstable_rethrow(galat);
    console.error(galat);
    return {
      ke,
      isian: Object.fromEntries(form) as NonNullable<HasilCheckout>["isian"],
      galat: {},
      umum: unstable_isUnrecognizedActionError(galat)
        ? "Situs toko baru saja diperbarui. Muat ulang halaman ini, lalu isi dan kirim lagi."
        : "Belum ada jawaban dari toko, mungkin sinyalnya terputus. Isianmu masih ada. Coba kirim lagi.",
    };
  }
}

function Formulir({ baris }: { baris: Baris[] }) {
  const [hasil, kirim, menunggu] = useActionState(kirimDenganJaga, null);
  const form = useRef<HTMLFormElement>(null);
  const data = useRef<HTMLDivElement>(null);
  const [cara, setCara] = useState<CaraTerima>("kirim");
  const diambil = cara === "ambil";
  const total = baris.reduce((t, b) => t + b.qty * b.harga, 0);
  const kurang = baris.some((b) => b.qty > b.stok);

  useEffect(() => {
    if (!hasil) return;
    useKeranjang.setState({ dikirim: false });
    form.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-umum]')?.focus();
  }, [hasil]);

  /** Yang difokus kartunya, bukan kolom nama, supaya papan ketik HP tidak langsung menutupi pilihan cara terima. */
  const keData = () => {
    data.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    data.current?.focus({ preventScroll: true });
  };

  return (
    <form
      ref={form}
      action={kirim}
      onSubmit={() => useKeranjang.setState({ dikirim: true })}
      noValidate
      className="grid items-start gap-4 min-[80rem]:grid-cols-[17.5rem_1fr]"
    >
      <input type="hidden" name="items" value={JSON.stringify(baris.map(({ slug, qty }) => ({ slug, qty })))} />
      <Nota baris={baris} total={total} dikirim={!diambil} onLanjut={keData} />

      <div
        ref={data}
        role="group"
        aria-labelledby="judul-data"
        tabIndex={-1}
        className="plat space-y-4 px-5 py-5 sm:px-6"
      >
        <h2 id="judul-data" className="font-judul text-2xl leading-tight text-pandan-800">Data pesanan</h2>
        {hasil?.umum && (
          <div role="alert" tabIndex={-1} data-umum className="space-y-3 rounded-tombol bg-nota-100 px-4 py-3 text-nota-700">
            <p className="font-semibold">{hasil.umum}</p>
            {hasil.wa && (
              <a href={hasil.wa} target="_blank" rel="noopener noreferrer" className="tombol tombol-kedua w-full">
                Kirim pesanan lewat WhatsApp
              </a>
            )}
          </div>
        )}
        {/* Browser mengembalikan pilihan ke awal setelah formulir dikirim. Dengan key baru, awalnya adalah pilihan terakhir. */}
        <PilihCara key={`cara-${hasil?.ke}`} nilai={cara} onPilih={setCara} />
        <Kolom
          nama="nama"
          label={diambil ? "Nama pengambil" : "Nama penerima"}
          galat={hasil?.galat.nama}
          defaultValue={hasil?.isian.nama}
          autoComplete="name"
          maxLength={80}
          required
        />
        <Kolom
          nama="no_hp"
          label="Nomor WhatsApp"
          petunjuk="Contoh: 0812 3456 7890"
          galat={hasil?.galat.no_hp}
          defaultValue={hasil?.isian.no_hp}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          maxLength={24}
          required
        />
        {diambil ? (
          <div className="rounded-tombol bg-enamel-200 px-4 py-3">
            <p className="font-semibold">Diambil di toko</p>
            <p>
              {toko.alamat}. Buka {toko.jamBuka}.
            </p>
          </div>
        ) : (
          <Kolom
            nama="alamat"
            label="Alamat pengiriman"
            petunjuk="Jalan, nomor rumah, dan kecamatan"
            galat={hasil?.galat.alamat}
            defaultValue={hasil?.isian.alamat}
            autoComplete="street-address"
            baris={2}
            maxLength={400}
            required
          />
        )}
        <Kolom
          nama="catatan"
          label="Catatan (boleh kosong)"
          galat={hasil?.galat.catatan}
          defaultValue={hasil?.isian.catatan}
          autoComplete="off"
          maxLength={300}
        />
        <button type="submit" className="tombol tombol-utama w-full tabular-nums" disabled={menunggu || kurang}>
          {menunggu ? "Menyimpan pesanan" : `Pesan sekarang, ${rupiah(total)}`}
        </button>
        <p className="text-sm">
          Belum ada yang dibayar di halaman ini. Pembayaran lewat transfer, dibicarakan di WhatsApp setelah nota jadi.
        </p>
      </div>
    </form>
  );
}

type NotaProps = { baris: Baris[]; total: number; dikirim: boolean; onLanjut: () => void };

function Nota({ baris, total, dikirim, onLanjut }: NotaProps) {
  const ubah = useKeranjang((s) => s.ubah);
  return (
    <div className="nota space-y-3 px-5 pt-7 pb-8">
      <h1 id="judul-checkout" className="font-judul text-sedang text-pandan-900">
        Nota pesanan
      </h1>
      {/* scroll-mb: tombol yang difokus lewat keyboard tidak bersembunyi di balik baris total. */}
      <ul className="border-t-2 border-dashed border-pandan-900/40 [&_:is(button,input)]:scroll-mb-36">
        {baris.map(({ slug, nama, harga, stok, qty }) => (
          <li key={slug} className="space-y-1.5 border-b-2 border-dashed border-pandan-900/40 py-3 last:border-b-0 last:pb-0">
            <p className="flex justify-between gap-3 font-bold">
              <span>{nama}</span>
              <span className="tabular-nums">{rupiah(harga * qty)}</span>
            </p>
            <div className="flex items-center justify-between gap-2">
              <Jumlah
                label={`Jumlah ${nama.toLowerCase()}`}
                nilai={qty}
                maks={Math.max(1, Math.min(QTY_MAKS, stok))}
                onUbah={(n) => ubah(slug, n)}
              />
              <button
                type="button"
                className="min-h-11 rounded-lg px-2 font-semibold text-nota-700 underline decoration-2 underline-offset-4 hover:bg-nota-100"
                onClick={() => ubah(slug, 0)}
              >
                Hapus<span className="sr-only"> {nama.toLowerCase()}</span>
              </button>
            </div>
            {qty > stok && (
              <p role="alert" className="font-semibold text-nota-700">
                {stok > 0 ? `Tinggal ${stok}. Kurangi jumlahnya.` : "Sudah habis. Hapus dari nota."}
              </p>
            )}
          </li>
        ))}
      </ul>
      {/* Menempel di tepi bawah layar selama notanya belum habis digulir, supaya pembeli tahu masih ada data yang harus
          diisi. Mulai 80rem isiannya sudah terlihat di samping nota, jadi tombolnya tidak diperlukan. */}
      <div className="sticky bottom-0 -mx-5 bg-nota px-5 min-[80rem]:static">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t-2 border-dashed border-pandan-900/40 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] min-[80rem]:pb-0">
          <p className="min-[80rem]:flex min-[80rem]:grow min-[80rem]:items-baseline min-[80rem]:justify-between">
            {/* Jumlahnya disebut, karena sebagian roti bisa tersembunyi di balik baris ini. */}
            <span className="block text-sm leading-tight font-semibold min-[80rem]:text-base">
              Total {baris.reduce((n, b) => n + b.qty, 0)} roti
            </span>
            <span className="font-judul text-2xl leading-tight tabular-nums">{rupiah(total)}</span>
          </p>
          <button type="button" className="tombol tombol-utama grow px-4 min-[80rem]:hidden" onClick={onLanjut}>
            {/* Di HP yang sempit kata terakhirnya hanya dibacakan, supaya totalnya tetap sebaris dengan tombol. */}
            <span>
              Isi data<span className="max-[24rem]:sr-only"> pesanan</span>
            </span>
            {/* Arahnya sama dengan arah gulirnya. */}
            <svg aria-hidden viewBox="0 0 16 16" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 3v10M3.500 8.500 8 13l4.500-4.500" />
            </svg>
          </button>
        </div>
      </div>
      {(toko.contoh || dikirim) && (
        <p className="text-sm">
          {toko.contoh && "Harga masih contoh. "}
          {dikirim && "Ongkos kirim belum termasuk."}
        </p>
      )}
    </div>
  );
}

function PilihCara({ nilai, onPilih }: { nilai: CaraTerima; onPilih: (cara: CaraTerima) => void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">Cara terima</legend>
      <div className="grid grid-cols-2 gap-1 rounded-tombol bg-enamel-200 p-1">
        {(
          [
            ["kirim", "Dikirim"],
            ["ambil", "Ambil di toko"],
          ] as const
        ).map(([cara, label]) => (
          <label
            key={cara}
            className="grid min-h-11 cursor-pointer place-items-center rounded-lg px-2 text-center leading-tight font-semibold transition-colors hover:bg-enamel has-checked:bg-pandan-800 has-checked:text-enamel has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-pandan-950"
          >
            <input
              type="radio"
              name="cara"
              value={cara}
              checked={nilai === cara}
              onChange={() => onPilih(cara)}
              className="sr-only"
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

type KolomProps = {
  nama: string;
  label: string;
  petunjuk?: string;
  galat?: string;
  /** Jumlah baris. Tanpa ini kolomnya satu baris. */
  baris?: number;
} & Omit<ComponentProps<"input">, "name" | "id">;

function Kolom({ nama, label, petunjuk, galat, baris, ...sisanya }: KolomProps) {
  const keterangan = [petunjuk && `${nama}-petunjuk`, galat && `${nama}-galat`].filter(Boolean).join(" ");
  const atribut = {
    id: nama,
    name: nama,
    className: "isian",
    "aria-invalid": galat ? true : undefined,
    "aria-describedby": keterangan || undefined,
    ...sisanya,
  };
  return (
    <div className="space-y-1">
      <label htmlFor={nama} className="block font-semibold">
        {label}
      </label>
      {petunjuk && (
        <p id={`${nama}-petunjuk`} className="text-sm text-pandan-700">
          {petunjuk}
        </p>
      )}
      {baris ? <textarea rows={baris} {...(atribut as ComponentProps<"textarea">)} /> : <input type="text" {...atribut} />}
      {galat && (
        <p id={`${nama}-galat`} className="font-semibold text-nota-700">
          {galat}
        </p>
      )}
    </div>
  );
}
