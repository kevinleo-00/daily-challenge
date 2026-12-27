# ui-modernize

Request: Modernize the UI of the 100 days challenge app (Daily Challenge PWA) so it looks and feels like a modern app.

- phase: tickets
- track: large
- base branch: main @ 78e1d3e8f4d8fc38a36fd94d5e8f65ff64946047
- integration branch: engineer/ui-modernize
- integration worktree: /Users/junlinliu/workplace/daily-challenge-ui-modernize
- scope of this run: Phases 0-4 only (route, requirements, design, approval, tickets). Implementation goes to a separate Developer bot.

## Design approval

| date | approver | DESIGN.md sha256 | note |
| --- | --- | --- | --- |
| 2026-12-26 | owner, via Plannotator gate (`{"decision":"approved"}`, exit 0) | 2af2ed405038ac6e2d161b11debd2d7c85355ab80abe00d7748044f47bf4e5a4 | approved as committed in f2844d3 |

## Tickets

| id | title | status | worker branch | merge commit |
| --- | --- | --- | --- | --- |
| 01 | Design tokens v2 and accessibility baseline | merged | engineer/ui-modernize | committed directly on the integration branch |
| 02 | Strings and derived stats contract | merged | engineer/ui-modernize | e7923e7 |
| 03 | Fix the desktop photo viewer and compare view | merged | engineer/ui-modernize-t03 | fast-forward onto engineer/ui-modernize |
| 04 | Today hero | merged | engineer/ui-modernize-t04 | see git log (fast-forwarded) |
| 05 | Week strip on Today | merged | engineer/ui-modernize-t05 | see git log (fast-forwarded) |
| 06 | Refreshed exercise cards | merged | engineer/ui-modernize-t06 | see git log (fast-forwarded) |
| 07 | Logging feedback - toast, vibration, day-complete celebration | blocked | | |
| 08 | Floating tab bar | merged | engineer/ui-modernize-t08 | see git log (fast-forwarded) |
| 09 | Calendar refresh | merged | engineer/ui-modernize-t09 | see git log (fast-forwarded) |
| 10 | Empty and finished states | blocked | | |
| 11 | Sheets and inputs | merged | engineer/ui-modernize-t11 | see git log (fast-forwarded) |
| 12 | Pixel pass and final accessibility audit | blocked | | |

status: blocked | ready | in-progress | merged | failed

## Blockers and decisions

- 2026-12-26: Track Large - the change touches every screen, the shared design tokens, both themes (Classic, Pixel) and five locales, so it needs a design and a ticket graph rather than one change.
- 2026-12-26: Baseline screenshots captured from a scratch copy (/tmp/dc-design) with the repo's own screenshot test at iPhone 15 and at 1280 px desktop. Desktop run found a real bug: the photo compare dialog fills the viewport and its Close button is unreachable, so the screenshot test cannot finish at desktop width.
- 2026-12-26: The coordinator stopped without answering requirements question 1, and the run told the engineer to decide. The engineer took the recommended answer on every requirements question (iOS-native evolution with a bold Today hero; Pixel via tokens; desktop stays a phone column; no new dependencies; vibrate only where supported). Each is listed as an engineer default in SPEC.md and DESIGN.md for the owner to overturn at design review.
- 2026-12-26: interrogate not run on the design: no persistence, concurrency, or security change.
- 2026-12-26: plannotator design gate opened and was stopped at the 2-hour background limit with no decision. Fallback: DESIGN.md path and summary sent to the coordinator; waiting for an explicit "approved". Tickets (Phase 4) not written yet.
- 2026-12-26: Design gate reopened in Plannotator and approved by the owner (hash above). The engineer defaults in SPEC.md and DESIGN.md stand.
- 2026-12-26: 12 tickets written in tickets/. Numbering differs from the draft Ticket column in DESIGN.md's findings table: strings and derived stats became their own contract ticket (02), so finding 1 is ticket 03, finding 2 is 04, 4 is 05, 5 is 06, 3 is 07, 6 is 08, 7 is 09, 8 is 10, 9 is 11, the Pixel pass is 12; findings 10 and 11 stay in 01. Write scopes in styles.css are by section so parallel tickets do not overlap. Graph validated: no cycles, all blockers exist, no write-scope overlap between tickets that can run together. Breakdown waits for the owner's OK before implementation.
- 2026-12-26: Owner changed the plan: one Developer chat per ticket. Tickets 01 and 02 landed on the integration branch; 03 to 12 go to separate chats.
- 2026-12-26: Ticket 02 adds `day.repsOf`, `today.weekLabel`, and `today.statDays`/`statLongest`/`statPercent` beyond the design's key list, for the hero numerals, the week strip's list name, and the finished card's stat labels. `src/ui/i18n/catalogs.test.ts` checks every catalog has exactly the English keys.
- 2026-12-26: Ticket 01 notes for later tickets. The focus ring is an outline (`--focus-ring: 3px solid var(--accent)`, `--focus-offset`), not the box-shadow sketched in the design, so it never fights the card shadows or Pixel frames that already use `box-shadow`. Custom properties cannot fall back by declaring twice (any value is valid at parse time), so color-mix tokens get their solid value in the token block and the color-mix value inside `@supports (color: color-mix(...))`. Reduced motion zeroes `--dur-1`/`--dur-2` and forces every transition and animation off. Pixel sets `--elev-1`/`--elev-2` to its window frame and `--hero-bg` to its flat window color. WebKit's Tab key reaches only text fields, so `e2e/a11y.spec.ts` focuses controls directly after a reload (keyboard modality); `e2e/seed.ts` is a shared helper that imports the fixture.
- 2026-12-26: Ticket 08 notes. The active tab's pill is the tab's own SVG (padding, radius, `--accent-soft` background), so the markup and Pixel's `.tab > span` cursor selectors are unchanged and TabBar.tsx needed no edit. The bar sits at `max(12px, safe-bottom - 12px)`, inset by `--gutter` and capped at the content column. For ticket 12: `theme-pixel.css` still gives `.dock` only a `border-top` frame, so the floating Pixel bar has no side or bottom frame. Parallel e2e runs collide on port 4173 (and `reuseExistingServer` can silently test another worktree's build); ticket 08 ran Playwright through a scratch config on another port.
- 2026-12-26: Ticket 03 notes. Only compare was broken at 1280 x 860; the single-photo viewer already fit, and `e2e/desktop.spec.ts` guards both. The `desktop-webkit` Playwright project (Desktop Safari, 1280 x 860) runs only `desktop.spec.ts` and `screens.spec.ts`, and its screenshots are prefixed `desktop-`. Compare figures narrow to the stage height through a container query (`--compare-caption` estimates the caption block) and meet in the middle; the photo also shrinks with `object-fit: contain`, so it always fits. iPhone compare and viewer shots are byte-identical to before in light, dark and Pixel. `screens.spec.ts` now waits for dialog photos to mount and decode, which fixes an intermittently empty viewer shot.
- 2026-12-26: Ticket 11 notes. Typed digits in a sheet's number field were the same gray as the placeholder (the muted `.field` label color is inherited by the input), so the Sheets section sets `.sheet .field .number-field` to `--text`; this also darkens the editor's length and target values to match its text fields. The large centered reps field is `.sheet:not(.tall) .field > .number-field`, since DayView is outside ticket 11's scope and the custom reps sheet is the only short sheet with a number field; NumberField.tsx needed no change. `Sheet` moves focus into the dialog on open and returns it to the opener on close, following the opener chain when an action sheet hands off to a confirm sheet. For ticket 12: `theme-pixel.css` keeps `.button:disabled { opacity: 0.45 }`, which wins over the Sheets section's `opacity: 1`, so a disabled Pixel button in a sheet is the neutral fill at 45% (still clearly disabled); Pixel's placeholder and typed text share weight 400, so they differ by color only.
- 2026-12-26: Ticket 04 notes. The hero keeps the status pill and the "Day complete. Nice work!" note, because `e2e/flow.spec.ts` checks both; the ticket's "target hit" reads as that note. Day 1 shown before a challenge starts gets the past-day hero (no TODAY label, no pills), since it is not today. Two lines reserve their size with a hidden copy of the longest text (`data-room` plus a `::before` stacked in the same grid cell): the numeral (the goal's digits) and the note (the day-complete message), so logging and finishing the day never move the layout. `t.day.repsTotal` is no longer used by the UI. For ticket 12: in Pixel the hero ring fill is white (`--on-hero`), not the yellow accent, and the hero pills are dark tinted rectangles.
- 2026-12-26: Ticket 06 notes. Items have no icon of their own, so every open card's tile shows a new `dumbbell` line icon on `--accent-soft` and a done card's tile shows the check on `--done-soft`. The subtitle (`.item-sub`) sits outside `.item-count`, so the count text stays "125 / 100" for `flow.spec.ts`. The undo chip is a fixed 72 px column (fits the icon plus a four-digit amount) so logging never moves the layout; the three amount chips share the rest. The press scale is `.item-actions .chip:active:not(:disabled)` in the Day section; Pixel's own 1 px press rule has equal specificity and loads later, so Pixel keeps its press. For ticket 12: Pixel's tile is a square `--accent-soft` block (yellow-tinted icon) with no frame, and Pixel's segmented bar replaces the gradient, which is intended.
- 2026-12-26: Ticket 05 notes. DayView.tsx is outside ticket 05's write scope, but the hero renders inside DayView, so with the coordinator's approval DayView gained one optional `belowHero` prop rendered right after `DayHero`; Today passes `WeekStrip` through it, so the strip sits between the hero and the cards in both DOM and visual order. The dots show the challenge day number (as the mockup and the calendar do) under a narrow weekday letter. They use the calendar's soft states (done tint, missed outline, today ringed in the accent), not the mockup's solid green dots with white numbers: design finding 7 moved the calendar away from saturated green blocks, and white on dark mode's `--done` is under 3:1. Today is a span with `aria-current="date"`, not a link, because it is already on screen. Each day's name is `t.calendar.cell` ("Day 17, Dec 9, Done") in sr-only text. For ticket 12: in Pixel the dots are square (`--rounding: 0`) and done numbers are Pixel's green on a faint green tint over the window blue; check that contrast in the final audit.
