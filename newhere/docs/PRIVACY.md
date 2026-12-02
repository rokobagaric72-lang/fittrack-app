# Privacy (GDPR) documentation

> Technical measures alone do not make the product GDPR-compliant. This document lists what is
> implemented and what the operator still has to do organisationally and legally.

## Principles implemented
- **Data minimisation:** no names, no nationality, no exact address required. Residence questions
  are coarse (EU/EEA/CH vs. other, visa yes/no/unknown). Children: only “has children yes/no” – no
  child data. Postal code optional.
- **Voluntariness:** every onboarding question can be skipped or answered “I don’t know”.
- **Purpose limitation:** answers are used only to compute the personal plan (consent “personalization”).
- **Consent management:** consent history in `user_consents` (append-only). Withdrawing
  personalisation deletes the answers locally and on the server.
- **Transparency:** in-app privacy summary (`/privacy`), source & review status on all content.
- **Rights:** export (Art. 15/20) via `export_my_data()` or local export for guests; erasure (Art. 17)
  via `delete_my_account()` (cascading delete) or local deletion; rectification by editing answers.
- **Storage location:** guests – device only (encrypted). Accounts – Supabase project in an EU region.
- **No tracking / ads:** no analytics SDK, no advertising, no data sale.

## Data flows
| Data | Where | Who can access | Retention |
| --- | --- | --- | --- |
| Onboarding answers | device (encrypted); `onboarding_answers` if account | user only (RLS) | until changed/deleted or account deletion |
| Task status + history | device; `user_tasks`, `task_events` | user only | account lifetime |
| Reminders | device (+ local notifications); `reminders` | user only | until deleted |
| E-mail, password hash | Supabase Auth | user; operator (Supabase dashboard) | account lifetime |
| Feedback | `user_feedback` | user, support staff | define (suggest 24 months) |
| Audit logs | `audit_logs` | super admins | define (suggest 12 months) |
| Content | `knowledge_*` | public (published) | n/a |

No personal data is sent to third parties in Phase 1 besides the hosting provider (Supabase,
processor) and, for e-mails, Supabase’s e-mail service or a configured SMTP provider.

## Open organisational / legal tasks (operator)
1. Privacy policy and imprint (Impressum) – reviewed by a lawyer; link in app and stores.
2. Data processing agreements (Art. 28) with Supabase, e-mail provider, hosting for admin, Expo (if push/OTA used).
3. Records of processing activities (Art. 30).
4. Assess transfers to third countries (US-based sub-processors) – SCCs / DPF.
5. Data protection impact assessment (Art. 35) – recommended because residence information can be sensitive; **mandatory review before AI letter scanning and document storage**.
6. Retention periods for feedback/audit logs and an automated deletion job.
7. Decide on a data protection officer (Art. 37 / § 38 BDSG).
8. App-store privacy labels (Apple) / data safety form (Google).
9. Age policy (community features adults-only; terms of use).
