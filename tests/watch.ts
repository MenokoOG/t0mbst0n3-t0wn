import { expect, test as base } from '@playwright/test';

/** Fails a test when the page throws, logs an error, loses a file or calls another site. */
export const test = base.extend<{ watch: void }>({
  watch: [async ({ page, baseURL }, use) => {
    const home = new URL(baseURL ?? '').origin;
    const problems: string[] = [];
    page.on('pageerror', (e) => problems.push(`threw: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
    page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()}: ${r.url()}`); });
    page.on('request', (r) => { if (!r.url().startsWith(home) && !/^(data|blob):/.test(r.url())) problems.push(`left the site: ${r.url()}`); });
    await use();
    expect(problems).toEqual([]);
  }, { auto: true }],
});
export { expect };
