import { LegalPage } from "@/components/legal-page";

export const metadata = { title: "Impressum" };

// HINWEIS: Platzhalter in <mark> vor dem Livegang durch die echten Angaben ersetzen (§ 5 DDG).
export default function ImpressumPage() {
  return (
    <LegalPage title="Impressum">
      <section>
        <h2>Angaben gemäß § 5 DDG</h2>
        <p>
          Mokkabaz<br />
          Inhaber: <mark>[Vor- und Nachname des Inhabers]</mark><br />
          Darmstädter Str. 12<br />
          64521 Groß-Gerau
        </p>
      </section>
      <section>
        <h2>Kontakt</h2>
        <p>
          Telefon: <mark>[Telefonnummer]</mark><br />
          E-Mail: <mark>[E-Mail-Adresse]</mark>
        </p>
      </section>
      <section>
        <h2>Umsatzsteuer-ID</h2>
        <p>Umsatzsteuer-Identifikationsnummer gemäß § 27 a UStG: <mark>[USt-IdNr., falls vorhanden]</mark></p>
      </section>
      <section>
        <h2>Verbraucherstreitbeilegung</h2>
        <p>Wir sind nicht bereit oder verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.</p>
      </section>
    </LegalPage>
  );
}
