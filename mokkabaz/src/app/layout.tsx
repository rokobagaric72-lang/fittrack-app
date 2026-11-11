import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import { ServiceWorkerRegistration } from "@/components/pwa/service-worker-registration";
import { publicEnv } from "@/lib/env";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(publicEnv.siteUrl),
  title: {
    default: "Mokkabaz – Digitale Stempelkarte",
    template: "%s · Mokkabaz",
  },
  description:
    "Die digitale Stempelkarte von Mokkabaz in Groß-Gerau. Bei jedem Besuch Stempel sammeln und Prämien genießen – ganz ohne App-Download.",
  applicationName: "Mokkabaz",
  appleWebApp: { capable: true, title: "Mokkabaz", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
  openGraph: {
    title: "Mokkabaz – Digitale Stempelkarte",
    description: "Stempel sammeln, Prämien genießen. Café Mokkabaz, Darmstädter Str. 12, Groß-Gerau.",
    locale: "de_DE",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#2b1d16",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="de" className={`${cormorant.variable} ${manrope.variable}`}>
      <body className="min-h-dvh">
        {children}
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
