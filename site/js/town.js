/* The street: a long view down the archive, with nine monoliths to look at. */
{
  const TT = window.TT, $ = (s) => document.querySelector(s);
  const street = $('#street'), road = $('#road'), far = $('#road-far'), mid = $('#road-mid'), air = $('#road-air'), ctx = air.getContext('2d');
  const LONG = 3170, TALL = 560;
  const PLOTS = { runaway: [462, 508, 205], key: [668, 430, 172], silent: [1118, 512, 214], collapse: [1326, 440, 174], liar: [1520, 516, 205], stuck: [1996, 510, 202], amnesia: [2196, 438, 170], phantom: [2404, 514, 228], brake: [2604, 446, 176] };
  const PLACE = { gate: [215, 420, 1.5, 'The gate'], workshop: [890, 396, 1.15, 'The workshop'], desk: [1764, 396, 1.15, 'The signing desk'], out: [2900, 420, 1.5, 'The way out'] };
  let s = 1, dpr = 1, picked = 'runaway', family = null, seen = false, moved = false;

  const buttons = Object.keys(PLOTS).map((id, i) => {
    const f = TT.failure(id), b = document.createElement('button');
    b.type = 'button'; b.className = 'stone'; b.dataset.id = id; b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', f.name);
    b.innerHTML = '<i class="glow"></i><span class="face"></span><i class="seam"></i>';
    b.onclick = () => { choose(id); };
    b.dataset.seed = 2 + i; road.append(b);
    return b;
  });
  Object.values(PLACE).forEach(([x, y, k, name]) => { const n = document.createElement('span'); n.className = 'sign'; n.textContent = name; n.dataset.x = x; n.dataset.y = y - 62 * k - 34; road.append(n); });

  const HY = 330, sizeOf = (y) => (y - HY) / (TT.HALL.EYE / TT.HALL.HM);
  const paint = () => {
    const tall = street.clientHeight, view = street.clientWidth; s = tall / TALL; dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const long = LONG * s; road.style.width = long + 'px';
    const fw = Math.round(view + (long - view) * 0.14), C = TT.C;
    /* far off: the hall, which slides a little as you walk */
    far.width = fw * dpr; far.height = tall * dpr; far.style.width = fw + 'px';
    const f = far.getContext('2d'); f.setTransform(dpr, 0, 0, dpr, 0, 0);
    const V = TT.view(fw, tall, { wide: false, sh: sizeOf(512) * s, x: fw * 0.5 + 60 * s, y: 512 * s, vx: fw * 0.5 });
    TT.hall(f, V, { seed: 21, plot: false, skip: (m) => m.Z < 26 });
    /* near: the floor the nine stand on */
    mid.width = long * dpr; mid.height = tall * dpr; mid.style.width = long + 'px';
    const g = mid.getContext('2d'); g.setTransform(dpr * s, 0, 0, dpr * s, 0, 0);
    g.globalCompositeOperation = 'lighter';
    for (const y of [404, 472]) { const e = g.createLinearGradient(0, 0, LONG, 0); e.addColorStop(0, TT.rgba(C.blue, 0)); e.addColorStop(0.06, TT.rgba(C.blue, 0.22)); e.addColorStop(0.94, TT.rgba(C.blue, 0.22)); e.addColorStop(1, TT.rgba(C.blue, 0)); g.fillStyle = e; g.fillRect(0, y, LONG, 1); }
    for (const [x, y, k] of Object.values(PLACE)) { const h = 62 * k, [lx, ly] = TT.frame(g, x, y, h); TT.light(g, C.gold, lx, y, h * 1.3, h * 0.16, 0.5); TT.light(g, C.blue, lx, ly, h * 0.7, h * 0.9, 0.22); }
    g.globalCompositeOperation = 'source-over';
    for (const [id, [x, y]] of Object.entries(PLOTS)) { const w = TT.SHAPES[TT.failure(id).family].w * sizeOf(y); g.fillStyle = 'rgba(4,5,7,.6)'; g.fillRect(x - w * 0.5, y, w, 26); const e = g.createLinearGradient(0, y, 0, y + 26); e.addColorStop(0, TT.rgba(C.blue, 0.1)); e.addColorStop(1, TT.rgba(C.blue, 0)); g.fillStyle = e; g.fillRect(x - w * 0.5, y, w, 26); }
    const veil = g.createLinearGradient(0, 470, 0, TALL); veil.addColorStop(0, 'rgba(9,11,14,0)'); veil.addColorStop(1, 'rgba(9,11,14,.7)'); g.fillStyle = veil; g.fillRect(0, 470, LONG, TALL - 470);
    air.width = view * dpr; air.height = tall * dpr;
    buttons.forEach((b) => { const [x, y] = PLOTS[b.dataset.id]; b.style.left = x * s + 'px'; b.style.top = y * s + 'px'; b.dataset.size = sizeOf(y) * s; b.dataset.done = ''; b.querySelector('.face').textContent = ''; });
    road.querySelectorAll('.sign').forEach((n) => { n.style.left = n.dataset.x * s + 'px'; n.style.top = (n.dataset.y - 0) * s + 'px'; });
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

  /* Work in transit: a few slow lights on the horizon, and nothing else moves. */
  const LIGHTS = [[0.031, 0, 1], [0.022, 0.37, -1], [0.017, 0.71, 1], [0.026, 0.55, -1]];
  TT.scene(street, (now) => {
    const w = street.clientWidth, h = street.clientHeight, q = TT.motion.on ? now : 3, y = HY * s + 1; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h); ctx.globalCompositeOperation = 'lighter';
    LIGHTS.forEach(([sp, off, dir], i) => { const u = ((q * sp + off) % 1 + 1) % 1, x = (dir > 0 ? u : 1 - u) * (w + 160) - 80, a = Math.sin(u * Math.PI); TT.light(ctx, i % 2 ? TT.C.gold : TT.C.blue, x, y, 46, 3, 0.9 * a); TT.light(ctx, TT.C.ink, x, y, 5, 2, a); });
    ctx.globalCompositeOperation = 'source-over';
  });
  TT.fontsReady.then(() => {
    TT.resized(street, paint);
    const soon = new IntersectionObserver((l) => { if (!seen && l[l.length - 1].isIntersecting) { seen = true; soon.disconnect(); carve(); choose(picked, true); } }, { rootMargin: '900px' });
    soon.observe(street);
  });
}
