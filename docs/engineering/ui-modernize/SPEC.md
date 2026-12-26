# UI modernization - spec

Status: requirements decided by the lead engineer on 2026-12-26 because the owner was not reachable (the coordinator stopped without answering). Every decision below that the owner did not make is marked **(engineer default)** and can be overturned at the design review.

## Problem Statement

Daily Challenge works, but it looks like a settings screen rather than a fitness app. Today, the screen people open several times a day, is a column of identical white cards with a small progress ring; logging reps gives no visible or tactile response beyond a number changing; the streak, the strongest motivator in a 75-day challenge, is only on the Calendar tab; empty and finished states are a heading and a paragraph; there is no visible keyboard focus and no reduced-motion handling. On a desktop browser the side-by-side photo compare view fills the screen and its Close button cannot be reached.

## Solution

Evolve the existing iOS-native Classic look into a more expressive, motivating app, without changing what the app does or how its data is stored:

- A bold Today hero: accent gradient card, large ring, big rep numerals, reps left, current streak, and challenge progress.
- A week strip under the hero showing the last seven challenge days at a glance.
- Richer exercise cards: reps left, gradient progress bar, larger numerals, tactile press feedback, animated progress.
- Feedback when logging: a short "Logged +25 Push-ups - Undo" toast that screen readers announce, vibration where the browser supports it, and a small celebration when a day is completed.
- A floating translucent tab bar, refined calendar, illustrated empty states, a celebratory finished state, and polished sheets and inputs.
- Accessibility baseline: visible focus rings, reduced-motion support, contrast and tap-target checks.
- Fix the desktop photo compare and viewer so they fit the window.

## User Stories

1. As a challenger, I want Today to show my progress for the day in large type, so that I can read it at a glance between sets.
2. As a challenger, I want to see how many reps are left today, so that I know how much work remains without doing math.
3. As a challenger, I want my current streak on Today, so that I am motivated not to break it.
4. As a challenger, I want to see how far through the whole challenge I am on Today, so that I feel the long-term progress.
5. As a challenger, I want a strip of the last seven days on Today, so that I can see my recent consistency without opening the calendar.
6. As a challenger, I want to tap a day in that strip to open it, so that I can fix a forgotten log quickly.
7. As a challenger, I want each exercise card to say how many reps are left, so that I know what to do next for that exercise.
8. As a challenger, I want buttons to visibly respond when I press them, so that I know the tap registered.
9. As a challenger, I want the progress bar and numbers to animate when I log reps, so that progress feels rewarding.
10. As a challenger, I want a short confirmation with an Undo action after logging, so that I can reverse a mistaken tap from where my thumb already is.
11. As a challenger on a device that supports vibration, I want a light vibration when I log, so that I get tactile feedback.
12. As a challenger, I want a small celebration when I complete the day, so that finishing feels like an achievement.
13. As a challenger who finished a challenge, I want a summary card with my days done, longest streak, and completion, so that I can see what I achieved.
14. As a new user, I want an inviting empty state with an illustration and one clear action, so that I know how to start.
15. As a challenger without photos yet, I want the Photos empty state to explain how to add one, so that I can start my timeline.
16. As a challenger, I want a floating tab bar that lets content scroll beneath it, so that the app feels modern and uses the screen fully.
17. As a challenger, I want the calendar to read clearly, with a legend for done, missed, today, and upcoming, so that I understand the colors.
18. As a challenger, I want the custom reps sheet to make clear what is a placeholder and what I typed, so that I don't log the wrong amount.
19. As a challenger in dark mode, I want every new element to look designed for dark mode, so that nothing glares or disappears.
20. As a challenger using the Pixel theme, I want every new element to keep the retro look, so that my chosen theme stays consistent.
21. As a challenger using Japanese, Chinese, or Korean, I want new text translated and laid out without overflow, so that the app works in my language.
22. As a keyboard user, I want a visible focus ring on every control, so that I know where I am.
23. As a user who turned on Reduce Motion, I want animations replaced by instant changes, so that the app does not make me uncomfortable.
24. As a screen reader user, I want logging confirmations and the day-complete moment announced, so that I get the same feedback as sighted users.
25. As a challenger on a desktop browser, I want the photo viewer and compare view to fit the window with a reachable Close button, so that I can use them at all.
26. As a challenger on a desktop browser, I want the phone-width layout centered and tidy, so that the app is usable there without a separate layout.

## Implementation Decisions

- **Visual direction (engineer default):** evolve the iOS-native Classic theme; borrow the fitness-app look (accent gradient, large numerals) only for the Today hero. Rejected: a full new brand identity across every screen (more work, more retuning of dark mode and Pixel), and polish-only (does not deliver a modern feel).
- **Pixel theme (engineer default):** keeps its look. New elements get Pixel styling through tokens (gradients map to flat Pixel colors, motion maps to stepped or no motion) and one final Pixel pass. No Pixel redesign.
- **Desktop (engineer default):** stays a centered phone-width column. Only the broken photo compare and viewer are fixed. No wide multi-column layout.
- **Dependencies (engineer default):** no new runtime dependencies. Motion is CSS only. No animation or component library.
- **Haptics (engineer default):** `navigator.vibrate` where available. iPhone Safari does not support it, so iPhone gets visual feedback only. No iOS workarounds.
- **Data:** no change to AppState, storage, or backup format. Streak, reps left, and the week strip are derived from existing data. No per-log timestamps are added.
- **Strings:** every new string is added to all five catalogs (English, Simplified Chinese, Traditional Chinese, Japanese, Korean) in one contract change before feature work.
- **Design tokens:** new tokens (hero gradient, elevation, radius scale, motion durations and easing, focus ring) are added to the Classic light, Classic dark, and Pixel token blocks in one contract change before feature work.
- **Behavior kept:** quick-add amounts, Other, per-item undo, over-target logging, editable past days, all routes and tab order stay the same.

## Testing Decisions

- Good tests check what a user sees or can do (roles, names, visibility, computed layout), not class names or internal structure.
- Pure derivations (week strip days and statuses, reps left) get Vitest unit tests next to the existing `challenge.test.ts`.
- User-facing behavior is tested with Playwright in WebKit at iPhone 15 size, the existing seam (`e2e/flow.spec.ts`, `e2e/theme.spec.ts`). New e2e checks: toast appears and Undo works; reduced motion disables transitions; focus ring is visible; tap targets are at least 44 px; compare and viewer Close is in the viewport at 1280 x 860.
- The screenshot test (`e2e/screens.spec.ts`) gains a desktop project so every screen is captured at desktop width, and the captures are reviewed by eye in light, dark, and Pixel.
- Existing suites stay green: `npm test`, `npm run typecheck`, `npm run lint`, `npm run test:e2e`.

## Out of Scope

- New features beyond feedback and summaries: reminders, notifications, social sharing, widgets, workout history.
- A wide desktop or tablet layout.
- A new theme, a new font, or a redesign of the Pixel theme.
- Changes to the data model, storage, or backup format.
- Per-log timestamps (for example "last logged at 8:12").

## Further Notes

- Baseline screenshots are in `./screens/`. The desktop compare bug stops the screenshot test at desktop width today.
- The owner can overturn any engineer default at the design review; the design names which tickets each default affects.
