import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { makeGuess } from '../src/features/game/engine/evaluate';
import { validateHardMode } from '../src/features/game/engine/hardMode';
import type { Game } from '../src/features/game/engine/types';

const acceptedWords = readFileSync(resolve(process.cwd(), 'public/words/accepted.txt'), 'utf8').trim().split(/\r?\n/).map((word) => word.toUpperCase());
const schedule = JSON.parse(readFileSync(resolve(process.cwd(), 'src/data/daily-schedule.json'), 'utf8')) as {
  puzzleEpoch: string;
  words: string[];
};

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function dailyAnswer(): string {
  const offset = Math.round((Date.parse(`${todayKey()}T00:00:00.000Z`) - Date.parse(`${schedule.puzzleEpoch}T00:00:00.000Z`)) / 86_400_000);
  const index = ((offset % schedule.words.length) + schedule.words.length) % schedule.words.length;
  return schedule.words[index]!.toUpperCase();
}

async function openGame(page: Page) {
  await page.goto('/', { waitUntil: 'networkidle' });
  const start = page.getByRole('button', { name: 'Start playing' });
  if (await start.isVisible()) await start.click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.locator('.game-status').getByText('6 attempts remaining', { exact: true })).toBeVisible();
}

async function submitWord(page: Page, word: string) {
  await page.keyboard.type(word);
  await page.keyboard.press('Enter');
}

async function openChallenge(page: Page, seed: string) {
  await page.getByRole('button', { name: 'Challenge', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(page.getByLabel('Challenge seed')).toHaveValue('');
  await page.getByLabel('Challenge seed').fill(seed);
  await page.getByRole('button', { name: 'Start challenge' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page).toHaveURL(/challenge=/);
  await expect(page.locator('.game-status').getByText('6 attempts remaining', { exact: true })).toBeVisible();
}

async function savedGame(page: Page, key: 'practiceGame' | 'challengeGame'): Promise<Game> {
  return page.evaluate((storageKey) => JSON.parse(localStorage.getItem('fivefold:v1')!)[storageKey], key);
}

test('daily gameplay validates words, persists progress, completes, and shares without spoilers', async ({ page, context }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await openGame(page);
  await expect(page.getByTestId(/^tile-/)).toHaveCount(30);

  await submitWord(page, 'ZZZZZ');
  await expect(page.locator('.toast').getByText('That word is not in our dictionary.')).toBeVisible();
  await expect(page.locator('.game-status').getByText('6 attempts remaining', { exact: true })).toBeVisible();
  for (let index = 0; index < 5; index += 1) await page.keyboard.press('Backspace');

  const answer = dailyAnswer();
  const firstGuess = acceptedWords.find((word) => word !== answer && word !== 'ZZZZZ')!;
  await submitWord(page, firstGuess);
  await expect(page.getByTestId('tile-0-4')).toHaveAttribute('data-state', /correct|present|absent/);
  await expect(page.locator('.game-status').getByText('5 attempts remaining', { exact: true })).toBeVisible();

  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.getByTestId('tile-0-0')).toContainText(firstGuess[0]!);
  await expect(page.locator('.game-status').getByText('5 attempts remaining', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start playing' })).toHaveCount(0);

  await submitWord(page, answer);
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible({ timeout: 5000 });
  await expect(dialog.getByText(answer, { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Share result' }).click();
  await expect(page.getByText(/copied to your clipboard|Result shared/)).toBeVisible();
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toContain('FIVEFOLD');
  expect(clipboard).toContain('Daily Challenge #');
  expect(clipboard).not.toContain(answer);
  expect(clipboard).not.toContain(firstGuess);

  // Exercise the selection-based clipboard fallback when both modern paths
  // are unavailable or rejected.
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('blocked')) } });
    document.execCommand = () => true;
  });
  await dialog.getByRole('button', { name: 'Share result' }).click();
  await expect(page.getByText('Spoiler-free result copied to your clipboard.', { exact: true })).toBeVisible();

  await dialog.getByRole('button', { name: 'Close dialog' }).click();
  await page.getByRole('button', { name: 'Statistics' }).click();
  await expect(page.getByRole('dialog').getByText('Recent results')).toBeVisible();
  await expect(page.getByRole('dialog').getByText('Win', { exact: true })).toBeVisible();
  await page.keyboard.press('Escape');

  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
  await expect(page.getByRole('button', { name: 'Q', exact: true })).toBeDisabled();
  expect(errors).toEqual([]);
  await context.close();
});

test('allows non-word guesses when enabled and remembers the preference', async ({ page }) => {
  await openGame(page);
  await page.getByRole('button', { name: 'Settings' }).click();
  const allowNonWords = page.getByRole('switch', { name: 'Allow non-word guesses' });
  await expect(allowNonWords).toHaveAttribute('aria-checked', 'false');
  await allowNonWords.click();
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();

  await submitWord(page, 'ZZZZZ');
  await expect(page.getByTestId('tile-0-4')).toHaveAttribute('data-state', /correct|present|absent/);
  await expect(page.locator('.game-status').getByText('5 attempts remaining', { exact: true })).toBeVisible();

  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('switch', { name: 'Allow non-word guesses' })).toHaveAttribute('aria-checked', 'true');
});

test('switching modes during a reveal cancels stale updates', async ({ page }) => {
  await openGame(page);
  await submitWord(page, acceptedWords[0]!);
  await page.getByRole('button', { name: 'Practice', exact: true }).click();
  await expect(page.locator('.game-status').getByText('6 attempts remaining', { exact: true })).toBeVisible();
  await page.waitForTimeout(800);
  await expect(page.locator('.sr-only[role="status"]')).toHaveText('');
  await expect(page.getByTestId('tile-0-0')).not.toHaveAttribute('data-state');
  expect((await savedGame(page, 'practiceGame')).guesses).toHaveLength(0);
});

test('practice Hard Mode rejects invalid clues and seeded challenges keep independent progress', async ({ page, browser }) => {
  await openGame(page);
  await page.getByRole('button', { name: 'Practice', exact: true }).click();
  await expect(page.locator('.game-status').getByText('6 attempts remaining', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('switch', { name: 'Hard Mode', exact: true }).click();
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.getByRole('button', { name: 'New practice word' }).click();
  await expect(page.locator('.hard-badge')).toContainText('Hard Mode');

  const practice = await savedGame(page, 'practiceGame');
  // Pick a first guess that reveals at least one reusable clue, then find a
  // real dictionary word that violates it. This keeps the audit deterministic
  // regardless of which Practice word was selected.
  const firstGuess = acceptedWords.find((word) => word !== practice.answer
    && makeGuess(practice.answer, word).evaluation.some((state) => state !== 'absent'))!;
  await submitWord(page, firstGuess);
  await expect(page.locator('.game-status').getByText('5 attempts remaining', { exact: true })).toBeVisible();
  const withClues = await savedGame(page, 'practiceGame');
  expect(withClues.guesses[0]!.evaluation.some((state) => state !== 'absent')).toBe(true);
  const invalidHardWord = acceptedWords.find((word) => word !== practice.answer && validateHardMode(word, withClues.guesses));
  expect(invalidHardWord).toBeTruthy();
  await submitWord(page, invalidHardWord!);
  await expect(page.locator('.toast').getByText(/Hard Mode:/)).toBeVisible();
  expect((await savedGame(page, 'practiceGame')).guesses).toHaveLength(1);

  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('switch', { name: 'Hard Mode', exact: true }).click();
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();

  await page.getByRole('button', { name: 'Challenge', exact: true }).click();
  await page.getByLabel('Challenge seed').fill('maple-sun-42');
  await page.getByRole('button', { name: 'Start challenge' }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page).toHaveURL(/challenge=/);
  await expect(page.locator('.game-status').getByText('6 attempts remaining', { exact: true })).toBeVisible();
  const challenge = await savedGame(page, 'challengeGame');
  expect(challenge.seed).toBe('maple-sun-42');
  await page.getByRole('button', { name: 'Copy challenge link' }).first().click();
  const challengeLink = await page.evaluate(() => navigator.clipboard.readText());
  expect(challengeLink).toContain('challenge=');
  expect(challengeLink).not.toContain(challenge.answer);

  const otherContext = await browser.newContext();
  const otherPage = await otherContext.newPage();
  await otherPage.goto(page.url(), { waitUntil: 'networkidle' });
  const start = otherPage.getByRole('button', { name: 'Start playing' });
  if (await start.isVisible()) await start.click();
  await expect(otherPage.getByRole('dialog')).not.toBeVisible();
  await expect(otherPage.locator('.game-status').getByText('6 attempts remaining', { exact: true })).toBeVisible();
  expect((await savedGame(otherPage, 'challengeGame')).answer).toBe(challenge.answer);

  await submitWord(page, acceptedWords.find((word) => word !== challenge.answer)!);
  await expect(page.locator('.game-status').getByText('5 attempts remaining', { exact: true })).toBeVisible();
  expect((await savedGame(otherPage, 'challengeGame')).guesses).toHaveLength(0);
  await otherContext.close();
});

test('a practice loss reveals the answer and immediately starts a fresh word', async ({ page }) => {
  await openGame(page);
  await page.getByRole('button', { name: 'Practice', exact: true }).click();
  await expect(page.locator('.game-status').getByText('6 attempts remaining', { exact: true })).toBeVisible();
  const practice = await savedGame(page, 'practiceGame');
  const wrongWords = acceptedWords.filter((word) => word !== practice.answer).slice(0, 6);
  for (let index = 0; index < wrongWords.length; index += 1) {
    await submitWord(page, wrongWords[index]!);
    if (index < wrongWords.length - 1) {
      await expect(page.locator('.game-status').getByText(`${5 - index} ${5 - index === 1 ? 'attempt' : 'attempts'} remaining`, { exact: true })).toBeVisible();
    }
  }
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible({ timeout: 5000 });
  await expect(dialog.getByText('Not solved')).toBeVisible();
  await expect(dialog.getByText(practice.answer, { exact: true })).toBeVisible();
  await expect(dialog.getByRole('group', { name: 'Practice record' })).toBeVisible();
  await dialog.getByRole('button', { name: 'New practice' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.locator('.game-status').getByText('6 attempts remaining', { exact: true })).toBeVisible();
  const freshPractice = await savedGame(page, 'practiceGame');
  expect(freshPractice.guesses).toHaveLength(0);
  expect(freshPractice.id).not.toBe(practice.id);
  expect(freshPractice.answer).not.toBe(practice.answer);
});

test('create another opens a fresh seed draft and each new challenge starts clean', async ({ page }) => {
  await openGame(page);
  await openChallenge(page, 'maple-sun-42');
  const original = await savedGame(page, 'challengeGame');
  await submitWord(page, acceptedWords.find((word) => word !== original.answer)!);
  await expect(page.locator('.game-status').getByText('5 attempts remaining', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Create another challenge' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', { name: 'Challenge a friend' })).toBeVisible();
  await expect(page.getByLabel('Challenge seed')).toHaveValue('');
  await page.getByRole('button', { name: 'Surprise me' }).click();
  const surprise = await page.getByLabel('Challenge seed').inputValue();
  expect(surprise).toMatch(/^[A-Za-z0-9_-]{4,64}$/);
  expect(surprise).not.toBe('maple-sun-42');

  await page.getByLabel('Challenge seed').fill(surprise);
  await page.getByRole('button', { name: 'Start challenge' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.locator('.subtitle')).toContainText(`Seed: ${surprise}`);
  const fresh = await savedGame(page, 'challengeGame');
  expect(fresh.seed).toBe(surprise);
  expect(fresh.guesses).toHaveLength(0);
  expect(fresh.id).not.toBe(original.id);

  // Even when the current rules match, starting a previously played seed must
  // not silently restore guesses that the player cannot see in the new draft.
  await page.getByRole('button', { name: 'Create another challenge' }).click();
  await page.getByLabel('Challenge seed').fill(original.seed!);
  await page.getByRole('button', { name: 'Start challenge' }).click();
  await expect(dialog).not.toBeVisible();
  const restarted = await savedGame(page, 'challengeGame');
  expect(restarted.seed).toBe(original.seed);
  expect(restarted.guesses).toHaveLength(0);
  await expect(page.getByTestId('tile-0-0')).not.toHaveAttribute('data-state');
});

test('starting the same challenge preserves progress only when explicitly restoring a saved link', async ({ page }) => {
  await openGame(page);
  await openChallenge(page, 'maple-sun-42');
  const challenge = await savedGame(page, 'challengeGame');
  await submitWord(page, acceptedWords.find((word) => word !== challenge.answer)!);
  await expect(page.locator('.game-status').getByText('5 attempts remaining', { exact: true })).toBeVisible();

  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.locator('.game-status').getByText('5 attempts remaining', { exact: true })).toBeVisible();
  await expect(page.getByTestId('tile-0-4')).toHaveAttribute('data-state', /correct|present|absent/);
});

test('challenge validation announces its error and clearing a draft starts over', async ({ page }) => {
  await openGame(page);
  await page.getByRole('button', { name: 'Challenge', exact: true }).click();
  const seed = page.getByLabel('Challenge seed');
  await seed.fill('abc');
  await page.getByRole('button', { name: 'Start challenge' }).click();
  const alert = page.getByRole('alert');
  await expect(alert).toHaveText('Use 4–64 letters, numbers, hyphens, or underscores.');
  await expect(seed).toHaveAttribute('aria-invalid', 'true');
  await expect(seed).toHaveAttribute('aria-describedby', /fivefold-seed-help/);
  await seed.fill('maple-sun-42');
  await expect(alert).toHaveCount(0);
  await expect(seed).toHaveAttribute('aria-invalid', 'false');
  await page.getByRole('button', { name: 'Surprise me' }).click();
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await page.getByRole('button', { name: 'Challenge', exact: true }).click();
  await expect(page.getByLabel('Challenge seed')).toHaveValue('');
});

test('new practice and result actions clear drafts instead of leaking input across games', async ({ page }) => {
  await openGame(page);
  await page.getByRole('button', { name: 'Practice', exact: true }).click();
  await expect(page.locator('.game-status').getByText('6 attempts remaining', { exact: true })).toBeVisible();
  const first = await savedGame(page, 'practiceGame');
  await page.keyboard.type('CR');
  await page.getByRole('button', { name: 'New practice word' }).click();
  await expect(page.locator('.game-status').getByText('6 attempts remaining', { exact: true })).toBeVisible();
  await expect(page.getByTestId('tile-0-0')).toHaveText('');
  const second = await savedGame(page, 'practiceGame');
  expect(second.id).not.toBe(first.id);

  await page.getByRole('button', { name: 'Statistics' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.keyboard.type('CRANE');
  await page.keyboard.press('Enter');
  await expect(page.locator('.game-status').getByText('5 attempts remaining', { exact: true })).toBeVisible();
  await expect(page.getByTestId('tile-0-0')).toHaveText('C');
});

test('import and reset clear a typed draft from the previous game', async ({ page }) => {
  await openGame(page);
  await page.keyboard.type('CR');
  await page.getByRole('button', { name: 'Settings' }).click();
  const data = await page.evaluate(() => JSON.parse(localStorage.getItem('fivefold:v1')!));
  data.tutorialSeen = true;
  await page.getByLabel('Import Fivefold save file').setInputFiles({ name: 'save.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) });
  await page.getByRole('button', { name: 'Import backup' }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.getByTestId('tile-0-0')).toHaveText('');

  await page.keyboard.type('CR');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Reset all data' }).click();
  await page.getByRole('button', { name: 'Reset everything' }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.getByTestId('tile-0-0')).toHaveText('');
});

test('small phones fit the board and keyboard, support touch, and keep dialogs keyboard-accessible', async ({ page }) => {
  test.skip(test.info().project.name !== 'mobile-chromium', 'Small-screen audit runs in the mobile project.');
  await page.setViewportSize({ width: 375, height: 667 });
  await openGame(page);
  const metrics = await page.evaluate(() => ({
    width: innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    keyboardBottom: document.querySelector('.keyboard')!.getBoundingClientRect().bottom,
    height: innerHeight,
    boardWidth: document.querySelector('.board')!.getBoundingClientRect().width,
  }));
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.width);
  expect(metrics.keyboardBottom).toBeLessThanOrEqual(metrics.height + 1);
  expect(metrics.boardWidth).toBeGreaterThan(240);

  for (const letter of ['C', 'R', 'A', 'N', 'E']) await page.getByRole('button', { name: letter, exact: true }).click();
  await page.getByRole('button', { name: 'Submit guess' }).click();
  await expect(page.getByTestId('tile-0-4')).toHaveAttribute('data-state', /correct|present|absent/);

  await page.setViewportSize({ width: 320, height: 568 });
  const tiny = await page.evaluate(() => ({
    width: innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    keyboardBottom: document.querySelector('.keyboard')!.getBoundingClientRect().bottom,
    height: innerHeight,
  }));
  expect(tiny.scrollWidth).toBeLessThanOrEqual(tiny.width);
  expect(tiny.keyboardBottom).toBeLessThanOrEqual(tiny.height + 1);

  await page.getByRole('button', { name: 'How to play' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
});

test('production service worker supports offline reload and offline gameplay', async ({ page, context }) => {
  await openGame(page);
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload({ waitUntil: 'networkidle' });
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await expect(page.locator('.game-status').getByText('6 attempts remaining', { exact: true })).toBeVisible();

  const manifest = await page.request.get('/manifest.webmanifest');
  expect(manifest.ok()).toBe(true);
  const manifestData = await manifest.json();
  expect(manifestData.display).toBe('standalone');
  expect(manifestData.icons.length).toBeGreaterThanOrEqual(3);
  const cacheKeys = await page.evaluate(() => caches.keys());
  expect(cacheKeys.some((key) => key.startsWith('fivefold-'))).toBe(true);

  await context.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Today’s word' })).toBeVisible();
  await expect(page.locator('.game-status').getByText('6 attempts remaining', { exact: true })).toBeVisible();
  await submitWord(page, acceptedWords[0]!);
  await expect(page.getByTestId('tile-0-4')).toHaveAttribute('data-state', /correct|present|absent/);
  await expect(page.locator('.game-status').getByText('5 attempts remaining', { exact: true })).toBeVisible();
});
