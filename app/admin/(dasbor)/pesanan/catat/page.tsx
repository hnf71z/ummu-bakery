import type { Metadata } from "next";
import { Suspense } from "react";
import { FormCatat } from "@/components/admin/form-catat";
import { Halaman } from "@/components/admin/halaman";
import { Skeleton } from "@/components/ui/skeleton";
import { produkAdmin, wajibAdmin } from "@/lib/dasbor";
import { hariIni } from "@/lib/tanggal";

export const metadata: Metadata = { title: "Catat pesanan" };

export default function HalamanCatat() {
  return (
    <Halaman
      judul="Catat pesanan"
      kembali={{ href: "/admin/pesanan", label: "Kembali ke papan Pesanan" }}
      tanpaMenu
      alat={
        <p className="text-[0.9375rem] text-muted-foreground max-lg:hidden">Untuk pembeli yang memesan di luar situs</p>
      }
    >
      <Suspense
        fallback={
          <>
            <p role="status" className="sr-only">
              Menyiapkan formulir.
            </p>
            <Skeleton className="h-60 rounded-kartu" />
            <Skeleton className="h-60 rounded-kartu" />
          </>
        }
      >
        <Isi />
      </Suspense>
    </Halaman>
  );
}

async function Isi() {
  await wajibAdmin();
  const produk = (await produkAdmin()).filter((p) => p.aktif);
  return <FormCatat produk={produk} kini={hariIni()} />;
}
