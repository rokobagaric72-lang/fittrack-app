# Content policy

## Sources
Prefer official sources: make-it-in-germany.com, bamf.de, auswaertiges-amt.de,
gesetze-im-internet.de, arbeitsagentur.de, verwaltung.bund.de, anerkennung-in-deutschland.de,
daad.de, rundfunkbeitrag.de, verbraucherzentrale.de, 116117.de, state/municipal/university sites.
- Link portal home pages unless a URL scheme is stable (laws on gesetze-im-internet.de). **No guessed deep links.**
- Every source has `last_checked_at`; `null` means not yet verified by an editor (true for all MVP sources).
- Automated link checks may set `last_check_failed_at` and flag content, but never rewrite it.

## What we never publish
Invented addresses, opening hours, fees, appointment availability, processing times or amounts;
guarantees about residence decisions; stereotypes. Changing amounts (blocked account, minimum wage,
contributions) only from versioned, reviewed data with source and validity date.

## Distinguish clearly
- **Legal duty** (with norm, e.g. § 17 BMG) vs. **local rule** (e.g. waste separation) vs.
  **social custom**.
- **Deadline kinds:** legal · set by authority · recommended · personal · unconfirmed (AI).

## Workflow & statuses
`draft → pending_review → published → needs_update → (pending_review …) → archived`
- Editors write EN + DE; German official terms stay visible in all languages (“Residence registration (Anmeldung)”).
- Legally relevant content requires review by a qualified person (four-eyes, enforced in DB) and ≥1 official source.
- Every approval stores a snapshot and sets the next review date (+180 days, adjustable).
- Overdue reviews are flagged `needs_update` (`flag_outdated_articles()`), and the app shows “may be outdated”.
- Machine translations must be marked (`machine_translated`) and reviewed before legally relevant use.

## MVP content status
All 32 task templates, 9 articles and 7 authority guides are **editorial drafts** (status
`pending_review`, `lastReviewedAt: null`). The app labels them accordingly. Before inviting real test
users, a migration/legal expert should review at least the residence, registration and family tasks.
