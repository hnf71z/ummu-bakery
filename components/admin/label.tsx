import { cn } from "cn";
import {
  ChefHat,
  CircleCheck,
  CircleX,
  Clock,
  Globe,
  MessageCircle,
  Phone,
  ShoppingBag,
  Store,
  Truck,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { ComponentProps } from "react";
import { Badge } from "@/components/ui/badge";
import { labelStatus, type AsalPesanan, type CaraTerima, type StatusPesanan } from "@/lib/jenis";

export const rupaStatus: Record<
  StatusPesanan,
  { pendek: string; Ikon: LucideIcon; varian: ComponentProps<typeof Badge>["variant"] }
> = {
  pending: { pendek: "Menunggu", Ikon: Clock, varian: "warning" },
  dibayar: { pendek: "Dibayar", Ikon: Wallet, varian: "accent" },
  disiapkan: { pendek: "Disiapkan", Ikon: ChefHat, varian: "tegas" },
  selesai: { pendek: "Selesai", Ikon: CircleCheck, varian: "secondary" },
  batal: { pendek: "Dibatalkan", Ikon: CircleX, varian: "destructive" },
};

export const ikonCara: Record<CaraTerima, LucideIcon> = { kirim: Truck, ambil: ShoppingBag };
export const ikonAsal: Record<AsalPesanan, LucideIcon> = {
  situs: Globe,
  whatsapp: MessageCircle,
  telepon: Phone,
  toko: Store,
};

export function LabelStatus({ status, pendek = false }: { status: StatusPesanan; pendek?: boolean }) {
  const { Ikon, varian, pendek: singkat } = rupaStatus[status];
  return (
    <Badge variant={varian}>
      <Ikon aria-hidden />
      {pendek ? singkat : labelStatus[status]}
    </Badge>
  );
}

/** Ikon abu-abu dengan tulisan, misalnya truk dan "Dikirim 22 Des". */
export function DenganIkon({ Ikon, className, children, ...props }: ComponentProps<"span"> & { Ikon: LucideIcon }) {
  return (
    <span className={cn("inline-flex items-center gap-1.75 align-middle text-[0.9375rem] leading-snug font-medium", className)} {...props}>
      <Ikon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      {children}
    </span>
  );
}

/** Satu baris nota: nama di kiri, angka di kanan. */
export function Rincian({
  kiri,
  kanan,
  tebal = false,
  className,
}: {
  kiri: string;
  kanan: string;
  tebal?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-baseline justify-between gap-4", tebal && "font-semibold", className)}>
      <dt className="min-w-0 wrap-anywhere">{kiri}</dt>
      <dd className={cn("shrink-0 text-right tabular-nums", tebal ? "text-[1.0625em] font-bold" : "font-medium")}>{kanan}</dd>
    </div>
  );
}

/** Kotak kecil berisi ikon di depan satu keterangan. */
export function KotakIkon({ Ikon, className }: { Ikon: LucideIcon; className?: string }) {
  return (
    <span aria-hidden className={cn("grid size-10 shrink-0 place-items-center rounded-lg bg-secondary", className)}>
      <Ikon className="size-5" />
    </span>
  );
}
