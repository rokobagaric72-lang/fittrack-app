# Deployment (Supabase Cloud + Vercel)

## 1. Supabase-Projekt

1. <https://supabase.com> → New project (Region: EU, z. B. Frankfurt). Datenbank-Passwort sicher ablegen.
2. Lokal verknüpfen und Migrationen einspielen:
   ```bash
   cd auftragpilot
   npx supabase login
   npx supabase link --project-ref <projekt-ref>
   npx supabase db push
   ```
3. **Authentication → URL Configuration:** Site URL = `https://ihre-domain.de`; Redirect URLs: `https://ihre-domain.de/**`.
4. **Authentication → Providers → Email:** „Confirm email“ aktivieren. Für produktiven Versand eigenes SMTP (z. B. Resend SMTP) hinterlegen.
5. **Project Settings → API:** URL, `anon`/publishable Key und `service_role`/secret Key notieren.

## 2. Vercel

1. Repository importieren, **Root Directory: `auftragpilot`**, Framework: Next.js.
2. Umgebungsvariablen (Production + Preview) gemäß `.env.example` setzen – mindestens:
   `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `APP_ENCRYPTION_KEY`, `CRON_SECRET`, `ALLOW_DEMO_DATA=false`.
3. Region der Functions: `fra1` (Project Settings → Functions).
4. Deploy. Die Cron-Jobs aus `vercel.json` werden automatisch angelegt (`CRON_SECRET` muss gesetzt sein; im Hobby-Plan sind nur tägliche Crons erlaubt – Intervall anpassen oder externen Scheduler verwenden).

## 3. Nach dem Deploy

- Ersten Plattform-Admin vergeben: lokal mit Produktions-Variablen `npm run admin:grant -- admin@ihre-domain.de` oder in der Supabase-SQL-Konsole:
  ```sql
  update public.profiles set is_platform_admin = true where email = 'admin@ihre-domain.de';
  ```
  Optional zusätzlich `PLATFORM_ADMIN_EMAILS` setzen.
- Stripe-Webhook auf `https://ihre-domain.de/api/webhooks/stripe` einrichten (siehe INTEGRATIONEN.md).
- Telefonieanbieter/n8n mit der Webhook-URL aus der App verbinden und mit echten Testanrufen prüfen.

## Checkliste vor Livegang

- [ ] `npm run check` lokal grün, E2E-Tests gegen Staging grün
- [ ] `ALLOW_DEMO_DATA=false`, `STRIPE_ALLOW_LIVE` erst nach Abnahme auf `true`
- [ ] Rechtstexte (Impressum, Datenschutzerklärung, AVV) geprüft und verlinkt
- [ ] Backups/PITR aktiv, Monitoring/Alerting eingerichtet
- [ ] Rate Limiting auf Redis umgestellt (bei mehreren Instanzen)
