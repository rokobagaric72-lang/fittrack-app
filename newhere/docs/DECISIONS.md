# Architecture decision records

**ADR-001 – Monorepo in `newhere/` subfolder.** The repository already contained an unrelated
FitTrack web app. To avoid overwriting existing files, NewHere lives in `newhere/`. CI runs from the
repository root with `working-directory: newhere`.

**ADR-002 – Expo SDK 58 + Expo Router, TypeScript strict.** Cross-platform, OTA-capable, CNG (no
committed native folders). Versions resolved with `expo install` (bundled compatibility table).

**ADR-003 – Offline-first device store (Zustand + encrypted persistence).** Guests get full value
without a server; signed-in users sync via last-write-wins per entity. TanStack Query is used for
server-owned data (published content) only.

**ADR-004 – Rule catalogue as versioned code (Phase 1).** Task templates and rules live in
`packages/domain` with full unit tests and a JSON-serialisable condition DSL. Moving them to DB tables
(`journey_rules`, `task_templates`) with an admin editor is planned once an editorial process for
rules exists; until then code review = rule review. `user_tasks` stores `template_version`.

**ADR-005 – Three-valued applicability.** Missing information never hides or asserts a duty; it
yields “needs verification” plus the missing fields.

**ADR-006 – Authorisation only in the database (RLS).** Admin and app are untrusted clients using
the anon key. Privileged operations are SQL functions with explicit role checks.

**ADR-007 – Account deletion via SQL function instead of Edge Function.** `delete_my_account()`
deletes `auth.users` (cascade). Fewer moving parts, testable locally.

**ADR-008 – No AI and no document upload in Phase 1.** Both require DPIA, consent UX and provider
contracts; shown as “Planned”.

**ADR-009 – Text-based date input.** `DateField` (YYYY-MM-DD with auto-formatting) works on all
platforms and with screen readers without extra native modules. A native picker can be added later.

**ADR-010 – Packages consumed as TypeScript source.** No build step for internal packages
(`main: src/index.ts`); Metro and Next (`transpilePackages`) compile them.

**ADR-011 – `packages/ui` and `packages/types` not created.** Mobile (React Native) and admin (DOM)
share tokens, not components; types live with the domain (`@newhere/domain`). Avoids empty packages.

**ADR-012 – Local DB test harness without Docker.** `supabase/tests/run-local.sh` uses a throw-away
PostgreSQL cluster plus a minimal Supabase shim, so RLS tests run in CI and on machines without Docker.

**ADR-013 – “Colorful Future” redesign.** Replaced the single-green identity with a Midnight /
Electric Lime / Cloud White base and nine pastel area colours. Lowercase wordmark `newhere.` with
the lime dot as recurring element. Plus Jakarta Sans for headlines, Inter for UI. All tokens remain
central in `@newhere/config`; contrast is enforced by tests.

**ADR-014 – Floating tab bar in layout flow.** The custom tab bar floats visually (rounded,
shadow) but is not absolutely positioned, so no screen content can be hidden behind it.

**ADR-015 – AI tab without a model.** The AI screen ships its visual identity (orb, input,
suggestions) but routes questions to the verified guide search and says so explicitly. No simulated
answers. The model integration remains Phase 2.
