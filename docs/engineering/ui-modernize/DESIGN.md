# UI modernization design

Spec: ./SPEC.md

App: Daily Challenge, an offline iPhone PWA (React 19, Vite, TypeScript, plain CSS with custom-property tokens, no component library). Two themes: Classic (follows light and dark mode) and Pixel (retro RPG). Five UI languages. Baseline captured 2026-12-26 from `main` @ 78e1d3e with the repo's screenshot test at iPhone 15 (393 x 852) and desktop (1280 x 860).

## Requirements and constraints

From SPEC.md:

- Evolve Classic toward a modern fitness-app feel; the Today hero gets the boldest treatment (accent gradient, big numerals, streak).
- Pixel keeps its look; new elements reach it through tokens plus one final Pixel pass.
- Desktop stays a centered phone column; fix the photo compare and viewer only.
- No new runtime dependencies, no data or storage change, no per-log timestamps.
- Every new string lands in all five catalogs.
- Accessibility: visible focus, `prefers-reduced-motion`, text contrast at least 4.5:1 (3:1 for large numerals and UI shapes), tap targets at least 44 px.

Non-functional: no layout shift when logging; animations at most 300 ms and on `transform`/`opacity`/`stroke-dashoffset`/`width` only; the production bundle grows by no more than about 5 KB gzipped.

## Current UI and critique

Screens below are the real app, iPhone 15, Classic light unless noted.

| Today | Today, bottom | Custom reps | Calendar |
| --- | --- | --- | --- |
| ![Today](screens/04-today-light.png) | ![Today bottom](screens/05-today-bottom-light.png) | ![Custom reps](screens/06-custom-reps-light.png) | ![Calendar](screens/07-calendar-light.png) |

| Empty Today | Photos empty | Finished | Settings |
| --- | --- | --- | --- |
| ![Empty](screens/01-today-empty-light.png) | ![Photos empty](screens/03-photos-empty-light.png) | ![Finished](screens/18-today-finished-light.png) | ![Settings](screens/13-settings-light.png) |

| Today, dark | Calendar, dark | Desktop Today | Desktop photo compare (broken) |
| --- | --- | --- | --- |
| ![Today dark](screens/04-today-dark.png) | ![Calendar dark](screens/07-calendar-dark.png) | ![Desktop Today](screens/desktop-04-today-light.png) | ![Desktop compare](screens/desktop-12-photos-compare-light.png) |

Findings, most important first. Effort: S under half a day, M about a day, L two or more days.

| # | Area | Problem | Proposed change | Effort | Impact | Ticket |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Broken | Desktop photo compare: each photo is half the window wide at a fixed 3:4 ratio (about 640 x 850 px at 1280 wide), taller than the 860 px window. The centered row overflows upward over the header, so the photos cover the Close button and captions. The screenshot test times out here at desktop width. | Size compare photos by the available height (grid row `minmax(0, 1fr)`, `max-height: 100%`, `object-fit: contain`), clip the stage with `overflow: hidden`, and keep the header above the stage. Check the single-photo viewer at the same size. | S | High (feature unusable) | 02 |
| 2 | Today hierarchy | The hero is a white card with a 96 px ring and one line of text; it carries the same weight as every exercise card. Streak and challenge progress are absent from Today. | Gradient hero card: 132 px ring with "TODAY" label, big "190 / 300 reps", "110 to go", streak and challenge-percent pills. | M | High (main screen, opened many times a day) | 03 |
| 3 | Feedback and motion | Tapping +10 changes a number. No press state beyond opacity, no confirmation, no celebration when a day completes. Undo is a small grey chip. | Press scale on chips and buttons; animated bar and numeral bump; toast "Logged +25 Push-ups - Undo" in a live region; `navigator.vibrate(10)` where supported; day-complete celebration (ring pulse plus confetti-free check burst, announced). | M | High | 05, 06 |
| 4 | Consistency at a glance | Recent days are only visible on the Calendar tab. | Seven-day week strip under the hero; tapping a past day opens it. | S | Medium | 04 |
| 5 | Exercise cards | Name and "60 / 100" only; nothing says what's left; four equal pills; done cards look the same apart from green numbers. | Icon tile, "40 to go" or "Target hit" subtitle, larger numerals, 10 px gradient bar, 14 px-radius chips, done state with tinted icon tile. | S | Medium | 05 |
| 6 | Tab bar and headers | Full-width opaque dock with a hairline; on desktop it spans the window while content is 640 px. | Floating translucent tab bar (blur, 24 px radius, inset from edges, safe-area aware), constrained to the content column on desktop; active tab gets a filled icon pill. | S | Medium | 07 |
| 7 | Calendar | Saturated solid-green blocks with white numbers dominate; missed days are pale pink with red numbers at low contrast; no legend; four stat tiles are heavy. | Softer done cells (tinted fill, done-color number), missed cells outlined, today ringed, a legend row, lighter stat row. | M | Medium | 08 |
| 8 | Empty and finished states | Heading plus paragraph in a large blank area; finished state is a plain card. | Tinted icon disc illustration, title, body, single primary action; finished state becomes a celebration card with days done, longest streak, completion percent. | S | Medium | 09 |
| 9 | Sheets and inputs | Custom reps placeholder "15" looks like a typed value; disabled Add is a washed-out blue that reads as enabled; sheets have no grabber. | Muted placeholder, large centered numeric input, clear disabled style, grabber, 20 px top radius. | S | Medium | 10 |
| 10 | Accessibility | No `:focus-visible` styles on buttons, chips, links, tab bar; animations ignore `prefers-reduced-motion`. | Global focus ring token; reduced-motion rule that zeroes durations. | S | Medium | 01 |
| 11 | Spacing and type | Uniform 14 px radius and 1 px shadows everywhere make it flat; card titles and body share weight. | Radius scale (12/20/28), two elevation levels, tightened large-title tracking, tabular numerals for counts. | S | Medium | 01 |

## Proposed look

Mockup of the top changes (findings 2 to 6): gradient hero, week strip, refreshed exercise cards, logging toast, floating tab bar, in light and dark. Source: [mockup/today.html](mockup/today.html). Emoji stand in for the app's own line icons; exercise cards keep all four actions (the mockup shows them on one card only to save space).

![Proposed Today](mockup/today.png)

## Proposed architecture

No new layers. The change lives in the UI layer plus two pure derivations in the domain.

```
domain/challenge.ts   + recentDays(), longestStreak()        (pure, unit tested)
ui/styles.css         tokens v2 + per-component sections      (Classic light/dark)
ui/theme-pixel.css    Pixel token mapping + Pixel component rules
ui/i18n/*.ts          new message keys in all five catalogs
ui/components/
  DayHero.tsx         new - extracted from DayView, takes the hero data
  WeekStrip.tsx       new - seven day dots linking to #/day/<date>
  Toast.tsx           new - one live-region toast with an optional action
  feedback.ts         new - vibrate() wrapper, reduced-motion check
  EmptyState.tsx      new - icon disc + title + body + action
  DayView.tsx         uses DayHero, new card markup, calls toast/feedback
  TabBar.tsx, Sheet.tsx, NumberField.tsx, Ring.tsx  restyled, small markup changes
ui/screens/           Today (hero data, week strip, finished card), Calendar (legend), Photos (dialog fix, empty state)
```

Flow when logging: chip click → `dispatch(log/add)` (unchanged) → DayView re-renders with new reps → CSS transitions animate bar, ring, numeral → `toast.show({ text, action: Undo })` → `feedback.tap()` vibrates where supported → if the day just became done (status changed from in-progress to done in this render), DayHero plays the celebration and the toast text says the day is complete.

## Alternatives considered

1. **Adopt a component and motion library (for example Radix plus Framer Motion).** Gives polished primitives and spring physics. Lost: adds about 40+ KB gzipped to an offline PWA, fights the existing token-driven Pixel theme, and duplicates components the app already has. CSS transitions cover every motion in this design.
2. **Full new brand identity across all screens (direction B in the requirements).** Bigger visual payoff, but every screen and both color schemes and Pixel need retuning, and it risks the familiar iOS feel. Lost on effort-to-value; the hero alone captures most of the payoff where users spend their time.
3. **Toast owned by each screen versus one app-level toast.** Per-screen toasts would duplicate markup and could stack on navigation. Chosen: one `ToastProvider` at the App root, so there is one live region and one toast at a time.

## Interfaces and data models

No AppState change. New pure derivations (domain, unit tested):

```ts
/** The last `count` challenge days up to and including `today`, oldest first, clamped to the challenge. */
export function recentDays(
  challenge: Challenge, logs: Record<LogId, RepLog>, today: LocalDate, count = 7,
): { date: LocalDate; day: number; status: DayStatus }[];

/** Longest run of consecutive done days in the challenge so far. */
export function longestStreak(challenge: Challenge, logs: Record<LogId, RepLog>, today: LocalDate): number;
```

UI contracts:

```ts
// DayHero.tsx
export function DayHero(props: {
  fraction: number;                 // 0..1, items capped at target (same rule as today)
  counted: number; goal: number;
  status: DayStatus;
  context: { kind: 'today'; streak: number; challengePercent: number } | { kind: 'past' };
}): JSX.Element;

// Toast.tsx
export function ToastProvider(props: { children: ReactNode }): JSX.Element;
export function useToast(): { show(t: { text: string; action?: { label: string; run(): void } }): void };

// feedback.ts
export function tap(): void;                 // navigator.vibrate?.(10); no-op elsewhere
export function prefersReducedMotion(): boolean;

// EmptyState.tsx
export function EmptyState(props: { icon: IconName; title: string; body: string; action?: ReactNode }): JSX.Element;
```

New tokens (Classic light, Classic dark, Pixel):

```css
--radius-s: 12px; --radius-m: 20px; --radius-l: 28px;
--elev-1: 0 1px 2px rgb(0 0 0 / .04), 0 8px 24px rgb(17 17 20 / .06);
--elev-2: 0 12px 30px rgb(45 70 200 / .28);
--hero-bg: linear-gradient(135deg, #1d6fd6, #5b4ff5);   /* dark: #1b4f9c -> #3b2fb0; Pixel: flat window color */
--on-hero: #fff;
--accent-2: #5b4ff5;
--accent: #1862c0; --accent-soft: rgba(24, 98, 192, .10); --on-accent: #fff;   /* dark: #529df4, rgba(82, 157, 244, .16), #03142c */
--dur-1: 120ms; --dur-2: 240ms; --ease: cubic-bezier(.2,.8,.2,1);
--focus-ring: 0 0 0 3px color-mix(in srgb, var(--accent) 45%, transparent);
--dock-glass: color-mix(in srgb, var(--surface) 78%, transparent);
```

Accent retune (2026-12-27, after ticket 12's audit): every text use of the Classic accent meets 4.5:1. Light `--accent` went from #1d6fd6 to #1862c0 and its tint from 12% to 10%, so accent text on a secondary button sitting on the page background clears 4.5:1. Dark `--accent` went from #3d8ff0 to #529df4 (tint 18% to 16%); a blue light enough to read as text on dark surfaces is too light for white text, so dark `--on-accent` is a dark navy, as dark `--on-done` already is. The hero gradient keeps its own colors. `e2e/accent-contrast.spec.ts` audits every screen.

`@media (prefers-reduced-motion: reduce)` sets `--dur-1` and `--dur-2` to `0ms` and disables keyframe animations. Pixel sets durations to 0 and uses its existing stepped look.

New message keys (all five catalogs): `day.toGo(n)`, `day.targetHit`, `today.streak(n)`, `today.challengePercent(n)`, `today.heroLabel`, `toast.logged(n, item)`, `toast.dayComplete`, `common.undo`, `calendar.legend.{done,missed,today,upcoming}`, `today.finishedStats(done, longest, percent)`, `photos.emptyAction`.

## State ownership and invariants

- AppState stays the single source of truth; nothing new is stored. Streak, reps left, recent days, and longest streak are derived on render.
- The toast state is owned by `ToastProvider` only; showing a new toast replaces the current one. Undo in a toast dispatches the same `log/undo` action as the card's undo chip, so the two can never disagree.
- The celebration is derived from a status transition observed in DayView (previous render in-progress, this render done, same date). It is never stored, so reloading never replays it.
- Invariant: every interactive element keeps an accessible name and a 44 px minimum hit area.
- Invariant: Pixel and Classic share markup; themes differ only in CSS.

## Failure handling and recovery

- `navigator.vibrate` missing or throwing: `tap()` is a guarded no-op.
- `backdrop-filter` unsupported: tab bar falls back to the opaque `--dock-bg` via `@supports`.
- `color-mix` unsupported (Safari before 16.2): tokens provide a solid fallback value first.
- Undo from a toast after navigating away: the toast closes on route change, so its Undo can't act on a day the user is no longer viewing.
- No new persistence paths, so no new data failure modes.

## Concurrency and consistency

Single-threaded UI. Rapid taps: each tap dispatches its own `log/add`; the toast shows the latest one and its Undo removes the latest chunk for that item, which matches the existing per-item undo rule. CSS transitions are interruptible, so rapid taps never queue animations.

## Testing strategy

- Vitest (`npm test`): `recentDays` (start of challenge, mid, after end, upcoming days excluded), `longestStreak` (gaps, today in progress, finished challenge).
- Playwright, WebKit iPhone 15 (`npm run test:e2e`):
  - log reps → toast visible with text and Undo → Undo restores count (extend `flow.spec.ts`);
  - completing the last item announces the day complete (role=status text);
  - week strip: seven days, past day link opens the day screen;
  - focus ring: Tab to a chip, its computed `box-shadow` or `outline` is not `none`;
  - reduced motion: with `reducedMotion: 'reduce'`, a chip's computed `transition-duration` is `0s`;
  - tap targets: every button and link in Today, Calendar, Settings is at least 44 x 44;
  - desktop project at 1280 x 860: open photo viewer and compare, Close is within the viewport and closes the dialog.
- Screenshot test gains the desktop project and runs light, dark, Pixel; reviewed by eye per ticket.
- Gate per ticket: `npm test && npm run typecheck && npm run lint && caffeinate -d -u npm run test:e2e`.

## Rollout and compatibility

Ships as a normal static deploy; the service worker picks up the new build. No migration, no flag: the change is visual and every route, action, and stored byte stays the same. Backups made before and after are interchangeable. Ticket order keeps `main` releasable after every merge.

## Engineer defaults the owner may overturn

| Default | If overturned | Tickets affected |
| --- | --- | --- |
| Evolve iOS-native look, bold hero only | Full rebrand adds a token and component pass on every screen | 01, 03, 07, 08, 10 |
| Pixel via tokens plus one pass | A Pixel redesign becomes its own project | 11 |
| Desktop stays phone column | Wide layout needs a new layout ticket | 07 |
| No new dependencies | Motion library would change 05, 06 | 05, 06 |
| Vibrate only where supported | iOS haptics hack would extend `feedback.ts` | 06 |
