# Testing

| Layer | Tool | Command | What |
| --- | --- | --- | --- |
| Unit | Vitest | `pnpm test` | journey engine & conditions, deadlines (DST, year change), reminders, status transitions, sync merge, content integrity (sources, dependencies acyclic, EN+DE complete), search, trust level, validation schemas, i18n parity/plurals/formatting, WCAG contrast |
| i18n | tsx script | `pnpm check:i18n` | every static key used in the app exists |
| Database | psql + local PostgreSQL | `pnpm test:db` | migrations + seed apply cleanly; 64 RLS / workflow assertions |
| E2E (web) | Playwright | `pnpm test:e2e` | splash → welcome → intro → onboarding → journey → task completion → persistence after reload → home → planned features disabled → search & guide → language switch → emergency page |
| Types / lint | tsc, ESLint | `pnpm typecheck`, `pnpm lint` | strict TypeScript everywhere |

All test data is synthetic (`*.example.invalid`).

## Scenario coverage (requirement 39)
| # | Scenario | Covered by |
| --- | --- | --- |
| 1 | International student before arrival | `engine.test.ts` scenario 1 |
| 2 | Student after move-in | `engine.test.ts` scenario 2 + E2E |
| 3 | EU employee with contract | `engine.test.ts` scenario 3 |
| 4 | Non-EU skilled worker | `engine.test.ts` scenario 4 |
| 5 | Family with school-age child | `engine.test.ts` scenario 5 |
| 6 | Unknown residence status | `engine.test.ts` scenario 6 |
| 7 | Guest without account | E2E (whole flow runs as guest); DB: guests cannot access personal tables |
| 8 | No internet | App is offline-first (bundled content, local journey); E2E runs without backend. Automated offline toggling on device: **open** |
| 9 | Language switch | E2E + i18n tests |
| 10 | Account deletion | DB test (cascade + audit without PII); UI flow not yet tested against hosted Supabase |
| 11 | Unauthorised access to others’ data | DB tests (read/update/delete/export as other user) |
| 12 | Official source unreachable | UI shows error banner when a source cannot be opened; content is bundled so it stays readable. Automated test: **open** |

## Running E2E locally
Requires Playwright with Chromium (`npm i -g playwright && npx playwright install chromium`).
```bash
pnpm test:e2e
E2E_SCREENSHOTS=/tmp/shots node tests/e2e/web-smoke.mjs   # with screenshots
```

## Not yet automated
Native device tests (Maestro/Detox recommended), notification scheduling on devices, VoiceOver/TalkBack
audits, admin UI tests, integration tests against a hosted Supabase project (auth e-mails, sync).
