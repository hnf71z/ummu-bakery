/** 18000 menjadi "Rp18.000". */
export function rupiah(nilai: number): string {
  return `Rp${nilai.toLocaleString("id-ID")}`;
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
