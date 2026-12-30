import { cn } from "cn";
import type { ComponentProps } from "react";

/** Dipakai bersama oleh isian teks, pemilih tanggal, dan pilihan. */
export const gayaIsian =
  "h-11 w-full min-w-0 rounded-lg border border-input bg-card px-3 text-base text-foreground transition-[border-color] placeholder:text-muted-foreground hover:border-foreground/60 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground aria-invalid:border-destructive aria-invalid:ring-1 aria-invalid:ring-destructive";

function Input({ className, type = "text", ...props }: ComponentProps<"input">) {
  return <input type={type} data-slot="input" className={cn(gayaIsian, "font-medium", className)} {...props} />;
}

export { Input };
