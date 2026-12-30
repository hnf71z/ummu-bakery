"use client";

import { useSyncExternalStore } from "react";

const KUNCI = "bunyi-pesanan";
let nyala: boolean | undefined;
const pendengar = new Set<() => void>();

function baca(): boolean {
  if (nyala === undefined) {
    try {
      nyala = localStorage.getItem(KUNCI) !== "mati";
    } catch {
      nyala = true;
    }
  }
  return nyala;
}

export function aturBunyi(nilai: boolean) {
  nyala = nilai;
  try {
    localStorage.setItem(KUNCI, nilai ? "nyala" : "mati");
  } catch {
    // Browser memblokir localStorage. Pilihannya berlaku sampai halaman ditutup.
  }
  pendengar.forEach((beri) => beri());
  // Dibunyikan sekali saat dinyalakan, supaya admin tahu seperti apa suaranya.
  if (nilai) void siapkanBunyi().then(bunyikan);
}

const langganan = (beri: () => void) => {
  pendengar.add(beri);
  return () => void pendengar.delete(beri);
};

export const useBunyi = () => useSyncExternalStore(langganan, baca, () => true);

let audio: AudioContext | undefined;

/** Browser melarang bunyi sebelum ada tekanan pertama, jadi dipanggil saat admin menekan apa pun. */
export async function siapkanBunyi() {
  audio ??= new AudioContext();
  if (audio.state === "suspended") await audio.resume();
}

/** Dua nada naik seperti lonceng pintu toko. */
export function bunyikan() {
  if (!baca() || !audio || audio.state !== "running") return;
  for (const [nada, tunda] of [
    [659.25, 0],
    [987.77, 0.16],
  ]) {
    const mulai = audio.currentTime + tunda;
    const sumber = audio.createOscillator();
    const keras = audio.createGain();
    sumber.type = "sine";
    sumber.frequency.value = nada;
    keras.gain.setValueAtTime(0.0001, mulai);
    keras.gain.exponentialRampToValueAtTime(0.35, mulai + 0.015);
    keras.gain.exponentialRampToValueAtTime(0.0001, mulai + 0.9);
    sumber.connect(keras).connect(audio.destination);
    sumber.start(mulai);
    sumber.stop(mulai + 0.95);
  }
}
