/* Redraws the still pictures in site/img from the live scenes, so they always match the look.
   Start the server first (npm run serve), then: node scripts/art.mjs */
import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';

const base = process.env.ART_URL || 'http://localhost:4173/t0mbst0n3-t0wn/';
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const context = await browser.newContext({ viewport: { width: 1200, height: 670 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
const page = await context.newPage();
const save = async (file, data) => { await writeFile(new URL(`../site/${file}`, import.meta.url), Buffer.from(data.split(',')[1], 'base64')); console.log(file); };

/* The hall, at one moment of a case. */
await page.goto(base); await page.waitForFunction(() => window.TT?.Arrival && document.fonts.status === 'loaded');
const MOMENTS = { gate: { wait: 0.9 }, pay: { t: 3.2 }, workshop: { t: 8.15 }, desk: { t: 13.9 }, out: { t: 13.9, end: 'revive' } };
for (const [name, m] of Object.entries(MOMENTS)) {
  const data = await page.evaluate(async (o) => {
    const TT = window.TT; await TT.fontsReady;
    const W = 1200, H = 670, c = TT.canvas(W, H), g = c.getContext('2d');
    const L = TT.view(W, H, { wide: true, sh: 400, x: W * 0.64, y: H * 0.88, vx: W * 0.36, under: 54 }); L.light = [W * 0.92, L.hy];
    TT.hall(g, L, { seed: 9, open: 4, skip: (k) => Math.abs(k.x - L.x) < 120 && k.Z < 30 });
    const act = new TT.Arrival(L, TT.failure('runaway'), 1), end = o.end ? new TT.Ending(o.end, act, L) : null;
    if (end) end.mood(TT.ENDING[o.end]);
    if (o.wait != null) act.wait(g, o.wait, 2); else act.draw(g, o.t, 2);
    if (end) end.draw(g, TT.ENDING[o.end], 2);
    return c.toDataURL('image/jpeg', 0.88);
  }, m);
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
