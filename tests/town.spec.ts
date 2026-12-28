import type { Page } from '@playwright/test';
import { expect, test } from './watch';

const signInHades = async (page: Page) => {
  await page.click('[data-u=enter]');
  await page.click('[data-u=next]');
  await page.click('[data-u=next]');
  await expect(page.locator('[data-u=sign]')).toBeDisabled();
  for (const box of ['#ck0', '#ck1', '#ck2']) await page.check(box);
  await page.click('[data-u=sign]');
};

const bring = async (page: Page, file: string) => {
  await page.goto('#portal');
  await page.click(`[data-file=${file}]`);
  await page.click('#hand-over button');
  await page.click('[data-do=to-desk]');
};

test('a client brings a system, a person signs, and it gets repaired', async ({ page }) => {
  await bring(page, 'invoice');
  await page.click('.duo a');
  await signInHades(page);
  await page.click('[data-u=next]');
  await page.click('[data-u=break]');
  await page.click('[data-u=check]');
  await expect(page.locator('#hades')).toContainText('Caught it.');
  await page.goto('#portal');
  await page.click('[data-do=to-way]');
  await page.click('[data-do=yes]');
  await page.click('[data-do=fix]');
  await page.click('[data-do=collect]');
  await expect(page.locator('[data-do=again]')).toBeVisible();
});

test('a denied verdict comes back and can still be signed', async ({ page }) => {
  await bring(page, 'invoice');
  await page.click('.duo a');
  await page.click('[data-u=enter]');
  await page.click('[data-u=next]');
  await page.click('[data-u=next]');
  await page.fill('#deny-note', 'Say what the test will be');
  await page.click('[data-u=deny]');
  await expect(page.locator('[data-u=sign]')).toHaveCount(0);
  await page.click('[data-u=redo]');
  await expect(page.locator('[data-u=sign]')).toBeDisabled();
  for (const box of ['#ck0', '#ck1', '#ck2']) await page.check(box);
  await page.click('[data-u=sign]');
  await expect(page.locator('#hades')).toContainText('Signed.');
});

for (const file of ['invoice', 'crm', 'booking', 'digest']) {
  test(`the ${file} sample reaches a verdict`, async ({ page }) => {
    await bring(page, file);
    await page.click('[data-do=auto]');
    await expect(page.locator('[data-do=to-way]')).toBeVisible();
  });
}

test('start over clears the case', async ({ page }) => {
  await bring(page, 'invoice');
  await page.click('#portal [data-reset]');
  await expect(page.locator('[data-file=booking]')).toBeVisible();
});

for (const hash of ['constructor', 'toString', '__proto__']) {
  test(`an address ending in #${hash} still shows the town`, async ({ page }) => {
    await page.goto(`#${hash}`);
    await expect(page).toHaveTitle('T0mbSt0n3 T0wn demo');
    await expect(page.locator('h1').first()).toBeVisible();
    await expect(page.locator('#portal')).toBeHidden();
    await expect(page.locator('#hades')).toBeHidden();
  });
}

test('a file is sealed in a sandbox before anyone reads it', async ({ page }) => {
  await page.goto('#portal');
  await page.click('[data-file=invoice]');
  await expect(page.locator('.sealed')).toContainText('Sealed in its own sandbox');
  await expect(page.locator('.sealed')).toContainText('Nothing in the file gets run');
});

test('the sign-in shows three fields and takes nothing real', async ({ page }) => {
  await page.goto('#hades');
  for (const label of ['Email', 'Passphrase', '6-digit code']) {
    await expect(page.locator('#hades').getByLabel(label)).not.toBeEditable();
  }
});

test('a stopped stage says why, and an unused one says so', async ({ page }) => {
  await bring(page, 'digest');
  await page.click('.duo a');
  await page.click('[data-u=look]');
  await page.fill('#deny-note', 'Check the orders first');
  await page.click('[data-u=deny]');
  await page.click('[data-at=pipeline]');
  await expect(page.locator('#hades .stages .halted')).toContainText('Check the orders first');
  await expect(page.locator('#hades .stages .unused')).toContainText('Not in this case');
});

test('a refused request can never be signed, and each case has its own chain', async ({ page }) => {
  await page.goto('#hades');
  await page.click('[data-u=look]');
  await expect(page.getByRole('button', { name: 'Can’t be signed' })).toBeDisabled();
  await page.click('[data-at=ledger]');
  await expect(page.locator('#hades .case-no')).toHaveText(['Case 0006', 'Case 0005', 'Case 0004']);
});

test('a person can deny and sign with the keyboard alone', async ({ page }) => {
  await page.goto('#hades');
  await page.locator('[data-u=look]').focus();
  await page.keyboard.press('Enter');
  await page.locator('[data-u=deny]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-u=redo]')).toBeFocused();
  await page.keyboard.press('Enter');
  for (const box of ['#ck0', '#ck1', '#ck2']) { await page.locator(box).focus(); await page.keyboard.press('Space'); }
  await page.locator('[data-u=sign]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#hades')).toContainText('Signed. Receipt');
});
