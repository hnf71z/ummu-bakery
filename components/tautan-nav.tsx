"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { jumlahItem } from "@/lib/keranjang";
import { useAdegan } from "./dunia/keadaan";
import { useIsiTiba, useJumlahTiba } from "./dunia/perjalanan";
import type { Stasiun } from "./dunia/tata";

type Tujuan = "/menu" | "/cara-pesan" | "/checkout";
type Props = { href: Tujuan; label: string; keranjang?: boolean };

const stasiun: Record<Tujuan, Stasiun> = { "/menu": "etalase", "/cara-pesan": "meja", "/checkout": "meja" };

/** Kamera langsung berangkat, tidak menunggu halamannya datang. */
const berangkat = (href: Tujuan) => () => useAdegan.setState({ stasiun: stasiun[href], sorot: null });

const gaya =
  "flex min-h-11 items-center gap-1.5 rounded-lg px-1.5 hover:bg-enamel-200 aria-[current]:bg-pandan-300/60 min-[24rem]:gap-2 min-[24rem]:px-2.5 sm:px-3";

/** Angkanya baru bertambah saat keranjang yang terbang sampai di sini. */
function Jumlah() {
  const jumlah = jumlahItem(useIsiTiba());
  const tiba = useJumlahTiba();
  return (
    <span
      key={tiba}
      data-angka-keranjang
      className={`grid h-6 min-w-6 place-items-center rounded-md bg-pandan-800 px-1.5 text-sm font-bold text-enamel tabular-nums ${tiba > 0 ? "animate-[loncat_620ms_var(--ease-oven),kilat_620ms_step-end]" : ""}`}
    >
      {jumlah}
    </span>
  );
}

function Aktif({ href, label, keranjang }: Props) {
  const sini = usePathname() === href;
  return (
    <Link href={href} aria-current={sini ? "page" : undefined} className={gaya} onNavigate={berangkat(href)}>
      {label}
      {keranjang && <Jumlah />}
    </Link>
  );
}

/** Alamat halaman nota baru diketahui saat diminta, jadi penanda halaman aktif menyusul sesudahnya. */
export function TautanNav(props: Props) {
  return (
    <Suspense
      fallback={
        <Link href={props.href} className={gaya} onNavigate={berangkat(props.href)}>
          {props.label}
          {props.keranjang && <Jumlah />}
        </Link>
      }
    >
      <Aktif {...props} />
    </Suspense>
  );
}
