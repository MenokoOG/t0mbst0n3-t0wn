import { defineConfig } from '@playwright/test';

// Set SITE_URL to test a live address. Leave it out to test the local files.
const live = process.env.SITE_URL;
const local = 'http://localhost:4173/t0mbst0n3-t0wn/';
const launchOptions = {
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
};

export default defineConfig({
  testDir: 'tests',
  timeout: 90_000,
  workers: process.env.CI ? 1 : 2,
  forbidOnly: Boolean(process.env.CI),
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: live ?? local, launchOptions, contextOptions: { reducedMotion: 'reduce' }, screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1360, height: 850 } } },
    { name: 'phone', use: { viewport: { width: 390, height: 780 } } },
  ],
  ...(live ? {} : { webServer: { command: 'node scripts/serve.mjs', url: local, reuseExistingServer: !process.env.CI } }),
});
