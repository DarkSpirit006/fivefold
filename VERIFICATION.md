# Release verification

Verification date: **2026-12-06 (Asia/Calcutta)**. Results below were obtained in
this workspace with Node `v20.20.2`, npm `10.8.2`, Python `3.13.18`, and the
versions recorded in `package-lock.json`.

## Automated checks

| Check | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm test` | **80 passed**, 14 test files |
| `npm run vocab:verify` | Passed: 1,581 answers / 8,648 accepted guesses |
| `npm run schedule:verify` | Passed: v1, 5,844 puzzles, SHA-256 prefix `e6092c30cdee` |
| `npm run build` | Passed; Vite transformed 2,262 modules |
| `npm run test:e2e` | **17 passed, 1 intentionally skipped** across desktop/mobile Chromium |
| Subpath build (`VITE_BASE_PATH=/fivefold/`) | Passed; app, service-worker scope, and offline gameplay manually exercised at `/fivefold/` |
| Source archive | `fivefold-source.zip`, 108 files; SHA-256 is printed by `npm run zip` |

The skipped Playwright case is the 320px touch/layout audit on desktop; the same
test passes in the mobile Chromium project. No test is configured to ignore
failures or suppress runtime errors.

### E2E coverage

- Daily validation, guess persistence, completion, and spoiler-free sharing.
- Clipboard fallback when native clipboard/share paths are rejected.
- Practice Hard Mode rejection and correct reuse of clues.
- Reproducible challenge links that do not contain the answer and progress
  isolation between two browser contexts.
- Practice loss/answer reveal/fresh-word flow and mode-specific result records.
- Cancellation of stale reveal timers when switching modes mid-animation.
- Touch input, keyboard visibility, and horizontal overflow at 375px and 320px.
- Production service-worker installation, controller activation, offline
  reload, dictionary access, and offline gameplay.

### Accessibility scans

axe rules for WCAG 2 A/AA, 2.1 A/AA, and 2.2 AA were run against the main game
and Settings in light, dark, and colourblind palettes, plus Help and Statistics
dialogs, in both desktop and mobile Chromium. The final runs reported **zero
automated violations**. This is not a claim of complete WCAG conformance or a substitute
for manual screen-reader testing.

## Responsive checks

Fresh production pages were opened at the following viewport sizes. No console
errors or uncaught page errors were observed.

| Viewport | Board width | Keyboard bottom | Document overflow |
| --- | ---: | ---: | --- |
| 1440×900 | 330px | 853px | None; document fits height |
| 1024×768 | 300px | 649px | None; document fits height |
| 768×1024 | 330px | 848px | None; document fits height |
| 390×844 | 320px | 785px | None |
| 375×667 | 300px | 645px | None |
| 320×568 | 225px | 546px | None |

## GitHub Pages readiness

- `.github/workflows/ci.yml` parses successfully as YAML.
- Pushes to `main` and pull requests run vocabulary/schedule verification,
  typecheck, unit tests, production build, and Playwright tests.
- Successful `main` builds deploy `dist/` with the official Pages actions and
  `VITE_BASE_PATH=/${{ github.event.repository.name }}/`.
- The workflow can also be started manually from the Actions tab.
- Deployment concurrency prevents older Pages deployments from overwriting
  newer ones.
- Upload and deployment use separate jobs, current Pages actions,
  attempt-specific artifact names, and bounded deployment retries.
- `.nojekyll` is emitted into the production build and included explicitly in
  the Pages artifact with `include-hidden-files: true`.

To enable deployment, create a GitHub repository, push the project, select
**GitHub Actions** under Settings → Pages, and push to `main`. No commit or push
was performed in this workspace.

## Offline and deployment checks

- The production service worker activated with a controlled scope at the root
  and at `/fivefold/`.
- Offline navigation returned the cached shell and preserved a playable game.
- The cached dictionary allowed offline guess validation.
- Locally bundled fonts/icons and same-origin assets require no third-party
  runtime requests.
- `.nojekyll` is emitted into `dist/`; relative builds support GitHub Pages and
  ordinary static subdirectories.

## Codefactor review

The five issues reported for the linked commit were reviewed:

- **Duplicate `button` selector** — consolidated into the existing shared
  `button, input, select, textarea` font/colour rule.
- **Complex `App`** — orchestration retained, but repeated reveal/draft cleanup
  is centralized in `resetBoardState`.
- **Complex `sanitizeGame`** — intentionally defensive persistence validation;
  its recomputation of clues protects saved games from corrupted colours.
- **Complex `appReducer`** — the reducer remains the single state-transition
  boundary; added a chronological guard for archived Daily results.
- **Complex `decodeChallenge`** — the strict decoder validates untrusted shared
  links and remains bounded to 160 characters.

These are maintainability warnings rather than observed runtime failures. No
blanket refactor was mixed into the bug-fix release.

## Small-bug fixes

- Challenge drafts now remount for each **Create another** action instead of
  preserving the previous seed and validation state.
- Starting a challenge always creates a clean board, including when the seed
  was previously played. Opening an existing challenge URL still restores it.
- Added a mode-bar **Create another challenge** action for mobile, where the
  desktop side panel is hidden.
- Daily statistics ignore older or duplicate completions, so archived boards
  cannot inflate streaks or move `lastDailyDate` backwards.
- Statistics only offer review/resume for valid Daily games.
- **Practice instead** resumes an existing Practice game; the **New word**
  action still explicitly replaces it.
- Import and reset clear any unsubmitted draft from the previous game.
- Challenge validation errors have stable IDs and are included in the seed
  field's accessible description.
- Replaced dialog contents receive explicit initial focus.

## Deployment diagnosis

The linked run `47994407380` failed only in `actions/deploy-pages@v4` after a
successful upload. The run's artifact list already contained `github-pages`
(ID `16137593580`), so the error
`No artifacts named "github-pages" were found` was inconsistent with the
persisted artifact metadata. The workflow now mitigates this artifact-listing
race with separate build/deploy jobs, attempt-specific artifact names, current
Pages action versions, and bounded deployment retries. The live Pages site
still requires a new successful run of the updated workflow.

No repository was committed, pushed, or published as part of this delivery.
