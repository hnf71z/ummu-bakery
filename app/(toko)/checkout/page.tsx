import type { Metadata } from "next";
import { Checkout } from "@/components/belanja/checkout";
import { DiStasiun } from "@/components/dunia/di-stasiun";
import { Latar } from "@/components/dunia/latar";
import { Celetuk } from "@/components/kasir/celetuk";
import { Panel } from "@/components/panel";
import { ambilProduk } from "@/lib/produk";

export const metadata: Metadata = {
  title: "Keranjang dan checkout",
  description: "Periksa roti yang dipilih, pilih dikirim atau ambil di toko, lalu buat nota pesanan.",
};

export default async function HalamanCheckout() {
  const produk = await ambilProduk();
  return (
    <>
      <Latar stasiun="meja" />
      <DiStasiun stasiun="meja" gestur="catat" />
      <Celetuk teks="Saya catat pesanannya, ya." />
      <Panel judul="judul-checkout" lebar="lebar:w-[min(27rem,48vw)] min-[80rem]:lebar:w-[42rem]">
        <Checkout produk={produk.map(({ slug, nama, harga, stok }) => ({ slug, nama, harga, stok }))} />
      </Panel>
    </>
  );
}
