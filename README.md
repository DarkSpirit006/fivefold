# Fivefold

A small five-letter word game for the browser. Play the daily puzzle, try unlimited Practice games, or send the same puzzle to a friend.

The game runs in your browser. There are no accounts, ads, analytics, or backend services, and progress stays on your device.

## Features

- One Daily puzzle per UTC date, with a fixed schedule from 2025 through 2040.
- Unlimited Practice games that avoid the 40 most recent answers.
- Hard Mode for players who want every revealed clue to count.
- Friend challenges that give both players the same answer and rules.
- Local statistics, streaks, history, and achievements.
- Light, dark, and colourblind themes, plus reduced-motion and feedback options.
- Offline play after the first visit.
- Spoiler-free result sharing.

## Run locally

You’ll need Node.js 20.19+ and npm 10+.

```sh
npm ci
npm run dev
```

Vite will print the local URL. Python and Pillow are only needed if you want to rebuild the PNG icons.

### Common commands

```sh
npm run typecheck
npm test
npm run vocab:verify
npm run schedule:verify
npm run build
npm run preview
npm run test:e2e
```

Before running the browser tests on a new machine:

```sh
npx playwright install --with-deps chromium
```

The Playwright config starts the production preview automatically if port 4173 is free. Tests run in desktop and mobile Chromium. The 320px touch check is mobile-only, so it is skipped in the desktop project.

## Project layout

```text
src/app/                   app state, reducer, and game setup
src/features/game/engine/   guessing, scoring, dates, seeds, and Practice logic
src/features/game/          board, keyboard, results, and game panels
src/features/challenges/    challenge form
src/features/statistics/    stats and achievements
src/features/sharing/       result text
src/features/settings/      settings and data tools
src/features/help/          how-to-play content
src/components/             shared UI
src/hooks/                 browser and persistence hooks
src/data/                  word lists and the frozen daily schedule
public/                    service worker, manifest, word list, and icons
scripts/                   word-list, schedule, icon, and ZIP scripts
tests/                     Playwright gameplay and accessibility tests
licenses/                  third-party notices
```

## Word lists and schedule

- 1,581 answers.
- 8,648 accepted guesses from SCOWL, ENABLE, and FrequencyWords.
- 2,866 ranked candidates with 556 explicit exclusions.
- Schedule `v1` covers 5,844 dates, from 2025-01-01 through 2040-12-31. Dates after that cycle through the same schedule.

The schedule is generated once and committed, so rebuilding the word lists does not change existing Daily puzzles. Saved games use schema version 2 under the `fivefold:v1` storage key.

To rebuild the data:

```sh
bash scripts/fetch-vocab.sh
npm run vocab:build
npm run schedule:build
npm run vocab:verify
npm run schedule:verify
```

See [DATA_LICENSE.md](DATA_LICENSE.md), [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), and `licenses/` for the word-list and font notices.

## Deployment

### Static hosting

```sh
npm run build
```

Upload the whole `dist/` folder. The default build uses relative URLs, so it also works from a subdirectory. For an absolute base path:

```sh
VITE_BASE_PATH=/fivefold/ npm run build
```

Service workers and clipboard access need HTTPS or localhost.

### GitHub Pages

1. Push the project to GitHub.
2. Open **Settings → Pages** and choose **GitHub Actions**.
3. Push to `main`, or run the **CI** workflow manually.

The workflow reads the repository name to set the base path. For a user or organisation site at the domain root, change `VITE_BASE_PATH` in `.github/workflows/ci.yml` to `/`.

The Pages artifact includes `.nojekyll`. Upload and deployment run in separate jobs, and deployment retries handle GitHub’s occasional delay before a new artifact appears in the artifact list.

### Offline updates

The first online visit caches the app files, word list, manifest, and icons. When an update is available, the game waits for the player to press **Update** before reloading, so an unfinished board is not interrupted.

The current cache name is `fivefold-v1.1.3`. Change it in `public/sw.js` when releasing updated assets.

## Tests

The project has 80 Vitest tests and 14 Playwright scenarios per browser project. Browser tests cover gameplay, saved progress, sharing, Hard Mode, challenge links, mobile layout, dialogs, and offline play. Axe checks cover the main game and dialogs in the supported themes.

Exact results and viewport measurements are in [VERIFICATION.md](VERIFICATION.md).

## Saved data

Progress is stored in `localStorage`. Settings includes JSON export, validated import, and a confirmed reset. Clearing site data also clears progress.

Only one Practice board and one Challenge board are kept at a time. Starting another replaces that board. Daily games are stored by date. History and recent-word lists are capped to keep storage small.

Challenge links contain the seed and rules, never the answer. There’s no server checking challenge results, and they don’t affect Daily or Practice statistics.

## Licence

Application code is [MIT](LICENSE). The adapted answer data is **CC BY-SA 4.0**. Bundled fonts use the SIL Open Font License. Full details are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
