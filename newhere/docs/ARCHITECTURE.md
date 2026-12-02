# Architecture

## Overview
```
 ┌───────────────────────────┐      ┌──────────────────────────┐
 │ apps/mobile (Expo SDK 58)  │      │ apps/admin (Next.js 16)  │
 │ Expo Router · Zustand ·    │      │ client components ·      │
 │ TanStack Query · i18next   │      │ Tailwind · shadcn-style  │
 └───────┬──────────┬────────┘      └────────────┬─────────────┘
         │          │ supabase-js (anon key + user JWT)   │
         │          ▼                                       ▼
         │   ┌────────────────────────────────────────────────────┐
         │   │ Supabase (EU): Auth · PostgREST · Postgres 16 + RLS  │
         │   │ workflow functions (approve_article, export, delete) │
         │   └────────────────────────────────────────────────────┘
         ▼
 ┌──────────────────────────────────────────────────────────────┐
 │ packages/domain   journey engine, catalogue, content, dates   │
 │ packages/validation  zod schemas   packages/i18n  translations │
 │ packages/config   brand + design tokens                        │
 └──────────────────────────────────────────────────────────────┘
```

## Principles
1. **Offline-first, device as working copy.** The journey is computed on the device from the
   onboarding answers (pure function). Guests never need a server.
2. **Deterministic rules for anything legally relevant.** `generateJourney(profile, today)` has no I/O,
   no randomness and is fully unit-tested. Rules are JSON-serialisable (`Condition`) so they can move
   into the database (`journey_rules`) later without changing the engine.
3. **Security in the database.** RLS is the single source of truth for authorisation – the admin
   UI and the app are untrusted clients.
4. **Shared, framework-free packages.** Domain logic and validation run in the app, admin,
   scripts and tests alike.

## Mobile app structure (`apps/mobile/src`)
| Path | Purpose |
| --- | --- |
| `app/` | Expo Router routes: splash `index`, `welcome`, `intro`, `onboarding`, `(tabs)/{home,journey,ask,explore,profile}`, `task/[id]`, `article/[id]`, `reminders/*`, `settings`, `auth/*`, `emergency`, `privacy`, `feedback`, `language` |
| `components/ui/` | Design-system components (Button, Card, Input, OptionCard, Chip, Badge/StatusPill, ProgressBar, BottomSheet, ConfirmDialog, Toast, Skeleton, EmptyState, ErrorState, Banner, ListRow) |
| `components/` | Feature components (TaskCard, DeadlineInfo, SourceList, DateField, Wordmark) |
| `store/appStore.ts` | Zustand store persisted to encrypted storage |
| `lib/` | Supabase client, auth provider, sync, notifications, secure storage, export |
| `hooks/` | `useJourney`, `useArticles`, `useLocalized`, `useToday` |
| `theme/` | Light/dark theme provider from `@newhere/config` tokens |

### State & data flow
- `useAppStore` holds locale, theme, onboarding profile, task states, reminders and consent.
  It is persisted with `zustand/persist` into `secureStorage` (Keychain/Keystore, chunked).
- `useJourney()` = `generateJourney(profile)` → `deriveTaskViews(taskStates)` → progress, next best action, deadlines (memoised).
- `useSupabaseSync()` (signed-in only): pull → merge (last-write-wins per task/reminder via
  `mergeTaskStates`) → push; afterwards every store change is pushed. Errors set `syncError` (banner)
  and are retried on the next pull.
- Articles: bundled content is always available; `useArticles()` adds expert-approved articles from
  Supabase via TanStack Query (remote overrides bundled by id).

## Journey engine (`packages/domain/src/journey`)
- `TaskTemplate`: id, version, phase, category, priority, estimated time, authority, title/description/steps/documents
  (`LocalizedText`), German term, official source ids, scope (country/states), `appliesWhen`
  condition, optional `DeadlineRule`, dependencies, completion inference from onboarding answers, review date.
- `Condition` DSL: `always | all | any | not | field-in | goal | hasDate` with Kleene three-valued logic.
  Unknown inputs produce *needs verification* plus the list of missing fields.
- Deadlines: `{ anchor, offsetDays, kind, basis, sourceId }`; missing anchor ⇒ `missing_anchor`
  (UI asks for the date). Calendar arithmetic in UTC (DST-safe).
- `nextBestAction`: open, not blocked, not waiting; ordered by urgency → priority → phase → due date → catalogue order.

## Backend
See `DATABASE.md`. Phase 1 uses PostgREST + SQL functions only (no Edge Functions needed).
Edge Functions are planned for AI (Phase 2) and push notifications.

## Admin
Next.js App Router with client components and the anon key; the staff member’s JWT + RLS decide
what is visible/editable. Security headers (no framing, no indexing, HSTS) in `next.config.ts`.
