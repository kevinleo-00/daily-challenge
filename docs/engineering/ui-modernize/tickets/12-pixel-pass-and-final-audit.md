# 12: Pixel pass and final accessibility audit

**What to build:** every new element (hero, week strip, cards, toast, floating tab bar, calendar legend, empty and finished states, sheets) keeps the retro look under the Pixel theme: gradients become flat Pixel colors, motion is stepped or off, corners follow Pixel's radius rule. A tap-target audit confirms every button and link on Today, Calendar, Photos, and Settings is at least 44 x 44 px. Screenshots of every screen in light, dark, and Pixel at iPhone 15 and desktop are reviewed by eye and any defect is fixed.

**Blocked by:** 01, 02, 03, 04, 05, 06, 07, 08, 09, 10, 11.

**Design sections:** Requirements and constraints (Pixel, accessibility, bundle size); State ownership and invariants (themes differ only in CSS); Testing strategy (tap targets, screenshot review).

**Write scope:** `src/ui/theme-pixel.css`; small fixes in `src/ui/styles.css` found by the review; `e2e/theme.spec.ts`; new `e2e/tap-targets.spec.ts`.

**Verify:**
- `npx playwright test e2e/tap-targets.spec.ts e2e/theme.spec.ts e2e/screens.spec.ts`
- `npm run build` (gzipped bundle growth vs base `78e1d3e` is about 5 KB or less)
- `npm test && npm run typecheck && npm run lint && caffeinate -d -u npm run test:e2e`

**Status:** ready-for-agent

- [ ] Under Pixel, no new element shows a gradient, blur, or smooth animation, and all text stays legible.
- [ ] Every button and link on Today, Calendar, Photos, and Settings is at least 44 x 44 px.
- [ ] Screens in light, dark, and Pixel at iPhone 15 and desktop are reviewed and defects fixed; Japanese, Chinese, and Korean show no overflow.
- [ ] Gzipped bundle growth is about 5 KB or less.
