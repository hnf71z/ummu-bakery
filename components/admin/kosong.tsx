import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** Keadaan kosong: menjelaskan apa yang akan muncul di sini, dengan satu tombol untuk memulainya. */
export function Kosong({
  Ikon,
  judul,
  children,
  aksi,
}: {
  Ikon: LucideIcon;
  judul: string;
  children: ReactNode;
  aksi?: ReactNode;
}) {
  return (
    <div className="flex min-h-80 grow flex-col items-center justify-center gap-4.5 rounded-kartu border border-dashed border-input p-7 text-center">
      <span aria-hidden className="grid size-12 place-items-center rounded-lg bg-secondary">
        <Ikon className="size-5" />
      </span>
      <div className="max-w-md space-y-1">
        <h2 className="text-lg font-semibold">{judul}</h2>
        <p className="text-[0.9375rem] text-muted-foreground">{children}</p>
      </div>
      {aksi}
    </div>
  );
}
