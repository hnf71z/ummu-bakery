"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { jumlahItem } from "@/lib/keranjang";
import { useAdegan } from "./dunia/keadaan";
import { useIsiTiba, useJumlahTiba } from "./dunia/perjalanan";
import type { Stasiun } from "./dunia/tata";

type Tujuan = "/menu" | "/cara-pesan" | "/checkout";
type Props = { href: Tujuan; label: string; keranjang?: boolean; className?: string };

const stasiun: Record<Tujuan, Stasiun> = { "/menu": "etalase", "/cara-pesan": "meja", "/checkout": "meja" };

/** Kamera langsung berangkat, tidak menunggu halamannya datang. */
const berangkat = (href: Tujuan) => () => useAdegan.setState({ stasiun: stasiun[href], sorot: null });

// Plat memakai border-radius 1rem (16px) dan bingkai 6px (4px enamel + 2px garis pandan).
// Padding 8px pada <nav> menyisakan jarak 2px yang rata di keempat sisi, sehingga sudut rounded-lg (8px)
// persis sepusat dengan garis dalam plat. Pseudo-element menjaga area sentuh tetap setinggi bilah (48px).
const gayaDasar =
  "relative items-center gap-1.5 rounded-lg leading-none whitespace-nowrap after:absolute after:inset-x-0 after:-inset-y-2 hover:bg-enamel-200 aria-[current]:bg-pandan-300 aria-[current]:hover:bg-pandan-300 min-[24rem]:gap-2";
const gayaBiasa = "px-1.5 min-[24rem]:px-2.5 sm:px-3";
const gayaKeranjang = "pl-1.5 pr-1 min-[24rem]:pl-2.5 sm:pl-3";

function susunKelas(keranjang?: boolean, className?: string) {
  return [gayaDasar, keranjang ? gayaKeranjang : gayaBiasa, className ?? "flex"].join(" ");
}

/** Angkanya baru bertambah saat keranjang yang terbang sampai di sini. */
function Jumlah() {
  const jumlah = jumlahItem(useIsiTiba());
  const tiba = useJumlahTiba();
  return (
    <span
      key={tiba}
      data-angka-keranjang
      className={`grid h-6 min-w-6 place-items-center rounded-sm bg-pandan-800 px-1.5 text-sm leading-none font-bold text-enamel tabular-nums ${tiba > 0 ? "animate-[loncat_620ms_var(--ease-oven),kilat_620ms_step-end]" : ""}`}
    >
      {jumlah}
    </span>
  );
}

function Aktif({ href, label, keranjang, className }: Props) {
  const sini = usePathname() === href;
  return (
    <Link
      href={href}
      aria-current={sini ? "page" : undefined}
      className={susunKelas(keranjang, className)}
      onNavigate={berangkat(href)}
    >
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
        <Link href={props.href} className={susunKelas(props.keranjang, props.className)} onNavigate={berangkat(props.href)}>
          {props.label}
          {props.keranjang && <Jumlah />}
        </Link>
      }
    >
      <Aktif {...props} />
    </Suspense>
  );
}
