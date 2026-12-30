"use client";

import { CloudOff, RefreshCw } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function GalatDasbor({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="px-5 py-8 lg:px-8">
      <div role="alert" className="max-w-lg space-y-4 rounded-kartu border border-destructive bg-card p-5">
        <div className="flex gap-3">
          <CloudOff aria-hidden className="size-5 shrink-0 text-destructive" />
          <div className="space-y-1">
            <h1 className="leading-snug font-semibold text-destructive">Halaman ini gagal dimuat</h1>
            <p className="text-[0.9375rem]">
              Data dari Supabase tidak sampai. Pesanan yang sudah masuk tetap tersimpan di sana.
            </p>
          </div>
        </div>
        <Button variant="outline" onClick={retry}>
          <RefreshCw />
          Coba muat lagi
        </Button>
      </div>
    </main>
  );
}
