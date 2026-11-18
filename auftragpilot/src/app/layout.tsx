import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "AuftragPilot AI",
    template: "%s · AuftragPilot AI",
  },
  description:
    "KI-Büroassistent für SHK-Betriebe: Anfragen erfassen, Rückrufe planen, Leads und Angebote nachverfolgen.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#13254a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}>
      <body className="min-h-full">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
