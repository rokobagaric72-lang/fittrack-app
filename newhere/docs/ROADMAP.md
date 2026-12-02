# Roadmap

| Phase | Scope | Status |
| --- | --- | --- |
| 0 Foundation | Monorepo, architecture, design system, DB concept, security & privacy docs | ✅ done |
| 1 Functional MVP | Splash, welcome, auth, guest mode, DE/EN, onboarding, journey engine, tasks, home, library, authority guides, reminders, profile/settings, persistence + sync, admin basics | ✅ implemented (see KNOWN_ISSUES for verification gaps) |
| 1.5 Help & life tools | Help hub, letter helper (glossary + checklist), phrasebook with audio, verified helplines, document expiry tracking, document checklists, calendar export, Arabic + Ukrainian UI, Darmstadt pilot links, review package, user-research kit | ✅ implemented (translations/content need human review) |
| 2 AI & Intelligence | NewHere AI (RAG), e-mail assistant, language assistant, AI feedback, cost control, letter scanner (after DPIA) | ⏳ next |
| 3 Life management | Document manager (cloud after security review), calendar export, study management, work-time tracker (versioned legal rules), family area, budget planner, local information | planned |
| 4 Community | Buddy matching, groups, messages, events – **only with moderation, reporting, blocking, rate limits, adults-only** | planned |
| 5 Business & scale | Organisations (Campus/Business), subscriptions, more languages (ar, fa, tr, uk, ru, fr, es, hi, ur, zh, pt), cities, countries | planned |

## Before inviting real test users (Phase 1 exit criteria)
1. Expert review of task catalogue and guides; mark reviewed items with dates.
2. Hosted Supabase project (EU) configured; run the app against it on iOS + Android devices.
3. Privacy policy + imprint; DPA with Supabase.
4. Device tests of notifications (permission flows, DST change, reboot).
5. Accessibility pass with VoiceOver/TalkBack and large text.

## Gates for later phases
- AI: DPIA, consent UX, provider DPA, red-team tests, budget limits.
- Documents: malware scanning, encryption review, retention concept.
- Community: moderation tooling + guidelines + abuse handling live before launch.
- Payments: business-model validation, App Store / Play billing rules; safety & essential info stay free.
