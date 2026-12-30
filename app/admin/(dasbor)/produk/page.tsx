import { Croissant } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { DaftarProduk } from "@/components/admin/daftar-produk";
import { Halaman } from "@/components/admin/halaman";
import { Kosong } from "@/components/admin/kosong";
import { Skeleton } from "@/components/ui/skeleton";
import { pesananAktif, produkAdmin } from "@/lib/dasbor";
import { hitungRoti } from "@/lib/isi-nota";

export const metadata: Metadata = { title: "Produk" };

export default function HalamanProduk() {
  return (
    <Halaman
      judul="Produk"
      alat={
        <p className="text-[0.9375rem] text-muted-foreground max-lg:hidden">
          Perubahan langsung terlihat di toko setelah disimpan
        </p>
      }
    >
      <Suspense
        fallback={
          <>
            <p role="status" className="sr-only">
              Mengambil produk.
            </p>
            <Skeleton className="h-72 rounded-kartu" />
          </>
        }
      >
        <Isi />
      </Suspense>
    </Halaman>
  );
}

async function Isi() {
  const [produk, pesanan] = await Promise.all([produkAdmin(), pesananAktif()]);
  if (produk.length === 0) {
    return (
      <Kosong Ikon={Croissant} judul="Belum ada produk">
        Tambahkan produk pertama di tabel products di Supabase. Caranya ada di berkas README.md.
      </Kosong>
    );
  }
  const dipesan = hitungRoti(pesanan.filter((p) => p.status === "pending"));
  return (
    <>
      <DaftarProduk produk={produk.map((p) => ({ ...p, dipesan: dipesan.get(p.slug) ?? 0 }))} />
      <p className="text-[0.9375rem] text-muted-foreground">Nama dan foto roti masih diubah lewat Supabase.</p>
    </>
  );
}
