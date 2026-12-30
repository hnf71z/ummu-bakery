"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { useAdegan } from "@/components/dunia/keadaan";
import { gumam } from "@/components/dunia/suara";

/** Milidetik per huruf. */
const TEMPO = 34;

type Props = {
  teks: string;
  /** Kasir mulai bicara. Sebelum itu tempatnya sudah disiapkan, tapi hurufnya belum terlihat. */
  mulai: boolean;
  onSelesai?: () => void;
};

/**
 * Ucapan kasir yang muncul huruf demi huruf sambil mulutnya bergerak.
 * Pembaca layar menerima kalimat utuh, dan ukuran balon tidak berubah selama mengetik.
 */
export function Ketikan({ teks, mulai, onSelesai }: Props) {
  /** Tanpa kasir 3D, kalimatnya langsung tampil utuh. */
  const mengetik = useAdegan((s) => s.status === "siap");
  const [terlihat, setTerlihat] = useState(0);
  const selesai = useEffectEvent(() => onSelesai?.());

  useEffect(() => {
    if (!mulai) return;
    if (!mengetik) {
      selesai();
      return;
    }
    let i = 0;
    useAdegan.setState({ bicara: true });
    const id = setInterval(() => {
      i++;
      setTerlihat(i);
      if (i % 3 === 0 && /\p{L}/u.test(teks[i] ?? "")) gumam();
      if (i < teks.length) return;
      clearInterval(id);
      useAdegan.setState({ bicara: false });
      selesai();
    }, TEMPO);
    return () => {
      clearInterval(id);
      useAdegan.setState({ bicara: false });
    };
  }, [teks, mulai, mengetik]);

  const n = mulai ? (mengetik ? terlihat : teks.length) : 0;
  return (
    <>
      <span className="sr-only">{teks}</span>
      <span aria-hidden>
        {teks.slice(0, n)}
        <span className="opacity-0">{teks.slice(n)}</span>
      </span>
    </>
  );
}
