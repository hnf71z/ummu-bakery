import { io } from "next/cache";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { Suspense } from "react";
import { keluar } from "@/app/admin/aksi";
import { Pintu } from "@/components/admin/pintu";
import { Button } from "@/components/ui/button";
import { cekAkses } from "@/lib/admin";

export const metadata: Metadata = { title: "Belum bisa masuk" };

export default function HalamanAkses() {
  return (
    <Pintu judul="Belum bisa masuk">
      <Suspense fallback={<p role="status">Memeriksa akun.</p>}>
        <Isi />
      </Suspense>
    </Pintu>
  );
}

async function Isi() {
  await io();
  const akses = await cekAkses();
  if (akses === "tamu") redirect("/admin/masuk");
  if (akses === "admin" || akses === "lokal") redirect("/admin");
  if (akses === "belum-diatur") {
    return (
      <p>
        Supabase belum diatur, jadi situs ini belum menyimpan pesanan. Ikuti bagian Menyalakan Supabase di berkas
        README.md, lalu buka lagi halaman ini.
      </p>
    );
  }
  return (
    <>
      <p>
        Akun ini belum didaftarkan sebagai admin. Tambahkan dulu akunnya ke tabel admin_users di Supabase. Caranya ada
        di berkas README.md.
      </p>
      <form action={keluar}>
        <Button
          type="submit"
          variant="ghost"
          size="pintu"
          className="w-full border border-muted-foreground text-enamel hover:bg-enamel/10 hover:text-enamel"
        >
          Keluar dari akun ini
        </Button>
      </form>
    </>
  );
}
