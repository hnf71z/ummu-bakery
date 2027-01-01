import type { Metadata } from "next";
import Link from "next/link";
import { FormMasuk } from "@/components/admin/form-masuk";
import { Pintu } from "@/components/admin/pintu";
import { buttonVariants } from "@/components/ui/button";
import { modeLokal, pakaiSupabase } from "@/lib/supabase/konfigurasi";

export const metadata: Metadata = { title: "Masuk" };

export default function HalamanMasuk() {
  return (
    <Pintu judul="Masuk ke dashboard" keterangan={pakaiSupabase ? "Khusus pengelola toko." : undefined}>
      {pakaiSupabase ? (
        <FormMasuk />
      ) : (
        <>
          <p>
            Supabase belum diatur, jadi belum ada akun admin. Caranya ada di berkas README.md, bagian Menyalakan
            Supabase.
          </p>
          {modeLokal && (
            <Link href="/admin" className={buttonVariants({ variant: "cta", size: "pintu", className: "w-full" })}>
              Buka dashboard percobaan
            </Link>
          )}
        </>
      )}
    </Pintu>
  );
}
