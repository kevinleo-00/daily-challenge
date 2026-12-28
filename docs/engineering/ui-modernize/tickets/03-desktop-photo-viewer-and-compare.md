# 03: Fix the desktop photo viewer and compare view

**What to build:** on a desktop browser (1280 x 860), the photo viewer and the side-by-side compare view fit inside the window, their header and Close button stay visible and clickable above the photos, and Close dismisses the dialog. The screenshot test gains a desktop project and can capture every screen at desktop width again.

**Blocked by:** None (can start immediately).

**Design sections:** Current UI and critique (finding 1); Testing strategy (desktop project).

**Write scope:** `src/ui/styles.css` - the viewer and compare rules in the Photos section; the viewer and compare dialog markup in `src/ui/screens/PhotosScreen.tsx` (not the empty state); `playwright.config.ts`; `e2e/screens.spec.ts`; new `e2e/desktop.spec.ts`.

**Verify:**
- `npx playwright test e2e/desktop.spec.ts`
- `npx playwright test e2e/screens.spec.ts` (completes at both iPhone 15 and desktop width)
- `npm test && npm run typecheck && npm run lint && caffeinate -d -u npm run test:e2e`

**Status:** ready-for-agent

- [ ] A failing desktop e2e test reproduces the bug first: in compare and in the viewer, Close is outside the viewport or covered.
- [ ] Compare photos are sized by available height (`object-fit: contain`), the stage clips its overflow, and the header sits above the stage.
- [ ] At 1280 x 860, Close is fully within the viewport and closes the dialog, in both the viewer and compare.
- [ ] iPhone 15 layout of the viewer and compare is unchanged (screenshot reviewed by eye).
- [ ] The desktop project runs in `npm run test:e2e` without breaking the existing iPhone specs.
