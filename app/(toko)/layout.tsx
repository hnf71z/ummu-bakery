import { MuatKeranjang } from "@/components/belanja/muat-keranjang";
import { SKRIP_LATAR } from "@/components/dunia/cocokkan";
import { Panggung } from "@/components/dunia/panggung";
import { Pengaturan } from "@/components/dunia/pengaturan";
import { Kepala } from "@/components/kepala";
import { ambilProduk } from "@/lib/produk";

export default async function TataLetakToko({ children }: LayoutProps<"/">) {
  const harga = Object.fromEntries((await ambilProduk()).map((p) => [p.slug, p.harga]));

  return (
    <>
      <a
        href="#isi"
        className="tombol tombol-utama fixed top-3 left-3 z-50 -translate-y-24 focus-visible:translate-y-0"
      >
        Lewati ke isi
      </a>
      <Panggung harga={harga} />
      {/* Lapisan halaman tidak menangkap sentuhan, supaya adegan 3D di belakangnya tetap bisa ditekan dan digeser.
          isolate: foto dari Latar berada di belakang isi halaman, tetapi tetap di depan kanvas. */}
      <div className="pointer-events-none relative isolate flex min-h-svh flex-col">
        <Kepala />
        <Pengaturan />
        {/* overflow-clip: panel yang sedang bergeser masuk tidak memunculkan batang gulir. */}
        <main id="isi" className="flex grow flex-col overflow-clip">
          {children}
        </main>
      </div>
      <script dangerouslySetInnerHTML={{ __html: SKRIP_LATAR }} />
      <MuatKeranjang dijual={Object.keys(harga)} />
    </>
  );
}
