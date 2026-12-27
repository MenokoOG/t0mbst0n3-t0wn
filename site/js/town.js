/* The street: a wide view of the town with nine stones to look at. */
{
  const TT = window.TT, $ = (s) => document.querySelector(s), W = TT.world;
  const street = $('#street'), road = $('#road'), far = $('#road-far'), mid = $('#road-mid'), air = $('#road-air'), ctx = air.getContext('2d');
  const LONG = 3170, TALL = 560;
  const PLOTS = { runaway: [462, 508, 205], key: [668, 430, 172], silent: [1118, 512, 214], collapse: [1326, 440, 174], liar: [1520, 516, 205], stuck: [1996, 510, 202], amnesia: [2196, 438, 170], phantom: [2404, 514, 228], brake: [2604, 446, 176] };
  const PLACE = { gate: [215, 372, 1.3, 'The gate'], workshop: [890, 330, 1.12, 'The workshop'], desk: [1764, 330, 1.12, 'The signing desk'], out: [2900, 446, 1.6, 'The way out'] };
  let s = 1, dpr = 1, flies = [], picked = 'runaway', family = null, seen = false, moved = false;

  const buttons = Object.keys(PLOTS).map((id, i) => {
    const f = TT.failure(id), b = document.createElement('button');
    b.type = 'button'; b.className = 'stone'; b.dataset.id = id; b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', f.name);
    b.innerHTML = '<i class="glow"></i><span class="face"></span><i class="lamp"></i>';
    b.onclick = () => { choose(id); };
    b.dataset.seed = 2 + i; road.append(b);
    return b;
  });
  Object.values(PLACE).forEach(([x, , , name]) => { const n = document.createElement('span'); n.className = 'sign'; n.textContent = name; n.dataset.x = x; road.append(n); });

  const paint = () => {
    const tall = street.clientHeight, view = street.clientWidth; s = tall / TALL; dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const long = LONG * s; road.style.width = long + 'px';
    const fw = Math.round(view + (long - view) * 0.14), hy = 320;
    const o = { horizon: hy * s, scale: s * 1.05, seed: 21, moon: { x: fw * 0.72, y: 92 * s, r: 34 * s } };
    far.width = fw * dpr; far.height = tall * dpr; far.style.width = fw + 'px';
    const f = far.getContext('2d'); f.drawImage(W.sky(fw, tall, dpr, o), 0, 0); f.drawImage(W.far(fw, tall, dpr, o), 0, 0);
    mid.width = long * dpr; mid.height = tall * dpr; mid.style.width = long + 'px';
    const g = mid.getContext('2d'), r = TT.rng(44); g.scale(dpr * s, dpr * s);
    W.ground(g, LONG, TALL, hy, 1);
    W.skyline(g, -20, LONG + 20, hy + 2, 78, 14, 0, dpr * s); W.bank(g, -20, hy - 120, LONG + 40, 160, '#77839a', 0.5, 3);
    const gaps = Object.values(PLACE).map(([x, , k]) => [x - 110 * k, x + 110 * k]); let from = -20; for (const [a, b] of [...gaps, [LONG + 20, 0]]) { if (a - from > 60) W.skyline(g, from, a, hy + 12, 112, 3 + from | 0, 1, dpr * s); from = b; }
    W.bank(g, -20, hy - 60, LONG + 40, 130, '#8b95a4', 0.36, 7);
    /* the lit street */
    const top = (x) => 358 + 11 * Math.sin(x * 0.0042) + 5 * Math.sin(x * 0.011), wide = (x) => 34 + 7 * Math.sin(x * 0.006 + 2);
    g.beginPath(); for (let x = 0; x <= LONG; x += 20) g.lineTo(x, top(x)); for (let x = LONG; x >= 0; x -= 20) g.lineTo(x, top(x) + wide(x)); g.closePath();
    const lane = g.createLinearGradient(0, 345, 0, 410); lane.addColorStop(0, '#5d5c5e'); lane.addColorStop(1, '#2c3036'); g.fillStyle = lane; g.fill();
    g.strokeStyle = 'rgba(255,205,110,.2)'; g.lineWidth = 1.5; g.stroke();
    for (let x = 20; x < LONG; x += 12 + r() * 26) { const y = top(x) + 4 + r() * (wide(x) - 8); g.fillStyle = r() > 0.5 ? 'rgba(255,220,160,.1)' : 'rgba(8,9,12,.22)'; g.fillRect(x, y, 5 + r() * 10, 2); }
    /* quiet stones, between the houses and the ones with names */
    for (let q = 0; q < 2; q++) for (let u = 30; u < LONG; u += 48 + r() * 70) { const y = q ? 420 + r() * 26 : 336 + r() * 6, hh = q ? 44 + r() * 14 : 22 + r() * 9; if (Object.values(PLOTS).some(([x, py, k]) => Math.abs(u - x) < k * 0.62) || Object.values(PLACE).some(([x, , k]) => Math.abs(u - x) < 90 * k)) continue; W.farStone(g, u, y, hh, r() * 5 | 0, q ? '#2b3038' : '#3a414b'); }
    for (const [k, [x, y, z]] of Object.entries(PLACE)) for (const [gx, gy, gr] of W.places[k](g, x, y, z)) TT.stamp(g, '#e29a45', gx, gy, gr, 0.62);
    for (let x = 90; x < LONG; x += 210) W.lamp(g, x, top(x) + wide(x) + 3, 1.15);
    for (const [x, y, k] of Object.values(PLOTS)) { g.save(); g.translate(x, y); g.scale(1, 0.14); const e = g.createRadialGradient(0, 0, 0, 0, 0, k * 0.62); e.addColorStop(0, 'rgba(4,5,8,.85)'); e.addColorStop(1, 'rgba(4,5,8,0)'); g.fillStyle = e; g.beginPath(); g.arc(0, 0, k * 0.62, 0, 7); g.fill(); g.restore(); }
    const blade = (o2) => W.grass(o2)(g, 2.2);
    blade({ count: 1500, x0: 0, x1: LONG, y0: 402, y1: 520, h: 26, far: 0.55, seed: 3 });
    blade({ count: 900, x0: 0, x1: LONG, y0: 526, y1: 575, h: 44, w: 2, seed: 5, tone: ['#07090b', '#12161a', '#262d33'] });
    flies = [0, 1].map((i) => W.fireflies(view < 700 ? 6 : 12, view * (0.3 + i * 0.42), tall * 0.72, view * 0.22, tall * 0.14, 5 + i));
    air.width = view * dpr; air.height = tall * dpr;
    buttons.forEach((b) => { const [x, y, k] = PLOTS[b.dataset.id]; b.style.left = x * s + 'px'; b.style.top = y * s + 'px'; b.dataset.size = k * s; b.dataset.done = ''; b.querySelector('.face').textContent = ''; });
    road.querySelectorAll('.sign').forEach((n) => { n.style.left = n.dataset.x * s + 'px'; });
    if (!moved) { moved = true; if (view < 700) street.scrollLeft = PLOTS.runaway[0] * s - view / 2; }
    slide(); if (seen) carve();
  };

  /* Stones are drawn one at a time so the page never stops to wait for them. */
  let line = 0;
  const face = (b, tone) => { const f = TT.failure(b.dataset.id), c = TT.stonePicture(f, +b.dataset.size, TT.dpr(400), tone, +b.dataset.seed); c.className = tone; b.querySelector('.face').append(c); if (!b.style.width || tone === 'purple') { b.style.width = c.style.width; b.style.height = c.style.height; } };
  const carve = () => {
    clearTimeout(line);
    const b = buttons.find((k) => !k.dataset.done); if (!b) return;
    b.dataset.done = '1'; face(b, 'purple'); if (b.dataset.id === picked) face(b, 'green');
    line = setTimeout(carve, 12);
  };

  const detail = $('#stone-close'), big = $('#stone-big');
  const choose = (id, quiet) => {
    picked = id; const f = TT.failure(id), b = buttons.find((k) => k.dataset.id === id);
    buttons.forEach((k) => k.setAttribute('aria-pressed', k === b));
    if (b.dataset.done && !b.querySelector('.green')) face(b, 'green');
    $('#stone-name').textContent = f.name; $('#stone-means').textContent = f.means; $('#stone-sign').textContent = f.sign; $('#stone-family').textContent = `${TT.families[f.family].name}. ${TT.families[f.family].shape}.`;
    big.textContent = ''; big.append(TT.stonePicture(f, window.innerWidth < 700 ? 210 : 270, TT.dpr(400), 'green', +b.dataset.seed));
    if (!quiet) { const x = PLOTS[id][0] * s - street.clientWidth / 2; street.scrollTo({ left: x, behavior: TT.motion.on ? 'smooth' : 'auto' }); }
  };

  const slide = () => { const x = street.scrollLeft, all = road.clientWidth - street.clientWidth; far.style.transform = `translate3d(${-x * 0.14}px,0,0)`; $('#left').disabled = x < 4; $('#right').disabled = x > all - 4; };
  street.addEventListener('scroll', slide, { passive: true });
  const go = (d) => street.scrollBy({ left: d * street.clientWidth * 0.7, behavior: TT.motion.on ? 'smooth' : 'auto' });
  $('#left').onclick = () => go(-1); $('#right').onclick = () => go(1);
  street.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const d = e.key === 'ArrowRight' ? 1 : -1, i = buttons.indexOf(document.activeElement); e.preventDefault();
    if (i < 0) go(d * 0.5); else { const n = buttons[TT.clamp(i + d, 0, buttons.length - 1)]; n.focus({ preventScroll: true }); street.scrollTo({ left: PLOTS[n.dataset.id][0] * s - street.clientWidth / 2, behavior: TT.motion.on ? 'smooth' : 'auto' }); }
  });

  const key = [...document.querySelectorAll('#shapes button')];
  key.forEach((k) => { k.onclick = () => {
    family = family === k.dataset.family ? null : k.dataset.family;
    key.forEach((q) => q.setAttribute('aria-pressed', q.dataset.family === family));
    buttons.forEach((b) => b.classList.toggle('dim', !!family && TT.failure(b.dataset.id).family !== family));
    if (family) choose(buttons.find((b) => TT.failure(b.dataset.id).family === family).dataset.id);
  }; });

  TT.scene(street, (now) => { const w = street.clientWidth, h = street.clientHeight; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h); const q = TT.motion.on ? now : 3; TT.smoke.haze(ctx, w, h, q, [h * 0.62, h * 0.2, h * 0.1], 0.42, [], 2); TT.smoke.haze(ctx, w, h, q * 1.2 + 30, [h * 1.02, h * 0.13, h * 0.2], 0.55, [], 6); flies.forEach((f) => f(ctx, TT.motion.on ? now : 3)); });
  TT.fontsReady.then(() => {
    TT.resized(street, paint);
    const soon = new IntersectionObserver((l) => { if (!seen && l[l.length - 1].isIntersecting) { seen = true; soon.disconnect(); carve(); choose(picked, true); } }, { rootMargin: '900px' });
    soon.observe(street);
  });
}
