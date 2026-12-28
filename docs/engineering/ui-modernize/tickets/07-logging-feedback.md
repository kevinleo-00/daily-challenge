# 07: Logging feedback - toast, vibration, day-complete celebration

**What to build:** after logging reps, a toast "Logged +25 Push-ups - Undo" appears above the tab bar and screen readers announce it; Undo removes that chunk exactly like the card's undo chip. Devices that support it vibrate briefly. When a log completes the day, the hero plays a short celebration and the toast says the day is complete. The toast closes on navigation, and only one toast shows at a time.

**Blocked by:** 06 (same day view), 08 (the toast sits above the floating tab bar).

**Design sections:** Current UI and critique (finding 3); Proposed architecture (logging flow); Alternatives considered (3, one app-level toast); Interfaces and data models (`ToastProvider`, `useToast`, `feedback.ts`); State ownership and invariants (toast, celebration); Failure handling and recovery (vibrate, toast after navigation); Concurrency and consistency (rapid taps).

**Write scope:** new `src/ui/components/Toast.tsx` and `src/ui/components/feedback.ts`; `src/ui/App.tsx`; `src/ui/components/DayView.tsx` (log handlers); `src/ui/components/DayHero.tsx` (celebration only); `src/ui/styles.css` - a new Toast section and the celebration rules in the Day section; new `e2e/feedback.spec.ts`.

**Verify:**
- `npx playwright test e2e/feedback.spec.ts e2e/flow.spec.ts`
- `npm test && npm run typecheck && npm run lint && caffeinate -d -u npm run test:e2e`

**Status:** ready-for-agent

- [ ] Logging shows a toast with the amount, the item name, and Undo, in a `role=status` live region; Undo restores the previous count.
- [ ] Rapid taps show only the latest toast, and its Undo removes only the latest chunk for that item.
- [ ] Completing the last item announces the day complete; reloading does not replay the celebration.
- [ ] Navigating to another route closes the toast.
- [ ] `tap()` is a guarded no-op where `navigator.vibrate` is missing or throws.
- [ ] Animations respect reduced motion.
