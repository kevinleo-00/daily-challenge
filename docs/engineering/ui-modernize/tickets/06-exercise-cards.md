# 06: Refreshed exercise cards

**What to build:** each exercise card on Today and on past days shows an icon tile, a "40 to go" or "Target hit" subtitle, larger numerals, a 10 px gradient progress bar that animates when reps change, rounded chips that scale when pressed, and a distinct done state with a tinted icon tile. All four actions (quick-add amounts, Other, undo) keep their current behavior.

**Blocked by:** 01, 02, 04 (shares the day view with the hero).

**Design sections:** Current UI and critique (findings 3 press feedback, and 5); Proposed look; Requirements and constraints (animation limits).

**Write scope:** the exercise-card part of `src/ui/components/DayView.tsx`; `src/ui/components/Icon.tsx` if a tile icon is needed; `src/ui/styles.css` - the card, bar, and chip rules in the Day section; new `e2e/cards.spec.ts`.

**Verify:**
- `npx playwright test e2e/cards.spec.ts e2e/flow.spec.ts`
- `npm test && npm run typecheck && npm run lint && caffeinate -d -u npm run test:e2e`

**Status:** ready-for-agent

- [ ] Each card says how many reps are left, or that the target is hit; over-target logging still works.
- [ ] The bar animates on `width` or `transform` only, within 300 ms, and not at all under reduced motion.
- [ ] Chips and buttons keep a hit area of at least 44 px and an accessible name.
- [ ] The existing flow tests pass unchanged.
