# 04: Today hero

**What to build:** Today opens with a bold gradient hero card: a 132 px ring labelled TODAY, large "190 / 300 reps" numerals, "110 to go", a current-streak pill, and a challenge-percent pill. Past days opened from the calendar show the same hero without the streak and challenge pills. The hero is readable in light and dark mode.

**Blocked by:** 01, 02.

**Design sections:** Current UI and critique (finding 2); Proposed look; Proposed architecture (`DayHero`); Interfaces and data models (`DayHero` props).

**Write scope:** new `src/ui/components/DayHero.tsx`; `src/ui/components/Ring.tsx`; the hero part of `src/ui/components/DayView.tsx`; `src/ui/screens/TodayScreen.tsx`; `src/ui/screens/DayScreen.tsx`; `src/ui/styles.css` - the hero rules in the Day section; new `e2e/hero.spec.ts`.

**Verify:**
- `npx playwright test e2e/hero.spec.ts`
- `npm test && npm run typecheck && npm run lint && caffeinate -d -u npm run test:e2e`

**Status:** ready-for-agent

- [ ] Today shows counted and goal reps, reps left (or target hit), streak, and challenge percent, each with an accessible name; a past day shows the hero without streak and challenge percent.
- [ ] The ring fraction caps each item at its target, the same rule as today.
- [ ] Hero text meets 4.5:1 contrast on the gradient (3:1 for the large numerals) in light and dark.
- [ ] No layout shift when logging reps.
