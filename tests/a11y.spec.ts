import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function openGame(page: import('@playwright/test').Page) {
  await page.goto('/', { waitUntil: 'networkidle' });
  const start = page.getByRole('button', { name: 'Start playing' });
  if (await start.isVisible()) await start.click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.locator('.game-status').getByText('6 attempts remaining', { exact: true })).toBeVisible();
}

async function settleDialog(page: import('@playwright/test').Page) {
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.evaluate(async (element) => {
    await Promise.all(element.getAnimations({ subtree: true }).map((animation) => animation.finished));
  });
}

test('main game and settings meet automated WCAG checks in light and dark themes', async ({ page }) => {
  await openGame(page);
  const mainResults = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(mainResults.violations).toEqual([]);

  await page.getByRole('button', { name: 'Settings' }).click();
  await settleDialog(page);
  const settingsResults = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(settingsResults.violations).toEqual([]);

  await page.getByRole('button', { name: 'Dark', exact: true }).click();
  await settleDialog(page);
  const darkResults = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(darkResults.violations).toEqual([]);

  await page.getByRole('switch', { name: 'Colourblind palette' }).click();
  await settleDialog(page);
  const colorblindResults = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(colorblindResults.violations).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
});

test('help and statistics dialogs have accessible names and keyboard dismissal', async ({ page }) => {
  await openGame(page);
  await page.getByRole('button', { name: 'How to play' }).click();
  await settleDialog(page);
  await expect(page.getByRole('dialog', { name: 'How to play' })).toBeVisible();
  const helpResults = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(helpResults.violations).toEqual([]);
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Statistics' }).click();
  await settleDialog(page);
  await expect(page.getByRole('dialog', { name: 'Your stats' })).toBeVisible();
  const statsResults = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(statsResults.violations).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
});
