"use client";

import { cn } from "cn";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import type { ComponentProps } from "react";
import { gayaDaftar, gayaPilihan } from "./tabs";

function RadioGroup({ className, ...props }: ComponentProps<typeof RadioGroupPrimitive.Root>) {
  return <RadioGroupPrimitive.Root data-slot="radio-group" className={cn("grid gap-2.5", className)} {...props} />;
}

/** Pilihan berbentuk kartu: seluruh kartunya bisa ditekan. */
function RadioCard({
  className,
  judul,
  keterangan,
  ...props
}: Omit<ComponentProps<typeof RadioGroupPrimitive.Item>, "children"> & { judul: string; keterangan: string }) {
  return (
    <RadioGroupPrimitive.Item
      data-slot="radio-card"
      className={cn(
        "group/radio flex items-start gap-2.5 rounded-[0.625rem] border border-border bg-card p-3.5 text-left transition-colors hover:border-input data-[state=checked]:border-indicator data-[state=checked]:bg-accent data-[state=checked]:ring-1 data-[state=checked]:ring-indicator",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden
        className="grid size-5 shrink-0 place-items-center rounded-full border-[1.5px] border-input bg-card group-data-[state=checked]/radio:border-indicator group-data-[state=checked]/radio:bg-indicator"
      >
        <RadioGroupPrimitive.Indicator className="size-2 rounded-full bg-card" />
      </span>
      <span className="grid gap-0.75">
        <span className="text-[0.9375rem] leading-snug font-semibold">{judul}</span>
        <span className="text-sm text-muted-foreground">{keterangan}</span>
      </span>
    </RadioGroupPrimitive.Item>
  );
}

/** Pilihan tunggal yang bentuknya seperti TabsList. Dipakai untuk isian, karena tab hanya untuk berpindah isi. */
function RadioSegments({
  className,
  pilihan,
  ...props
}: Omit<ComponentProps<typeof RadioGroupPrimitive.Root>, "children"> & {
  pilihan: { nilai: string; label: string; jumlah?: number }[];
}) {
  return (
    <RadioGroupPrimitive.Root data-slot="radio-segments" orientation="horizontal" className={cn(gayaDaftar, className)} {...props}>
      {pilihan.map(({ nilai, label, jumlah }) => (
        <RadioGroupPrimitive.Item
          key={nilai}
          value={nilai}
          className={cn(
            gayaPilihan,
            "data-[state=checked]:bg-tab-active data-[state=checked]:text-foreground data-[state=checked]:shadow-kartu max-sm:flex-1 max-sm:px-2 max-[22.5rem]:gap-1 max-[22.5rem]:px-1 max-[22.5rem]:text-[0.8125rem]",
          )}
        >
          {label}
          {jumlah !== undefined && <span className="tabular-nums">{jumlah}</span>}
        </RadioGroupPrimitive.Item>
      ))}
    </RadioGroupPrimitive.Root>
  );
}

export { RadioCard, RadioGroup, RadioSegments };
