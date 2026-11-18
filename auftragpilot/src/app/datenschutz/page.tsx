import type { Metadata } from "next";
import Link from "next/link";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Logo } from "@/components/brand/logo";

export const metadata: Metadata = { title: "Datenschutzhinweise" };

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-12 text-sm leading-relaxed">
      <Link href="/">
        <Logo />
      </Link>
      <h1 className="text-2xl font-semibold">Datenschutzhinweise (Entwurf)</h1>
      <Alert variant="warning">
        <AlertDescription>
          Dieser Text ist eine technische Vorlage und ersetzt keine Rechtsberatung. Vor dem produktiven Einsatz müssen
          Datenschutzerklärung, Auftragsverarbeitungsverträge (AVV) und Informationspflichten fachlich geprüft werden.
        </AlertDescription>
      </Alert>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Welche Daten verarbeitet AuftragPilot AI?</h2>
        <p>
          Kontaktdaten von Kontoinhabern und Mitarbeitern (Name, E-Mail), Kundenanfragen (Name, Telefonnummer, Adresse,
          Anliegen), Anrufmetadaten (Zeitpunkt, Dauer, Status) sowie Gesprächszusammenfassungen. Gesprächstranskripte
          werden nur gespeichert, wenn eine rechtmäßige Erfassung dokumentiert ist, und standardmäßig nach 30 Tagen
          gelöscht.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Grundsätze</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Datenminimierung: keine Audioaufzeichnungen, keine Roh-Webhook-Payloads.</li>
          <li>Mandantentrennung: Jeder Betrieb sieht ausschließlich seine eigenen Daten.</li>
          <li>Transparenz: KI-Telefonie erfordert einen Hinweis an Anrufende.</li>
          <li>Aufbewahrung: konfigurierbare Löschfristen; Datenexport und Workspace-Löschung jederzeit möglich.</li>
          <li>Keine automatische verbindliche Auftragszusage durch KI.</li>
        </ul>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Ihre Rechte</h2>
        <p>
          Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit und Widerspruch. Inhaber können unter
          Einstellungen → Datenschutz einen vollständigen Export erstellen oder den Workspace löschen.
        </p>
      </section>
    </main>
  );
}
