"use client";

import { cn } from "cn";
import type { ComponentProps } from "react";
import { ResponsiveContainer, Tooltip } from "recharts";

/** Wadah grafik Recharts. Ukuran awal dipakai di server, lalu disesuaikan dengan lebar kartunya. */
function ChartContainer({
  className,
  children,
  lebarAwal,
  tinggiAwal,
  ...props
}: Omit<ComponentProps<"div">, "children"> & {
  children: ComponentProps<typeof ResponsiveContainer>["children"];
  lebarAwal: number;
  tinggiAwal: number;
}) {
  return (
    <div
      data-slot="chart"
      className={cn(
        "text-xs font-medium [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-accent",
        className,
      )}
      {...props}
    >
      <ResponsiveContainer initialDimension={{ width: lebarAwal, height: tinggiAwal }}>{children}</ResponsiveContainer>
    </div>
  );
}

const ChartTooltip = Tooltip;

/** Kotak keterangan di atas grafik. */
function ChartTooltipBox({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="chart-tooltip"
      className={cn("w-44 rounded-lg bg-tooltip px-3 py-2.5 text-[0.8125rem] font-medium text-tooltip-foreground", className)}
      {...props}
    />
  );
}

export { ChartContainer, ChartTooltip, ChartTooltipBox };
