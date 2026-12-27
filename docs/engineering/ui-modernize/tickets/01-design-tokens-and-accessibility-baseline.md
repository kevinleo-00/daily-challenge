# 01: Design tokens v2 and accessibility baseline

**What to build:** every existing screen picks up the new visual foundation and the accessibility baseline without any layout change: a radius scale (12/20/28), two elevation levels, tabular numerals for counts, tightened large-title tracking, a visible focus ring on every button, chip, link, and tab, and a reduced-motion rule that turns all transitions and keyframe animations off. The new tokens the later tickets build on (hero gradient, on-hero color, second accent, motion durations and easing, focus ring, dock glass) exist in Classic light, Classic dark, and Pixel, with solid fallbacks where `color-mix` is unsupported.

**Blocked by:** None (can start immediately).

**Design sections:** Current UI and critique (findings 10 and 11); Interfaces and data models (new tokens, reduced-motion rule); Failure handling and recovery (`color-mix` fallback).

**Write scope:** `src/ui/styles.css` - the token blocks at the top of the file and the Controls, Cards and lists, and Screen titles sections, plus a new Motion section; `src/ui/theme-pixel.css` - its token block only (durations 0, flat hero color); new `e2e/a11y.spec.ts`.

**Verify:**
- `npx playwright test e2e/a11y.spec.ts`
- `npm test && npm run typecheck && npm run lint && caffeinate -d -u npm run test:e2e`

**Status:** ready-for-agent

- [ ] All new tokens from DESIGN.md are defined for Classic light, Classic dark, and Pixel; each `color-mix` token has a solid fallback declared first.
- [ ] Tabbing to a quick-add chip, a link, and a tab bar item shows a focus ring (computed `box-shadow` or `outline` is not `none`); mouse and touch clicks do not show it.
- [ ] With `reducedMotion: 'reduce'`, a chip's computed `transition-duration` is `0s`.
- [ ] Counts use tabular numerals; cards and sheets use the radius and elevation tokens.
- [ ] Existing e2e suites stay green; screenshots in light, dark, and Pixel reviewed by eye with no regressions.
