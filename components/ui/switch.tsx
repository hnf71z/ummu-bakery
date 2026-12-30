"use client";

import { cn } from "cn";
import { Switch as SwitchPrimitive } from "radix-ui";
import type { ComponentProps } from "react";

/** Saklarnya setinggi 24 piksel. Lapisan ::after memperluas daerah yang bisa ditekan menjadi 44 piksel. */
function Switch({ className, ...props }: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full bg-input px-0.5 transition-colors after:absolute after:-inset-x-1 after:-inset-y-2.5 disabled:opacity-60 data-[state=checked]:bg-indicator",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="block size-5 rounded-full bg-card shadow-kartu transition-transform data-[state=checked]:translate-x-5"
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
