import { cookies } from "next/headers";
import { Suspense, type ReactNode } from "react";
import { BilahSamping } from "@/components/admin/bilah-samping";
import { MenuBawah } from "@/components/admin/menu-hp";
import { PantauPesanan } from "@/components/admin/pantau-pesanan";
import { SidebarProvider } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/sonner";
import { KUKI_BILAH } from "@/lib/batas";
import { pesananAktif, wajibAdmin } from "@/lib/dasbor";
import { pakaiSupabase } from "@/lib/supabase/konfigurasi";

export default function TataLetakDasbor({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-svh">
          <div className="hidden w-62 shrink-0 bg-sidebar lg:block" />
          <p role="status" className="sr-only">
            Membuka dashboard.
          </p>
        </div>
      }
    >
      <Bingkai>{children}</Bingkai>
    </Suspense>
  );
}

async function Bingkai({ children }: { children: ReactNode }) {
  await wajibAdmin();
  const lebar = (await cookies()).get(KUKI_BILAH)?.value !== "false";
  return (
    <SidebarProvider defaultOpen={lebar}>
      <BilahSamping
        bisaKeluar={pakaiSupabase}
        lencana={
          <Suspense>
            <Menunggu />
          </Suspense>
        }
      />
      <div className="flex min-w-0 grow flex-col">{children}</div>
      <MenuBawah />
      <PantauPesanan />
      <Toaster />
    </SidebarProvider>
  );
}

/** Jumlah nota yang menunggu pembayaran, di sebelah menu Pesanan. */
async function Menunggu() {
  const jumlah = (await pesananAktif()).filter((p) => p.status === "pending").length;
  if (jumlah === 0) return null;
  return (
    <span className="ml-auto grid h-5.5 min-w-5.5 place-items-center rounded-md bg-sidebar-foreground px-1.5 text-[0.8125rem] leading-none font-bold text-sidebar tabular-nums group-data-collapsed/sidebar:absolute group-data-collapsed/sidebar:-top-1 group-data-collapsed/sidebar:-right-1 group-data-collapsed/sidebar:h-5 group-data-collapsed/sidebar:min-w-5 group-data-collapsed/sidebar:px-1 group-data-collapsed/sidebar:text-xs">
      {jumlah}
      <span className="sr-only"> menunggu pembayaran</span>
    </span>
  );
}
