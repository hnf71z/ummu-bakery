import { useAdegan } from "./keadaan";

/** Lagu latar toko. Berkasnya boleh diganti dengan lagu lain, caranya ada di README. */
const BERKAS = "/suara/lagu.m4a";
/** Dibanding keras aslinya. Cukup untuk latar, dan mengecil saat kasir berbicara. */
const KERAS = 0.3;
const KERAS_BICARA = 0.17;
const SIMPANAN = "toko-suara";

let konteks: AudioContext | null = null;
let volume: GainNode | null = null;
/** Browser baru mengizinkan bunyi setelah halaman ditekan. Menggulir belum dihitung. */
let ditekan = false;
let dimuat = false;
let penghenti: ReturnType<typeof setTimeout> | undefined;

/** Tempat semua bunyi toko dimainkan, atau null selama suara mati atau belum diizinkan browser. */
export function konteksSuara(): AudioContext | null {
  return ditekan && useAdegan.getState().suara && !document.hidden ? konteks : null;
}

async function mainkanLagu(c: AudioContext) {
  dimuat = true;
  const jawaban = await fetch(BERKAS);
  if (!jawaban.ok) return;
  // Dibuka di 32 kHz, supaya memori yang dipakai sepertiga lebih kecil.
  const lagu = await new OfflineAudioContext(2, 1, 32000).decodeAudioData(await jawaban.arrayBuffer());
  const sumber = c.createBufferSource();
  sumber.buffer = lagu;
  sumber.loop = true;
  volume = c.createGain();
  volume.gain.value = 0;
  sumber.connect(volume).connect(c.destination);
  sumber.start();
  selaraskan();
}

/** Menyamakan bunyi dengan keadaan toko. Aman dipanggil kapan saja. */
function selaraskan() {
  const { suara, status, bicara } = useAdegan.getState();
  clearTimeout(penghenti);
  // Tanpa toko 3D tidak ada tombol suara, jadi lagunya juga tidak dimainkan.
  if (!suara || status === "gagal" || document.hidden) {
    if (!konteks) return;
    // Dikecilkan dulu supaya tidak berbunyi "tek", lalu berhenti di tempat dan nanti dilanjutkan dari situ.
    volume?.gain.setTargetAtTime(0, konteks.currentTime, 0.05);
    penghenti = setTimeout(() => void konteks?.suspend(), 250);
    return;
  }
  if (!ditekan) return;
  konteks ??= new AudioContext();
  if (konteks.state !== "running") void konteks.resume();
  volume?.gain.setTargetAtTime(bicara ? KERAS_BICARA : KERAS, konteks.currentTime, 0.6);
  // Kalau berkasnya tidak bisa diunduh atau dibuka, toko tetap jalan tanpa lagu.
  if (status === "siap" && !dimuat) mainkanLagu(konteks).catch(() => {});
}

/**
 * Menyiapkan alat suara menahan gambar sekitar 0,12 detik di Chrome, jadi dikerjakan saat toko masih dimuat.
 * Alatnya tetap diam sampai pembeli menekan sesuatu.
 */
function siapkanAlat() {
  const { suara, status, kemajuan } = useAdegan.getState();
  if (konteks || ditekan || !suara || status !== "memuat" || kemajuan < 0.5) return;
  konteks = new AudioContext();
  // Browser yang mengizinkan bunyi otomatis langsung menjalankannya, jadi ditidurkan dulu.
  void konteks.suspend();
}

export function aturSuara(suara: boolean) {
  useAdegan.setState({ suara });
  try {
    localStorage.setItem(SIMPANAN, suara ? "nyala" : "mati");
  } catch {
    // Browser memblokir penyimpanan. Pilihannya berlaku sampai halaman ditutup.
  }
}

function pilihanAwal(): boolean {
  try {
    const simpanan = localStorage.getItem(SIMPANAN);
    if (simpanan) return simpanan === "nyala";
  } catch {
    // Dianggap belum pernah memilih.
  }
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  return !connection?.saveData;
}

/** Menyalakan suara toko di tekanan pertama, kecuali pembeli pernah mematikannya. */
export function pasangSuara() {
  useAdegan.setState({ suara: pilihanAwal() });
  const tekan = () => {
    const pertama = !ditekan;
    ditekan ||= navigator.userActivation?.hasBeenActive ?? true;
    if (pertama || konteks?.state !== "running") selaraskan();
  };
  const PEMICU = ["click", "touchend", "keydown"] as const;
  for (const p of PEMICU) window.addEventListener(p, tekan, { capture: true, passive: true });
  document.addEventListener("visibilitychange", selaraskan);
  const lepas = useAdegan.subscribe((kini, tadi) => {
    if (kini.kemajuan !== tadi.kemajuan) siapkanAlat();
    if (kini.suara !== tadi.suara || kini.status !== tadi.status || kini.bicara !== tadi.bicara) selaraskan();
  });
  return () => {
    for (const p of PEMICU) window.removeEventListener(p, tekan, { capture: true });
    document.removeEventListener("visibilitychange", selaraskan);
    lepas();
  };
}
