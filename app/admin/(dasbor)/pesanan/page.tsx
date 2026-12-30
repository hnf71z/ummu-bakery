import { Plus, ReceiptText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Halaman } from "@/components/admin/halaman";
import { Kosong } from "@/components/admin/kosong";
import { HALAMAN_CATAT } from "@/components/admin/menu";
import { PapanPesanan } from "@/components/admin/papan-pesanan";
import { SaklarBunyi } from "@/components/admin/saklar-bunyi";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { pesananAktif, wajibAdmin } from "@/lib/dasbor";
import type { Pesanan } from "@/lib/jenis";
import { hariIni, umur } from "@/lib/tanggal";

export const metadata: Metadata = { title: "Pesanan" };

export default function HalamanPesanan({ searchParams }: PageProps<"/admin/pesanan">) {
  return (
    <Halaman judul="Pesanan" alat={<SaklarBunyi />}>
      <Suspense fallback={<Kerangka />}>
        <Isi alamat={searchParams} />
      </Suspense>
    </Halaman>
  );
}

const SEJAM = 60 * 60 * 1000;

async function Isi({ alamat }: { alamat: PageProps<"/admin/pesanan">["searchParams"] }) {
  const akses = await wajibAdmin();
  const [{ nota, status }, pesanan] = await Promise.all([alamat, pesananAktif()]);
  const kini = hariIni();
  const baru = (p: Pesanan) => p.asal === "situs" && p.status === "pending" && umur(p.created_at) < SEJAM;
  const dituju = pesanan.find((p) => p.id === nota);
  const tahap = dituju?.status ?? status;
  return (
    <>
      {akses === "lokal" && (
        <p className="text-sm text-muted-foreground">
          Mode percobaan: data di dashboard ini hanya tersimpan di komputer ini, di folder .data. Setelah Supabase
          diatur, dashboard meminta email dan kata sandi.
        </p>
      )}
      {pesanan.length === 0 ? (
        <Kosong
          Ikon={ReceiptText}
          judul="Belum ada pesanan"
          aksi={
            <Link href={HALAMAN_CATAT} className={buttonVariants({ size: "isian" })}>
              <Plus aria-hidden />
              Catat pesanan
            </Link>
          }
        >
          Pesanan dari situs muncul di sini. Pesanan dari WhatsApp atau telepon bisa dicatat sendiri.
        </Kosong>
      ) : (
        <PapanPesanan
          key={`${dituju?.id} ${tahap}`}
          pesanan={pesanan}
          baru={pesanan.filter(baru).map((p) => p.id)}
          kini={kini}
          dituju={dituju?.id}
          tahapAwal={tahap === "dibayar" || tahap === "disiapkan" ? tahap : "pending"}
        />
      )}
    </>
  );
}

function Kerangka() {
  return (
    <>
      <p role="status" className="sr-only">
        Mengambil pesanan.
      </p>
      <Skeleton className="h-11 w-full max-w-md rounded-[0.625rem]" />
      <div className="grid gap-3 @[54rem]:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Card key={i} className="gap-3 p-4 not-first:hidden lg:py-4 @[54rem]:not-first:flex">
            <Skeleton className="h-4.5 w-1/2" />
            <Skeleton className="h-3.5 w-1/3" />
            <Skeleton className="h-3.5" />
            <Skeleton className="h-3.5 w-5/6" />
            <Skeleton className="mt-3 h-10 rounded-lg" />
          </Card>
        ))}
      </div>
    </>
  );
}
