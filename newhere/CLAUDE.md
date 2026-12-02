# CLAUDE.md – project rules for NewHere.

Persistent rules for future Claude Code sessions. Read this first, then `docs/ARCHITECTURE.md`
and `docs/DECISIONS.md`.

## Product guard rails (non-negotiable)

- NewHere is an **independent product, not an authority**. Never suggest official affiliation.
- **No invented facts:** no made-up addresses, opening hours, fees, appointment availability,
  deadlines or deep links. Link official portal home pages unless a URL scheme is stable
  (e.g. gesetze-im-internet.de). Amounts that change (blocked-account sums, minimum wage …) must
  come from versioned, reviewed data – never hard-coded in UI text.
- Legally relevant duties/deadlines come **only** from the deterministic rule catalogue in
  `packages/domain`. AI must never create binding duties or deadlines.
- Only `legal` deadlines may cite a law (`sourceId` of kind `law`); everything else is
  `recommended`, `personal`, `authority_notified` or `ai_unconfirmed`.
- Unknown answers ⇒ task shows **“needs verification”** – never guess a user’s legal status.
- Deadlines are anchored to the **relevant event** (move-in, study start …), never silently to the entry date.
- Content stays `pending_review` until approved via `approve_article()` (four-eyes principle).
- No functionless buttons: unimplemented features are hidden or labelled “Planned”.
- Emergency info (112 / 110 / 116117) must stay available offline and without login.
- Safety, emergency and essential authority information must never be paywalled.

## Privacy & security rules

- RLS on every table; users only see their own rows; staff get access via `user_roles`, never by default.
  Every new table needs policies **and** tests in `supabase/tests/99_rls_tests.sql`.
- No personal data in logs, analytics, crash reports, audit metadata or notification texts.
  Lock-screen notifications use the generic i18n strings `notifications.generic*`.
- Secrets never in the app bundle. Only `EXPO_PUBLIC_*` / `NEXT_PUBLIC_*` public values on clients.
- On-device personal data goes through `apps/mobile/src/lib/secureStorage.ts` (Keychain/Keystore), not AsyncStorage.
- Only synthetic data in tests and seeds (`@example.invalid` e-mails).
- Do not enable cloud document storage, AI processing of documents or community features without
  the reviews listed in `docs/ROADMAP.md`.

## Engineering conventions

- pnpm workspaces, hoisted node_modules. Add Expo packages with `npx expo install <pkg>` inside
  `apps/mobile` (use `EXPO_OFFLINE=1` if api.expo.dev is unreachable).
- TypeScript strict + `noUncheckedIndexedAccess`. No `any` unless justified.
- Shared logic belongs in `packages/*` (pure TS, no React/RN imports in `domain`, `validation`, `config`).
- UI text only via i18n keys (`packages/i18n/src/locales/{en,de}.ts`); German must mirror English keys.
  Run `pnpm check:i18n`. Show German official terms next to translations (`withGermanTerm`).
- Domain content uses `LocalizedText` (`{ en, de }`); every text needs both.
- Brand name, slogan and colours only from `@newhere/config`. New colour pairs must be added to
  `packages/config/test/contrast.test.ts` (WCAG AA).
- Accessibility: touch targets ≥ 48 dp, accessibilityRole/Label on interactive elements,
  state never conveyed by colour alone, respect reduced motion (`useReducedMotion`).
- Routes live in `apps/mobile/src/app` (Expo Router); non-route code outside it. Use `@/` imports.
- Database changes: new migration file (never edit applied migrations), then `pnpm test:db`.
- After content changes in `packages/domain/src/content`: `pnpm gen:seed`.

## Definition of done for a change

`pnpm typecheck && pnpm lint && pnpm test && pnpm check:i18n && pnpm test:db` pass, and for UI
changes `pnpm test:e2e`. Update docs (`KNOWN_ISSUES`, `DECISIONS`, `ROADMAP`) when behaviour or
scope changes.
