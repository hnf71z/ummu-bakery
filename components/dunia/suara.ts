import { konteksSuara } from "./lagu";

/** Bunyi-bunyi pendek dibuat langsung oleh browser, tanpa berkas audio. */
let derau: AudioBuffer | null = null;

function nada(frekuensi: number, lama: number, keras: number, jenis: OscillatorType = "sine", tunda = 0) {
  const c = konteksSuara();
  if (!c) return;
  const t = c.currentTime + tunda;
  const sumber = c.createOscillator();
  const volume = c.createGain();
  sumber.type = jenis;
  sumber.frequency.value = frekuensi;
  volume.gain.setValueAtTime(0, t);
  volume.gain.linearRampToValueAtTime(keras, t + 0.005);
  volume.gain.exponentialRampToValueAtTime(0.0001, t + lama);
  sumber.connect(volume).connect(c.destination);
  sumber.start(t);
  sumber.stop(t + lama);
}

function desis(lama: number, keras: number, saringan: number, tunda = 0) {
  const c = konteksSuara();
  if (!c) return;
  if (!derau) {
    derau = c.createBuffer(1, c.sampleRate / 2, c.sampleRate);
    const isi = derau.getChannelData(0);
    for (let i = 0; i < isi.length; i++) isi[i] = Math.random() * 2 - 1;
  }
  const t = c.currentTime + tunda;
  const sumber = c.createBufferSource();
  const saring = c.createBiquadFilter();
  const volume = c.createGain();
  sumber.buffer = derau;
  saring.type = "bandpass";
  saring.frequency.value = saringan;
  saring.Q.value = 0.9;
  volume.gain.setValueAtTime(keras, t);
  volume.gain.exponentialRampToValueAtTime(0.0001, t + lama);
  sumber.connect(saring).connect(volume).connect(c.destination);
  sumber.start(t, Math.random() * 0.2, lama);
}

/** Lonceng di atas pintu. */
export function lonceng() {
  for (const [f, tunda] of [
    [1568, 0],
    [2093, 0.09],
    [1760, 0.24],
  ]) {
    nada(f, 1.3, 0.05, "sine", tunda);
    nada(f * 2.76, 0.5, 0.012, "sine", tunda);
  }
}

export function langkahKaki() {
  desis(0.09, 0.12, 240);
  desis(0.03, 0.03, 1800);
}

/** Satu suku kata kasir. */
export function gumam() {
  nada(410 + Math.random() * 120, 0.07, 0.022, "triangle");
}

/** Roti mendarat di keranjang rotan. */
export function mendarat(tunda: number) {
  desis(0.13, 0.13, 420, tunda);
  desis(0.07, 0.05, 2600, tunda + 0.012);
}

/** Keranjang sampai di bilah atas. */
export function denting() {
  nada(1760, 0.45, 0.04);
  nada(2637, 0.6, 0.032, "sine", 0.08);
}

/** Laci mesin kasir. */
export function tring() {
  desis(0.05, 0.12, 900);
  nada(2217, 1.1, 0.05, "sine", 0.07);
  nada(2960, 0.9, 0.03, "sine", 0.07);
}
