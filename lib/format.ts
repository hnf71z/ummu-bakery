/** 18000 menjadi "Rp18.000". */
export function rupiah(nilai: number): string {
  return `Rp${nilai.toLocaleString("id-ID")}`;
}

/** 200000 menjadi "200 rb", 1500000 menjadi "1,5 jt". */
export function ringkas(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 2 })}\u00a0jt`;
  return n === 0 ? "0" : `${(n / 1000).toLocaleString("id-ID")}\u00a0rb`;
}

/** "6281234567890" menjadi "0812 3456 7890". */
export function tampilHp(nomor: string): string {
  return nomor.replace(/^62/, "0").replace(/(\d{4})(?=\d)/g, "$1 ");
}

/** Nomor nota pendek dari UUID pesanan, supaya mudah dibaca di chat. */
export function nomorNota(id: string): string {
  return id.slice(0, 8).toUpperCase();
}

const formatTanggal = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

export function tanggal(iso: string): string {
  return `${formatTanggal.format(new Date(iso))} WIB`;
}
