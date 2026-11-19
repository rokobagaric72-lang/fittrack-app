# AuftragPilot AI

KI-Büroassistent für deutsche SHK-Handwerksbetriebe (Sanitär, Heizung, Klima): Kundenanfragen erfassen, Anrufe organisieren, Leads verwalten, Rückrufe und Termine planen, Angebote nachverfolgen.

Multi-Tenant-SaaS mit **Next.js 16 (App Router, TypeScript)**, **Tailwind CSS v4 + shadcn/ui**, **Supabase** (PostgreSQL, Auth, Row Level Security), **Zod**, **React Hook Form**, **Recharts**, **Stripe** (Testmodus), **Resend**, optional **n8n** und **Anthropic Claude**.

> Echte Telefonie findet erst statt, wenn ein externer Telefonieanbieter über den signierten Webhook angebunden und getestet ist. Ohne Anbieter gibt es einen klar gekennzeichneten Demo-Modus.

---

## Schnellstart für Einsteiger (lokal, ca. 15 Minuten)

### 1. Voraussetzungen installieren

| Programm | Wofür | Download |
|---|---|---|
| **Node.js ≥ 20.9** (empfohlen 22) | führt die App aus | <https://nodejs.org> |
| **Docker Desktop** | lokale Supabase-Datenbank | <https://www.docker.com/products/docker-desktop> |
| **Git** | Code herunterladen | <https://git-scm.com> |

Prüfen im Terminal: `node -v`, `docker info`, `git --version`.

### 2. Projekt holen und Abhängigkeiten installieren

```bash
git clone <repository-url>
cd <repository>/auftragpilot
npm install
```

### 3. Lokale Datenbank starten

Docker Desktop muss laufen. Dann:

```bash
npm run db:start      # lädt beim ersten Mal einige Docker-Images (dauert ein paar Minuten)
npm run db:status     # zeigt URL und Schlüssel an
```

Die Migrationen in `supabase/migrations/` werden automatisch angewendet.

### 4. Umgebungsvariablen anlegen

```bash
cp .env.example .env.local
```

In `.env.local` eintragen (Werte aus `npm run db:status`):

```
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<ANON_KEY bzw. PUBLISHABLE_KEY>
SUPABASE_SERVICE_ROLE_KEY=<SERVICE_ROLE_KEY bzw. SECRET_KEY>
APP_ENCRYPTION_KEY=<Ausgabe von: openssl rand -base64 32>
CRON_SECRET=<Ausgabe von: openssl rand -hex 24>
```

Alles andere kann leer bleiben – die App zeigt nicht konfigurierte Integrationen als „Nicht verbunden“.

### 5. App starten

```bash
npm run dev
```

Öffnen Sie <http://localhost:3000> → **Registrieren** → Betrieb einrichten → fertig. (Lokal ist keine E-Mail-Bestätigung nötig; Bestätigungs-/Reset-Mails landen in Mailpit: <http://127.0.0.1:54324>.)

Tipp: Auf dem Dashboard können Inhaber **„Demo-Daten laden“** – alle Beispieldaten sind als „Demo“ markiert und jederzeit wieder entfernbar. Unter **KI-Telefonassistent** lässt sich der Telefonie-Demo-Modus einrichten und ein Testanruf simulieren.

### 6. Plattform-Admin werden (optional)

```bash
npm run admin:grant -- ihre@email.de
```

Danach erscheint „Plattform-Admin“ in der Navigation (`/admin`).

---

## Befehle

| Befehl | Beschreibung |
|---|---|
| `npm run dev` | Entwicklungsserver |
| `npm run build` / `npm start` | Produktions-Build / -Server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript-Prüfung (inkl. Routen-Typen) |
| `npm test` | Unit- und Integrationstests (Integrationstests benötigen laufendes Supabase) |
| `npm run check` | Lint + Typecheck + Tests |
| `npm run test:e2e` | Browser-Smoke-Test gegen laufende App (`BASE_URL`, Standard `http://localhost:3000`) |
| `node tests/e2e/flows.cjs` | Erweiterte E2E-Abläufe (Telefonie-Demo, Einladung, Mandantentrennung, Admin) |
| `npm run db:start` / `db:stop` / `db:reset` | Lokales Supabase starten / stoppen / neu aufsetzen |
| `npm run db:types` | TypeScript-Typen aus dem Schema erzeugen |
| `npm run admin:grant -- <email>` | Plattform-Admin-Recht vergeben |

Hinweis E2E: Registrierungen sind auf 5 pro Stunde und IP begrenzt (Rate Limit). Bei wiederholten Testläufen den Server neu starten.

---

## Benötigte Accounts und Umgebungsvariablen

| Dienst | Pflicht? | Variablen | Anleitung |
|---|---|---|---|
| Supabase | **ja** | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | lokal per Docker oder supabase.com |
| App-Sicherheit | **ja** | `APP_ENCRYPTION_KEY`, `CRON_SECRET`, `NEXT_PUBLIC_APP_URL` | selbst erzeugen |
| Anthropic (KI) | nein | `LLM_PROVIDER=anthropic`, `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL` | console.anthropic.com |
| Resend (E-Mail) | nein | `RESEND_API_KEY`, `EMAIL_FROM` | resend.com (Domain verifizieren) |
| Stripe (Abos) | nein | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_*`, `STRIPE_ALLOW_LIVE` | dashboard.stripe.com (Testmodus) |
| n8n | nein | in der App konfiguriert | eigene n8n-Instanz |
| Telefonieanbieter | nein | in der App konfiguriert (Webhook + Secret) | siehe docs/INTEGRATIONEN.md |
| Vercel | für Hosting | – | docs/DEPLOYMENT.md |

**Niemals** echte Schlüssel committen. `.env.local` ist per `.gitignore` ausgeschlossen. Der Service-Role-Schlüssel darf nie in Variablen mit `NEXT_PUBLIC_` stehen.

---

## Projektstruktur

```
auftragpilot/
├─ supabase/migrations/   Schema, RLS, Trigger, RPCs
├─ src/app/               Seiten (App Router) und API-Routen (Webhooks, Cron, Export)
├─ src/components/        UI (shadcn/ui in components/ui) und Feature-Komponenten
├─ src/config/            Pläne/Preise, Labels, Navigation, Diagrammfarben
├─ src/lib/               Datum/Zeitzone, Format, Rate Limit, Supabase-Clients
├─ src/server/            Auth-Kontext, Server Actions, Abfragen, Dienste (server-only)
├─ src/integrations/      telephony, llm, n8n, email, stripe, calendar
├─ src/validation/        Zod-Schemas
├─ tests/                 unit, integration (gegen Supabase), e2e (Playwright)
└─ docs/                  Architektur, Integrationen, Datenschutz, Deployment, Plan
```

Weiterführend: [Architektur & ADRs](docs/ARCHITEKTUR.md) · [Integrationen](docs/INTEGRATIONEN.md) · [Datenschutz](docs/DATENSCHUTZ.md) · [Deployment](docs/DEPLOYMENT.md) · [Implementierungsplan](docs/IMPLEMENTIERUNGSPLAN.md)

---

## Fehlerbehebung

| Problem | Lösung |
|---|---|
| Weiterleitung auf `/setup` | Supabase-Variablen in `.env.local` fehlen → Schritt 4, Server neu starten |
| `npm run db:start` schlägt fehl | Docker Desktop starten; `npx supabase stop` und erneut versuchen |
| „Zu viele Versuche“ | Rate Limit greift; kurz warten bzw. Dev-Server neu starten |
| Telefonie „Einrichten“ deaktiviert | `SUPABASE_SERVICE_ROLE_KEY` und `APP_ENCRYPTION_KEY` setzen |
| Demo-Anruf: „Webhook-Endpunkt nicht erreichbar“ | `NEXT_PUBLIC_APP_URL` muss auf die laufende App zeigen |
| Integrationstests werden übersprungen | Supabase läuft nicht oder `.env.local` fehlt |
