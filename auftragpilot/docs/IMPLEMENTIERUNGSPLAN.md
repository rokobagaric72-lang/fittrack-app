# AuftragPilot AI – Implementierungsplan

Stand: November 2026 · Ziel: produktionsnahes Multi-Tenant-SaaS-MVP für SHK-Betriebe.

## Ausgangslage

Das Repository enthielt nur eine unabhängige FitTrack-PWA (Vanilla JS, Repo-Root).
AuftragPilot AI wird deshalb als eigenständiges Projekt im Unterordner `auftragpilot/`
aufgebaut. Die FitTrack-App bleibt unverändert.

## Architekturüberblick

```
auftragpilot/
├─ supabase/
│  ├─ migrations/        SQL-Migrationen (Schema, RLS, Funktionen, Trigger)
│  ├─ seed.sql           nur lokale Entwicklung (keine Produktivdaten)
│  └─ config.toml        lokaler Supabase-Stack
├─ src/
│  ├─ app/               Next.js App Router (UI-Routen + API-Route-Handler)
│  │  ├─ (auth)/         Login, Registrierung, Passwort vergessen/zurücksetzen
│  │  ├─ (app)/          geschützter Bereich (Dashboard, CRM, Anrufe, …)
│  │  ├─ admin/          Plattform-Adminbereich (separate Prüfung)
│  │  └─ api/            Webhooks (Telefonie, Stripe, n8n), Cron, Export
│  ├─ components/        UI (shadcn/ui-Basis in components/ui, Feature-Komponenten)
│  ├─ config/            zentrale Konfiguration (Pläne/Preise, Navigation, Labels)
│  ├─ lib/               querschnittliche Helfer (env, Datum/Zeitzone, Krypto, Rate-Limit)
│  ├─ server/            serverseitige Geschäftslogik & Datenzugriff (server-only)
│  │  ├─ auth/           Session, Workspace-Kontext, Rollenprüfung
│  │  ├─ actions/        Server Actions (Mutationen, Zod-validiert)
│  │  ├─ queries/        Lesezugriffe (RLS-geschützt über Nutzer-Session)
│  │  └─ services/       Webhook-Verarbeitung, Erinnerungen, Export, Demo-Daten
│  ├─ integrations/      Adapter: telephony, llm, n8n, email (Resend), stripe, calendar
│  └─ validation/        Zod-Schemas (geteilt zwischen Client und Server)
└─ tests/                Vitest: Unit- und Integrationstests (gegen lokales Supabase)
```

### Kernentscheidungen

1. **Mandantentrennung doppelt abgesichert**: Jede Geschäftstabelle hat `workspace_id`.
   Postgres Row Level Security prüft Mitgliedschaft über `is_workspace_member()`.
   Zusätzlich setzt der Server bei jeder Abfrage explizit `workspace_id` des aktiven,
   serverseitig verifizierten Workspaces. Composite Foreign Keys
   (`(workspace_id, lead_id) → leads(workspace_id, id)`) verhindern
   Verknüpfungen über Mandantengrenzen hinweg.
2. **Nutzer-Session statt Service-Role**: Normale App-Zugriffe laufen mit dem
   Nutzer-JWT (RLS greift). Der Service-Role-Schlüssel wird nur in `server-only`-Modulen
   für Webhooks, Cron, Einladungs-E-Mails und den Plattform-Adminbereich verwendet.
3. **Rollen**: `owner` (Unternehmer) und `member` (Mitarbeiter) pro Workspace;
   `is_platform_admin` im Profil (nur per SQL/Service-Role setzbar, Spaltenrechte
   entzogen) plus optionale E-Mail-Allowlist.
4. **Mutationen über Server Actions** (eingebauter CSRF-Schutz durch Origin-Prüfung),
   alle Eingaben serverseitig mit Zod validiert.
5. **Aktivitäten, Nutzung, Benachrichtigungen per DB-Trigger** – damit sie auch bei
   Webhook-Importen konsistent entstehen.
6. **Integrationen hinter Interfaces** mit klarem Status
   `not_connected | demo | configured | connected | error`. Nichts wird als „verbunden“
   angezeigt, was nicht konfiguriert und geprüft wurde.
7. **Secrets**: nur Umgebungsvariablen bzw. AES-256-GCM-verschlüsselt in
   `integration_secrets` (Tabelle ohne RLS-Policies → für Clients unsichtbar).
8. **Zeitzone**: Speicherung in UTC (`timestamptz`), Anzeige und Tagesgrenzen in
   `Europe/Berlin` (bzw. Workspace-Zeitzone).

## Phasen

| Phase | Inhalt | Prüfung |
|---|---|---|
| 1 | Projektstruktur, Designsystem, Supabase-Schema + RLS, Auth, Onboarding, Workspace-Kontext | RLS-Tests (2 Betriebe), Auth-Tests, Lint, Typecheck |
| 2 | Dashboard (echte Kennzahlen), CRM (Tabelle + Kanban), Anrufe, Termine & Rückrufe | Lead-CRUD-Tests, Build |
| 3 | Telefonie-Provider-Abstraktion, Webhook (HMAC, Idempotenz, Fehlerprotokoll), KI-Extraktion | Webhook-Tests, Extraktions-Tests |
| 4 | Einstellungen, Mitarbeiter/Einladungen, Benachrichtigungen, Angebote, Datenexport/Löschung | Tests, Build |
| 5 | Stripe (Testmodus), Adminbereich, Cron, README & Deployment-Doku | Gesamttestlauf, Build |

## Abnahmekriterien (Mapping)

- Registrierung → Onboarding → Workspace: `(auth)/registrieren`, `onboarding`, RPC `create_workspace`.
- Leads/Anrufe/Termine: CRUD-Seiten, Server Actions, RLS.
- Dashboard: ausschließlich aggregierte Live-Abfragen.
- Mandantentrennung: `tests/integration/tenant-isolation.test.ts`.
- Nicht konfigurierte Integrationen: Status-Badges „Nicht verbunden“ in Einstellungen/Integrationen.
- Lokal startbar: `npm run db:start && npm run dev` (siehe README).
