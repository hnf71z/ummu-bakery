"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";
import { useTemaGelap } from "@/lib/tema";

/** Isi pesannya selalu buatan sendiri lewat components/admin/pemberitahuan.tsx, jadi Sonner hanya mengatur letaknya. */
function Toaster(props: ToasterProps) {
  const gelap = useTemaGelap();
  return (
    <Sonner
      theme={gelap ? "dark" : "light"}
      position="bottom-right"
      containerAriaLabel="Pemberitahuan"
      offset={24}
      mobileOffset={{ bottom: 92, left: 12, right: 12 }}
      style={{ "--width": "27rem", fontFamily: "inherit" } as React.CSSProperties}
      {...props}
    />
  );
}

export { Toaster };
