# Checks

Last checked: **2026-12-08**.

Environment: Node `v20.20.2`, npm `10.8.2`, Python `3.13.18`, and the versions in `package-lock.json`.

## Automated tests

| Command                   | Result                                                    |
| ------------------------- | --------------------------------------------------------- |
| `npm run typecheck`       | Passed                                                    |
| `npm test`                | 80 passed across 14 files                                 |
| `npm run vocab:verify`    | 1,581 answers / 8,648 accepted guesses                    |
| `npm run schedule:verify` | Schedule v1, 5,844 puzzles, SHA-256 prefix `e6092c30cdee` |
| `npm run build`           | Passed                                                    |
| `npm run test:e2e`        | 27 passed, 1 skipped                                      |

The skipped test is the 320px touch/layout check in desktop Chromium. It runs and passes in mobile Chromium.

### Browser coverage

- Daily guessing, validation, saved progress, completion, and spoiler-free sharing.
- Clipboard fallback when native sharing or clipboard access fails.
- Practice Hard Mode and friend challenge progress isolation.
- Practice loss, answer reveal, and starting a fresh word.
- Cancelling reveal timers when switching modes.
- Challenge seed drafts, random seeds, clean restarts, and saved-link restore.
- Clearing stale drafts when starting Practice, importing data, or resetting.
- Touch input, dialog keyboard access, and layout at 375px and 320px.
- Service-worker installation, offline reload, cached word list, and offline play.

### Accessibility

Axe checks for WCAG 2 A/AA, 2.1 A/AA, and 2.2 AA were run against the main game and Settings in light, dark, and colourblind themes, plus Help and Statistics dialogs, in desktop and mobile Chromium. The final runs reported no automated violations.

Automated checks do not replace manual screen-reader testing.

## Viewport checks

Production builds were checked at these sizes with no console errors or horizontal overflow.

| Viewport | Board width | Keyboard bottom | Notes                  |
| -------- | ----------: | --------------: | ---------------------- |
| 1440×900 |       330px |           853px | Fits the viewport      |
| 1024×768 |       300px |           649px | Fits the viewport      |
| 768×1024 |       330px |           848px | Fits the viewport      |
| 390×844  |       320px |           785px | No horizontal overflow |
| 375×667  |       300px |           645px | No horizontal overflow |
| 320×568  |       225px |           546px | No horizontal overflow |

## Deployment checks

- `.github/workflows/ci.yml` parses as YAML.
- Pull requests run data checks, typechecking, unit tests, build, and Playwright.
- Pushes to `main` also build and deploy the Pages site.
- The workflow can be started manually.
- Pages upload and deployment use separate jobs, attempt-specific artifact names, and bounded retries.
- `.nojekyll` is generated and included in the Pages artifact.
- Root and `/fivefold/` builds were checked locally, including service-worker scope and offline play.
