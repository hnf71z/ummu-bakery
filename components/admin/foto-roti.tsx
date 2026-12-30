import { cn } from "cn";
import { Croissant } from "lucide-react";
import Image from "next/image";
import type { Produk } from "@/lib/jenis";

/** Foto roti di atas alas terang. Produk yang belum difoto memakai gambar roti sederhana. */
export function FotoRoti({
  produk,
  sizes,
  segera = false,
  className,
}: {
  produk: Pick<Produk, "foto_url">;
  sizes: string;
  /** Untuk foto besar yang langsung terlihat saat halaman dibuka. */
  segera?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("relative grid shrink-0 place-items-center overflow-hidden rounded-[0.625rem] bg-media", className)}>
      {produk.foto_url ? (
        <Image src={produk.foto_url} alt="" fill sizes={sizes} loading={segera ? "eager" : "lazy"} className="object-contain p-1" />
      ) : (
        <Croissant aria-hidden className="size-1/3 text-media-foreground" />
      )}
    </span>
  );
}
