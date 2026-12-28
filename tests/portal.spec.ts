import type { Page } from '@playwright/test';
import { expect, test } from './watch';

const own = '#portal canvas.own';
/** Signs one made-up case and follows it to the end of its chosen way out. */
async function finish(page: Page, file: string, pick: 'revive' | 'retire') {
  await page.goto('#portal');
  await page.click(`[data-file=${file}]`);
  await page.click('#hand-over button');
  await page.click('[data-do=hurry], [data-do=to-desk]:visible');
  if (await page.locator('[data-do=to-desk]').isVisible()) await page.click('[data-do=to-desk]');
  await page.click('[data-do=auto]');
  await page.click('[data-do=to-way]');
  await page.click(`[data-pick=${pick}]`);
  await page.click('[data-do=yes]');
  if (pick === 'revive') await page.click('[data-do=fix]');
  else for (const box of await page.locator('.shut input').all()) await box.check();
  await page.click('[data-do=collect]');
}

/** What the canvas shows right now, as a string to compare. */
const picture = (page: Page) => page.locator(own).evaluate((c) => (c as HTMLCanvasElement).toDataURL());

test('the stone says nothing about the failure until a person signs', async ({ page }) => {
  await page.goto('#portal');
  await expect(page.locator(own)).toHaveAttribute('data-words', '');
  await page.click('[data-file=crm]');
  await expect(page.locator(own)).toHaveAttribute('data-words', 'Not known yet');
  await page.click('#hand-over button');
  await page.click('[data-do=to-desk]');
  await expect(page.locator(own)).toHaveAttribute('data-words', 'Not known yet');
  await page.click('[data-do=auto]');
  await expect(page.locator(own)).toHaveAttribute('data-words', 'Silent tool failure');
  await expect(page.locator(own)).toHaveAttribute('data-end', '');
});

for (const [pick, word] of [['revive', 'Revived'], ['retire', 'Retired']] as const) {
  test(`with motion off, a ${word.toLowerCase()} stone opens finished and stays still`, async ({ page }) => {
    await finish(page, 'invoice', pick);
    await expect(page.locator('#portal .status')).toContainText(word);
    await expect(page.locator('[data-do=replay]')).toBeHidden();
    await page.waitForTimeout(300);
    const before = await picture(page);
    await page.waitForTimeout(700);
    expect(await picture(page)).toBe(before);
  });
}

test('the ending can be watched again, and motion can be paused', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await finish(page, 'invoice', 'revive');
  await page.click('[data-do=replay]');
  const moving = await picture(page);
  await expect.poll(async () => (await picture(page)) !== moving).toBe(true);
  await page.click('[data-do=motion]');
  await expect(page.locator('[data-do=motion]')).toHaveText('Turn the motion on');
  await page.waitForTimeout(300);
  const still = await picture(page);
  await page.waitForTimeout(700);
  expect(await picture(page)).toBe(still);
});

test('a sold system only shows as sold once it has moved', async ({ page }) => {
  await page.goto('#portal');
  await page.click('[data-file=crm]');
  await page.click('#hand-over button');
  await page.click('[data-do=to-desk]');
  await page.click('[data-do=auto]');
  await page.click('[data-do=to-way]');
  await page.click('[data-pick=sell]');
  await page.click('[data-do=yes]');
  await page.click('[data-do=fix]');
  await page.click('[data-do=collect]');
  await expect(page.locator('#portal .status')).toContainText('Looking for a home');
  await expect(page.locator(own)).toHaveAttribute('data-end', '');
  await page.click('#portal a[href="#homes"]');
  await page.click('[data-h=fit]');
  for (const box of await page.locator('[data-need]').all()) await box.check();
  for (const step of ['owner', 'sign', 'home']) await page.click(`[data-h=${step}]`);
  await page.goto('#portal');
  await expect(page.locator('#portal .status')).toContainText('Sold');
  await expect(page.locator(own)).toHaveAttribute('data-end', 'sold');
});
