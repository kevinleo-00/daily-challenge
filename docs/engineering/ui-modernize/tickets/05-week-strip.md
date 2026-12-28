# 05: Week strip on Today

**What to build:** under the hero, a strip of the last seven challenge days shows each day's status (done, missed, in progress, today) at a glance. Tapping a past day opens that day's screen so a forgotten log can be fixed.

**Blocked by:** 02, 04 (both change Today's screen).

**Design sections:** Current UI and critique (finding 4); Proposed architecture (`WeekStrip`); Interfaces and data models (`recentDays`).

**Write scope:** new `src/ui/components/WeekStrip.tsx`; `src/ui/screens/TodayScreen.tsx`; `src/ui/styles.css` - a new Week strip section; new `e2e/week-strip.spec.ts`.

**Verify:**
- `npx playwright test e2e/week-strip.spec.ts`
- `npm test && npm run typecheck && npm run lint && caffeinate -d -u npm run test:e2e`

**Status:** ready-for-agent

- [ ] Mid-challenge the strip shows seven days; on days 1 to 6 it shows only the days so far.
- [ ] Each day has an accessible name that includes its date and status, and a hit area of at least 44 px.
- [ ] Tapping a past day navigates to that day's screen.
