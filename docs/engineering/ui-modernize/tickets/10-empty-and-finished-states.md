# 10: Empty and finished states

**What to build:** the no-challenge Today screen and the empty Photos screen show an illustrated empty state (tinted icon disc, title, body, one primary action). When a challenge has ended, Today shows a celebration card with days done, longest streak, and completion percent, plus the existing See calendar and Start another actions.

**Blocked by:** 02, 03 (shares the Photos screen), 05 (shares Today's screen).

**Design sections:** Current UI and critique (finding 8); Proposed architecture (`EmptyState`); Interfaces and data models (`EmptyState` props, `longestStreak`).

**Write scope:** new `src/ui/components/EmptyState.tsx`; `src/ui/components/NoChallenge.tsx`; the finished card in `src/ui/screens/TodayScreen.tsx`; the empty state in `src/ui/screens/PhotosScreen.tsx`; `src/ui/styles.css` - a new Empty state section and the finished rules; new `e2e/empty-states.spec.ts`. Uses existing icons only; `Icon.tsx` belongs to 06, which can run at the same time.

**Verify:**
- `npx playwright test e2e/empty-states.spec.ts`
- `npm test && npm run typecheck && npm run lint && caffeinate -d -u npm run test:e2e`

**Status:** ready-for-agent

- [ ] With no challenge, Today shows the empty state with one primary action that starts the challenge editor.
- [ ] With no photos, Photos explains how to add one and offers the action.
- [ ] A finished challenge shows days done, longest streak, and completion percent with correct values.
- [ ] Text fits without overflow in all five languages at iPhone 15 width.
