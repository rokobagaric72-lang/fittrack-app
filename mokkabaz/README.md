# MOKKABAZ – Digitale Stempelkarte

Mobile-first Web-App (PWA) für das Café **Mokkabaz**, Darmstädter Str. 12, 64521 Groß-Gerau.
Kunden sammeln Stempel per QR-Code. Das Team stempelt mit der Smartphone-Kamera, der Inhaber steuert alles über ein Admin-Dashboard.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Supabase (Postgres, Auth, RLS) · `qrcode` · `qr-scanner` · Web Push

---

## Inhalt

1. [Funktionen](#funktionen)
2. [Architektur & Sicherheit](#architektur--sicherheit)
3. [Lokale Installation](#lokale-installation)
4. [Deployment (Supabase + Vercel)](#deployment-supabase--vercel)
5. [Benötigte Zugangsdaten](#benötigte-zugangsdaten)
6. [Tests](#tests)
7. [Projektstruktur](#projektstruktur)
8. [Apple Wallet einrichten](#apple-wallet-einrichten)
9. [Erweiterungen](#erweiterungen)
10. [Checkliste vor dem Livegang](#checkliste-vor-dem-livegang)

---

## Funktionen

| Bereich | Seiten | Funktionen |
|---|---|---|
| Öffentlich | `/`, `/impressum`, `/datenschutz` | Landingpage mit aktueller Prämie & Aktionen |
| Kunde | `/registrieren`, `/anmelden`, `/karte`, `/profil` | Registrierung (Passwort **oder** Magic-Link), Empfehlungscode, digitale Stempelkarte mit Stempel-Animation, rotierender QR-Code, Prämien, Aktionen, Freunde einladen, Historie, Profil, Push-Opt-in, Datenexport, Konto löschen |
| Mitarbeiter | `/mitarbeiter/login`, `/mitarbeiter` | Kamera-Scanner (inkl. Taschenlampe), manuelle Kartencode-Eingabe, 1–n Stempel pro Scan, Sperrzeit-Anzeige, Prämien einlösen |
| Admin | `/admin/login`, `/admin`, `/admin/kunden`, `/admin/kunden/[id]`, `/admin/belohnungen`, `/admin/aktionen`, `/admin/statistiken`, `/admin/mitarbeiter`, `/admin/einstellungen`, `/admin/protokoll` | KPIs, Kundensuche, Sperren, Stempel ± mit Begründung, Gutscheine vergeben/stornieren, Prämien und Stempelanzahl festlegen, Bonusaktionen (Zeitraum + Wochentage), Teamzugänge, Rollen, Passwörter, Statistiken (7/30/90/365 Tage), Audit-Log |

**Automatisch:** Prämie bei voller Karte (Restüberhang bleibt erhalten) · In-App- und Push-Benachrichtigung · Willkommensstempel · Empfehlungsbonus für beide beim ersten Besuch · Geburtstagsprämie (täglicher Cron) · Ablaufdatum von Prämien.

---

## Architektur & Sicherheit

```
Browser (PWA) ──► Next.js (Server Components, Route Handlers, Server Actions)
                    │  prüft Sitzung (supabase.auth.getUser) + Rolle
                    │  prüft QR-Signatur (HMAC-SHA256)
                    ▼
                 Supabase Postgres
                    • RLS: Clients lesen NUR eigene Daten
                    • Schreiben nur über SECURITY-DEFINER-Funktionen (nur service_role)
                    • Ledger stamp_transactions + append-only audit_log
```

### Stempelvergabe in zwei Schritten

1. **Scan** (`POST /api/staff/scan`). Der Server prüft Signatur und Ablaufzeit des QR-Tokens. Danach verbraucht `staff_open_card()` die Nonce des Tokens und eröffnet eine **Scan-Sitzung** (5 Min. gültig). Gestempelt wird dabei noch nicht.
2. **Stempeln** (`POST /api/staff/stamp`). `staff_award_stamps()` sperrt Sitzung und Karte (`FOR UPDATE`), bucht atomar und schaltet Prämien frei.

### Schutzmechanismen

| Bedrohung | Schutz |
|---|---|
| Manipulierte / gefälschte QR-Codes | HMAC-SHA256-Signatur mit `QR_SIGNING_SECRET`, konstanter Zeitvergleich |
| Abfotografierte / alte Codes | Token läuft nach 90 s ab und erneuert sich automatisch |
| Replay-Angriffe | Jede Nonce erzeugt genau **eine** Scan-Sitzung (Unique-Constraint). Ein anderer Mitarbeiter wird abgewiesen. |
| Doppelklick / Netzwerk-Retry | `idempotency_key` (unique) pro Stempelvorgang liefert das ursprüngliche Ergebnis zurück |
| Mehrfaches Stempeln einer Sitzung | `stamped_at` pro Sitzung, Prüfung unter Zeilensperre |
| Schnelles Doppel-Scannen | Konfigurierbare Sperrzeit pro Karte (Standard 5 Min.) |
| Mehrfaches Einlösen | `UPDATE … WHERE status = 'available'` (atomar) + Scan-Sitzung erforderlich |
| Kunde manipuliert Stempel | Keine Schreibrechte auf Karten/Ledger. Spaltenrechte erlauben nur Name, Geburtstag und Newsletter. Alle RPCs sind nur für `service_role` freigegeben. |
| Rechteausweitung bei Registrierung | Rolle wird **nie** aus Metadaten übernommen. Admins können sich nicht selbst degradieren oder sperren. |
| Unberechtigte Mitarbeiter | Rollenprüfung im Code **und** erneut in jeder DB-Funktion. Gesperrte Teamkonten verlieren den Zugang sofort. |
| CSRF | Server Actions (Origin-Check von Next.js). JSON-APIs prüfen Origin und `Content-Type: application/json`. |
| Open Redirect | Nur relative `next`-Ziele |
| Nachvollziehbarkeit | `audit_log` mit Trigger gegen UPDATE/DELETE, IP, Rolle, Details. Jede Transaktion hat UUID und Zeitstempel. |

Der QR-Code enthält **keine personenbezogenen Daten**:
`MKB1.<zufällige Karten-ID>.<Ablauf>.<Nonce>.<Signatur>`

### DSGVO

- Datenminimierung: nur Name und E-Mail, Geburtstag ist optional
- Einwilligungen (Newsletter, Push) separat und widerrufbar, Änderungen werden protokolliert
- Selbstbedienung: **Datenexport als JSON** (Art. 15/20) und **Konto löschen** (Art. 17) im Profil
- Nach einer Löschung bleiben im Audit-Log nur pseudonyme IDs
- Nur technisch notwendige Cookies, kein Tracking
- Supabase-Projekt in der **EU-Region (Frankfurt)** anlegen und AV-Verträge abschließen

---

## Lokale Installation

Voraussetzungen: Node.js ≥ 20, Docker (für die Supabase-CLI).

```bash
cd mokkabaz
npm install

# 1. Supabase lokal starten (spielt Migrationen + Testdaten ein)
npx supabase start
npx supabase status   # zeigt API-URL, publishable/anon key, secret/service_role key

# 2. Umgebungsvariablen
cp .env.example .env.local
#  → NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
#  → Keys aus `supabase status` eintragen
#  → QR_SIGNING_SECRET=$(openssl rand -base64 48)

# 3. Starten
npm run dev           # http://localhost:3000
```

Die Kamera funktioniert nur über **HTTPS oder localhost**. Zum Testen mit einem echten Smartphone im WLAN z. B. `npx next dev --experimental-https` verwenden.

### Test-Zugänge (aus `supabase/seed.sql`, Passwort jeweils `Mokkabaz2026!`)

| Rolle | E-Mail |
|---|---|
| Admin | `admin@mokkabaz.test` |
| Mitarbeiter | `barista@mokkabaz.test`, `service@mokkabaz.test` |
| Kundin mit offener Prämie | `lena.schmidt@example.com` |
| + 24 weitere Kunden mit realistischer Historie (90 Tage), 1 gesperrtes Konto | |

Datenbank zurücksetzen: `npx supabase db reset`

---

## Deployment (Supabase + Vercel)

### 1. Supabase

1. Auf [supabase.com](https://supabase.com) ein Projekt in der Region **Frankfurt (eu-central-1)** anlegen.
2. Migrationen einspielen:
   ```bash
   npx supabase link --project-ref <projekt-ref>
   npx supabase db push            # spielt supabase/migrations/* ein
   ```
   **Nicht** `seed.sql` in Produktion einspielen. Stattdessen Prämien und Einstellungen im Admin anlegen (siehe Schritt 4).
3. **Authentication → URL Configuration**
   - Site URL: `https://<ihre-domain>`
   - Redirect URLs: `https://<ihre-domain>/auth/callback`, `https://<ihre-domain>/auth/confirm`
4. **Authentication → Providers → Email**: „Confirm email“ aktivieren (empfohlen).
5. **Authentication → SMTP**: eigenen SMTP-Server eintragen (z. B. Brevo, Postmark, Mailjet). Der Supabase-Standardversand ist stark limitiert.
6. Optional: unter **Authentication → Email Templates** die Texte auf Deutsch anpassen. Für „Magic Link“ und „Confirm signup“ kann dieser Link verwendet werden, damit er auch geräteübergreifend funktioniert:
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/karte`

### 2. Ersten Admin anlegen

1. Auf der Live-Seite unter `/registrieren` ein Konto für den Inhaber erstellen.
2. Im Supabase **SQL Editor** ausführen:
   ```sql
   update public.profiles set role = 'admin' where email = 'inhaber@mokkabaz.de';
   ```
3. Unter `/admin/login` anmelden. Alle weiteren Teamzugänge werden danach unter **Team & Rollen** angelegt.

### 3. Vercel

1. Repository importieren und **Root Directory** auf `mokkabaz` setzen.
2. Alle Variablen aus `.env.example` unter **Settings → Environment Variables** eintragen. `NEXT_PUBLIC_SITE_URL` ist die echte Domain.
3. Deployen. Der Cron für Geburtstagsprämien ist in `vercel.json` hinterlegt (täglich 06:00 UTC). Vercel sendet `CRON_SECRET` automatisch mit.

### 4. Programm einrichten (Admin)

- **Belohnungen**: Kartenprämie anlegen (z. B. „10 Stempel = Heißgetränk gratis“) und „Als Prämie der Stempelkarte verwenden“ anhaken
- **Einstellungen**: Sperrzeit, Max. Stempel pro Scan, Gültigkeit, Willkommens- und Empfehlungsbonus, Geburtstagsprämie
- **Aktionen**: z. B. „Doppelstempel-Dienstag“

Andere Hoster (Node-Server, Docker) funktionieren ebenfalls: `npm run build && npm start`. In diesem Fall den Cron extern aufrufen:
`curl -H "Authorization: Bearer $CRON_SECRET" https://<domain>/api/cron/birthday`

---

## Benötigte Zugangsdaten

| Variable | Woher | Pflicht |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | eigene Domain | ✔ |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API | ✔ |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | dito („Publishable key“ bzw. alter „anon key“) | ✔ |
| `SUPABASE_SECRET_KEY` | dito („Secret key“ bzw. alter „service_role key“). **Geheim!** | ✔ |
| `QR_SIGNING_SECRET` | `openssl rand -base64 48`. **Geheim!** | ✔ |
| `QR_TOKEN_TTL_SECONDS` | Standard 90 | – |
| `CRON_SECRET` | beliebiger langer Zufallswert | für Geburtstage |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | `npx web-push generate-vapid-keys` | für Push |
| `APPLE_TEAM_ID`, `APPLE_PASS_TYPE_ID`, `APPLE_PASS_CERT`, `APPLE_PASS_KEY`, `APPLE_PASS_KEY_PASSPHRASE`, `APPLE_WWDR_CERT` | Apple-Developer-Konto, siehe [Apple Wallet einrichten](#apple-wallet-einrichten) | für Apple Wallet |
| SMTP-Zugang | E-Mail-Anbieter, wird in Supabase eingetragen | für Produktion |

Ohne VAPID-Schlüssel ist Push deaktiviert. Neue Prämien erscheinen dann trotzdem in der App.

---

## Tests

```bash
npm run lint          # ESLint
npm run typecheck     # TypeScript
npm test              # Unit-Tests (QR-Signatur, Zeitzonen)
npm run test:db       # Datenbank: Migrationen, Seed, 24 Geschäftsregeln + RLS-Tests
                      # (benötigt lokales PostgreSQL mit psql/createdb, ohne Supabase)
npm run test:e2e      # End-to-End mit Playwright gegen laufende App + Supabase mit Seed
                      # (BASE_URL=http://localhost:3000, ffmpeg für die virtuelle Kamera)
```

Der E2E-Test deckt ab: Registrierung mit Empfehlungscode, Anzeige des QR-Codes, **echter Kamera-Scan** (der QR-Code wird als Video in Chromium eingespeist), Doppelklick-Schutz, Live-Aktualisierung der Kundenkarte, Replay- und Manipulationsschutz, Sperrzeit, Prämienfreischaltung, einmaliges Einlösen, Sperren und Entsperren, alle Admin-Seiten, Änderung der Stempelanzahl, Anlegen von Mitarbeitern, Rollentrennung, Profil, Datenexport und Kontolöschung. Ist Apple Wallet konfiguriert (lokal mit einem selbst erzeugten Testzertifikat), werden zusätzlich Pass-Download, Signatur, Apple-Web-Service, Wallet-Scan und Widerruf geprüft.

---

## Projektstruktur

```
mokkabaz/
├── supabase/
│   ├── migrations/      001 Schema · 002 Geschäftslogik (RPCs) · 003 RLS & Rechte · 004 Apple Wallet
│   ├── seed.sql         realistische Testdaten
│   ├── tests/           SQL-Tests (+ Auth-Stub für Postgres ohne Supabase)
│   └── config.toml
├── src/
│   ├── app/
│   │   ├── (public)/    Landingpage, Impressum, Datenschutz
│   │   ├── (auth)/      Registrieren, Anmelden
│   │   ├── (kunde)/     Karte, Profil
│   │   ├── mitarbeiter/ Login + Scanner
│   │   ├── admin/       Login + Dashboard-Seiten
│   │   ├── api/         card/*, staff/*, push/*, me/export, cron/birthday
│   │   └── auth/        callback, confirm
│   ├── components/      ui/ (Designsystem), card/, customer/, staff/, admin/, pwa/
│   ├── lib/             auth, qr-token, supabase-Clients, actions (Server Actions), push, format
│   └── proxy.ts         Session-Refresh + Login-Weiterleitungen
├── public/sw.js         Service Worker (Offline-Seite, Push)
├── e2e/flow.e2e.mjs     End-to-End-Test
└── vercel.json          Cron
```

---

## Apple Wallet einrichten

Kunden können ihre Stempelkarte auf iPhone und Mac mit **„Zu Apple Wallet hinzufügen“** speichern. Der Pass zeigt den Stempelstand mit Kaffeetassen-Grafik, die nächste Prämie, offene Prämien und einen Barcode zum Scannen. Er **aktualisiert sich automatisch**, sobald gestempelt, eingelöst oder ein Gutschein vergeben wird. Auf dem Sperrbildschirm erscheint dann z. B. „Neuer Stempelstand: 8/10 ☕“.

Der Button erscheint erst, wenn die folgenden Variablen gesetzt sind. Ohne sie ist die Funktion unsichtbar.

**Voraussetzung:** Apple-Developer-Konto (99 €/Jahr) auf den Betreiber.

1. [developer.apple.com](https://developer.apple.com/account/resources/identifiers/list/passTypeId) → *Identifiers* → **Pass Type ID** anlegen, z. B. `pass.de.mokkabaz.stempelkarte` → `APPLE_PASS_TYPE_ID`
2. Bei der Pass Type ID **Create Certificate** wählen. Die CSR dafür erzeugen mit:
   ```bash
   openssl req -new -newkey rsa:2048 -nodes -keyout pass.key -out pass.csr -subj "/CN=Mokkabaz Pass"
   ```
   Die erhaltene Datei `pass.cer` umwandeln: `openssl x509 -inform der -in pass.cer -out pass.pem`
3. Das Apple **WWDR-Zwischenzertifikat G4** von [apple.com/certificateauthority](https://www.apple.com/certificateauthority/) laden und umwandeln:
   `openssl x509 -inform der -in AppleWWDRCAG4.cer -out wwdr.pem`
4. Die **Team-ID** (oben rechts im Developer-Account) eintragen → `APPLE_TEAM_ID`
5. Variablen setzen (base64, einzeilig):
   ```bash
   APPLE_PASS_CERT=$(base64 -w0 pass.pem)
   APPLE_PASS_KEY=$(base64 -w0 pass.key)
   APPLE_WWDR_CERT=$(base64 -w0 wwdr.pem)
   ```
6. `NEXT_PUBLIC_SITE_URL` muss die öffentliche **HTTPS**-Adresse sein. Apple ruft darüber `…/api/wallet/apple/v1/…` für Updates auf.

**Sicherheit:** Ein Wallet-Pass zeigt zwangsläufig einen **festen** Barcode (`MKBW1.<Karten-ID>.<Version>.<Signatur>`). Ein frisch rotierender Code ist im Wallet nicht möglich. Deshalb erzeugt jeder Wallet-Scan eine neue Scan-Sitzung, und die Sperrzeit verhindert Mehrfachstempel. Bei Verlust des Handys kann der Admin den Pass in der Kundenansicht **widerrufen**: Der alte Barcode wird sofort ungültig, und installierte Pässe erhalten automatisch einen neuen. Die App-Karte mit dem rotierenden QR-Code bleibt die sicherste Variante.

Für den Livegang die offizielle Apple-Grafik „Add to Apple Wallet“ verwenden ([Richtlinien](https://developer.apple.com/wallet/add-to-apple-wallet-guidelines/)) und in `src/components/customer/apple-wallet-button.tsx` einsetzen.

Änderungen an der Kartenprämie (z. B. 10 → 8 Stempel) erscheinen in installierten Pässen beim nächsten Stempel dieses Kunden.

## Erweiterungen

**Google Wallet** ist noch nicht umgesetzt. Möglich wäre eine Loyalty Class/Object über die Google-Wallet-API mit demselben Wallet-Token.

**Weitere Ideen:** Newsletter-Versand an Kunden mit Einwilligung (`marketing_consent`) · mehrere Filialen (`location_id` an Scan-Sitzungen) · Prämienstufen (z. B. 5 und 10 Stempel) · Supabase Realtime statt Polling.

---

## Checkliste vor dem Livegang

- [ ] Impressum und Datenschutz: Platzhalter (gelb markiert) ersetzen und rechtlich prüfen lassen
- [ ] Supabase in der EU-Region, AV-Verträge mit Supabase und Vercel
- [ ] E-Mail-Bestätigung aktiv, eigener SMTP-Server, deutsche E-Mail-Vorlagen
- [ ] Starke, eindeutige Werte für `QR_SIGNING_SECRET` und `CRON_SECRET`
- [ ] Admin-Konto mit starkem Passwort, Testkonten **nicht** in Produktion
- [ ] Kartenprämie, Sperrzeit und Gültigkeit im Admin festlegen
- [ ] Team schulen: „Code scannen → Anzahl wählen → Stempeln“, Prämie: „Einlösen → Bestätigen“
- [ ] QR-Aufsteller an der Kasse: „Digitale Stempelkarte – jetzt registrieren“ (Link auf `/registrieren`)
