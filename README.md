# Fivefold

A five-letter word puzzle for the browser. One new word each UTC day, unlimited
Practice games, reproducible friend challenges, Hard Mode, local statistics,
and offline play after the first successful load.

Built with **React 19**, **strict TypeScript**, **Vite**, and a small pure
TypeScript game engine. No accounts, backend, database, analytics, advertising,
or external game APIs.

## Features

- **UTC Daily Challenge** — the same puzzle for everyone on a UTC calendar date,
  with a versioned 5,844-day schedule from 2025-01-01 through 2040-12-31.
- **Unlimited Practice** — avoids the 40 most recent Practice answers.
- **Hard Mode** — every subsequent guess must retain all revealed hints and use
  newly revealed hints correctly.
- **Accurate duplicate-letter scoring** — exact letters are allocated before
  partial matches.
- **Seeded challenges** — a compact URL contains only the seed and rule settings,
  never the answer; recipient progress stays separate from Daily/Practice.
- **Local statistics** — Daily streaks, distribution, history, and achievements.
  Practice has its own record and contributes to combined achievements, but not
  Daily streaks. Challenges never affect career statistics.
- **Accessible presentation** — physical and touch keyboards, labelled board,
  focus-managed dialogs, screen-reader announcements, light/dark/system themes,
  a colourblind palette, and reduced motion.
- **Optional feedback** — sound and haptics are off by default.
- **Spoiler-free sharing** — square emoji grids with native-share, clipboard,
  and selection-based fallbacks.
- **PWA** — locally bundled fonts/icons, web manifest, cache-first dictionary,
  offline navigation, and explicit update activation.

## Quick start

Requires **Node.js 20.19+** and npm 10+. Python 3 with Pillow is only needed to
regenerate the PNG icons; no Python is needed for normal development or builds.

```sh
npm ci
npm run dev
```

Open the local Vite URL printed in the terminal.

```sh
npm run typecheck     # strict TypeScript project checks
npm test             # Vitest + Testing Library
npm run vocab:verify # reproducible answer/accepted datasets
npm run schedule:verify
npm run build        # production build in dist/
npm run preview      # serve the production build locally
npm run test:e2e     # Playwright against the production preview
```

For a fresh environment, install the browser once before the E2E suite:

```sh
npx playwright install --with-deps chromium
```

The Playwright config starts `npm run preview` automatically if port 4173 is not
already serving. It runs nine scenarios in desktop and mobile Chromium projects.
The extra-wide 320px touch test is mobile-only by design, so its desktop run is
skipped.

## Project layout

```text
src/features/game/engine/   evaluation, validation, Hard Mode, UTC dates,
                            randomness, Practice selection, challenge encoding
src/features/statistics/   statistics, streaks, achievements
src/features/sharing/      spoiler-free result generation
src/app/                   reducer, game creation, app orchestration
src/lib/                   save validation/migration, browser helpers
src/hooks/                 persistence, keyboard, theme, feedback, clock, PWA
src/components/            accessible shared UI
src/features/*/components/ board, keyboard, modal content
src/data/                  generated vocabulary and frozen daily schedule
public/                    manifest, service worker, dictionary, icons
scripts/                   reproducible vocab/schedule build and packaging
tests/                     production Playwright gameplay and accessibility
licenses/                  retained third-party notices
```

## Data and determinism

- **Answers:** 1,581 curated common American-English five-letter words.
- **Accepted guesses:** 8,648 words from SCOWL (English/American tiers ≤35) plus
  the public-domain ENABLE list.
- **Editorial pool:** 2,866 ranked candidates and 556 explicit exclusion entries.
- **Schedule:** version `v1`, seed phrase
  `fivefold:daily-schedule:v1:2025-01-01`, generated with FNV-1a, Mulberry32,
  and Fisher–Yates. Dates after the schedule ends cycle intentionally.
- **Persistence:** schema version 2, saved in browser `localStorage` under the
  stable `fivefold:v1` storage key (the key predates the schema-2 migration).

Dictionary regeneration never silently changes a published answer schedule.
Keep old schedules and saved games compatible; introduce a new schedule version
for intentional changes.

### Regenerate vocabulary and schedule

Pinned sources are vendored and checksum-verified. To restore them from their
upstream commits:

```sh
bash scripts/fetch-vocab.sh
npm run vocab:build
npm run schedule:build
npm run vocab:verify
npm run schedule:verify
```

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md),
[DATA_LICENSE.md](DATA_LICENSE.md), and the full notices in `licenses/`.

## Deployment

### Static hosting / subpath

The default build uses relative URLs and works on a static host or subdirectory:

```sh
npm run build
```

Deploy the **entire `dist/` directory**, not just `index.html`. The app must be
served over HTTPS (or localhost) for service workers and clipboard access.

If you need an absolute base path, set `VITE_BASE_PATH` at build time:

```sh
VITE_BASE_PATH=/fivefold/ npm run build
```

The service worker derives its scope from its own URL, so it supports both root
and subpath deployments. No SPA route rewrite is required because navigation
uses query parameters, not history paths.

### GitHub Pages

1. Push the project to a GitHub repository.
2. In **Settings → Pages → Build and deployment**, choose **GitHub Actions**.
3. The workflow derives the base path automatically from the repository name;
   for a user/organization Pages site rather than a project site, change
   `VITE_BASE_PATH` in `.github/workflows/ci.yml` to `/`.
4. Push to `main` (or run **CI** manually). The workflow tests, builds with
   that base, and deploys `dist/` through Pages. No repository write access is
   needed for normal local development.

A `.nojekyll` file is emitted in `dist/` so Pages serves the assets normally;
the Pages upload explicitly includes hidden files so this marker is retained.

Artifact upload and deployment run in separate jobs, use the current Pages
action versions, and name the artifact per workflow-run attempt. Deployment
has bounded retries with delays because GitHub can briefly report an empty
artifact list immediately after upload. Rerunning the failed **deploy** job is
safe and reuses the existing artifact instead of uploading a duplicate. If all
attempts fail, check GitHub Status before starting a fresh workflow run.

### Offline behaviour and updates

The first online visit installs a service worker and precaches the app shell,
dictionary, manifest, and icons. Offline reloads and gameplay then work. Cache
version is `fivefold-v1.1.1`; increment it when releasing changed assets.

Updates wait for the player's explicit **Update** action, then activate and
reload without discarding saved games. If the browser blocks service workers,
the online game still works, but offline reloads are unavailable.

## Testing and verification

The release was checked with:

- strict TypeScript typecheck and production Vite build;
- 80 Vitest/Testing Library tests;
- Playwright gameplay/persistence/sharing/Hard Mode/challenge isolation/offline
  tests in desktop and mobile Chromium;
- axe WCAG 2 A/AA, 2.1 A/AA, and 2.2 AA scans of the main game and dialogs in
  light and dark themes;
- layout checks at 1440×900, 1024×768, 768×1024, 390×844, 375×667, and 320×568.

Automated checks do not replace a full manual assistive-technology audit. The
smallest supported touch layout is 320px wide; browsers with very large text or
extreme zoom may require scrolling. Exact test counts, responsive measurements, and deployment
checks are recorded in [`VERIFICATION.md`](VERIFICATION.md).

## Save data and privacy

Progress stays in this browser's local storage. Settings includes JSON export
and import with validation, plus a confirmed reset. Clearing site data removes
progress. Challenge links contain no account identifier and no answer. There
are no remote requests other than the same-origin app assets and dictionary.

## Limitations

- One Practice board and one Challenge board are retained; starting another
  replaces the previous board of that type. Daily history is retained by date.
- History and recent-word lists are intentionally capped to keep storage small.
- The Daily schedule currently ends in 2040 and then cycles; schedule versions
  should be introduced before extending published dates.
- Native sharing and installation vary by browser. Clipboard/download fallbacks
  are provided, but browser permission policies cannot be overridden.
- Service workers require HTTPS or localhost and may be unavailable in private
  or embedded browsing contexts.
- The curated dictionary is not exhaustive and will occasionally reject unusual
  valid words. See the data licences for redistribution requirements.

## Licence

Application code: [MIT](LICENSE). Answer dataset: **CC BY-SA 4.0** with retained
upstream notices. Fonts: SIL OFL 1.1. Full details are in
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

No analytics, ads, tracking, accounts, or remote gameplay services are included.
