"use client";

import { cn } from "cn";
import { PanelLeftIcon } from "lucide-react";
import { Slot } from "radix-ui";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ComponentProps,
  type CSSProperties,
} from "react";
import { KUKI_BILAH } from "@/lib/batas";
import { Button } from "./button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";

const SETAHUN = 60 * 60 * 24 * 365;

const SidebarContext = createContext<{ buka: boolean; ganti: () => void } | null>(null);

function useSidebar() {
  const isi = useContext(SidebarContext);
  if (!isi) throw new Error("useSidebar harus dipakai di dalam SidebarProvider.");
  return isi;
}

/** Lebar bilah samping disimpan di cookie, supaya server langsung menggambar ukuran yang benar. Pintasannya Ctrl+B. */
function SidebarProvider({ defaultOpen, className, children, ...props }: ComponentProps<"div"> & { defaultOpen: boolean }) {
  const [buka, setBuka] = useState(defaultOpen);
  const ganti = useCallback(() => setBuka((b) => !b), []);

  useEffect(() => {
    document.cookie = `${KUKI_BILAH}=${buka}; path=/admin; max-age=${SETAHUN}; samesite=lax`;
  }, [buka]);

  useEffect(() => {
    const tekan = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "b" || !(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey) return;
      e.preventDefault();
      ganti();
    };
    window.addEventListener("keydown", tekan);
    return () => window.removeEventListener("keydown", tekan);
  }, [ganti]);

  const isi = useMemo(() => ({ buka, ganti }), [buka, ganti]);
  return (
    <SidebarContext value={isi}>
      <TooltipProvider delayDuration={0}>
        <div
          data-slot="sidebar-wrapper"
          data-state={buka ? "expanded" : "collapsed"}
          style={{ "--sidebar-width": "15.5rem", "--sidebar-width-icon": "4.5rem" } as CSSProperties}
          className={cn("group/sidebar-wrapper flex min-h-svh w-full", className)}
          {...props}
        >
          {children}
        </div>
      </TooltipProvider>
    </SidebarContext>
  );
}

/** Mulai layar 1024 piksel. Di bawah itu dashboard memakai menu bawah. */
function Sidebar({ className, children, ...props }: ComponentProps<"aside">) {
  const { buka } = useSidebar();
  return (
    <aside
      data-slot="sidebar"
      data-collapsed={buka ? undefined : ""}
      className={cn(
        "group/sidebar sticky top-0 hidden h-svh w-(--sidebar-width) shrink-0 flex-col overflow-hidden bg-sidebar text-sidebar-foreground transition-[width] duration-200 ease-oven data-collapsed:w-(--sidebar-width-icon) lg:flex",
        className,
      )}
      {...props}
    >
      {children}
    </aside>
  );
}

function SidebarTrigger({ className, ...props }: ComponentProps<typeof Button>) {
  const { buka, ganti } = useSidebar();
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Bilah samping"
      aria-expanded={buka}
      className={cn("hidden lg:inline-flex", className)}
      onClick={ganti}
      {...props}
    >
      <PanelLeftIcon />
    </Button>
  );
}

function SidebarMenu({ className, ...props }: ComponentProps<"ul">) {
  return <ul data-slot="sidebar-menu" className={cn("grid gap-1", className)} {...props} />;
}

const gayaMenu =
  "relative flex h-11 w-full items-center gap-3 rounded-lg px-3 text-left font-medium whitespace-nowrap transition-colors hover:bg-sidebar-accent/60 aria-[current=page]:bg-sidebar-accent aria-[current=page]:font-semibold data-[state=open]:bg-sidebar-accent/60 [&>svg]:size-5 [&>svg]:shrink-0";

/** Saat bilahnya diciutkan, tulisannya disembunyikan dari mata tetapi tetap dibaca pembaca layar. */
function SidebarMenuButton({
  asChild = false,
  tooltip,
  className,
  ...props
}: ComponentProps<"button"> & { asChild?: boolean; tooltip: string }) {
  const { buka } = useSidebar();
  const Comp = asChild ? Slot.Root : "button";
  const tombol = (
    <Comp
      data-slot="sidebar-menu-button"
      type={asChild ? undefined : "button"}
      className={cn(gayaMenu, "group-data-collapsed/sidebar:w-10", className)}
      {...props}
    />
  );
  return (
    <Tooltip>
      <TooltipTrigger asChild>{tombol}</TooltipTrigger>
      <TooltipContent side="right" hidden={buka}>
        {tooltip}
      </TooltipContent>
    </Tooltip>
  );
}

export { Sidebar, SidebarMenu, SidebarMenuButton, SidebarProvider, SidebarTrigger, useSidebar };
