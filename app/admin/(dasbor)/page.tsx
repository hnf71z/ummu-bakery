import type { Metadata } from "next";
import { Suspense } from "react";
import { Halaman } from "@/components/admin/halaman";
import { BerjalanSekarang, Pekan, PerluDibuat, PerluDiperhatikan, Terjadwal, UangMasuk } from "@/components/admin/ringkasan";
import { TanggalRingkasan } from "@/components/admin/tanggal-ringkasan";
import { Skeleton } from "@/components/ui/skeleton";
import { pesananAktif, produkAdmin, rekapHarian, wajibAdmin } from "@/lib/dasbor";
import { bulanDari, hariIni, tanggalSah } from "@/lib/tanggal";

export const metadata: Metadata = { title: "Ringkasan" };

export default function HalamanRingkasan({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense
      fallback={
        <Halaman judul="Ringkasan">
          <Kerangka />
        </Halaman>
      }
    >
      <Isi alamat={searchParams} />
    </Suspense>
  );
}

async function Isi({ alamat }: { alamat: PageProps<"/admin">["searchParams"] }) {
  await wajibAdmin();
  const kini = hariIni();
  const { tanggal: diminta } = await alamat;
  const tanggal = tanggalSah(diminta) ? diminta : kini;
  const [pesanan, produk, rekap] = await Promise.all([
    pesananAktif(),
    produkAdmin(),
    rekapHarian(`${bulanDari(kini)}-01`, kini),
  ]);
  return (
    <Halaman judul="Ringkasan" alat={<TanggalRingkasan tanggal={tanggal} kini={kini} />}>
      <Pekan pesanan={pesanan} tanggal={tanggal} kini={kini} />
      {/* Di layar sempit kedua kolom melebur jadi satu, dan urutannya mengikuti yang paling mendesak. */}
      <div className="flex flex-col gap-4 lg:gap-6 @[58rem]:flex-row @[58rem]:items-start">
        <div className="contents @[58rem]:flex @[58rem]:min-w-0 @[58rem]:flex-[740] @[58rem]:flex-col @[58rem]:gap-6">
          <PerluDibuat pesanan={pesanan} produk={produk} tanggal={tanggal} kini={kini} />
          <Terjadwal pesanan={pesanan} tanggal={tanggal} kini={kini} />
        </div>
        <div className="contents @[58rem]:flex @[58rem]:min-w-0 @[58rem]:flex-[364] @[58rem]:flex-col @[58rem]:gap-6">
          <PerluDiperhatikan pesanan={pesanan} produk={produk} kini={kini} />
          <BerjalanSekarang pesanan={pesanan} />
          <UangMasuk rekap={rekap} urutan={produk.map((p) => p.slug)} kini={kini} />
        </div>
      </div>
    </Halaman>
  );
}

function Kerangka() {
  return (
    <>
      <p role="status" className="sr-only">
        Mengambil ringkasan.
      </p>
      <Skeleton className="h-23 rounded-[0.625rem]" />
      <div className="grid gap-4 lg:gap-6 @[58rem]:grid-cols-[740fr_364fr]">
        <Skeleton className="h-88 rounded-kartu" />
        <Skeleton className="h-88 rounded-kartu" />
      </div>
    </>
  );
}
