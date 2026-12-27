import { expect, test } from './watch';

const PAGES = [['', 'T0mbSt0n3 T0wn demo'], ['ag3nt24/', 'Ag3nt24 and HADES']] as const;

for (const [path, title] of PAGES) {
  test(`${title} opens, fits the screen and lands its links`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveTitle(title);
    await expect(page.locator('h1').first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const missing = await page.evaluate(() => [...document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')].map((a) => a.hash.slice(1)).filter((id) => id && !document.getElementById(id)));
    expect(missing).toEqual([]);
    for (const image of ['img/share.jpg', 'icon.svg']) expect((await page.request.get(new URL(image, page.url()).href)).status()).toBe(200);
  });

  test(`${title} still runs with motion on`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(path);
    await page.waitForTimeout(3000);
    await expect(page.locator('h1').first()).toBeVisible();
  });
}

test('the two apps link to each other', async ({ page }) => {
  await page.goto('');
  await page.click('footer a[href="ag3nt24/"]');
  await expect(page).toHaveTitle('Ag3nt24 and HADES');
  await page.click('.town-link a');
  await expect(page).toHaveTitle('T0mbSt0n3 T0wn demo');
});

test('public pages keep private things private', async ({ page }) => {
  for (const [path] of PAGES) {
    const response = await page.goto(path);
    expect(await response?.text()).not.toMatch(/github\.com|claude\.ai|open.source|localhost|\bsk-[a-z0-9-]{12}/i);
  }
});

test('search engines may list both demos but not the missing-page page', async ({ page }) => {
  for (const [path] of PAGES) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  }
  const missing = await page.request.get(new URL('404.html', page.url()).href);
  expect(await missing.text()).toContain('<meta name="robots" content="noindex">');
});
