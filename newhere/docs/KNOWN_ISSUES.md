# Known issues & limitations

## Verification gaps
- **No physical device / simulator run yet.** Verified: TypeScript, ESLint, unit tests, DB tests,
  Metro web bundle and a Playwright E2E test of the web build. iOS/Android must be tested in
  Expo Go / a development build before user tests.
- **Not tested against a hosted Supabase project.** Auth e-mails, deep-link callback, sync and
  account deletion RPC are implemented; the SQL is tested on PostgreSQL 16 with a shim.
- `expo-doctor` could not run in the build environment (no access to api.expo.dev); run it locally.

## Content
- All tasks, guides and sources are **drafts** (not expert-reviewed); every source has
  `last_checked_at = null`. Shown in the app as “Editorial draft”.
- No local office data (addresses, hours) by design; users are sent to the official portal.

## Product / technical
- Web build is a development preview; it stores data in unencrypted `localStorage` and does not
  schedule notifications.
- Reminders scheduled before a time-zone change keep their absolute time (OS behaviour);
  re-saving a reminder reschedules it. Notifications are not re-created on a new device after sync
  (reminders sync, scheduled notifications are device-local) – reopen and save to reschedule.
- Sync conflict resolution is last-write-wins per task/reminder based on device clocks.
- No explicit network-status indicator; offline is handled by the offline-first design and the sync-error banner.
- Social login, magic links and MFA are not enabled (prepared via feature flag / Supabase settings).
- RTL languages are prepared (`isRtl`, `I18nManager`) but no RTL translation exists yet; switching to an
  RTL language will require an app reload.
- Admin dashboard: no automated UI tests; client-side rendering only; article body is edited as JSON.
- No analytics yet (intentionally); privacy-friendly aggregated metrics are a later task.
- No pgvector / embeddings yet (Phase 2).

## Design (Colorful Future redesign)
- Visual QA was done on the **web build** (Chromium, 390×844, light + dark, EN + DE). Native rendering
  (iOS/Android fonts, shadows, haptics) still needs a device check.
- Long German compound words can break mid-word in narrow cards (e.g. “Wohnungsgeberbestätigung”);
  soft hyphenation is not yet applied.
- The AI orb, scanner and community appear as visual identity / “Planned” cards only.
- Admin dashboard received the new colour tokens and pill shapes, but no layout redesign.
- Tablet layouts use the phone layout stretched; dedicated multi-column tablet layouts are not built yet.

## New features (help hub, documents, languages, Darmstadt pilot)
- **Arabic and Ukrainian UI translations are machine-assisted** and need native-speaker review before
  testing with users (marked in the app). Guides/tasks are still shown in English for these languages.
- **RTL layout on iOS/Android requires an app restart** after switching to Arabic (React Native
  limitation, the app tells the user). On web the direction switches immediately.
- **Darmstadt links**: verified on 2026-12-02 (page loads / linked on darmstadt.de). The appointment
  booking host (tevis.ekom21.de) is linked from the city homepage but could not be opened from the
  build environment. A dedicated immigration-office page was not found; users get the city website.
- **Help numbers** (TelefonSeelsorge, Hilfetelefon, Nummer gegen Kummer) were read from the official
  websites on 2026-12-02. BAMF counselling search and Jugendmigrationsdienste could not be verified
  (hosts not reachable) and are therefore not listed.
- Letter helper is a glossary + checklist – it does **not** read letters. Scanning stays planned.
- Text-to-speech uses the device's German voice; quality depends on the installed system voices.
- Calendar export creates an .ics file via the share sheet; it does not write into the calendar directly.
- Fachliche Prüfung and user research are prepared (`docs/content-review/CONTENT_REVIEW.md`,
  `docs/USER_RESEARCH.md`) but **not done** – they require people.
