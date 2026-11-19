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
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto">
      {ITEMS.map((i) => (
        <Link key={i.href} href={i.href} aria-current={pathname === i.href ? "page" : undefined}
          className={cn("rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap", pathname === i.href ? "bg-white/15 text-white" : "text-sidebar-muted hover:text-white")}>
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
