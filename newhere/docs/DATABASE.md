# Database

PostgreSQL 16 on Supabase (EU region). Migrations: `supabase/migrations/*.sql` (applied in order).

## Tables (Phase 1)
| Area | Table | Notes |
| --- | --- | --- |
| Users | `profiles` | auto-created per auth user (locale only – no names required) |
| | `user_preferences` | theme, notifications, reminder hour |
| | `user_consents` | append-only consent history (`terms_privacy`, `personalization`, …) |
| | `user_roles` | staff RBAC (`app_role` enum) |
| Journey | `onboarding_answers` | jsonb profile (validated by zod), engine version |
| | `user_journeys` | engine version + generation time |
| | `user_tasks` | (user, template_id) → status, note, updated_at (client-set for LWW sync) |
| | `task_events` | status history (trigger-written, read-only for users) |
| | `reminders` | title, due date, offsets (0–365, ≤8), time, deadline kind |
| | `task_document_checks` | ticked document indexes per task (separate table so ticking never creates a task status) |
| Documents | `personal_documents` | metadata only: type, optional label, expiry date, linked reminder – never scans or numbers |
| Content | `official_sources` | https-only URLs, `last_checked_at`, `last_check_failed_at` |
| | `knowledge_articles` | metadata, scope, validity, review dates, version, status, editor |
| | `article_translations` | per locale title/summary/body (jsonb), `machine_translated` |
| | `article_sources` | n:m articles ↔ sources |
| | `content_versions` | snapshot on every approval |
| | `content_reviews` | approvals / change requests |
| Admin | `feature_flags`, `user_feedback`, `audit_logs` | |

Deferred to their phases (not created yet, by design): `journey_rules`/`task_templates` (catalogue is
versioned code for now, ADR-004), `appointments`, `notification_events`, `document_*`, `ai_*`,
`knowledge_embeddings` (pgvector), community tables, subscriptions/organizations, geo tables
(`countries`, `regions`, `cities`, `institutions`, `universities`).

## Row-level security
- Personal tables: `user_id = auth.uid()` for all operations; anonymous role has no grants.
- `task_events`, `audit_logs`: no write policies – written only by `SECURITY DEFINER` triggers/functions.
- Content: public (anon) reads **published** articles + their translations/sources; editors/reviewers
  see everything; only editors write; publishing only via `approve_article()`.
- `user_roles` and `feature_flags`: writable by `super_admin` only. Staff have **no** access to
  private user data (tasks, answers, reminders).
- Feedback: users insert/read their own; `support` reads/updates all.

## Workflow functions
| Function | Who | What |
| --- | --- | --- |
| `submit_article_for_review(id)` | editor | draft/needs_update → pending_review |
| `approve_article(id, comment)` | reviewer / super admin, **not the last editor** | requires EN+DE, ≥1 source if legally relevant; publishes, sets review dates (+180 days), stores snapshot, audit |
| `request_article_changes(id, comment)` | reviewer | pending_review → draft + review entry |
| `flag_outdated_articles()` | scheduled job (service role) | published & overdue → needs_update |
| `export_my_data()` | user | JSON of all own data (RLS-scoped, `SECURITY INVOKER`) |
| `delete_my_account()` | user | deletes auth user → cascades; audit entry without identifiers |

Edits to published content (article or translations or sources) automatically send it back to
`pending_review` and bump the version.

## Testing
`pnpm test:db` creates a temporary cluster, loads a small Supabase shim (`auth.users`,
`auth.uid()`, API roles), applies migrations + seed, and runs `supabase/tests/99_rls_tests.sql`
(64 assertions incl. cross-user access, guest access, four-eyes rule, audit, export, deletion).

## Backups & recovery
Use Supabase daily backups + Point-in-Time Recovery (paid plans). Test a restore before launch;
document RPO/RTO in the operations handbook.
