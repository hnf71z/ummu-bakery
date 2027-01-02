"use client";

import Image from "next/image";
import Link from "next/link";
import { useAdegan } from "@/components/dunia/keadaan";
import type { Produk } from "@/lib/jenis";
import { punyaModel } from "@/lib/model";

type Props = {
  produk: Pick<Produk, "slug" | "nama" | "foto_url" | "stok">[];
  /** Roti yang halamannya sedang dibuka. */
  aktif: string;
};

/** Rotinya baru saja dipilih dari deretan ini, bukan dari etalase. */
let baruDipilih = false;

/**
 * Dijalankan di roti yang halamannya baru terbuka. Kalau rotinya terlalu banyak untuk satu baris, yang ini digulir ke
 * tengah. Tiap halaman punya deretannya sendiri, jadi fokus keyboard dipindahkan ke sini supaya pembeli bisa lanjut memilih.
 */
const sambut = (el: HTMLAnchorElement | null) => {
  const baris = el?.closest("ul");
  if (!el || !baris) return;
  baris.scrollLeft = el.offsetLeft - (baris.clientWidth - el.offsetWidth) / 2;
  if (baruDipilih) el.focus({ preventScroll: true });
  baruDipilih = false;
};

/** Deretan semua roti di halaman produk, supaya pembeli bisa berganti roti tanpa kembali ke etalase. */
export function PilihRoti({ produk, aktif }: Props) {
  return (
    <nav aria-label="Pilih roti" className="plat mb-2 p-1.5 lebar:mb-3">
      {/* Kotaknya berhenti di dalam garis plat. Cincin fokus luarnya 2px, jadi cincin kuningnya digambar di dalam ubin
          supaya tidak terpotong. */}
      <ul className="relative grid auto-cols-[minmax(4rem,1fr)] grid-flow-col gap-1 overflow-x-auto p-0.5">
        {produk.map(({ slug, nama, foto_url, stok }) => (
          <li key={slug}>
            <Link
              ref={slug === aktif ? sambut : undefined}
              href={`/produk/${slug}`}
              prefetch
              aria-current={slug === aktif ? "page" : undefined}
              // Kamera langsung terbang, tidak menunggu halamannya datang.
              onNavigate={() => {
                baruDipilih = slug !== aktif;
                useAdegan.setState({ stasiun: punyaModel(slug) ? slug : "etalase", sorot: null });
              }}
              className="relative flex h-full min-h-11 flex-col items-center gap-1 rounded-lg px-0.5 py-1 text-center hover:bg-enamel-200 focus-visible:-outline-offset-3 active:translate-y-px aria-[current]:bg-pandan-300"
            >
              <span className="flex h-9 w-full items-center justify-center">
                {foto_url && (
                  <Image
                    src={foto_url}
                    alt=""
                    width={56}
                    height={36}
                    className={`h-9 w-14 object-contain ${stok > 0 ? "" : "opacity-50"}`}
                  />
                )}
              </span>
              <span className="flex min-h-[2lh] items-center text-[0.8125rem] leading-[1.1] font-semibold text-balance text-pandan-900 pendek:sr-only">
                {nama}
              </span>
              {stok < 1 && (
                <span className="absolute top-0.5 right-0.5 rounded-sm bg-nota-100 px-1 text-xs leading-snug font-bold text-nota-700">
                  Habis
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
