# Deployment

Nothing is deployed automatically. Ask before creating paid services.

## Environments
| Env | Supabase | Mobile | Admin |
| --- | --- | --- | --- |
| local | none (local mode) or `supabase start` | `expo start` | `next dev` |
| staging | separate project, EU region | EAS `preview` channel | preview deployment |
| production | separate project, EU region, PITR | EAS `production` | EU hosting |

## Database
```bash
pnpm test:db                        # must pass
npx supabase link --project-ref <ref>
npx supabase db push                # migrations
psql "$DB_URL" -f supabase/seed/01_content.sql   # first time only
```
Schedule `select public.flag_outdated_articles();` daily (pg_cron or a scheduled Edge Function using the service role).

## Mobile (EAS)
```bash
cd apps/mobile
npx eas-cli@latest login
npx eas-cli@latest build:configure
npx eas-cli@latest build --profile preview --platform all
npx eas-cli@latest submit --platform ios|android
```
Set `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_ANON_KEY` as EAS environment variables.
Bundle id / package: `app.newhere.mobile` (change in `app.json` if needed).

## Admin
`pnpm --filter @newhere/admin build && pnpm --filter @newhere/admin start`, or deploy to an EU
region on a Next.js host. Configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
Protect with MFA for staff accounts.

## CI
`.github/workflows/newhere-ci.yml` (repository root) runs typecheck, lint, unit tests, i18n check,
database tests and the web E2E test on every push/PR touching `newhere/`.
