import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-lg font-semibold whitespace-nowrap transition-[background-color,border-color,color,translate] duration-150 active:translate-y-px disabled:pointer-events-none disabled:bg-muted disabled:text-muted-foreground aria-busy:cursor-progress [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/88",
        /** Kuning mentega. Hanya untuk Catat pesanan dan halaman masuk. */
        cta: "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/88",
        outline: "border border-border bg-card text-foreground shadow-kartu hover:bg-accent hover:text-accent-foreground",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "text-foreground hover:bg-accent hover:text-accent-foreground",
      },
      size: {
        default: "h-11 px-4 text-[0.9375rem] has-[>svg]:px-3 lg:h-10",
        sm: "h-11 px-4 text-sm has-[>svg]:px-3 lg:h-9",
        lg: "h-12 px-6 text-base",
        isian: "h-11 px-4 text-[0.9375rem]",
        /** Halaman masuk. */
        pintu: "h-13 rounded-xl px-6 text-[1.0625rem] lg:h-12 lg:rounded-lg lg:text-base",
        icon: "size-11 lg:size-10",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  type,
  ...props
}: ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      data-slot="button"
      type={asChild ? undefined : (type ?? "button")}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
