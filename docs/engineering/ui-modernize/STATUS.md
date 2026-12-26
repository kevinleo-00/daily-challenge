# ui-modernize

Request: Modernize the UI of the 100 days challenge app (Daily Challenge PWA) so it looks and feels like a modern app.

- phase: approval
- track: large
- base branch: main @ 78e1d3e8f4d8fc38a36fd94d5e8f65ff64946047
- integration branch: engineer/ui-modernize
- integration worktree: /Users/junlinliu/workplace/daily-challenge-ui-modernize
- scope of this run: Phases 0-4 only (route, requirements, design, approval, tickets). Implementation goes to a separate Developer bot.

## Design approval

| date | approver | DESIGN.md sha256 | note |
| --- | --- | --- | --- |

## Tickets

| id | title | status | worker branch | merge commit |
| --- | --- | --- | --- | --- |

status: blocked | ready | in-progress | merged | failed

## Blockers and decisions

- 2026-12-26: Track Large - the change touches every screen, the shared design tokens, both themes (Classic, Pixel) and five locales, so it needs a design and a ticket graph rather than one change.
- 2026-12-26: Baseline screenshots captured from a scratch copy (/tmp/dc-design) with the repo's own screenshot test at iPhone 15 and at 1280 px desktop. Desktop run found a real bug: the photo compare dialog fills the viewport and its Close button is unreachable, so the screenshot test cannot finish at desktop width.
- 2026-12-26: The coordinator stopped without answering requirements question 1, and the run told the engineer to decide. The engineer took the recommended answer on every requirements question (iOS-native evolution with a bold Today hero; Pixel via tokens; desktop stays a phone column; no new dependencies; vibrate only where supported). Each is listed as an engineer default in SPEC.md and DESIGN.md for the owner to overturn at design review.
- 2026-12-26: interrogate not run on the design: no persistence, concurrency, or security change.
- 2026-12-26: plannotator design gate opened and was stopped at the 2-hour background limit with no decision. Fallback: DESIGN.md path and summary sent to the coordinator; waiting for an explicit "approved". Tickets (Phase 4) not written yet.
