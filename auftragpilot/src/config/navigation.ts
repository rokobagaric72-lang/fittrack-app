import {
  Bell,
  Bot,
  CalendarDays,
  CreditCard,
  FileText,
  LayoutDashboard,
  Phone,
  PhoneCall,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; ownerOnly?: boolean };

export const NAV_MAIN: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/anrufe", label: "Anrufe", icon: Phone },
  { href: "/leads", label: "Leads", icon: Users },
  { href: "/termine", label: "Termine", icon: CalendarDays },
  { href: "/rueckrufe", label: "Rückrufe", icon: PhoneCall },
  { href: "/angebote", label: "Angebote", icon: FileText },
];

export const NAV_SECONDARY: NavItem[] = [
  { href: "/benachrichtigungen", label: "Benachrichtigungen", icon: Bell },
  { href: "/assistent", label: "KI-Telefonassistent", icon: Bot },
  { href: "/einstellungen", label: "Einstellungen", icon: Settings },
  { href: "/abonnement", label: "Abonnement", icon: CreditCard, ownerOnly: true },
];
