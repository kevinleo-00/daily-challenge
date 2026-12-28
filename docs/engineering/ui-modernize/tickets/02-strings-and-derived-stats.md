# 02: Strings and derived stats contract

**What to build:** the shared contracts the feature tickets render: every new message key in all five catalogs (English, Simplified Chinese, Traditional Chinese, Japanese, Korean), and two pure derivations in the challenge domain - the last seven challenge days with their status, and the longest streak so far. Nothing visible changes yet; the keys and functions exist, are typed, and are tested.

**Blocked by:** None (can start immediately).

**Design sections:** Interfaces and data models (`recentDays`, `longestStreak`, new message keys); State ownership and invariants (derived, never stored).

**Write scope:** `src/ui/i18n/` (all five catalogs and the `Messages` type); `src/domain/challenge.ts` and `src/domain/challenge.test.ts`.

**Verify:**
- `npx vitest run src/domain/challenge.test.ts src/ui/i18n`
- `npm test && npm run typecheck && npm run lint && caffeinate -d -u npm run test:e2e`

**Status:** ready-for-agent

- [ ] Keys `day.toGo(n)`, `day.targetHit`, `today.streak(n)`, `today.challengePercent(n)`, `today.heroLabel`, `toast.logged(n, item)`, `toast.dayComplete`, `common.undo`, `calendar.legend.{done,missed,today,upcoming}`, `today.finishedStats(done, longest, percent)`, and `photos.emptyAction` exist in all five catalogs, and the type checker rejects a catalog that misses one.
- [ ] `recentDays` returns up to seven days oldest first, clamped to the challenge, with upcoming days excluded; tested at challenge start, mid-challenge, and after the end.
- [ ] `longestStreak` is tested with gaps, with today still in progress, and on a finished challenge.
- [ ] No change to AppState, storage, or backup format.
