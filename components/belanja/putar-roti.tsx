"use client";

import { laju } from "@/components/dunia/keadaan";
import type { SlugModel } from "@/lib/model";

const SUDUT = Math.PI / 3;

const gayaTombol =
  "pointer-events-auto grid size-11 place-items-center rounded-tombol bg-enamel/95 hover:bg-enamel-200 active:translate-y-px lebar:rounded-lg lebar:bg-transparent";

/**
 * Pengganti geseran untuk keyboard dan siapa pun yang tidak bisa menggeser. Di layar tegak tombolnya berada di kiri dan
 * kanan, supaya rotinya tidak tertutup, dan lewat di belakang saklar suara saat halamannya digulir.
 */
export function PutarRoti({ slug }: { slug: SlugModel }) {
  const putar = (arah: 1 | -1) => () => {
    laju.putar[slug] += arah * SUDUT;
  };
  return (
    <div
      role="group"
      aria-label="Putar roti"
      className="absolute inset-x-3 bottom-2 -z-1 hidden items-center justify-between text-pandan-800 dunia:flex lebar:pointer-events-auto lebar:inset-x-auto lebar:bottom-5 lebar:left-1/2 lebar:-translate-x-1/2 lebar:gap-1 lebar:rounded-tombol lebar:bg-enamel/95 lebar:p-1"
    >
      <button type="button" aria-label="Putar ke kiri" className={gayaTombol} onClick={putar(-1)}>
        <Panah />
      </button>
      <span aria-hidden className="hidden px-1 text-sm font-semibold whitespace-nowrap lebar:inline">
        Geser untuk memutar
      </span>
      <button type="button" aria-label="Putar ke kanan" className={gayaTombol} onClick={putar(1)}>
        <Panah className="-scale-x-100" />
      </button>
    </div>
  );
}

/** Panah melingkar: arah putaran rotinya. */
function Panah({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={`size-6 ${className}`} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19.5 9.5C18 6.700 15.200 5 12 5a7.500 7.500 0 0 0-7.300 5.600M4.200 5.800l.4 5 5-.6" />
      <path d="M5.500 15.500c1.500 2.300 3.900 3.700 6.500 3.700 2.700 0 5-1.300 6.400-3.400" opacity=".45" />
    </svg>
  );
}
