# Security concept

## Threat model (summary)
Assets: residence-related answers, deadlines, account credentials, editorial integrity of content.
Attackers: other users (IDOR/data access), malicious content edits, credential stuffing, stolen
devices, prompt injection (Phase 2), compromised dependencies.

## Controls in place (Phase 1)
| Area | Control |
| --- | --- |
| Authorisation | RLS on every table; personal data only `user_id = auth.uid()`; anon role has no grants on personal tables; staff roles explicit; no default staff access to user data. Tested (`pnpm test:db`). |
| Privilege functions | `SECURITY DEFINER` functions use `set search_path = ''`; execute revoked from `public/anon` where needed. |
| Content integrity | Publishing only via `approve_article()`, four-eyes (last editor cannot approve), version snapshots, audit log. |
| Authentication | Supabase Auth, e-mail confirmation, min. 10-char passwords, PKCE flow, refresh-token rotation, auth rate limits (`supabase/config.toml`). Password-reset responses don’t reveal account existence. |
| Token storage | Session in Keychain/Keystore via `expo-secure-store` (`WHEN_UNLOCKED_THIS_DEVICE_ONLY`, excluded from backups); Android `allowBackup: false`. |
| Local data | Onboarding answers, tasks, reminders persisted encrypted (secure storage). Public content cache only in memory. |
| Input validation | Zod schemas (client) + DB constraints (formats, lengths, enums, https URLs, offsets). |
| Injection | Parameterised PostgREST queries only; no raw SQL from clients; React escapes output; admin renders no HTML from content. |
| Secrets | Only public anon keys on clients; `.env*` git-ignored; service-role / AI keys only in backend secrets. |
| Notifications | Generic lock-screen texts; Android channel visibility `PRIVATE`. |
| Admin web | `X-Frame-Options: DENY`, `nosniff`, HSTS, strict referrer, `noindex`. |
| Audit | Role grants/revocations, feature-flag changes, content status changes, account deletions (no PII). |
| Dependencies | Lockfile committed; CI runs typecheck/lint/tests; enable Dependabot/Renovate + `pnpm audit` in CI before launch. |

## Open items before public launch
- Penetration test / external security review; dependency audit gate in CI.
- Rate limiting for PostgREST endpoints beyond auth (Supabase network restrictions / API gateway).
- MFA for all staff accounts (Supabase MFA) and enforced in admin.
- Monitoring/alerting, incident-response and backup-restore drills.
- Web preview stores data in `localStorage` (not encrypted) – web is a dev/test target only.
- Malware scanning and encryption review **before** enabling document uploads (Phase 3).
- Prompt-injection defences and output filtering **before** enabling AI (Phase 2, see AI_ARCHITECTURE.md).
