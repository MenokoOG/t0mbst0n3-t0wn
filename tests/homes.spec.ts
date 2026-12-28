import type { Page } from '@playwright/test';
import { expect, test } from './watch';

const buy = async (page: Page) => {
  await page.click('[data-h=fit]');
  await expect(page.locator('[data-h=owner]')).toBeDisabled();
  for (const box of await page.locator('[data-need]').all()) await box.check();
  await page.click('[data-h=owner]');
  await page.click('[data-h=sign]');
  await expect(page.locator('#homes h1')).toHaveText('It’s at the signing desk.');
  await page.click('[data-h=home]');
  await expect(page.locator('#homes h1')).toHaveText('It has a new home.');
};

const chooseSell = async (page: Page, file: string) => {
  await page.goto('#portal');
  await page.click(`[data-file=${file}]`);
  await page.click('#hand-over button');
  await page.click('[data-do=to-desk]');
  await page.click('[data-do=auto]');
  await page.click('[data-do=to-way]');
  await page.click('[data-pick=sell]');
};

test('the new homes page opens, fits the screen and says selling is closed', async ({ page }) => {
  await page.goto('');
  await page.click('.doors a[href="#homes"]');
  await expect(page).toHaveTitle('New homes demo');
  await expect(page.locator('[data-home]')).toHaveCount(6);
  await expect(page.locator('#homes')).toContainText('Selling isn’t open yet');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('a job filter narrows the list and always shows one of its own', async ({ page }) => {
  await page.goto('#homes');
  await page.click('[data-job=orders]');
  await expect(page.locator('[data-home]')).toHaveCount(1);
  await expect(page.locator('#lot-name')).toHaveText('Late order alerts');
});

test('a buyer needs a fit, an owner and a signature before it moves', async ({ page }) => {
  await page.goto('#homes');
  await page.click('[data-home=refunds]');
  await buy(page);
  await page.click('[data-h=look]');
  await expect(page.locator('[data-home=refunds]')).toContainText('Found a home');
  await expect(page.locator('[data-h=fit]')).toHaveCount(0);
});

test('a client sells a system: repaired first, listed, then moved', async ({ page }) => {
  await chooseSell(page, 'invoice');
  await page.click('[data-do=yes]');
  await page.click('[data-do=fix]');
  await page.click('[data-do=collect]');
  await expect(page.locator('#portal h1')).toHaveText('Looking for a home.');
  await page.click('#portal a[href="#homes"]');
  await expect(page.locator('[data-home]')).toHaveCount(7);
  await expect(page.locator('#lot-name')).toHaveText('Invoice reminders');
  await buy(page);
  await page.click('#homes a[href="#portal"]');
  await expect(page.locator('#portal h1')).toHaveText('It found a home.');
});

test('a system nobody needs is never listed', async ({ page }) => {
  await chooseSell(page, 'digest');
  await expect(page.locator('#portal')).toContainText('We wouldn’t list this one');
  await expect(page.locator('[data-do=yes]')).toHaveCount(0);
});

test('start over empties the new homes page', async ({ page }) => {
  await page.goto('#homes');
  await buy(page);
  await page.click('#homes [data-reset]');
  await expect(page.locator('#homes h1')).toHaveText('Looking for a new home.');
  await expect(page.locator('[data-h=fit]')).toBeVisible();
});

test('what a visitor types stays text on the homes page', async ({ page }) => {
  await page.goto('#portal');
  await page.click('[data-file=invoice]');
  await page.fill('#p-purpose', '<img src=x onerror=alert(1)>');
  await page.click('#hand-over button');
  await page.click('[data-do=to-desk]');
  await page.click('[data-do=auto]');
  await page.click('[data-do=to-way]');
  await page.click('[data-pick=sell]');
  await page.click('[data-do=yes]');
  await page.click('[data-do=fix]');
  await page.click('[data-do=collect]');
  await page.click('#portal a[href="#homes"]');
  await expect(page.locator('.lot')).toContainText('<img src=x');
  await expect(page.locator('.lot img')).toHaveCount(0);
});
