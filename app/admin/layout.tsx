import type { Metadata } from "next";
import { PasangTema } from "@/components/admin/pasang-tema";
import "./dasbor.css";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s | Dashboard" },
  robots: { index: false, follow: false },
};

/** Ruang kerja pemilik toko. Sengaja tanpa adegan 3D: yang penting nota cepat terbaca, juga di HP. */
export default function TataLetakAdmin({ children }: LayoutProps<"/admin">) {
  return (
    <div data-dasbor className="min-h-svh">
      <PasangTema />
      {children}
    </div>
  );
}
