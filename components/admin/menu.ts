import { ChartColumn, Croissant, History, LayoutDashboard, ReceiptText, Telescope } from "lucide-react";

export const daftarMenu = [
  { href: "/admin", label: "Ringkasan", Ikon: LayoutDashboard },
  { href: "/admin/pesanan", label: "Pesanan", Ikon: ReceiptText },
  { href: "/admin/riwayat", label: "Riwayat", Ikon: History },
  { href: "/admin/pendapatan", label: "Pendapatan", Ikon: ChartColumn },
  { href: "/admin/insight", label: "AI Insight", Ikon: Telescope },
  { href: "/admin/produk", label: "Produk", Ikon: Croissant },
] as const;

export const HALAMAN_CATAT = "/admin/pesanan/catat";

export const sedangDibuka = (href: string, alamat: string) =>
  href === "/admin" ? alamat === href : alamat === href || alamat.startsWith(`${href}/`);
