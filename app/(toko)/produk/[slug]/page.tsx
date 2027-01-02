import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Beli } from "@/components/belanja/beli";
import { PilihRoti } from "@/components/belanja/pilih-roti";
import { PutarRoti } from "@/components/belanja/putar-roti";
import { DiStasiun } from "@/components/dunia/di-stasiun";
import { Latar } from "@/components/dunia/latar";
import { Panel } from "@/components/panel";
import { rupiah } from "@/lib/format";
import { punyaModel } from "@/lib/model";
import { ambilProduk, ambilProdukSatu } from "@/lib/produk";
import { toko } from "@/lib/toko";

/**
 * Halaman ini boleh menunggu datanya. Kamera sudah terbang ke roti sejak tautannya ditekan, jadi tidak perlu
 * kerangka kosong.
 */
export const instant = false;

/** Jawaban dikirim setelah halamannya utuh, supaya alamat roti yang salah dijawab dengan status 404. */
export const ensureStatic = "navigation";

export async function generateStaticParams() {
  return (await ambilProduk()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/produk/[slug]">): Promise<Metadata> {
  const produk = await ambilProdukSatu((await params).slug);
  if (!produk) return { title: "Roti tidak ditemukan" };
  return { title: produk.nama, description: produk.deskripsi };
}

export default async function HalamanProduk({ params }: PageProps<"/produk/[slug]">) {
  const produk = await ambilProdukSatu((await params).slug);
  if (!produk) notFound();

  const { slug, nama, deskripsi, harga, foto_url, stok } = produk;
  const model = punyaModel(slug) ? slug : null;
  const semua = await ambilProduk();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: nama,
    description: deskripsi,
    image: foto_url ? new URL(foto_url, toko.url).href : undefined,
    offers: {
      "@type": "Offer",
      price: harga,
      priceCurrency: "IDR",
      availability: `https://schema.org/${stok > 0 ? "InStock" : "OutOfStock"}`,
    },
  };

  return (
    <>
      {/* Harga contoh tidak boleh sampai muncul di hasil pencarian. */}
      {!toko.contoh && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      )}
      <Latar stasiun={model ?? "etalase"} />
      <DiStasiun stasiun={model ?? "etalase"} gestur={model ? "diam" : "silakan"} />
      <Panel
        judul="judul-produk"
        atas={
          semua.length > 1 && (
            <PilihRoti aktif={slug} produk={semua.map(({ slug, nama, foto_url, stok }) => ({ slug, nama, foto_url, stok }))} />
          )
        }
        jendela={
          <>
            {foto_url && (
              <Image
                src={foto_url}
                alt={`Foto ${nama.toLowerCase()}`}
                fill
                loading="eager"
                fetchPriority={model ? "low" : "high"}
                sizes={`(min-aspect-ratio: 19/20) ${model ? "20rem, 8rem" : "50vw, 90vw"}`}
                data-foto-produk
                // Roti yang punya model sudah tampak di latarnya. Foto ini tetap ada, tidak terlihat, sebagai titik awal
                // roti yang terbang ke keranjang selama adegan 3D belum siap, jadi cukup versi kecilnya.
                className={`object-contain p-6 ${model ? "invisible" : ""}`}
              />
            )}
            {model && <PutarRoti slug={model} />}
          </>
        }
      >
        <div className="plat space-y-5 px-6 py-6 sm:px-7">
          <div>
            <h1 id="judul-produk" className="font-judul text-besar text-pandan-800 pendek:text-sedang">
              {nama}
            </h1>
            <p className="mt-2 flex flex-wrap items-baseline gap-x-3">
              <span className="text-2xl font-extrabold text-nota-700 tabular-nums">{rupiah(harga)}</span>
              {toko.contoh && <span className="text-pandan-700">harga contoh</span>}
            </p>
          </div>
          {/* Sebelum deskripsi, supaya di HP tombolnya terlihat bersama rotinya tanpa menggulir. */}
          <Beli produk={{ slug, nama, stok }} />
          <p>{deskripsi}</p>
          {stok > 0 && (
            <p className="font-semibold">
              Stok {stok}
              {toko.contoh && <span className="font-normal text-pandan-700"> (contoh)</span>}
            </p>
          )}
          <p>
            <Link href="/menu" className="tautan inline-flex min-h-11 items-center font-semibold">
              Kembali ke etalase
            </Link>
          </p>
        </div>
      </Panel>
    </>
  );
}
