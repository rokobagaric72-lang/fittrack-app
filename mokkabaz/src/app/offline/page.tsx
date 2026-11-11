import { Logo } from "@/components/ui/logo";

export const metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo />
      <h1 className="font-display text-3xl font-semibold">Keine Verbindung</h1>
      <p className="max-w-xs text-coffee-800/75">
        Für den QR-Code braucht Ihre Stempelkarte kurz Internet – aus Sicherheitsgründen wird er live erzeugt.
        Bitte prüfen Sie WLAN oder mobile Daten.
      </p>
    </main>
  );
}
