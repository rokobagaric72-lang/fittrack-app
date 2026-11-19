# Integrationen

Alle Integrationen sind optional. Nicht konfigurierte Integrationen werden in der App als **„Nicht verbunden“** angezeigt; es werden keine externen Antworten simuliert (Ausnahme: der klar gekennzeichnete Telefonie-Demo-Modus).

## 1. Telefonie (Webhook-Format „AuftragPilot v1“)

Einrichtung: **KI-Telefonassistent → Telefonie-Anbindung → Einrichten**. Sie erhalten:

- Webhook-URL: `POST {APP_URL}/api/webhooks/telephony/{integrationId}`
- Konfigurations-URL: `GET {APP_URL}/api/integrations/telephony/{integrationId}/config` (Header `Authorization: Bearer <secret>`)
- ein Signatur-Secret (`whsec_…`, wird nur einmal angezeigt)

### Signatur

```
x-auftragpilot-signature: t=<unix-sekunden>,v1=<hex(HMAC_SHA256(secret, "<t>.<roher-body>"))>
```

Ereignisse älter als 5 Minuten werden abgelehnt (Replay-Schutz). Beispiel (Node.js):

```js
import { createHmac } from "node:crypto";
const body = JSON.stringify(event);
const t = Math.floor(Date.now() / 1000);
const sig = createHmac("sha256", process.env.SECRET).update(`${t}.${body}`).digest("hex");
await fetch(url, { method: "POST", headers: { "content-type": "application/json", "x-auftragpilot-signature": `t=${t},v1=${sig}` }, body });
```

### Payload

```json
{
  "event_id": "evt-123",                       // eindeutig je Ereignis → Idempotenz
  "type": "call.completed",                    // | "call.missed" | "voicemail.received"
  "call": {
    "external_id": "provider-call-42",         // eindeutig je Anruf
    "direction": "inbound",
    "started_at": "2026-11-18T09:15:00+01:00",
    "duration_seconds": 134,
    "caller_name": "Max Muster",               // optional
    "caller_phone": "+49 30 1234567",          // optional
    "summary": "Heizung ausgefallen …",        // optional, Grundlage der KI-Auswertung
    "transcript": "…",                         // optional, wird NUR gespeichert, wenn
    "transcript_consent": false                //   Transkripte aktiviert UND consent=true
  }
}
```

Antworten: `200 {ok, call_id}` · `200 {ok, duplicate:true}` · `401` Signatur ungültig · `400` Schema ungültig · `404` unbekannte/getrennte Integration · `429` Rate Limit · `500` Verarbeitung fehlgeschlagen (Anbieter soll erneut senden – Wiederholungen sind idempotent).

Verarbeitung: Anruf speichern → KI-/Regel-Auswertung → Lead mit Prüfpflicht anlegen → bei verpassten Anrufen Rückrufaufgabe (+30 min) → Benachrichtigungen (In-App, E-Mail nur mit Zustimmung) → n8n-Ereignis `call.received`.

### Demo-Modus

Adapter „Demo“ nutzt dasselbe Format und dieselbe Prüfung. Über „Testanruf simulieren“ sendet der Server ein signiertes Ereignis **per HTTP** an den eigenen Webhook. Erzeugte Datensätze sind als „Demo“ markiert. Es findet keine echte Telefonie statt.

### Eigenen Anbieter anbinden

Anbieter (z. B. Voice-AI-Plattformen oder Telefonanlagen) senden entweder direkt im obigen Format oder über einen n8n-Workflow, der deren Format umwandelt und signiert. Für einen nativen Adapter ein neues Objekt in `src/integrations/telephony/providers.ts` anlegen (`verify` + `parse` → `CallEvent`) und mit echten Testdaten des Anbieters prüfen. **Es sind bewusst keine anbieterspezifischen Adapter enthalten, die nicht gegen den echten Anbieter getestet wurden.**

Rechtlicher Hinweis: Der KI-Hinweistext (Einstellung „KI-Hinweis“) muss vom Anbieter zu Gesprächsbeginn ausgegeben werden. Die Konfigurations-URL liefert ihn zusammen mit Begrüßung, FAQ, Öffnungszeiten und Notfallregeln.

## 2. n8n (ausgehend)

**Einstellungen → Integrationen → n8n**: Production-URL eines n8n-Webhook-Knotens eintragen, Ereignisse wählen, „Testereignis senden“. Status wird erst nach erfolgreicher Zustellung „Verbunden“.

```json
{ "id": "uuid", "type": "lead.created", "workspace_id": "…", "occurred_at": "…", "data": { "lead_id": "…", "urgency": "high", "source": "phone" } }
```

Header: `x-auftragpilot-event`, `x-auftragpilot-timestamp`, `x-auftragpilot-signature: v1=<hex(HMAC_SHA256(secret, "<timestamp>.<body>"))>`. Ereignisse: `lead.created`, `lead.status_changed`, `call.received`, `callback.created`, `appointment.confirmed`, `integration.test`. Es werden nur IDs/Status übertragen (Datenminimierung). Fehler werden protokolliert und den Inhabern als Benachrichtigung angezeigt.

## 3. KI / LLM (Anthropic Claude)

```
LLM_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-…
ANTHROPIC_MODEL=claude-opus-5-5   # Standard; per Umgebungsvariable änderbar
```

Implementierung: `src/integrations/llm/anthropic.ts` (Structured Outputs mit Zod-Schema, `effort: low`, Beta `server-side-fallback-2026-07-01` mit `fallbacks: "default"`, damit eine Ablehnung automatisch auf ein Ausweichmodell umgeleitet wird). Bei Fehlern fällt die App auf die regelbasierte Auswertung zurück. Ohne Schlüssel bleibt die App vollständig nutzbar.

Datenschutz: Gesprächszusammenfassungen werden an Anthropic übermittelt → Auftragsverarbeitungsvertrag und Datenschutzhinweise prüfen.

## 4. E-Mail (Resend)

```
RESEND_API_KEY=re_…
EMAIL_FROM="AuftragPilot <noreply@ihre-domain.de>"   # Domain in Resend verifizieren
```

Versand für: Einladungen; dringende/neue Anfragen und fällige Rückrufe **nur**, wenn der Empfänger dies unter Einstellungen → Benachrichtigungen aktiviert und eingewilligt hat. E-Mails enthalten keine Kundendaten, nur einen Link in die App. Ohne Konfiguration werden Einladungen als Link angezeigt.

## 5. Stripe (Testmodus)

1. Stripe-Konto → Testmodus → drei Produkte mit monatlichen Preisen anlegen (99 €, 199 €, 349 €; Anzeigepreise zentral in `src/config/plans.ts`).
2. Umgebungsvariablen setzen:
   ```
   STRIPE_SECRET_KEY=sk_test_…
   STRIPE_PRICE_STARTER=price_…
   STRIPE_PRICE_PROFESSIONAL=price_…
   STRIPE_PRICE_BUSINESS=price_…
   STRIPE_WEBHOOK_SECRET=whsec_…
   STRIPE_ALLOW_LIVE=false
   ```
3. Webhook-Endpunkt `{APP_URL}/api/webhooks/stripe` mit Ereignissen `checkout.session.completed`, `customer.subscription.created|updated|deleted|paused|resumed`, `invoice.payment_failed`. Lokal: `stripe listen --forward-to localhost:3000/api/webhooks/stripe` (gibt das `whsec_` aus).
4. Kundenportal im Stripe-Dashboard aktivieren (Tarifwechsel/Kündigung).

Schutz: Live-Schlüssel (`sk_live_…`) und Live-Ereignisse werden abgelehnt, solange `STRIPE_ALLOW_LIVE` nicht `true` ist. Abos sind nur über den signierten Webhook beschreibbar (idempotent über `webhook_events`).

## 6. Kalender (spätere Erweiterung)

Interface in `src/integrations/calendar/types.ts` (`testConnection`, `upsertEvent`, `deleteEvent`). Noch kein Adapter implementiert; in der App als „Geplante Erweiterung“ gekennzeichnet. Es sollen nur kundenbestätigte Termine synchronisiert werden.

## 7. Cron-Jobs

| Pfad | Zweck | Vercel-Plan |
|---|---|---|
| `GET /api/cron/reminders` | Fällige Rückrufe, Angebots-Nachfassen, Terminerinnerungen | `*/10 * * * *` (Hobby-Plan: max. täglich – dann externen Scheduler nutzen) |
| `GET /api/cron/retention` | Löschkonzept (Transkripte, alte Anrufe/Leads, Benachrichtigungen, Webhook-Protokoll) | täglich 03:17 |

Authentifizierung: `Authorization: Bearer $CRON_SECRET` (setzt Vercel Cron automatisch, wenn `CRON_SECRET` als Umgebungsvariable existiert). Manuell: `curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/reminders`.
