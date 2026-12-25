# Daily Challenge - design

A personal app for multi-day bodyweight challenges ("75 days of 100 push-ups, 100 sit-ups, 100 squats"). Same platform as Training Tracker: an installable PWA for iPhone, no backend, no account, every byte stays on the phone (IndexedDB).

## Core loop

1. Create a challenge: name, start date, length in days, and a list of items. Each item is an exercise name and a daily rep target.
2. During the day, log reps in chunks as you do them (20 push-ups now, 30 later). Each item shows progress toward its target.
3. A day counts as **done** when every item reaches its target. Today stays **in progress** until midnight. Once the day is over it is **done** or **missed**.
4. The calendar shows every day of the challenge by status, plus how far you are from finishing.
5. Take one progress photo per day. The photo timeline shows how your body changes over the challenge.

## Data shape

```ts
type ChallengeId, ItemId, LogId, LocalDate ('YYYY-MM-DD', local time)  // branded strings

interface ChallengeItem { id: ItemId; name: string; target: number }      // target reps per day, integer >= 1
interface Challenge {
  id: ChallengeId;
  name: string;
  startDate: LocalDate;
  lengthDays: number;                                                      // integer >= 1
  items: ChallengeItem[];                                                  // >= 1, ordered
}
interface RepLog { id: LogId; challengeId; date: LocalDate; itemId; reps: number }  // reps integer >= 1

interface AppState {
  version: 1;
  challenges: Record<ChallengeId, Challenge>;
  logs: Record<LogId, RepLog>;
  activeChallengeId: ChallengeId | null;
  settings: { theme; language };
}
```

Photos are **not** in AppState. They are Blobs in a separate IndexedDB store keyed by `${challengeId}/${date}`. AppState stays small and fast to save; photos load lazily.

### Derived, never stored

Day status is a pure function of (challenge, logs, today). Nothing is "finalized" at midnight, so there is no background job, no clock race, and no stored verdict that can drift.

```ts
type DayStatus = 'done' | 'missed' | 'in-progress' | 'upcoming';
// date < startDate or date >= startDate + lengthDays -> not part of the challenge
// date > today                       -> 'upcoming'
// every item's summed reps >= target -> 'done'   (today can be 'done' early)
// date === today                     -> 'in-progress'
// otherwise                          -> 'missed'
```

Challenge summary (derived): days done, days missed, days left, current streak of done days, percent complete, and whether the challenge is finished.

### Rules

- Logging is append-only per chunk. Undo removes the most recent chunk for that item on that day. Over-target reps are allowed and shown (e.g. 120 / 100).
- Past days inside the challenge are editable from the calendar, to fix a forgotten log. Future days are not loggable.
- Editing a challenge's items or targets re-evaluates every day with the new targets. This is the simple, honest rule. Deleting an item deletes its logs.
- Deleting a challenge deletes its logs and photos.
- Photos are downscaled on the phone to at most 1600 px on the long edge, JPEG ~0.85, before saving. One photo per day per challenge; taking another replaces it.

## Screens (tab bar)

- **Today** - the active challenge's current day: "Day 12 of 75", overall ring, one card per item with progress bar, quick-add chips (+10, +25, custom), undo, and the day's photo slot. Empty state invites creating a challenge.
- **Calendar** - grid of all challenge days colored by status, summary stats, tap a day to open its day view (same component as Today).
- **Photos** - timeline of daily photos, tap to view full screen, swipe or step between days, side-by-side compare of two days.
- **Settings** - challenges list (switch active, edit, delete, create), appearance (Classic / Pixel), language, backup.

## Backup

Export one JSON file: AppState plus photos as base64 data URLs. Import validates and replaces everything after confirmation, same as Training Tracker.

## Carried over from Training Tracker

Store with debounced save and quarantine of unreadable data, validation at the boundary, Classic and Pixel themes, the five UI languages, the PWA config and icon pipeline, Vitest + Playwright (WebKit, iPhone 15) and the screenshot test.

Dropped: workouts, sets, exercises library, rest timer, weight units, strength stats.
