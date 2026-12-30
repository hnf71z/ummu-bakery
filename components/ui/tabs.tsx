"use client";

import { cn } from "cn";
import { Tabs as TabsPrimitive } from "radix-ui";
import type { ComponentProps } from "react";

const gayaDaftar = "inline-flex h-11 w-fit max-w-full items-stretch gap-0.5 rounded-[0.625rem] bg-secondary p-[3px]";
const gayaPilihan =
  "relative inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 text-[0.9375rem] leading-none font-semibold whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground data-[state=active]:bg-tab-active data-[state=active]:text-foreground data-[state=active]:shadow-kartu";

function Tabs({ className, ...props }: ComponentProps<typeof TabsPrimitive.Root>) {
  return <TabsPrimitive.Root data-slot="tabs" className={cn("flex flex-col gap-4", className)} {...props} />;
}

function TabsList({ className, ...props }: ComponentProps<typeof TabsPrimitive.List>) {
  return <TabsPrimitive.List data-slot="tabs-list" className={cn(gayaDaftar, className)} {...props} />;
}

function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return <TabsPrimitive.Trigger data-slot="tabs-trigger" className={cn(gayaPilihan, className)} {...props} />;
}

function TabsContent({ className, ...props }: ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content data-slot="tabs-content" className={cn("flex-1", className)} {...props} />;
}

export { gayaDaftar, gayaPilihan, Tabs, TabsContent, TabsList, TabsTrigger };
