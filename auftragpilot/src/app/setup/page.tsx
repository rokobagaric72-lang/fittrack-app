import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata: Metadata = { title: "Einrichtung erforderlich" };

export default function SetupPage() {
  if (isSupabaseConfigured()) redirect("/");
  return (
    <main className="mx-auto max-w-2xl space-y-6 px-4 py-16">
      <Logo />
      <h1 className="text-2xl font-semibold">Einrichtung erforderlich</h1>
      <p className="text-muted-foreground">
        Es ist noch keine Supabase-Verbindung konfiguriert. Ohne Datenbank kann AuftragPilot AI nicht starten.
      </p>
      <ol className="list-decimal space-y-2 pl-5 text-sm">
        <li>
          Kopieren Sie <code className="rounded bg-muted px-1">.env.example</code> nach{" "}
          <code className="rounded bg-muted px-1">.env.local</code>.
        </li>
        <li>
          Lokal: <code className="rounded bg-muted px-1">npm run db:start</code> ausführen und die ausgegebenen
          Schlüssel eintragen – oder ein Supabase-Projekt anlegen und dessen URL/Keys verwenden.
        </li>
        <li>Entwicklungsserver neu starten.</li>
      </ol>
      <p className="text-sm text-muted-foreground">Details: README.md, Abschnitt „Schnellstart“.</p>
    </main>
  );
}
