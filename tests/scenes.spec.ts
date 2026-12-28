import { expect, test } from './watch';

const hero = '#hero-fx';

test('with motion off, the first screen opens on the signed stone and stays still', async ({ page }) => {
  await page.goto('');
  await expect(page.locator('#play')).toHaveText('Replay');
  await expect(page.locator('#chapters [aria-current=step]')).toHaveText('Gets its verdict');
  await page.waitForTimeout(300);
  const picture = () => page.locator(hero).evaluate((c) => (c as HTMLCanvasElement).toDataURL());
  const before = await picture();
  await page.waitForTimeout(600);
  expect(await picture()).toBe(before);
});

test('the arrival can be moved by hand, by part and by failure', async ({ page }) => {
  await page.goto('');
  await page.click('#chapters button:nth-child(3)');
  await expect(page.locator('#chapters [aria-current=step]')).toHaveText('Turns to stone');
  await expect(page.locator('#play')).toHaveText('Play');
  await page.locator('#scrub').focus();
  await page.keyboard.press('Home');
  await expect(page.locator('#chapters [aria-current=step]')).toHaveText('Arrives');
  await page.click('[data-fault=phantom]');
  await expect(page.locator('#play')).toHaveText('Replay');
});

test('the arrival plays to a signed verdict and says so', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('');
  await expect(page.locator('#play')).toHaveText('Pause');
  await page.click('#chapters button:nth-child(4)');
  await expect(page.locator('#hero-told')).toContainText('The stone now says Runaway loop', { timeout: 20_000 });
  await expect(page.locator('#play')).toHaveText('Replay');
});

test('the sample case runs from the gate to an ending', async ({ page }) => {
  await page.goto('');
  await page.click('#let-in');
  await page.click('#gate-after');
  await expect(page.locator('#case-scene')).toHaveAttribute('data-at', 'stone');
  await page.click('[data-go="2"]');
  await page.click('#sign');
  await page.click('#desk-after');
  for (const way of ['revive', 'sell', 'retire']) {
    await page.click(`[data-way=${way}]`);
    await expect(page.locator(`[data-way=${way}]`)).toHaveAttribute('aria-pressed', 'true');
  }
  await expect(page.locator('#way-more')).toBeVisible();
});

test('the sample case lets a system in with motion on', async ({ page }) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('');
  await page.click('#let-in');
  await expect(page.locator('#gate-after')).toBeVisible({ timeout: 30_000 });
});
