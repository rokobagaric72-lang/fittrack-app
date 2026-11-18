"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { NAV_MAIN, NAV_SECONDARY, type NavItem } from "@/config/navigation";
import { cn } from "@/lib/utils";

function NavLink({ item, active, badge, onNavigate }: { item: NavItem; active: boolean; badge?: number; onNavigate?: () => void }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none",
        active ? "bg-sidebar-accent text-white" : "text-sidebar-muted hover:bg-sidebar-accent/60 hover:text-white",
      )}
    >
      <Icon className={cn("size-4", active ? "text-[oklch(0.82_0.08_195)]" : "")} />
      <span className="flex-1">{item.label}</span>
      {badge ? (
        <span className="rounded-full bg-[oklch(0.6_0.1_195)] px-1.5 text-[11px] font-semibold text-white tabular">
          {badge > 99 ? "99+" : badge}
        </span>
      ) : null}
    </Link>
  );
}

export function SidebarNav({
  isOwner,
  isPlatformAdmin,
  unread,
  onNavigate,
}: {
  isOwner: boolean;
  isPlatformAdmin: boolean;
  unread: number;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  return (
    <nav aria-label="Hauptnavigation" className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-4">
      <div className="space-y-1">
        {NAV_MAIN.map((item) => (
          <NavLink key={item.href} item={item} active={isActive(item.href)} onNavigate={onNavigate} />
        ))}
      </div>
      <div className="space-y-1">
        <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-sidebar-muted/70 uppercase">Verwaltung</p>
        {NAV_SECONDARY.filter((i) => !i.ownerOnly || isOwner).map((item) => (
          <NavLink
            key={item.href}
            item={item}
            active={isActive(item.href)}
            badge={item.href === "/benachrichtigungen" ? unread : undefined}
            onNavigate={onNavigate}
          />
        ))}
        {isPlatformAdmin && (
          <NavLink
            item={{ href: "/admin", label: "Plattform-Admin", icon: ShieldAlert }}
            active={isActive("/admin")}
            onNavigate={onNavigate}
          />
        )}
      </div>
    </nav>
  );
}
