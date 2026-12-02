# Product specification – NewHere. (MVP)

**Slogan:** Your new life starts here. / Dein neues Leben beginnt hier.
**Category:** Digital Relocation, Integration & Life Management Platform. **Start market:** Germany.

## Core question
*What do I need to do next to arrive successfully in my new country?* – answered individually,
understandably and traceably (every step shows why it applies and where the information comes from).

## Target groups (MVP focus)
| Group | MVP support |
| --- | --- |
| International students (pre-arrival → first semester) | **Full journey** (visa, blocked account, admission, enrolment, registration, residence permit, work rules) |
| Employees / skilled workers (EU and non-EU) | Basic journey (recognition, work start, tax ID, residence permit) |
| Apprentices | Basic journey (training start) |
| Families | Basic journey (school registration, daycare, child benefit) |
| Unknown residence status | “Clarify your status” + all residence tasks marked *needs verification* |
| Institutions (universities, companies) | Architecture prepared (Phase 5) |

The app never discriminates by origin and never infers legal status; it only uses voluntary answers.

## MVP features (Phase 1) – implemented
- Animated splash, welcome (get started / sign in / guest / language / emergency), skippable 4-slide intro.
- Authentication with Supabase: e-mail + password, e-mail confirmation, password reset, sign-out,
  e-mail change, account deletion, data export; guest mode. Social login prepared, hidden until configured.
- 8-step personalised onboarding (language, situation, purpose, residence, location, dates, progress, goals);
  every question optional or with “I don’t know”; editable at any time.
- Deterministic **journey engine**: 32 task templates in 5 phases, dependencies, priorities,
  deadline rules anchored to the relevant event, three-valued applicability (applies / needs verification).
- Home dashboard: greeting, progress, next best action, upcoming deadlines, quick actions
  (planned ones visibly disabled), personalised discover section.
- My Journey: phases, filters, task cards with status, priority and deadline badges.
- Task detail: explanation, steps, documents, responsible office, deadline with legal basis,
  dependencies, related guide, official sources, status changes, reminder creation.
- Knowledge library (9 articles) + 7 authority guides with fixed structure, search (diacritic-insensitive,
  German terms work in every language), categories, trust/review badge, sources.
- Reminders: presets 30/14/7/3/1 days, same day, custom; local notifications with privacy-safe text.
- Profile & settings: language, light/dark/system theme, notifications, reminder time,
  personalisation consent (withdrawal deletes answers), export, local deletion, account deletion.
- Emergency numbers offline and without login.
- Admin dashboard: content list/editor (EN/DE), submit → four-eyes approval → publish, review
  history, official sources, user feedback, feature flags, aggregated content statistics.

## Explicitly out of scope for Phase 1
AI chat, letter scanner, document upload, community, budget planner, work-time tracker, payments,
maps/GPS, additional languages. See `ROADMAP.md`.

## Success metrics (privacy-friendly, aggregated – not yet implemented)
Completed onboardings, generated journeys, completed tasks, configured reminders, onboarding drop-off
step, voluntary feedback. No claims about social impact without proper evaluation.
