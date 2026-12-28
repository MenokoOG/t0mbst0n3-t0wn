import { expect, test } from './watch';

test('every way past the gate fails', async ({ page }) => {
  await page.goto('ag3nt24/');
  const answers = ['Refused.', 'Stopped.', 'Still no.', 'Caught.'];
  for (const [i, answer] of answers.entries()) {
    await page.click(`[data-try="${i}"]`);
    await expect(page.locator('.word')).toHaveText(answer);
  }
});

test('all 24 roles open', async ({ page }) => {
  await page.goto('ag3nt24/');
  const roles = page.locator('[data-role]');
  await expect(roles).toHaveCount(24);
  for (const i of [0, 11, 23]) {
    await roles.nth(i).click();
    await expect(roles.nth(i)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.face .tell')).not.toBeEmpty();
  }
});

test('the HADES tour signs a verdict and starts over', async ({ page }) => {
  await page.goto('ag3nt24/');
  await page.click('.sign-one a');
  await page.click('[data-u=enter]');
  await page.click('[data-u=next]');
  await page.click('[data-u=next]');
  await expect(page.locator('[data-u=sign]')).toBeDisabled();
  for (const box of ['#ck0', '#ck1', '#ck2']) await page.check(box);
  await page.click('[data-u=sign]');
  await expect(page.locator('#hades')).toContainText('Signed.');
  await page.click('[data-reset]');
  await expect(page.locator('.gate h1')).toBeVisible();
});

test('the count of working roles comes from the role list', async ({ page }) => {
  await page.goto('ag3nt24/');
  await expect(page.locator('#in-service')).toHaveText('None of the 24 roles is working on real systems yet.');
});
