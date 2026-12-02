# Design system

Source of truth: `packages/config/src/tokens.ts` (mobile) mirrored as CSS variables in
`apps/admin/src/app/globals.css`. Brand: `packages/config/src/brand.ts`.

## Direction
Minimal, premium, warm, trustworthy, international, mobile-first. No authority look, no gradients
overload, no ads, large readable text.

## Colours
| Token | Light | Dark |
| --- | --- | --- |
| background | #F7F9F6 | #0D1814 |
| surface | #FFFFFF | #15241F |
| text | #17231E | #EAF2EC |
| textSecondary | #64736B | #A6B6AD |
| primary (buttons, links) | #236B50 | #A3F5BC |
| brandSurface (hero cards, splash) | #142C25 | #142C25 |
| accent | #A3F5BC | #A3F5BC |
| warning text / surface | #92400E / #FEF3C7 | #FCD34D / #3A2A0C |
| error text / surface | #B91C1C / #FEE2E2 | #FCA5A5 / #3B1616 |
| success | #15803D / #DCFCE7 | #86EFAC / #12301E |

`#D97706` (warning) and `#DC2626` (error) from the brand palette are used for icons/borders; text
uses darker variants because the brand values do not reach 4.5:1 on light surfaces.
All text/background pairs are verified automatically (`packages/config/test/contrast.test.ts`, WCAG AA ≥ 4.5:1).

## Typography
Inter (400/500/600/700) via `@expo-google-fonts/inter`, system fallbacks for other scripts.
Scale: display 32, title 24, heading 19, body 16, label 14, caption 13. System font scaling is
respected (capped at 2×).

## Spacing, radius, touch targets
Spacing 2/4/8/12/16/24/32/48 · radius 8/12/16/24/pill · min. touch target 48 dp.

## Components (`apps/mobile/src/components/ui`)
Button (primary, secondary, ghost, danger, onBrand, ghostOnBrand; loading/disabled states), Card /
PressableCard (tones), Input (label, hint, error with live region), OptionCard (radio/checkbox
semantics), Chip, Badge, StatusPill (icon + text), ProgressBar (animated, accessible value),
BottomSheet, ConfirmDialog, Toast (announced to screen readers), Skeleton, EmptyState, ErrorState,
Banner, ListRow, SectionHeader, Screen. Feature components: TaskCard, DeadlineBadge/Details,
SourceList, DateField, Wordmark.

## Motion
Reanimated, 150–400 ms: splash zoom/fade, step fade-in, progress fill, success check, toast, sheet
slide. All motion is disabled when the OS “reduce motion” setting is on.

## Status & states
Status is never conveyed by colour alone: every status has an icon and a label. Planned features show
a “Planned” badge and are disabled.
