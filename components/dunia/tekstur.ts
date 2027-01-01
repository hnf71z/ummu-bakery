import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from "three";
import { ambil } from "./berkas";
import { KARPET, KEPING } from "./tata";

/** Acak dengan benih, supaya bintik dan debu selalu sama di setiap kunjungan. */
export function acak(benih: number) {
  let a = benih >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function kanvas(l: number, t = l) {
  const el = document.createElement("canvas");
  el.width = l;
  el.height = t;
  return { el, c: el.getContext("2d")! };
}

function jadiTekstur(el: HTMLCanvasElement, ulang = 1): Texture {
  const t = new CanvasTexture(el);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.setScalar(ulang);
  t.anisotropy = 8;
  return t;
}

/** Enamel blirik: warna dasar dengan bintik tak beraturan, menyambung di semua tepi. */
export function blirik(dasar: string, bintik: string, benih: number, rapat = 1): Texture {
  const s = 512;
  const { el, c } = kanvas(s);
  const r = acak(benih);
  c.fillStyle = dasar;
  c.fillRect(0, 0, s, s);
  c.fillStyle = bintik;
  for (let i = 0; i < 420 * rapat; i++) {
    const [x, y, besar] = [r() * s, r() * s, 1 + r() ** 5 * 7];
    c.globalAlpha = 0.35 + r() * 0.55;
    for (const dx of [-s, 0, s]) {
      for (const dy of [-s, 0, s]) {
        if (x + dx < -12 || x + dx > s + 12 || y + dy < -12 || y + dy > s + 12) continue;
        c.beginPath();
        c.ellipse(x + dx, y + dy, besar, besar * (0.5 + r() * 0.5), r() * 3, 0, Math.PI * 2);
        c.fill();
      }
    }
  }
  return jadiTekstur(el, 1.6);
}

/** Lantai tegel dari motif SVG, 2 x 2 keping dengan nat dan beda rona tipis antar keping. */
export async function tegel(): Promise<Texture> {
  const gambar = new Image();
  gambar.src = URL.createObjectURL(await ambil("tegel.svg"));
  await gambar.decode();
  URL.revokeObjectURL(gambar.src);
  const s = 1024;
  const { el, c } = kanvas(s);
  const r = acak(11);
  const n = 2;
  const k = s / n;
  for (let i = 0; i < n * n; i++) {
    const [x, y] = [(i % n) * k, Math.floor(i / n) * k];
    c.drawImage(gambar, x, y, k, k);
    c.fillStyle = `rgb(20 40 30 / ${0.02 + r() * 0.09})`;
    c.fillRect(x, y, k, k);
    c.strokeStyle = "rgb(40 48 42 / 0.6)";
    c.lineWidth = 5;
    c.strokeRect(x, y, k, k);
  }
  const t = jadiTekstur(el, 1 / (KEPING * n));
  t.offset.x = -KARPET.kiri / (KEPING * n);
  return t;
}

/** Tegel polos di luar karpet, dengan urat halus dan beda rona antar keping. */
export function tegelPolos(): Texture {
  const s = 1024;
  const { el, c } = kanvas(s);
  const r = acak(19);
  const n = 4;
  const k = s / n;
  for (let i = 0; i < n * n; i++) {
    const [x, y] = [(i % n) * k, Math.floor(i / n) * k];
    c.save();
    c.beginPath();
    c.rect(x, y, k, k);
    c.clip();
    c.fillStyle = `hsl(${70 + r() * 20} ${14 + r() * 8}% ${77 + r() * 6}%)`;
    c.fillRect(x, y, k, k);
    for (let j = 0; j < 90; j++) {
      c.fillStyle = r() > 0.45 ? "rgb(70 96 80 / 0.16)" : "rgb(255 255 246 / 0.3)";
      c.beginPath();
      c.ellipse(x + r() * k, y + r() * k, 1 + r() * 4, 1 + r() * 3, r() * 3, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
    c.strokeStyle = "rgb(60 70 60 / 0.55)";
    c.lineWidth = 4;
    c.strokeRect(x, y, k, k);
  }
  const t = jadiTekstur(el, 1 / (KEPING * n));
  t.offset.x = -KARPET.kiri / (KEPING * n);
  return t;
}

/** Dinding keramik 10 x 10 cm berglasir, putih gading dengan nat. */
export function keramik(): Texture {
  const s = 512;
  const { el, c } = kanvas(s);
  const r = acak(5);
  const n = 4;
  const k = s / n;
  c.fillStyle = "#a9b3a4";
  c.fillRect(0, 0, s, s);
  for (let i = 0; i < n * n; i++) {
    const [x, y] = [(i % n) * k, Math.floor(i / n) * k];
    c.fillStyle = `hsl(${88 + r() * 14} ${12 + r() * 6}% ${86 + r() * 5}%)`;
    c.beginPath();
    c.roundRect(x + 2.5, y + 2.5, k - 5, k - 5, 7);
    c.fill();
  }
  return jadiTekstur(el, 2);
}

/** Plester dicat, dengan noda tipis supaya dinding tidak rata seperti plastik. */
export function plester(dasar: string): Texture {
  const s = 512;
  const { el, c } = kanvas(s);
  const r = acak(23);
  c.fillStyle = dasar;
  c.fillRect(0, 0, s, s);
  for (let i = 0; i < 150; i++) {
    const [x, y, b] = [r() * s, r() * s, 30 + r() * 90];
    const gelap = r() > 0.5;
    for (const dx of [-s, 0, s]) {
      for (const dy of [-s, 0, s]) {
        const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, b);
        g.addColorStop(0, gelap ? "rgb(90 40 40 / 0.05)" : "rgb(255 250 240 / 0.07)");
        g.addColorStop(1, "rgb(0 0 0 / 0)");
        c.fillStyle = g;
        c.fillRect(0, 0, s, s);
      }
    }
  }
  return jadiTekstur(el, 0.4);
}

/** Batik kawung untuk baju kasir: empat kelopak hijau di atas kain krem. */
export function batik(): Texture {
  const { el, c } = kanvas(256);
  c.fillStyle = "#f3ecda";
  c.fillRect(0, 0, 256, 256);
  const bunga = (x: number, y: number) => {
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate(x, y);
      c.rotate(Math.PI / 4 + (i * Math.PI) / 2);
      c.fillStyle = "#2b7a5f";
      c.beginPath();
      c.ellipse(43, 0, 31, 15, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#f3ecda";
      c.beginPath();
      c.ellipse(46, 0, 15, 3.4, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    c.fillStyle = "#d9808f";
    c.beginPath();
    c.arc(x, y, 7, 0, Math.PI * 2);
    c.fill();
  };
  for (const x of [0, 128, 256]) for (const y of [0, 128, 256]) bunga(x, y);
  return jadiTekstur(el);
}

/** Kain serbet kotak-kotak merah muda dan putih. Satu kotak 1,7 cm. */
export function kotakKain(): Texture {
  const { el, c } = kanvas(128);
  c.fillStyle = "#fbf6ee";
  c.fillRect(0, 0, 128, 128);
  c.fillStyle = "rgb(222 104 126 / 0.62)";
  c.fillRect(0, 0, 64, 128);
  c.fillRect(0, 0, 128, 64);
  // Serat tenun yang halus.
  c.fillStyle = "rgb(255 255 255 / 0.14)";
  for (let i = 0; i < 128; i += 4) {
    c.fillRect(i, 0, 2, 128);
    c.fillRect(0, i, 128, 2);
  }
  return jadiTekstur(el, 1 / 0.034);
}

/** Kebun buram di luar roster: langit hangat di atas, daun di bawah. */
export function kebun(): Texture {
  const { el, c } = kanvas(512, 256);
  const r = acak(3);
  const g = c.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "#fff3d6");
  g.addColorStop(0.55, "#ffd98f");
  g.addColorStop(1, "#c7a94e");
  c.fillStyle = g;
  c.fillRect(0, 0, 512, 256);
  c.filter = "blur(9px)";
  for (let i = 0; i < 70; i++) {
    c.fillStyle = `hsl(${70 + r() * 35} ${45 + r() * 20}% ${34 + r() * 26}% / 0.55)`;
    c.beginPath();
    c.ellipse(r() * 512, 150 + r() * 120, 14 + r() * 34, 8 + r() * 12, r() * 3, 0, Math.PI * 2);
    c.fill();
  }
  const t = jadiTekstur(el);
  t.repeat.set(1, 1);
  return t;
}

/** Tulisan pada plat, papan nama, dan kantong kertas. */
export function tulisan(
  teks: string[],
  { l = 512, t = 256, huruf = "#0f4637", latar = "#f4f6ef", garis = "#17604b", bulat = 40, ukuran = 0.42 } = {},
): Texture {
  const { el, c } = kanvas(l, t);
  c.fillStyle = latar;
  c.fillRect(0, 0, l, t);
  if (garis) {
    c.strokeStyle = garis;
    c.lineWidth = t * 0.035;
    c.beginPath();
    c.roundRect(t * 0.07, t * 0.07, l - t * 0.14, t - t * 0.14, bulat);
    c.stroke();
  }
  // next/font memberi nama keluarga acak, jadi nama aslinya dibaca dari variabel CSS.
  const keluarga = getComputedStyle(document.documentElement).getPropertyValue("--font-bagel") || "sans-serif";
  c.fillStyle = huruf;
  c.textAlign = "center";
  c.textBaseline = "middle";
  const tinggi = (t * 0.78) / teks.length;
  teks.forEach((baris, i) => {
    let px = Math.min(t * ukuran, tinggi * 1.02);
    c.font = `${px}px ${keluarga}`;
    const lebar = c.measureText(baris).width;
    if (lebar > l * 0.82) {
      px *= (l * 0.82) / lebar;
      c.font = `${px}px ${keluarga}`;
    }
    c.fillText(baris, l / 2, t * 0.11 + tinggi * (i + 0.5) + px * 0.04);
  });
  return jadiTekstur(el);
}
