import {
  Bell,
  Bot,
  CalendarDays,
  CreditCard,
  FileText,
  LayoutGrid,
  Phone,
  PhoneCall,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";

/** `tile` = Farbe der Icon-Kachel (iOS-Systemfarben). */
export type NavItem = { href: string; label: string; icon: LucideIcon; tile: string; ownerOnly?: boolean };

export const NAV_MAIN: NavItem[] = [
  { href: "/dashboard", label: "Übersicht", icon: LayoutGrid, tile: "bg-ios-blue" },
  { href: "/anrufe", label: "Anrufe", icon: Phone, tile: "bg-ios-green" },
  { href: "/leads", label: "Leads", icon: Users, tile: "bg-ios-orange" },
  { href: "/termine", label: "Termine", icon: CalendarDays, tile: "bg-ios-red" },
  { href: "/rueckrufe", label: "Rückrufe", icon: PhoneCall, tile: "bg-ios-teal" },
  { href: "/angebote", label: "Angebote", icon: FileText, tile: "bg-ios-indigo" },
];

export const NAV_SECONDARY: NavItem[] = [
  { href: "/benachrichtigungen", label: "Mitteilungen", icon: Bell, tile: "bg-ios-pink" },
  { href: "/assistent", label: "KI-Assistent", icon: Bot, tile: "bg-ios-purple" },
  { href: "/einstellungen", label: "Einstellungen", icon: Settings, tile: "bg-ios-gray" },
  { href: "/abonnement", label: "Abonnement", icon: CreditCard, tile: "bg-ios-green", ownerOnly: true },
];
