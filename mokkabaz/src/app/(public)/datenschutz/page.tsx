import { LegalPage } from "@/components/legal-page";

export const metadata = { title: "Datenschutz" };

// HINWEIS: Vorlage – vor dem Livegang rechtlich prüfen lassen und Platzhalter (<mark>) ersetzen.
export default function DatenschutzPage() {
  return (
    <LegalPage title="Datenschutz">
      <p>
        Der Schutz Ihrer Daten ist uns wichtig. Für die digitale Stempelkarte verarbeiten wir nur die Daten, die für das
        Bonusprogramm erforderlich sind (Grundsatz der Datenminimierung, Art. 5 DSGVO).
      </p>
      <section>
        <h2>1. Verantwortlicher</h2>
        <p>
          Mokkabaz, Inhaber <mark>[Name]</mark>, Darmstädter Str. 12, 64521 Groß-Gerau, E-Mail: <mark>[E-Mail]</mark>
        </p>
      </section>
      <section>
        <h2>2. Welche Daten wir verarbeiten</h2>
        <ul>
          <li>Name und E-Mail-Adresse (Kundenkonto, Anmeldung)</li>
          <li>optional: Geburtsdatum (Geburtstagsprämie)</li>
          <li>Stempel- und Prämienhistorie mit Zeitpunkt sowie dem stempelnden Mitarbeiter</li>
          <li>technische Protokolldaten (IP-Adresse bei Mitarbeiteraktionen, Zeitstempel) zur Missbrauchsabwehr</li>
          <li>optional: Push-Abonnement Ihres Browsers (nur nach Einwilligung)</li>
        </ul>
        <p>
          Der QR-Code auf Ihrer Karte enthält <strong>keine personenbezogenen Daten</strong>, sondern nur eine zufällige,
          kurzlebige und kryptografisch signierte Kennung.
        </p>
      </section>
      <section>
        <h2>3. Zwecke und Rechtsgrundlagen</h2>
        <ul>
          <li>Durchführung des Bonusprogramms – Art. 6 Abs. 1 lit. b DSGVO (Vertrag)</li>
          <li>Newsletter und Push-Mitteilungen – Art. 6 Abs. 1 lit. a DSGVO (Einwilligung, jederzeit widerrufbar)</li>
          <li>Missbrauchs- und Betrugsabwehr, Audit-Protokoll – Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse)</li>
        </ul>
      </section>
      <section>
        <h2>4. Empfänger / Auftragsverarbeiter</h2>
        <p>
          Hosting der Anwendung: <mark>[z. B. Vercel Inc. – Region Frankfurt]</mark>. Datenbank und Anmeldung: Supabase
          (<mark>[Region, z. B. eu-central-1 Frankfurt]</mark>). Mit beiden Anbietern bestehen Verträge zur
          Auftragsverarbeitung (Art. 28 DSGVO). Push-Mitteilungen werden über den Push-Dienst Ihres Browserherstellers zugestellt.
        </p>
      </section>
      <section>
        <h2>5. Speicherdauer</h2>
        <p>
          Ihre Daten werden gespeichert, solange Ihr Kundenkonto besteht. Bei Löschung des Kontos werden Profil, Karte,
          Stempel- und Prämienhistorie sofort gelöscht. Im Audit-Protokoll verbleiben lediglich pseudonyme Einträge ohne
          Namen oder E-Mail-Adresse.
        </p>
      </section>
      <section>
        <h2>6. Ihre Rechte</h2>
        <p>
          Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit und Widerspruch
          sowie auf Widerruf erteilter Einwilligungen. Datenexport und Kontolöschung können Sie jederzeit selbst in Ihrem
          Profil durchführen. Zudem können Sie sich bei einer Aufsichtsbehörde beschweren, z. B. beim Hessischen
          Beauftragten für Datenschutz und Informationsfreiheit.
        </p>
      </section>
      <section>
        <h2>7. Cookies und lokale Speicherung</h2>
        <p>
          Wir verwenden ausschließlich technisch notwendige Cookies für die Anmeldung. Es findet kein Tracking und keine
          Werbung durch Dritte statt.
        </p>
      </section>
    </LegalPage>
  );
}
