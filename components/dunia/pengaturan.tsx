"use client";

import { useAdegan } from "./keadaan";
import { aturSuara } from "./lagu";
import { tring } from "./suara";

/** Saklar lagu dan bunyi toko, plus kabar saat adegan 3D masih dimuat atau tidak bisa dibuka. */
export function Pengaturan() {
  const status = useAdegan((s) => s.status);
  const kemajuan = useAdegan((s) => s.kemajuan);
  const suara = useAdegan((s) => s.suara);
  const diPintu = useAdegan((s) => s.stasiun === "pintu");
  /** Di etalase, pojok kiri bawah dipakai label harga. Kabar yang lebar pindah ke bawah nama toko. */
  const diAtas = useAdegan((s) => s.stasiun === "etalase" && s.status !== "siap");

  return (
    <div
      className={`pointer-events-auto fixed top-[calc(var(--tinggi-kepala)+0.25rem)] left-3 lebar:left-6 ${diAtas ? "" : "lebar:top-auto lebar:bottom-5"}`}
    >
      {status === "siap" && (
        <button
          type="button"
          role="switch"
          aria-checked={suara}
          onClick={() => {
            aturSuara(!suara);
            tring();
          }}
          className="plat flex min-h-13 min-w-13 items-center justify-center gap-2 px-4 text-sm font-semibold hover:bg-enamel-200 active:translate-y-px"
        >
          <svg aria-hidden viewBox="0 0 24 24" className="size-5 shrink-0" fill="currentColor">
            <path d="M4 9.2h3.6L12.4 5v14l-4.8-4.2H4z" />
            {suara ? (
              <path
                d="M15.2 9a4.2 4.2 0 0 1 0 6M17.8 6.4a8 8 0 0 1 0 11.2"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            ) : (
              <path d="m15.4 9.4 5.2 5.2m0-5.2-5.2 5.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            )}
          </svg>
          <span className="sr-only xl:not-sr-only">Suara</span>
          <span aria-hidden className="hidden text-pandan-700 xl:inline">
            {suara ? "nyala" : "mati"}
          </span>
        </button>
      )}
      {status === "memuat" && !diPintu && (
        <p className="plat px-4 py-2.5 text-sm font-semibold tabular-nums">
          <span className="sr-only lebar:not-sr-only pendek:sr-only">Menyiapkan toko </span>3D {Math.round(kemajuan * 100)}%
        </p>
      )}
      {status === "gagal" && (
        <p className={`plat hidden max-w-[min(18rem,30vw)] px-4 py-3 text-sm lebar:block ${diAtas ? "pendek:hidden" : ""}`}>
          Toko 3D tidak bisa dibuka di perangkat ini. Semua roti tetap bisa dipesan.
        </p>
      )}
    </div>
  );
}
