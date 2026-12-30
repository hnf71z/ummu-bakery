import type { Metadata } from "next";
import { EtalaseMenu } from "@/components/belanja/etalase-menu";
import { DiStasiun } from "@/components/dunia/di-stasiun";
import { Latar } from "@/components/dunia/latar";
import { letakTitik } from "@/components/dunia/ukuran";
import { slugModel } from "@/lib/model";
import { ambilProduk } from "@/lib/produk";
import { toko } from "@/lib/toko";

export const metadata: Metadata = {
  title: "Etalase",
  description: `Roti yang ada di etalase ${toko.nama} beserta harganya.`,
};

const letak = Object.fromEntries(["kasir", ...slugModel].map((nama) => [nama, letakTitik("etalase", nama)]));

export default async function HalamanMenu() {
  const produk = await ambilProduk();
  return (
    <>
      <Latar stasiun="etalase" />
      <DiStasiun stasiun="etalase" gestur="silakan" selama={5} />
      <EtalaseMenu
        letak={letak}
        produk={produk.map(({ slug, nama, harga, foto_url, stok }) => ({ slug, nama, harga, foto_url, stok }))}
      />
    </>
  );
}
