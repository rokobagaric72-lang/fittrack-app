# Design system – “Colorful Future”

> *A new life without barriers.* Bold, colourful, human, premium – but always readable and calm
> where it matters (deadlines, legal steps).

Source of truth: `packages/config/src/tokens.ts` (colours, areas, typography, radius, spacing,
shadows, motion) and `packages/config/src/brand.ts` (wordmark, slogan, statements). The admin
dashboard mirrors the tokens as CSS variables (`apps/admin/src/app/globals.css`).

## Brand
- Wordmark **`newhere.`** – lowercase, Plus Jakarta Sans ExtraBold; the **Electric Lime dot** is the recurring brand element.
  On light backgrounds the dot gets a thin Midnight ring for contrast.
- The dot appears as: splash animation, progress-bar knob, active tab indicator, route nodes,
  avatar placeholder, app icon.
- App icon: white “n” + lime dot on Midnight (`apps/mobile/assets/icon.png`, adaptive + monochrome
  variants). No flags – the brand must scale internationally.
- Statements: *Your new life starts here · Big changes. Small steps. · One step closer to home · …*

## Colours
| Role | Token | Light | Dark |
| --- | --- | --- | --- |
| Background | `background` | Cloud White #F6F5FC | Midnight #19182D |
| Surface | `surface` | #FFFFFF | #23223B |
| Text | `text` / `textSecondary` | #19182D / #68677C | #F6F5FC / #B4B3C9 |
| Primary action (pill) | `primary` | Midnight | Electric Lime (Midnight text) |
| Accent | `accent` | Electric Lime #C9FA75 | Electric Lime |
| Links | `link` | Information #2457C5 | #A9C4FF |
| Semantic | success / warning / error / info | #16803C(#126B32 text) / #B45309 / #C62828 / #2457C5 | lighter tints |

Dark mode is designed, not inverted: Midnight base, violet-tinted surfaces, pastel “glowing” area
cards keep Midnight text.

### Life areas (colour + icon + label – never colour alone)
| Area | Colour | Icon examples |
| --- | --- | --- |
| Journey | Electric Lime | Map, Route |
| AI assistant | Digital Lavender | Sparkles, orb |
| Bureaucracy / Language | Sky Blue | Landmark, IdCard, Languages |
| Education | Sunny Yellow | GraduationCap |
| Work / Family | Sunset Peach | Briefcase, Baby |
| Community / Emergency | Soft Pink | Users, Siren |
| Housing / Health | Fresh Mint | KeyRound, HeartPulse |
| Finance | Lavender | Wallet |

Mapping of domain categories → area + icon: `apps/mobile/src/components/illustrations/visuals.ts`.
All area colours with Midnight text are tested for WCAG AA (`packages/config/test/contrast.test.ts`, 59 checks).

## Typography
Plus Jakarta Sans (700/800) for editorial headlines, Inter (400–700) for UI and body. Both SIL OFL.
| Style | Size / line | Font |
| --- | --- | --- |
| hero | 40/44 | Jakarta 800 |
| display (screen title) | 34/40 | Jakarta 800 |
| title | 28/34 | Jakarta 800 |
| heading (section) | 21/27 | Jakarta 700 |
| cardTitle | 18/24 | Jakarta 700 |
| body / bodyStrong | 16/24 | Inter 400 / 600 |
| label | 14/20 | Inter 500 |
| caption | 13/18 | Inter 400 |
| number | 44/48 | Jakarta 800 |
System font scaling is respected (capped at 2×, 1.4× for hero/number). Non-Latin scripts fall back to system fonts.

## Layout
- Spacing 4/8 scale: 2, 4, 8, 12, 16, 24, 32, 48.
- Radius: 12 (sm) · 18 (md) · 24 (lg) · 32 (xl) · 36 (hero) · pill.
- Bento layouts with mixed card sizes and colour surfaces; white cards only for secondary tools.
- Shadows: `soft` (hero cards) and `floating` (tab bar) only.
- Touch targets ≥ 48 dp; pill buttons ≥ 56 dp.

## Components (`apps/mobile/src/components`)
| Component | Notes |
| --- | --- |
| `PressScale` | spring scale on press – base of all tappables |
| `Button` | pill; primary, accent, secondary, ghost, danger, onBrand, ghostOnBrand, outlineOnBrand; light haptics |
| `Card` / `PressableCard` | semantic or **area** tones; sizes md / lg / hero |
| `ChoiceCard` | onboarding answers: own colour + icon, fills with colour when selected, animated check |
| `ProgressBar` | animated fill ending in the **brand dot** knob; tones primary / onBrand / onArea |
| `FloatingTabBar` | rounded floating bar in the layout flow (never covers content), animated dot indicator, highlighted AI tab |
| `TaskCard`, `DeadlineBadge/Details`, `SourceList`, `DateField`, `Wordmark` | feature components |
| `Chip`, `Badge`, `StatusPill`, `OptionCard`, `Input`, `BottomSheet`, `ConfirmDialog`, `Toast`, `Skeleton`, `EmptyState`, `ErrorState`, `Banner`, `ListRow` | base UI |

## Illustration system (`components/illustrations`)
Own SVG illustrations (no stock, no third-party art): `GlobeHero` (globe + floating multilingual
greetings), `AreaSpot` (organic blob + icon per life area), `AreaIcon`, `RouteLine` (curvy path with
milestone nodes), `AiOrb` (lavender/mint/lime layers; idle / thinking / error), `Sparkle`, `BrandDot`, `Float`.

## Motion
| Kind | Duration |
| --- | --- |
| Micro (press, selection) | 100–180 ms, springs |
| Standard (tiles, tab dot, sheets) | 200–300 ms, staggered 50–70 ms |
| Screen / splash | 300–450 ms; splash ≈ 1.1 s total |
Reanimated + `expo-haptics` (selection on taps, success on task completion). **All** decorative
motion is disabled when the OS “reduce motion” setting is on.

## Gamification (gentle)
Journey progress, phase milestones (“First steps completed.”, “You’re getting settled.”,
“A little closer to home.”), achievements in the profile, positive confirmation on completion
(“One step closer to home.”). No streaks, no pressure, no punishment for inactivity.
Legal tasks keep their serious tone: deadline kind, legal basis and sources are always shown.

## Rules
One clear primary action per screen · planned features visible but labelled “Planned” and not
interactive · no colour-only states · no emojis as design system · no invented content.
