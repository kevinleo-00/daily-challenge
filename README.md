# Daily Challenge

A personal app for multi-day bodyweight challenges on iPhone, like "75 days of 100 push-ups, 100 sit-ups, and 100 squats". It runs as a web app that you add to your Home Screen. It has no backend and no account. Every rep and photo stays in the phone's browser storage (IndexedDB).

- **Today.** See the day of your challenge ("Day 12 of 75"), a ring of the day's progress, and a card per exercise. Log reps in chunks as you do them with +10, +25, or any other amount, and undo the last chunk. Reps past the target count and show (120 / 100). The day is done when every exercise reaches its target.
- **Calendar.** See every day of the challenge as done, missed, in progress, or upcoming, with days done, missed, and left, your current streak, and percent complete. Tap a past day to fix a forgotten log.
- **Photos.** Take one progress photo a day, from the camera or the photo library. Step through them full screen, or compare two days side by side.
- **Challenges.** Start from a ready-made 75-day template or set your own name, start date, length, exercises, and daily targets. Keep several challenges and switch the active one. New targets apply to every day, past days included.
- **Backup.** Export everything, photos included, as one JSON file and import it again.
- **Themes.** Settings → Appearance switches between Classic, which follows light or dark mode, and Pixel, a retro RPG look.
- **Languages.** The app follows the phone's language when it is English, Simplified Chinese, Traditional Chinese, Japanese, or Korean, and shows English otherwise. Settings → Language picks one directly.

Day status is never stored. The app works it out from your logs and today's date each time, so nothing has to run at midnight, and a day you fix later updates everywhere.

## Run it locally

You need Node.js 22 or later.

```sh
npm install
npm run dev
```

Open the URL that Vite prints.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the dev server. |
| `npm run build` | Typechecks and writes the static site to `dist/`. |
| `npm run preview` | Serves `dist/` locally. |
| `npm test` | Runs the unit tests (Vitest). |
| `npm run test:e2e` | Builds, serves, and runs the Playwright tests in WebKit at iPhone 15 size. |
| `npm run typecheck` | Runs `tsc -b`. |
| `npm run lint` | Runs ESLint. |
| `npm run icons` | Renders the pixel art in `scripts/icon.ts` to the icons in `public/`. |

Before the first `npm run test:e2e` or `npm run icons`, install the browser:

```sh
npx playwright install webkit
```

On a Mac, WebKit misplaces clicks while the display sleeps or the screen is locked. Run the e2e tests with the display awake, for example with `caffeinate -d -u npm run test:e2e`.

The screenshot test writes every screen to `test-results/screens/`: English in light mode, dark mode, and the pixel theme, and each other language in light mode and the pixel theme under a folder named by its locale (for example `test-results/screens/ja/`).

## Deploy it as a static site

`npm run build` writes a self-contained site to `dist/`. Asset paths are relative (`base: './'`), so the site works at a domain root or under a sub-path. Any static host works. These two are free.

### GitHub Pages

1. Push the repository to GitHub.
2. In the repository, open **Settings > Pages** and set **Source** to **GitHub Actions**.
3. Push to `main`. The workflow in `.github/workflows/deploy.yml` lints, tests, builds, and deploys. The site appears at `https://<user>.github.io/<repo>/`.

Apps on the same `<user>.github.io` origin share browser storage. Daily Challenge keeps its data in its own IndexedDB databases (`daily-challenge` and `daily-challenge-photos`) and prefixes its `localStorage` keys, so it can live next to Training Tracker.

### Cloudflare Pages

1. In the Cloudflare dashboard, open **Workers & Pages > Create > Pages** and connect the repository.
2. Set **Build command** to `npm run build` and **Build output directory** to `dist`.
3. Save and deploy. The site appears at `https://<project>.pages.dev/`.

## Add it to your Home Screen

1. Open the site in Safari on your iPhone.
2. Tap **Share**, then **Add to Home Screen**.
3. Open the app from its icon. It runs full screen and works offline after the first load.

## Photos

Each photo is shrunk on the phone to at most 1600 pixels on its long edge and saved as a JPEG of a few hundred kilobytes. A day has one photo; adding another replaces it. Deleting a challenge deletes its photos.

## Back up your data

Your data exists only on the phone where you logged it. It is not synced anywhere.

- Deleting the Home Screen app, or clearing Safari website data, deletes your challenges and photos.
- Safari can evict storage for sites you have not opened in weeks. The app asks for persistent storage, but Safari can refuse.
- Data in the Home Screen app and data in a Safari tab are stored separately.

Export a backup regularly. Open **Settings > Backup > Export backup (JSON)** and save the file to Files or iCloud Drive. Photos are inside the file as base64 data URLs, so expect it to be about a third larger than the photos themselves. To restore, tap **Import backup…** and pick the file. Import replaces all data on the phone. The app asks you to confirm first, and it rejects a file that does not validate.

## How the code is organized

- `src/domain/` holds pure TypeScript with no browser or React code: the data types, the reducer that makes every state change, day status and the challenge summary, photo keys and sizing, and backup validation. Unit tests live next to each file. `docs/design.md` is the design these follow.
- `src/store/` loads and saves the app state in IndexedDB, and keeps photos in a separate IndexedDB database that loads lazily.
- `src/ui/` holds the React screens and components. `DayView` is the day screen that Today and the calendar share.
- `src/ui/i18n/` holds one message catalog per language. `en.ts` defines the shape, and TypeScript rejects any other catalog with a missing or extra key.
- `e2e/` holds the Playwright tests and the fixture, a challenge that started 20 days ago, that the flow and screenshot tests import.
