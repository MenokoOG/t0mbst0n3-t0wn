/* Redraws the still pictures in site/img from the live scenes, so they always match the look.
   Start the server first (npm run serve), then: node scripts/art.mjs */
import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';

const base = process.env.ART_URL || 'http://localhost:4173/t0mbst0n3-t0wn/';
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const context = await browser.newContext({ viewport: { width: 1200, height: 670 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
const page = await context.newPage();
const save = async (file, data) => { await writeFile(new URL(`../site/${file}`, import.meta.url), Buffer.from(data.split(',')[1], 'base64')); console.log(file); };

/* The town, at one moment of a case. */
await page.goto(base); await page.waitForFunction(() => window.TT?.client && document.fonts.status === 'loaded');
for (const name of ['gate', 'desk', 'out']) {
  const data = await page.evaluate(async (what) => {
    const { client, fontsReady } = window.TT; await fontsReady;
    const el = document.createElement('canvas'); el.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:670px;z-index:99'; document.body.append(el);
    const signed = { kind: 'loop', words: ['Runaway', 'loop'], tone: 'gold', signed: true, set: 1 };
    if (what === 'gate') client.arrival(el, { auto: false }).seek(4.3); else client.stone(el, { hall: true, still: true, view: what === 'out' ? { ...signed, end: 'revived' } : signed });
    await new Promise((done) => setTimeout(done, 700));
    const url = el.toDataURL('image/jpeg', 0.88); el.remove(); return url;
  }, name);
  await save(`img/${name}.jpg`, data);
}

/* Heat in glass: the way into HADES. */
const shot = async (url, file, size, hide) => {
  await page.setViewportSize(size); await page.goto('about:blank'); await page.goto(base + url); await page.waitForTimeout(900);
  if (hide) await page.addStyleTag({ content: hide });
  await page.waitForTimeout(300); const buf = await page.screenshot({ type: 'jpeg', quality: 88 });
  await writeFile(new URL(`../site/${file}`, import.meta.url), buf); console.log(file);
};
await shot('ag3nt24/#hades', 'img/hades.jpg', { width: 1200, height: 670 }, '.room-bar,.hades main{visibility:hidden}');
await shot('ag3nt24/#hades', 'ag3nt24/img/hades.jpg', { width: 1200, height: 670 }, '.room-bar,.hades main{visibility:hidden}');
/* What a shared link shows. */
await shot('', 'img/share.jpg', { width: 1200, height: 630 }, '.player,.bar nav,#menu{visibility:hidden}');
await shot('ag3nt24/', 'ag3nt24/img/share.jpg', { width: 1200, height: 630 }, '.bar nav,#menu{visibility:hidden}');
await browser.close();
