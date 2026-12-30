"use client";

import { cn } from "cn";
import { Progress as ProgressPrimitive } from "radix-ui";
import type { ComponentProps } from "react";

function Progress({ className, value, max = 100, ...props }: ComponentProps<typeof ProgressPrimitive.Root>) {
  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      value={value}
      max={max}
      className={cn("relative h-2 w-full overflow-hidden rounded-sm bg-secondary", className)}
      {...props}
    >
      <ProgressPrimitive.Indicator
        data-slot="progress-indicator"
        className="h-full rounded-sm bg-indicator transition-[width] duration-300"
        style={{ width: `${(100 * (value ?? 0)) / max}%` }}
      />
    </ProgressPrimitive.Root>
  );
}

export { Progress };
