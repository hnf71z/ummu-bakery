/** Batas di layar. Satuannya setengah tinggi layar, dihitung dari tengah layar. */
export type Batas = { kiri: number; kanan: number; bawah: number; atas: number };

/** Bagian layar yang kosong, dalam piksel dari pojok kiri atas halaman. */
export type Ruang = { kiri: number; kanan: number; atas: number; bawah: number };

/** Yang perlu diketahui tentang sebuah tempat supaya bendanya muat di ruang yang kosong. Diukur di ukuran.ts. */
export type Ukuran = {
  /** Benda yang harus tampak. Kosong kalau adegannya cukup mengikuti bilah atas. */
  isi: Batas | null;
  /** Tepi bawah papan nama yang harus keluar dari layar. Kosong kalau papannya memang ditampilkan. */
  papan: number | null;
  /** `isi` beserta papan nama, dipakai kalau papannya tidak bisa dikeluarkan dari layar. */
  utuh: Batas | null;
  /** Setengah tinggi label harga di tepi bawah layar, dalam piksel. */
  label: number;
  /** Sediakan tempat untuk balon sapaan di kiri kasir. */
  balon: boolean;
  /** Tinggi bilah atas dalam piksel, dan bagian layar yang sudah diperhitungkan saat pose dibuat. */
  kepala: { tinggi: number; bagian: number };
};

/** Ukuran sebuah tempat beserta fotonya. `kecil` menyebutkan berapa kali lipat benda di foto itu diperkecil. */
export type DataLatar = Record<"mendatar" | "tegak", { ukuran: Ukuran; foto: { aspek: number; kecil: number } }>;

/**
 * Menyesuaikan pose dengan bentuk layar. `x` (ke kanan) dan `y` (ke bawah) adalah geseran lensa dalam setengah tinggi
 * layar. `kecil` memperlebar sudut pandang, dan hanya kurang dari 1 kalau menggeser saja tidak cukup.
 *
 * Fungsi ini juga dikirim sebagai teks di SKRIP_LATAR, jadi tidak boleh memakai apa pun dari luar dirinya.
 */
export function cocokkan(u: Ukuran, ruang: Ruang | null, lebar: number, tinggi: number) {
  const turun = Math.max(0, u.kepala.tinggi / tinggi - u.kepala.bagian);
  if (!u.isi) return { x: 0, y: turun, kecil: 1 };

  const px = 2 / tinggi;
  const aspek = lebar / tinggi;
  const j = ruang ?? { kiri: 0, kanan: lebar, atas: u.kepala.tinggi, bawah: tinggi };
  // Di layar melebar, balon sapaan berada di kiri kasir. Lebarnya sama dengan yang di sambutan.tsx.
  const balon = u.balon ? Math.min(432, lebar * 0.4) + 64 : 0;
  const r = {
    kiri: Math.max(j.kiri, balon) * px - aspek,
    kanan: j.kanan * px - aspek,
    bawah: Math.max(-1 + u.label * px, 1 - j.bawah * px),
    atas: 1 - j.atas * px,
  };

  const jepit = (n: number, min: number, maks: number) => Math.max(min, Math.min(maks, n));
  /** Skala dan geseran supaya `isi` muat di ruang `r`. Yang sudah muat tidak digeser. */
  const muatkan = (isi: Batas) => {
    const kecil = Math.min(1, (r.kanan - r.kiri) / (isi.kanan - isi.kiri), (r.atas - r.bawah) / (isi.atas - isi.bawah));
    const palingTinggi = r.atas - isi.atas * kecil;
    return {
      kecil,
      palingTinggi,
      x: jepit(0, r.kiri - isi.kiri * kecil, r.kanan - isi.kanan * kecil),
      naik: jepit(-turun, r.bawah - isi.bawah * kecil, palingTinggi),
    };
  };

  const m = muatkan(u.isi);
  if (u.papan === null) return { x: m.x, y: -m.naik, kecil: m.kecil };

  // Papan nama jangan sampai terlihat sepotong, jadi adegannya dinaikkan sampai papannya keluar dari layar.
  const sepotong = Math.max(0, 1 - (u.papan * m.kecil + m.naik));
  const naik = Math.min(m.naik + sepotong, m.palingTinggi);
  // Tepi bawah papan nama setipis 0,08 tidak mengganggu, karena berada di balik bilah atas.
  if (u.utuh && m.naik + sepotong - naik > 0.08) {
    const utuh = muatkan(u.utuh);
    return { x: utuh.x, y: -utuh.naik, kecil: utuh.kecil };
  }
  return { x: m.x, y: -naik, kecil: m.kecil };
}

/**
 * Meletakkan foto tepat di tempat adegan 3D akan muncul. Angkanya ditulis di <html>, supaya label harga dan balon
 * bisa ikut menempel di fotonya. Juga dikirim sebagai teks, seperti `cocokkan`.
 */
export function selaraskan(el: HTMLElement, ruang: Ruang | null, hitung: typeof cocokkan) {
  const { width, height } = el.getBoundingClientRect();
  if (!el.dataset.latar || !height) return;
  const data: DataLatar = JSON.parse(el.dataset.latar);
  // Batasnya sama dengan layarTegak() dan varian `lebar`.
  const { ukuran, foto } = width < height * 0.95 ? data.tegak : data.mendatar;
  const { x, y, kecil } = hitung(ukuran, ruang, width, height);
  // Di layar yang sangat sempit fotonya dibesarkan sedikit, supaya tidak ada tepi layar yang kosong.
  const besar = Math.max(kecil / foto.kecil, 1 + Math.abs(y), (width / height + Math.abs(x)) / foto.aspek);
  const akar = document.documentElement;
  akar.style.setProperty("--tengah-x", `${(width + x * height) / 2}px`);
  akar.style.setProperty("--tengah-y", `${(height + y * height) / 2}px`);
  akar.style.setProperty("--satuan", `${(besar * foto.kecil * height) / 2}px`);
  akar.style.setProperty("--besar", String(besar));
  akar.dataset.letak = "";
}

/** Dijalankan begitu halamannya terbaca browser, sebelum React berjalan, supaya fotonya tidak meloncat. */
export const SKRIP_LATAR = `(function(s,c){var e=document.querySelector("[data-latar]"),j=document.querySelector("[data-jendela]"),r=j&&j.getBoundingClientRect();if(e)s(e,r&&{kiri:r.left,kanan:r.right,atas:r.top+scrollY,bawah:r.bottom+scrollY},c)})(${selaraskan},${cocokkan})`;
