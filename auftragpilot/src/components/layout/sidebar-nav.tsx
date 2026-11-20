"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck } from "lucide-react";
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
        "group flex items-center gap-3 rounded-xl px-2.5 py-[7px] text-[15px] transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none",
        active ? "bg-sidebar-accent font-semibold text-foreground" : "text-foreground/85 hover:bg-black/[0.035]",
      )}
    >
      <span className={cn("inline-flex size-7 shrink-0 items-center justify-center rounded-[8px] text-white shadow-[inset_0_-1px_0_rgba(0,0,0,0.12)]", item.tile)}>
        <Icon className="size-[15px]" strokeWidth={2.2} />
      </span>
      <span className="flex-1 tracking-[-0.01em]">{item.label}</span>
      {badge ? (
        <span className="min-w-5 rounded-full bg-ios-red px-1.5 text-center text-[12px] leading-5 font-semibold text-white tabular">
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
      <div className="space-y-0.5">
        {NAV_MAIN.map((item) => (
          <NavLink key={item.href} item={item} active={isActive(item.href)} onNavigate={onNavigate} />
        ))}
      </div>
      <div className="space-y-0.5">
        <p className="px-2.5 pb-1.5 text-[12px] font-semibold text-sidebar-muted">Verwaltung</p>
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
            item={{ href: "/admin", label: "Plattform-Admin", icon: ShieldCheck, tile: "bg-[#1d1d1f]" }}
            active={isActive("/admin")}
            onNavigate={onNavigate}
          />
        )}
      </div>
    </nav>
  );
}
