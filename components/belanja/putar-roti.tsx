"use client";

import { laju } from "@/components/dunia/keadaan";
import type { SlugModel } from "@/lib/model";

const SUDUT = Math.PI / 3;

/** Pengganti geseran untuk keyboard dan siapa pun yang tidak bisa menggeser. */
export function PutarRoti({ slug }: { slug: SlugModel }) {
  const putar = (arah: 1 | -1) => () => {
    laju.putar[slug] += arah * SUDUT;
  };
  return (
    <div
      role="group"
      aria-label="Putar roti"
      className="pointer-events-auto absolute bottom-3 left-1/2 hidden -translate-x-1/2 items-center gap-1 rounded-tombol bg-enamel/95 p-1 text-pandan-800 dunia:flex lebar:bottom-5"
    >
      <button type="button" aria-label="Putar ke kiri" className="grid size-11 place-items-center rounded-lg hover:bg-enamel-200" onClick={putar(-1)}>
        <Panah />
      </button>
      <span aria-hidden className="px-1 text-sm font-semibold whitespace-nowrap">
        Geser untuk memutar
      </span>
      <button type="button" aria-label="Putar ke kanan" className="grid size-11 place-items-center rounded-lg hover:bg-enamel-200" onClick={putar(1)}>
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
