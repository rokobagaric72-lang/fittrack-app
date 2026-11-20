"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/admin", label: "Übersicht" },
  { href: "/admin/betriebe", label: "Betriebe" },
  { href: "/admin/benutzer", label: "Benutzer" },
  { href: "/admin/fehler", label: "Integrationsfehler" },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="inline-flex gap-0.5 overflow-x-auto rounded-full bg-black/[0.06] p-[3px]">
      {ITEMS.map((i) => (
        <Link key={i.href} href={i.href} aria-current={pathname === i.href ? "page" : undefined}
          className={cn("rounded-full px-3.5 py-1.5 text-[14px] font-medium whitespace-nowrap transition-all", pathname === i.href ? "bg-white text-foreground shadow-[0_1px_3px_rgba(0,0,0,0.12)]" : "text-muted-foreground hover:text-foreground")}>
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
