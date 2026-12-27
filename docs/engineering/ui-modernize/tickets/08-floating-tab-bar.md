# 08: Floating tab bar

**What to build:** the tab bar floats above the content as a translucent, blurred bar with a 24 px radius, inset from the screen edges and clear of the home indicator. Content scrolls beneath it. The active tab gets a filled icon pill. On desktop the bar stays within the phone-width content column. Browsers without `backdrop-filter` get the opaque dock color.

**Blocked by:** 01.

**Design sections:** Current UI and critique (finding 6); Failure handling and recovery (`backdrop-filter` fallback); Engineer defaults (desktop stays a phone column).

**Write scope:** `src/ui/components/TabBar.tsx`; `src/ui/styles.css` - the `.dock` and `.tab-bar` rules in the Layout section; new `e2e/tab-bar.spec.ts`.

**Verify:**
- `npx playwright test e2e/tab-bar.spec.ts`
- `npm test && npm run typecheck && npm run lint && caffeinate -d -u npm run test:e2e`

**Status:** ready-for-agent

- [ ] The last item on every screen can be scrolled fully above the tab bar.
- [ ] The active tab is exposed to assistive tech (`aria-current`) and visibly filled.
- [ ] At 1280 px wide, the tab bar is no wider than the content column.
- [ ] Tab order and routes are unchanged.
