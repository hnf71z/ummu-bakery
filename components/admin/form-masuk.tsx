"use client";

import { useActionState, useEffect, useRef } from "react";
import { masuk } from "@/app/admin/aksi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Kolom } from "./isian";

export function FormMasuk() {
  const [hasil, kirim, menunggu] = useActionState(masuk, null);
  const kabar = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (hasil) kabar.current?.focus();
  }, [hasil]);

  return (
    <form action={kirim} className="space-y-4">
      {hasil && (
        <p
          ref={kabar}
          role="alert"
          tabIndex={-1}
          className="rounded-lg bg-destructive-soft px-3 py-2.5 text-[0.9375rem] font-semibold text-destructive"
        >
          {hasil.galat}
        </p>
      )}
      <Kolom id="email" label="Email">
        <Input id="email" name="email" type="email" autoComplete="username" required defaultValue={hasil?.email} />
      </Kolom>
      <Kolom id="sandi" label="Kata sandi">
        <Input id="sandi" name="sandi" type="password" autoComplete="current-password" required />
      </Kolom>
      <Button type="submit" size="lg" disabled={menunggu} className="w-full">
        {menunggu ? "Memeriksa akun" : "Masuk"}
      </Button>
    </form>
  );
}
