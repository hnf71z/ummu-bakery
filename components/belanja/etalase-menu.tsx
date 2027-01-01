"use client";

import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { tempel, useAdegan } from "@/components/dunia/keadaan";
import { Ketikan } from "@/components/kasir/ketikan";
import { rupiah } from "@/lib/format";
import type { Produk } from "@/lib/jenis";
import { jumlahItem, useKeranjang } from "@/lib/keranjang";
import { punyaModel } from "@/lib/model";

type Props = {
  produk: Pick<Produk, "slug" | "nama" | "harga" | "foto_url" | "stok">[];
  /** Letak label roti dan balon kasir di foto etalase, dari letakTitik(). */
  letak: Record<string, CSSProperties>;
};

/**
 * Roti yang bisa dipilih. Tautannya menjadi label harga yang menempel di rak etalase, baik di adegan 3D maupun di
 * fotonya. Tanpa JavaScript, tautan yang sama tampil sebagai kartu berfoto.
 */
export function EtalaseMenu({ produk, letak }: Props) {
  /** Begitu sebuah roti ditekan, kamera berangkat dan semua label harga hilang. */
  const diEtalase = useAdegan((s) => s.sampai && s.stasiun === "etalase");
  const isi = useKeranjang((s) => s.isi);
  const banyak = jumlahItem(isi);
  const total = produk.reduce((t, p) => t + (isi[p.slug] ?? 0) * p.harga, 0);
  const lain = produk.filter((p) => !punyaModel(p.slug));

  const sorot = (slug: string | null) => () => useAdegan.setState({ sorot: slug && punyaModel(slug) ? slug : null });
  const penunjuk = (slug: string) => ({
    onPointerEnter: sorot(slug),
    onPointerLeave: sorot(null),
    onFocus: sorot(slug),
    onBlur: sorot(null),
    // Kamera langsung terbang, tidak menunggu halamannya datang.
    onNavigate: () => useAdegan.setState({ stasiun: punyaModel(slug) ? slug : "etalase", sorot: null }),
  });

  return (
    <section
      tabIndex={-1}
      aria-labelledby="judul-menu"
      className="flex grow flex-col gap-6 px-3 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] lebar:px-6 lebar:pb-5"
    >
      <div
        ref={tempel("kasir")}
        style={letak.kasir}
        className="titik-foto tertata:lebar:pointer-events-none tertata:lebar:fixed tertata:lebar:top-0 tertata:lebar:left-0 tertata:lebar:animate-[berganti_400ms]"
      >
        <div className="tertata:lebar:di-kiri-titik [--naik:62%]">
          <div className="pointer-events-auto balon ml-auto w-fit max-w-sm px-5 py-4 after:hidden animate-[masuk_420ms_300ms_var(--ease-oven)_backwards] lebar:mx-auto lebar:max-w-md pendek:py-3 tertata:lebar:mx-0 tertata:lebar:max-w-[min(23rem,38vw)] tertata:lebar:after:block">
            <h1 id="judul-menu" className="font-judul text-xl leading-tight text-pandan-800 sm:text-sedang pendek:text-xl">
              <Ketikan teks="Silakan pilih rotinya." mulai />
            </h1>
            <p className="mt-1 hidden sm:block pendek:hidden">Tekan roti atau harganya untuk memesan.</p>
          </div>
        </div>
      </div>

      <ul className="pointer-events-auto mx-auto grid w-full max-w-3xl grow content-center gap-4 min-[30rem]:grid-cols-2 tertata:contents">
        {produk
          .filter((p) => punyaModel(p.slug))
          .map((p) => (
            <li
              key={p.slug}
              ref={tempel(p.slug)}
              style={letak[p.slug]}
              className={`titik-foto transition-opacity duration-300 tertata:pointer-events-none tertata:fixed tertata:top-0 tertata:left-0 tertata:[translate:clamp(0.5rem,calc(var(--x)-50%),calc(100vw-100%-0.5rem))_calc(var(--y)-var(--naik))] tertata:[--naik:50%] pendek:tertata:[--naik:30%] tertata:animate-[berganti_400ms] ${diEtalase ? "" : "dunia:opacity-0"}`}
            >
              <KartuRoti produk={p} {...penunjuk(p.slug)} />
            </li>
          ))}
      </ul>

      <div className="mt-auto flex flex-col items-center gap-3 tertata:lebar:items-end">
        {/* Roti yang belum punya model 3D. Barisnya di depan meja kasir, supaya tidak menutupi etalase. */}
        {lain.length > 0 && (
          <ul
            aria-label="Roti lain"
            className="pointer-events-auto flex max-w-full gap-3 overflow-x-auto p-1 tertata:lebar:max-w-[29vw]"
          >
            {lain.map((p) => (
              <li key={p.slug} className="shrink-0">
                <Link
                  href={`/produk/${p.slug}`}
                  prefetch
                  className="plat flex min-h-14 items-center gap-3 px-4 py-1.5 hover:bg-enamel-200"
                >
                  {p.foto_url && <Image src={p.foto_url} alt="" width={56} height={44} className="h-11 w-14 object-contain" />}
                  <span className="font-judul text-xl leading-none text-pandan-800">{p.nama}</span>
                  <Harga produk={p} />
                </Link>
              </li>
            ))}
          </ul>
        )}
        <div className="flex w-full flex-col items-center gap-3 lebar:flex-row-reverse">
          {banyak > 0 && (
            <Link
              href="/checkout"
              className="pointer-events-auto tombol tombol-utama w-full max-w-md tabular-nums lebar:w-auto"
            >
              Ke kasir, bayar {rupiah(total)}
            </Link>
          )}
          {/* Hanya di layar yang bilah atasnya tidak muat memuat tautan ini. Batasnya sama dengan di Kepala. */}
          <Link
            href="/cara-pesan"
            className="pointer-events-auto plat flex min-h-12 items-center px-5 font-semibold hover:bg-enamel-200 md:hidden min-[32rem]:lebar:hidden"
          >
            Cara pesan dan alamat toko
          </Link>
        </div>
      </div>
    </section>
  );
}

type KartuProps = { produk: Props["produk"][number] } & Omit<React.ComponentProps<typeof Link>, "href">;

function KartuRoti({ produk: p, ...sisanya }: KartuProps) {
  return (
    <Link
      href={`/produk/${p.slug}`}
      prefetch
      className="pointer-events-auto plat group flex flex-col items-center gap-x-4 gap-y-1 px-5 pt-3 pb-4 transition-transform hover:bg-enamel-200 active:translate-y-px tertata:w-max tertata:gap-y-0.5 tertata:px-3 tertata:pt-2 tertata:pb-1.5 pendek:tertata:gap-y-0 pendek:tertata:text-sm pendek:tertata:leading-tight luas:tertata:flex-row luas:tertata:px-4 luas:tertata:py-2.5"
      {...sisanya}
    >
      {p.foto_url && (
        <Image
          src={p.foto_url}
          alt=""
          width={420}
          height={300}
          sizes="18rem"
          className="hidden aspect-[7/5] w-full max-w-72 object-contain noscript:block"
        />
      )}
      <span className="font-judul text-xl leading-none text-pandan-800 tertata:text-base tertata:leading-none pendek:tertata:text-sm pendek:tertata:leading-none luas:tertata:text-xl luas:tertata:leading-none">
        {p.nama}
      </span>
      <Harga produk={p} />
    </Link>
  );
}

function Harga({ produk: { harga, stok } }: KartuProps) {
  return <span className="font-bold whitespace-nowrap text-nota-700 tabular-nums">{stok > 0 ? rupiah(harga) : "Habis"}</span>;
}
