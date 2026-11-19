# Architektur und Entscheidungen (ADRs)

## Schichten

| Schicht | Ort | Regeln |
|---|---|---|
| UI | `src/app/**`, `src/components/**` | Server Components lesen Daten; Client Components nur für Interaktion. Keine Geheimnisse, kein Service-Role-Client. |
| Validierung | `src/validation/**` | Zod-Schemas, geteilt von Formularen (React Hook Form) und Server. Der Server validiert **immer** erneut. |
| Mutationen | `src/server/actions/**` | Server Actions (`"use server"`), jede mit `actionContext(permission)` + `parseInput` + `runAction`. |
| Lesen | `src/server/queries/**` | Mit dem Nutzer-JWT (RLS) und explizitem `workspace_id`-Filter. |
| Dienste | `src/server/services/**` | Webhook-Verarbeitung, Extraktion, Demo-Daten – testbar mit injiziertem Client. |
| Integrationen | `src/integrations/**` | Adapter hinter Interfaces: `telephony`, `llm`, `n8n`, `email`, `stripe`, `calendar`. |
| Datenbank | `supabase/migrations/**` | Schema, Constraints, RLS, Trigger, RPCs. |

## ADR-001: Mandantentrennung in der Datenbank (RLS) **und** im Server

- Jede Geschäftstabelle hat `workspace_id` (NOT NULL, FK, Index).
- RLS-Policies prüfen `is_workspace_member(workspace_id)` bzw. `is_workspace_owner(...)` (SECURITY DEFINER, `search_path=''`).
- Composite Foreign Keys `(workspace_id, lead_id) → leads(workspace_id, id)` verhindern Verknüpfungen über Mandanten hinweg – selbst bei Programmierfehlern.
- Trigger `prevent_workspace_change` macht `workspace_id` unveränderlich.
- Der aktive Workspace steht in einem httpOnly-Cookie, wird aber bei jedem Request gegen `workspace_members` verifiziert.
- Nachweis: `tests/integration/tenant-isolation.test.ts`, `tests/e2e/flows.cjs`.

## ADR-002: Service-Role nur in klar begrenzten, serverseitigen Modulen

`src/lib/supabase/admin.ts` importiert `server-only`. Verwendet ausschließlich für: Telefonie-/Stripe-Webhooks, Cron, Integrations-Secrets, Einladungsvorschau, Kontolöschung, Plattform-Admin. Alle anderen Zugriffe laufen mit dem Nutzer-JWT.

## ADR-003: Rollen und Rechte

- Workspace-Rollen `owner` (Inhaber) und `member` (Mitarbeiter); Matrix in `src/server/auth/permissions.ts`.
- Dieselben Regeln in RLS (z. B. Löschen von Leads/Angeboten/Anrufen nur Owner, Mitglieder/Einladungen nur Owner).
- Spaltenrechte: Nutzer können `profiles.is_platform_admin`, `subscriptions`, `usage_records`, `audit_logs` nicht schreiben.
- Letzter Owner ist per Trigger geschützt.
- Plattform-Admin: `profiles.is_platform_admin` (nur per Service-Role/CLI) **plus** optionale Allowlist `PLATFORM_ADMIN_EMAILS`; eigener Layout-Guard `requirePlatformAdmin()`.

## ADR-004: Abgeleitete Daten per Trigger

Aktivitäten, Nutzungszählung (`usage_records`) und In-App-Benachrichtigungen entstehen in Postgres-Triggern. Dadurch sind sie konsistent – egal ob ein Datensatz über die UI, einen Webhook oder später über eine API entsteht. Benutzer dürfen nur Notizen (`type='note'`, eigener Akteur) selbst anlegen.

## ADR-005: Dynamisches Rendering, kein `cacheComponents`

Alle App-Seiten sind nutzer- und mandantenspezifisch. Statische Shells/Caches bringen kaum Nutzen, erhöhen aber das Risiko, mandantenspezifische Daten zu cachen. Deshalb rendert jede Seite pro Request; `refresh()`/`revalidatePath` aktualisieren nach Mutationen.

## ADR-006: Integrationen ehrlich anzeigen

Status `not_connected → configured/demo → connected → error`. „Verbunden“ erst nach einem real verifizierten Ereignis (Telefonie: erstes gültig signiertes Event; n8n: erfolgreiche Zustellung). Live-Telefoniebetrieb ist im UI erst wählbar, wenn `connected`.

## ADR-007: KI nur als Vorschlag

- Austauschbares Interface `CallExtractor` (`src/integrations/llm`). Standard ohne Schlüssel: regelbasiert.
- Claude über `@anthropic-ai/sdk` mit Structured Outputs (Zod-Schema), `effort: low`, serverseitigem Refusal-Fallback (`fallbacks: "default"`).
- Jedes Ergebnis läuft durch `finalizeExtraction`: Schema-Validierung, Halluzinationsprüfung (Name/Telefon/E-Mail müssen im Text vorkommen), Pflicht zur menschlichen Prüfung bei Notfällen/Unsicherheit, Markierung möglicher Zusagen.
- Automatisch angelegte Leads haben immer `needs_review = true`.

## ADR-008: Secrets

Umgebungsvariablen (validiert in `src/server/env.ts`) oder AES-256-GCM-verschlüsselt in `integration_secrets` (Tabelle ohne RLS-Policies → für Clients unsichtbar). Secrets werden genau einmal angezeigt; danach nur ein Hinweis auf die letzten 4 Zeichen.

## ADR-009: Sicherheitsmaßnahmen im Web-Layer

- CSRF: Server Actions prüfen Origin; alle Formulare `method="post"` (kein Leaken von Eingaben in URLs vor Hydration).
- XSS: React-Escaping, keine `dangerouslySetInnerHTML`; E-Mail-Templates escapen alle Werte; CSP-Header.
- Injection: Supabase-Query-Builder (parametrisiert); Suchbegriffe werden für PostgREST-Filter bereinigt (`sanitizeSearch`).
- Open Redirect: nur relative `next`-Pfade.
- Rate Limiting: Login, Registrierung, Passwort-Reset, Einladungen, Webhooks, Export, Secret-Rotation (In-Memory; für mehrere Instanzen durch Redis ersetzen – gleiche Schnittstelle).
- Logs: strukturiert, ohne personenbezogene Daten (Schlüssel wie `email`, `phone`, `summary` werden geschwärzt).

## Datenmodell (Kurzüberblick)

```
auth.users 1─1 profiles 1─n workspace_members n─1 workspaces
workspaces 1─n leads 1─n calls / appointments / callback_tasks / offers / activities
workspaces 1─1 subscriptions, assistant_settings
workspaces 1─n integrations 1─1 integration_secrets
workspaces 1─n notifications (pro Nutzer), notification_preferences, usage_records, audit_logs, webhook_events
```
