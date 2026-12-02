# NewHere. — Your new life starts here.

NewHere is a digital relocation, integration and life-management platform for people who move to
Germany to study, work, train or join their family. It answers one question for each user:

> **What do I need to do next to arrive successfully?**

This repository is a pnpm monorepo containing the mobile app (Expo / React Native), the admin
dashboard (Next.js), shared packages and the Supabase backend (PostgreSQL with row-level security).

> **Status:** Phase 0 (foundation) and Phase 1 (functional MVP) are implemented. See
> [`docs/ROADMAP.md`](docs/ROADMAP.md) for what is done and what is next, and
> [`docs/KNOWN_ISSUES.md`](docs/KNOWN_ISSUES.md) for current limitations.
> All content is an **editorial draft awaiting expert review**. NewHere is an independent product
> and not a government authority.

---

## Contents

1. [What is in the repo](#1-what-is-in-the-repo)
2. [Prerequisites](#2-prerequisites)
3. [Installation](#3-installation)
4. [Run the mobile app](#4-run-the-mobile-app)
5. [Backend (Supabase) setup](#5-backend-supabase-setup)
6. [Database migrations](#6-database-migrations)
7. [Run the admin dashboard](#7-run-the-admin-dashboard)
8. [Tests and quality checks](#8-tests-and-quality-checks)
9. [External accounts you need](#9-external-accounts-you-need)
10. [API / AI configuration](#10-api--ai-configuration)
11. [Deployment](#11-deployment)
12. [Known limitations](#12-known-limitations)

---

## 1. What is in the repo

```
newhere/
├── apps/
│   ├── mobile/        Expo SDK 58 app (iOS, Android, web preview) – Expo Router, TypeScript strict
│   └── admin/         Next.js 16 admin dashboard – content workflow, sources, feedback, feature flags
├── packages/
│   ├── domain/        Journey engine, task catalogue, content, deadline & reminder logic (pure TS, tested)
│   ├── config/        Brand (name, slogan) and design tokens + WCAG contrast checks
│   ├── i18n/          German + English UI translations, locale helpers, RTL preparation
│   └── validation/    Zod schemas shared by app, admin and backend
├── supabase/
│   ├── migrations/    SQL migrations (schema, RLS policies, workflow functions)
│   ├── seed/          Generated content seed (from packages/domain)
│   └── tests/         RLS / workflow tests + runner for a throw-away local PostgreSQL
├── tests/e2e/         Playwright end-to-end smoke test (web build)
└── docs/              Product, architecture, security, privacy, testing … documentation
```

Highlights: personal journey with legal/recommended deadlines, help hub (letter helper, phrasebook
with audio, free counselling & helplines), document expiry tracking with reminders, calendar export,
UI in English, German, Arabic and Ukrainian, and verified local links for the pilot city Darmstadt.

The mobile app works **without any backend** in a clearly labelled *local mode*: you can do the
whole onboarding, get your personal plan, complete tasks, read guides and set reminders. Data is
stored encrypted on the device. Accounts and sync become available as soon as Supabase is configured.

## 2. Prerequisites

| Tool | Version | Check |
| --- | --- | --- |
| Node.js | ≥ 20.19 (22 LTS recommended) | `node -v` |
| pnpm | 10.x | `pnpm -v` (install: `corepack enable` or `npm i -g pnpm`) |
| Git | any recent | `git --version` |
| Expo Go app *or* a development build | Expo SDK 58 | on your phone (App Store / Play Store) |
| PostgreSQL binaries (optional, for DB tests) | ≥ 15 | `ls /usr/lib/postgresql/*/bin/initdb` |
| Supabase CLI (optional, for a local backend) | latest | `npx supabase --version` (needs Docker) |

For native builds without a Mac/Android Studio you can use EAS Build (cloud) – see section 11.

## 3. Installation

```bash
cd newhere
pnpm install
```

The workspace uses a hoisted `node_modules` layout (`.npmrc`), which React Native/Metro needs.

## 4. Run the mobile app

```bash
cd newhere
pnpm mobile            # = expo start
```

Then

- press **`i`** for the iOS simulator, **`a`** for an Android emulator, or
- scan the QR code with **Expo Go** (Android) / the Camera app (iOS), or
- press **`w`** for a web preview in the browser.

Without configuration the app starts in **local mode** (banner on the home screen). To enable
accounts, create `apps/mobile/.env.local`:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<public anon key>
```

Only `EXPO_PUBLIC_*` variables are bundled into the app. **Never** put the service-role key or AI
provider keys there.

> **Notifications:** local reminder notifications work in Expo Go on Android and iOS. Some
> notification features require a development build (`npx expo run:ios|android` or EAS). On web,
> reminders are stored but no system notifications are scheduled.

## 5. Backend (Supabase) setup

1. Create a project at <https://supabase.com> – choose an **EU region** (e.g. Frankfurt).
2. *Authentication → Providers → Email*: enable email sign-up **with confirmation**. Set a minimum
   password length of 10.
3. *Authentication → URL configuration*: add the redirect URLs
   `newhere://auth/callback` (app) and your web/admin URLs (e.g. `http://localhost:8081`,
   `http://localhost:3000`).
4. Copy *Project URL* and *anon public key* into `apps/mobile/.env.local` and `apps/admin/.env.local`.
5. Apply the migrations and seed (next section).
6. Make yourself a staff member (SQL editor, replace the e-mail):
   ```sql
   insert into public.user_roles (user_id, role)
   select id, 'super_admin' from auth.users where email = 'you@example.org';
   ```

Google/Apple sign-in, magic links and MFA are prepared in the architecture but intentionally **not**
shown in the app until they are configured (feature flag `social_login`).

## 6. Database migrations

Migrations live in `supabase/migrations` and are plain SQL, applied in filename order.

```bash
# Hosted project (Supabase CLI)
npx supabase login
npx supabase link --project-ref <ref>
npx supabase db push                 # applies migrations
psql "<connection string>" -f supabase/seed/01_content.sql   # content seed (drafts)

# Local stack (needs Docker)
npx supabase start
npx supabase db reset                # migrations + seed
```

The seed is generated from the bundled content: `pnpm gen:seed`. Seeded articles are
`pending_review`; they become publicly visible only after approval in the admin dashboard
(four-eyes principle, enforced in the database).

## 7. Run the admin dashboard

```bash
cp apps/admin/.env.example apps/admin/.env.local   # fill in URL + anon key
pnpm admin                                         # http://localhost:3000
```

Sign in with an account that has a staff role (see step 5.6). Roles: `super_admin`,
`content_editor`, `content_reviewer`, `support`, `moderator`, `organization_admin`.

## 8. Tests and quality checks

```bash
pnpm typecheck     # TypeScript (strict) in all packages and apps
pnpm lint          # ESLint
pnpm test          # unit tests (Vitest): journey engine, deadlines, reminders, sync, i18n, validation, contrast
pnpm check:i18n    # every translation key used in the app exists
pnpm test:db       # migrations + seed + 64 RLS/workflow assertions on a throw-away local PostgreSQL
pnpm test:e2e      # builds the web version and runs the Playwright smoke test (needs Playwright + Chromium)
pnpm check:all     # typecheck + lint + test + i18n check
```

`pnpm test:db` needs PostgreSQL server binaries (`initdb`, `pg_ctl`) but no Docker and no Supabase
account. Details: [`docs/TESTING.md`](docs/TESTING.md).

## 9. External accounts you need

| Account | Needed for | Required for MVP? |
| --- | --- | --- |
| Supabase (EU region) | accounts, sync, admin, content workflow | yes, for accounts (app works without) |
| Expo / EAS | cloud builds, store submission, OTA updates | for store builds |
| Apple Developer Program | iOS App Store, Sign in with Apple | for iOS release |
| Google Play Console | Android release | for Android release |
| Google Cloud (OAuth) | Google sign-in | optional, later |
| Anthropic and/or OpenAI | NewHere AI (Phase 2) | no |
| Hosting for admin (e.g. Vercel EU, Netlify, own server) | admin dashboard | for production |

Ask before creating paid services – none are required to run and test the MVP locally.

## 10. API / AI configuration

Phase 1 contains **no AI calls**. The “Ask AI” tab is clearly marked as planned. Phase 2 will add a
provider-independent AI layer running exclusively in Supabase Edge Functions (keys stored as
Supabase secrets, never in the app). The design is documented in
[`docs/AI_ARCHITECTURE.md`](docs/AI_ARCHITECTURE.md).

## 11. Deployment

- **Mobile:** `npx eas-cli@latest build --platform all` then `eas submit`. See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).
- **Admin:** `pnpm --filter @newhere/admin build` and deploy the Next.js app (EU hosting).
- **Database:** `supabase db push` from CI or manually, after `pnpm test:db` passed.

Nothing is deployed automatically from this repository.

## 12. Known limitations

The most important ones (full list in [`docs/KNOWN_ISSUES.md`](docs/KNOWN_ISSUES.md)):

- Content (tasks, guides) is a **draft that has not been reviewed by legal/migration experts**.
- The app has been verified with type checks, unit tests, database tests and an automated web E2E
  test. It has **not yet been run on physical iOS/Android devices** in this environment.
- Supabase integration (auth e-mails, sync) is implemented but has not been tested against a hosted
  project yet; the database layer is tested against PostgreSQL 16 with a Supabase compatibility shim.
- A binding privacy policy and imprint must be provided by the operator before any public release.
