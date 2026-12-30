import type { Metadata } from "next";
import { Suspense } from "react";
import { DaftarRiwayat } from "@/components/admin/daftar-riwayat";
import { Halaman } from "@/components/admin/halaman";
import { Skeleton } from "@/components/ui/skeleton";
import { RIWAYAT_MAKS, riwayatPesanan, wajibAdmin } from "@/lib/dasbor";
import { hariIni, tambahHari, tanggalSah } from "@/lib/tanggal";

export const metadata: Metadata = { title: "Riwayat" };

export default function HalamanRiwayat({ searchParams }: PageProps<"/admin/riwayat">) {
  return (
    <Halaman judul="Riwayat">
      <Suspense fallback={<Kerangka />}>
        <Isi alamat={searchParams} />
      </Suspense>
    </Halaman>
  );
}

async function Isi({ alamat }: { alamat: PageProps<"/admin/riwayat">["searchParams"] }) {
  await wajibAdmin();
  const kini = hariIni();
  const a = await alamat;
  const sampai = tanggalSah(a.sampai) && a.sampai <= kini ? a.sampai : kini;
  const dari = tanggalSah(a.dari) && a.dari <= sampai ? a.dari : tambahHari(sampai, -29);
  const pesanan = await riwayatPesanan(dari, sampai);
  return (
    <DaftarRiwayat pesanan={pesanan} dari={dari} sampai={sampai} kini={kini} penuh={pesanan.length >= RIWAYAT_MAKS} />
  );
}

function Kerangka() {
  return (
    <>
      <p role="status" className="sr-only">
        Mengambil riwayat.
      </p>
      <Skeleton className="h-11 rounded-lg" />
      <Skeleton className="h-96 rounded-kartu" />
    </>
  );
}
