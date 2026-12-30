"use client";

import { Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { aturBunyi, useBunyi } from "@/lib/bunyi";

/** Bunyi saat ada pesanan baru dari situs. Di HP bentuknya satu tombol ikon. */
export function SaklarBunyi() {
  const nyala = useBunyi();
  const Ikon = nyala ? Volume2 : VolumeX;
  return (
    <>
      <div className="hidden items-center gap-2.5 lg:flex">
        <Label htmlFor="bunyi" className="font-medium">
          <Ikon aria-hidden className="size-4.5 text-muted-foreground" />
          Bunyi pesanan baru
        </Label>
        <Switch id="bunyi" checked={nyala} onCheckedChange={aturBunyi} />
      </div>
      <Button
        variant="ghost"
        size="icon"
        aria-pressed={nyala}
        aria-label="Bunyi pesanan baru"
        className="lg:hidden"
        onClick={() => aturBunyi(!nyala)}
      >
        <Ikon className="size-5" />
      </Button>
    </>
  );
}
