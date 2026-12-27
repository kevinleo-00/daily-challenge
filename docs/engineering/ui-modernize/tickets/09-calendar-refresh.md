# 09: Calendar refresh

**What to build:** the calendar reads clearly: done days are a soft tinted fill with a done-color number, missed days are outlined, today is ringed, upcoming days are muted, a legend row explains the four states, and the stat row is lighter. Tapping a day still opens it.

**Blocked by:** 01, 02.

**Design sections:** Current UI and critique (finding 7).

**Write scope:** `src/ui/screens/CalendarScreen.tsx`; `src/ui/styles.css` - the Calendar section; new `e2e/calendar.spec.ts`.

**Verify:**
- `npx playwright test e2e/calendar.spec.ts`
- `npm test && npm run typecheck && npm run lint && caffeinate -d -u npm run test:e2e`

**Status:** ready-for-agent

- [ ] A legend for done, missed, today, and upcoming is visible and translated.
- [ ] Day numbers meet 4.5:1 contrast in every state, in light and dark.
- [ ] Every day cell keeps an accessible name with its date and status, and tapping a day opens it.
