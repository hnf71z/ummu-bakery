/**
 * Tanggal toko ditulis "2026-12-23" dan bulan "2026-12", selalu menurut WIB.
 * WIB tidak mengenal waktu musim panas, jadi selisihnya dari UTC tetap 7 jam. Nama hari dan bulan ditulis sendiri
 * supaya hasilnya sama di server dan di semua browser.
 */
const WIB = 7 * 60 * 60 * 1000;
const SEHARI = 24 * 60 * 60 * 1000;

const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const dua = (n: number) => String(n).padStart(2, "0");
const tigaHuruf = (nama: string) => nama.slice(0, 3);

function urai(tgl: string) {
  const d = new Date(`${tgl}T00:00:00Z`);
  return { hari: HARI[d.getUTCDay()], tanggal: d.getUTCDate(), bulan: BULAN[d.getUTCMonth()], tahun: d.getUTCFullYear() };
}

export function hariIni(kini = Date.now()): string {
  return new Date(kini + WIB).toISOString().slice(0, 10);
}

/** Tanggal WIB dari waktu yang disimpan database. */
export const tanggalWib = (iso: string) => hariIni(Date.parse(iso));

/**
 * Tanggal terima yang boleh ditulis di nota, atau null. Pesanan dari situs dicatat untuk hari pesanan dibuat tanpa
 * pembeli memilihnya, jadi tanggal yang sama dengan hari itu tidak ditulis sebagai janji.
 */
export const tanggalDipilih = (terima?: string, dibuat?: string) =>
  terima && dibuat && terima !== tanggalWib(dibuat) ? tanggalPanjang(terima) : null;

/** Awal hari itu di WIB, sebagai waktu yang bisa dibandingkan dengan isi database. */
export const awalHari = (tgl: string) => new Date(Date.parse(`${tgl}T00:00:00Z`) - WIB).toISOString();

export const tambahHari = (tgl: string, n: number) =>
  new Date(Date.parse(`${tgl}T00:00:00Z`) + n * SEHARI).toISOString().slice(0, 10);

export const selisihHari = (dari: string, sampai: string) =>
  Math.round((Date.parse(`${sampai}T00:00:00Z`) - Date.parse(`${dari}T00:00:00Z`)) / SEHARI);

/** Tanggal yang benar-benar ada. "2026-02-31" ditolak. */
export const tanggalSah = (nilai: unknown): nilai is string => {
  if (typeof nilai !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(nilai)) return false;
  const d = new Date(`${nilai}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(nilai);
};

export const namaHari = (tgl: string) => urai(tgl).hari;
export const hariPendek = (tgl: string) => tigaHuruf(urai(tgl).hari);
export const angkaTanggal = (tgl: string) => urai(tgl).tanggal;

/** "Rabu, 23 Desember 2026" */
export function tanggalPanjang(tgl: string): string {
  const t = urai(tgl);
  return `${t.hari}, ${t.tanggal} ${t.bulan} ${t.tahun}`;
}

/** "23 Desember" */
export function tanggalBulan(tgl: string): string {
  const t = urai(tgl);
  return `${t.tanggal} ${t.bulan}`;
}

/** "23 Des" */
export function tanggalPendek(tgl: string): string {
  const t = urai(tgl);
  return `${t.tanggal} ${tigaHuruf(t.bulan)}`;
}

/** "Hari ini", "Besok", "Kemarin", atau "Jum 25 Des". */
export function labelTanggal(tgl: string, kini: string): string {
  const jarak = selisihHari(kini, tgl);
  if (jarak === 0) return "Hari ini";
  if (jarak === 1) return "Besok";
  if (jarak === -1) return "Kemarin";
  const tahun = tgl.slice(0, 4) === kini.slice(0, 4) ? "" : ` ${tgl.slice(0, 4)}`;
  return `${hariPendek(tgl)} ${tanggalPendek(tgl)}${tahun}`;
}

/** "18 sampai 23 Des 2026" */
export function labelRentang(dari: string, sampai: string): string {
  const tahun = sampai.slice(0, 4);
  if (dari === sampai) return `${tanggalPendek(dari)} ${tahun}`;
  if (dari.slice(0, 4) !== tahun) return `${tanggalPendek(dari)} ${dari.slice(0, 4)} sampai ${tanggalPendek(sampai)} ${tahun}`;
  const awal = dari.slice(0, 7) === sampai.slice(0, 7) ? angkaTanggal(dari) : tanggalPendek(dari);
  return `${awal} sampai ${tanggalPendek(sampai)} ${tahun}`;
}

/** "09.38" */
export function jam(iso: string): string {
  const d = new Date(Date.parse(iso) + WIB);
  return `${dua(d.getUTCHours())}.${dua(d.getUTCMinutes())}`;
}

/** "09.38" kalau hari ini, selain itu "22 Des, 20.04". */
export function waktuPendek(iso: string, kini: string): string {
  const tgl = tanggalWib(iso);
  return tgl === kini ? jam(iso) : `${tanggalPendek(tgl)}, ${jam(iso)}`;
}

/** "Senin 21 Des, 18.22" */
export function waktuLengkap(iso: string): string {
  const tgl = tanggalWib(iso);
  return `${namaHari(tgl)} ${tanggalPendek(tgl)}, ${jam(iso)}`;
}

/** Sudah berapa milidetik sejak waktu itu. */
export const umur = (iso: string) => Date.now() - Date.parse(iso);

export const bulanDari = (tgl: string) => tgl.slice(0, 7);
export const bulanSah = (nilai: unknown): nilai is string =>
  typeof nilai === "string" && /^20\d{2}-(0[1-9]|1[0-2])$/.test(nilai);

export function tambahBulan(bulan: string, n: number): string {
  const [tahun, b] = bulan.split("-").map(Number);
  return new Date(Date.UTC(tahun, b - 1 + n, 1)).toISOString().slice(0, 7);
}

/** Jumlah hari dalam satu bulan. */
export function panjangBulan(bulan: string): number {
  const [tahun, b] = bulan.split("-").map(Number);
  return new Date(Date.UTC(tahun, b, 0)).getUTCDate();
}

/** "Desember 2026" */
export function namaBulan(bulan: string, denganTahun = true): string {
  const t = urai(`${bulan}-01`);
  return denganTahun ? `${t.bulan} ${t.tahun}` : t.bulan;
}
