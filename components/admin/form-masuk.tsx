"use client";

import { CircleAlert, Eye, EyeOff } from "lucide-react";
import { useActionState, useEffect, useRef, useState, type MouseEvent } from "react";
import { masuk } from "@/app/admin/aksi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Kolom } from "./isian";

const gayaKolom = "h-13 rounded-xl text-pandan-900 lg:h-12 lg:rounded-lg";

/** Isian tetap terpilih saat tombol ditekan. Tanpa ini papan ketik menutup dan tombolnya bergeser dari bawah jari. */
const tahanFokus = (e: MouseEvent) => e.preventDefault();

export function FormMasuk() {
  const [hasil, kirim, menunggu] = useActionState(masuk, null);
  const [tampak, setTampak] = useState(false);
  const kabar = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (hasil) kabar.current?.focus();
  }, [hasil]);

  return (
    <form action={kirim} onSubmit={() => setTampak(false)} className="flex flex-col gap-6 lg:gap-7">
      {hasil && (
        <p
          ref={kabar}
          role="alert"
          tabIndex={-1}
          className="flex gap-2.5 rounded-lg bg-destructive-soft py-2.5 pr-3.5 pl-3 text-[0.9375rem] font-semibold text-destructive"
        >
          <CircleAlert aria-hidden className="mt-0.5 size-4.5 shrink-0" />
          {hasil.galat}
        </p>
      )}
      <div className="flex flex-col gap-4">
        <Kolom id="email" label="Email">
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            required
            defaultValue={hasil?.email}
            className={gayaKolom}
          />
        </Kolom>
        <Kolom id="sandi" label="Kata sandi">
          <div className="relative">
            <Input
              id="sandi"
              name="sandi"
              type={tampak ? "text" : "password"}
              autoComplete="current-password"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              required
              className={`${gayaKolom} pr-12`}
            />
            <button
              type="button"
              aria-label={tampak ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              onMouseDown={tahanFokus}
              onClick={() => setTampak(!tampak)}
              className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-xl text-pandan-900/70 transition-colors [--ring:var(--color-pandan-700)] -outline-offset-6! lg:rounded-lg hover:text-pandan-900"
            >
              {tampak ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
            </button>
          </div>
        </Kolom>
      </div>
      <Button type="submit" variant="cta" size="pintu" disabled={menunggu} onMouseDown={tahanFokus} className="w-full">
        {menunggu ? "Memeriksa akun" : "Masuk"}
      </Button>
    </form>
  );
}
