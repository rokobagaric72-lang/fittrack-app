"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/einstellungen", label: "Unternehmen" },
  { href: "/einstellungen/oeffnungszeiten", label: "Öffnungszeiten" },
  { href: "/einstellungen/team", label: "Team & Rollen" },
  { href: "/einstellungen/benachrichtigungen", label: "Benachrichtigungen" },
  { href: "/einstellungen/integrationen", label: "Integrationen" },
  { href: "/einstellungen/datenschutz", label: "Datenschutz" },
  { href: "/einstellungen/konto", label: "Konto" },
];

export function SettingsNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Einstellungen" className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
      <ul className="flex gap-1 lg:flex-col">
        {ITEMS.map((i) => {
          const active = pathname === i.href;
          return (
            <li key={i.href}>
              <Link
                href={i.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "block rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap",
                  active ? "bg-card text-foreground shadow-xs ring-1 ring-border" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {i.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
