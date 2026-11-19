# Datenschutz- und Sicherheitskonzept (technisch)

> **Wichtig:** Dieses Dokument beschreibt die technische Umsetzung. Es ersetzt keine Rechtsberatung. Vor dem produktiven Einsatz müssen Datenschutzerklärung, Verzeichnis von Verarbeitungstätigkeiten, Auftragsverarbeitungsverträge (Supabase, Vercel, Anthropic, Resend, Stripe, Telefonieanbieter), Informationspflichten bei KI-Telefonie (EU-AI-Act-Transparenzpflichten), ggf. eine DSFA sowie die Aufbewahrungsfristen fachlich geprüft werden.

## Datenkategorien und Zweck

| Daten | Zweck | Speicherort | Standard-Löschung |
|---|---|---|---|
| Konto (Name, E-Mail, Telefon) | Anmeldung, Zusammenarbeit | `auth.users`, `profiles` | bei Kontolöschung |
| Kundenanfragen (Name, Telefon, E-Mail, Adresse, Anliegen) | Bearbeitung der Anfrage | `leads` | abgeschlossene Leads nach `data_retention_days` (730) |
| Anrufmetadaten + Zusammenfassung | Nachverfolgung | `calls` | nach `data_retention_days` |
| Transkripte | nur bei Einwilligung | `calls.transcript` | nach `transcript_retention_days` (30) |
| Benachrichtigungen | Hinweise | `notifications` | gelesene nach 90 Tagen |
| Webhook-Protokoll (nur Hash, kein Inhalt) | Idempotenz, Fehleranalyse | `webhook_events` | nach 90 Tagen |
| Audit-Log (keine Inhaltsdaten) | Nachvollziehbarkeit | `audit_logs` | manuell / Konzept festlegen |

## Umgesetzte Grundsätze

- **Datenminimierung:** keine Audioaufzeichnungen; keine Roh-Payloads; Transkripte standardmäßig deaktiviert und doppelt abgesichert (Einstellung + `transcript_consent`, DB-Constraint); n8n-Ereignisse enthalten nur IDs; E-Mails enthalten keine Kundendaten.
- **Transparenz bei KI-Telefonie:** Pflichtfeld „KI-Hinweis“ (muss „KI“ benennen) wird über die Konfigurationsschnittstelle an den Anbieter gegeben.
- **Keine automatisierten verbindlichen Entscheidungen:** KI-Ergebnisse sind Vorschläge; Notfälle und unsichere Angaben erzwingen `needs_review`; Termine gelten erst mit dokumentierter Kundenbestätigung als gebucht (DB-Constraint); Nachfass-Nachrichten werden nur als Entwurf erzeugt.
- **Mandantentrennung:** RLS + Composite Foreign Keys + serverseitige Prüfung (siehe ARCHITEKTUR.md).
- **Betroffenenrechte:** Datenexport (JSON, Art. 20), Berichtigung über die UI, Löschung von Leads, Workspace und Konto; Widerruf der E-Mail-Einwilligung.
- **Löschkonzept:** `purge_expired_data()` täglich via `/api/cron/retention`; Fristen pro Workspace konfigurierbar.
- **Sicherheit:** TLS (Hosting), Passwort-Mindestlänge 10, Rate Limiting, CSP und Sicherheits-Header, signierte Webhooks mit Replay-Schutz, verschlüsselte Integrations-Secrets (AES-256-GCM), Service-Role-Schlüssel nur serverseitig, Logs ohne personenbezogene Daten, Audit-Log für sicherheitsrelevante Aktionen.

## Empfehlungen vor dem Go-live

1. Supabase-Projekt in einer EU-Region (z. B. Frankfurt) anlegen; Vercel-Funktionen in `fra1` betreiben.
2. Supabase-Auth: E-Mail-Bestätigung aktivieren, eigene SMTP-Konfiguration, Passwortrichtlinie, ggf. MFA.
3. Rate Limiting auf geteilten Speicher (z. B. Upstash Redis) umstellen.
4. Backups/Point-in-Time-Recovery aktivieren und Wiederherstellung testen.
5. Aufbewahrungsfrist für Audit-Logs festlegen.
6. Penetrationstest bzw. Sicherheitsreview durchführen.
