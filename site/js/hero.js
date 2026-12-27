/* The first screen: the scene, the player and its slider. */
{
  const TT = window.TT, $ = (s) => document.querySelector(s);
  const { lerp, clamp } = TT, T = TT.T;
  const hero = $('#top'), stage = $('#hero-scene'), layers = {}, fx = $('#hero-fx'), ctx = fx.getContext('2d');
  const slider = $('#scrub'), play = $('#play'), chapters = [...document.querySelectorAll('#chapters button')], picks = [...document.querySelectorAll('#faults button')], told = $('#hero-told');
  let tuft, act = null, t = TT.motion.on ? 0 : T.end, playing = false, fault = 'runaway', L = null, grass, near, flies, dpr = 1, started = false;

  /* The slider gives each of the four parts a quarter of its length. */
  const MARKS = [0, T.apart, T.stone, T.crumble, T.end];
  const toTime = (v) => { const k = clamp(v / 250, 0, 3.9999), i = k | 0; return lerp(MARKS[i], MARKS[i + 1], v >= 1000 ? 1 : k - i); };
  const toValue = (s) => { for (let i = 0; i < 4; i++) if (s <= MARKS[i + 1]) return 250 * (i + (s - MARKS[i]) / (MARKS[i + 1] - MARKS[i])); return 1000; };

  const paint = (name, src) => { const c = layers[name] || (layers[name] = $('#hero-' + name)); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); };

  const layout = () => {
    const box = stage.getBoundingClientRect(), W = stage.clientWidth, H = stage.clientHeight; dpr = TT.dpr(W);
    const copy = $('#hero-copy').getBoundingClientRect(), bar = $('#player').getBoundingClientRect(), wide = W >= 860;
    const top = wide ? 84 : copy.bottom - box.top + 6, low = bar.top - box.top - (wide ? 34 : 20), room = low - top;
    const sh = wide ? Math.min(room * 0.6, W * 0.25, 350) : Math.min(room * 0.72, W * 0.5, 240), ah = sh * (wide ? 1.42 : 1.2);
    const x = wide ? W * 0.8 : W * 0.72, s = sh / 330, x1 = wide ? x - sh * 0.92 : W * 0.27;
    L = { W, H, x, y: low, sh, s, wide, hy: low - sh * (wide ? 0.66 : 0.62), agent: { x1, y: low + sh * 0.05, h: ah, s0: 0.2, x0: 0, y0: 0 } };
    L.agent.x0 = (wide ? W * 0.5 : W * 0.3) + 30 * s; L.agent.y0 = L.hy + 42 * s;
    fx.width = W * dpr; fx.height = H * dpr;
    backdrop();
    const onPath = (gx, gy) => ctx.isPointInPath(L.path, gx, gy);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    act = new TT.Arrival(L, TT.failure(fault), dpr);
    grass = TT.world.grass({ count: Math.round(W / 4), x0: -10, x1: W + 10, y0: L.hy + sh * 0.2, y1: low - 4, h: 30 * s + 6, far: 0.35, seed: 4, bias: 1, skip: onPath });
    tuft = TT.world.grass({ count: 90, x0: x - sh * 0.44, x1: x + sh * 0.44, y0: low - 1, y1: low + 9, h: 30 * s + 5, seed: 6 });
    near = TT.world.grass({ count: Math.round(W / 3.4), x0: -10, x1: W + 10, y0: low + 5, y1: H + 12, h: 44 * s + 12, w: 2, seed: 8, skip: onPath, tone: ['#07090b', '#12161a', '#262d33'] });
    flies = TT.world.fireflies(wide ? 13 : 8, x + sh * 0.25, low - sh * 0.3, sh * 1.05, sh * 0.34);
    scene.touch();
  };

  const backdrop = () => {
    const { W, H, hy, y, x, sh, s, wide } = L, w = TT.world, over = 40;
    const o = { horizon: hy, scale: Math.max(0.55, s * 1.05), seed: 3, moon: wide ? { x: W * 0.9, y: Math.max(130, H * 0.2), r: 40 } : { x: W * 0.86, y: hy - Math.max(sh * 0.62, 78), r: 19 } };
    paint('sky', w.sky(W + over, H, dpr, o)); paint('far', w.far(W + over, H, dpr, o));
    const c = TT.canvas((W + over) * dpr, H * dpr), g = c.getContext('2d'), r = TT.rng(12); g.scale(dpr, dpr); g.translate(over / 2, 0);
    w.ground(g, W + over, H, hy + 6 * s, s); g.save(); g.translate(-over / 2, 0); g.restore();
    /* the town on the skyline, in three depths with smoke between */
    w.skyline(g, -over / 2, W + over / 2, hy + 4 * s, 58 * s, 5, 0, dpr); w.bank(g, -over / 2, hy - 110 * s, W + over, 150 * s, '#77839a', 0.5, 3);
    w.skyline(g, -over / 2, W * (wide ? 0.44 : 0.2), hy + 12 * s, 86 * s, 9, 1, dpr); w.skyline(g, W * (wide ? 0.6 : 0.46), W + over / 2, hy + 12 * s, 92 * s, 12, 1, dpr); w.bank(g, -over / 2, hy - 70 * s, W + over, 130 * s, '#8b95a4', 0.42, 6);
    const px = wide ? W * 0.5 : W * 0.3;
    L.path = w.path(g, [[px, hy + 14 * s, 3 * s], [px + 40 * s, hy + 60 * s, 13 * s], [L.agent.x1 + sh * 0.1, y - 8 * s, sh * 0.26], [W * 0.2, H + 60, sh * 0.8]], s);
    /* loose rows of quiet stones, fading as they go back */
    const tones = ['#3a414b', '#2b3038', '#1f2329'];
    for (let q = 0; q < 3; q++) { const yy = hy + (30 + q * 34) * s, hh = (22 + q * 13) * s; for (let u = -10 + q * 30 * s; u < W + 30; u += hh * (2.1 + r() * 2.2)) { if (Math.abs(u - px - 20 * s) < 34 * s + hh || (u > x - sh * 0.52 && u < x + sh * 0.86)) continue; if (q === 2 && u < W * 0.2) continue; w.farStone(g, u, yy + r() * 8 * s, hh * (0.8 + r() * 0.4), r() * 5 | 0, tones[q]); } }
    w.lamp(g, px - 20 * s, hy + 38 * s, 0.75 * s + 0.1); w.lamp(g, px + 78 * s, hy + 74 * s, 1 * s + 0.1);
    w.bank(g, -over / 2, hy - 20 * s, W + over, 130 * s, '#98a2b0', 0.4, 8);
    /* the plot */
    g.save(); g.translate(x, y + 3); g.scale(1, 0.12); const e = g.createRadialGradient(0, 0, 0, 0, 0, sh * 0.56); e.addColorStop(0, '#15171a'); e.addColorStop(0.75, '#14161a'); e.addColorStop(1, 'rgba(20,22,26,0)'); g.fillStyle = e; g.beginPath(); g.arc(0, 0, sh * 0.56, 0, 7); g.fill(); g.restore();
    const post = (L.post = { x: x + sh * 0.56, y: y + 4, h: sh * 0.62 }); w.post(g, post.x, post.y, post.h);
    paint('mid', c);
  };

  const sync = () => {
    slider.value = Math.round(toValue(t));
    const i = MARKS.findIndex((m, k) => t < MARKS[k + 1]), now = i < 0 ? 3 : i;
    chapters.forEach((c, k) => c.setAttribute('aria-current', k === now ? 'step' : 'false'));
    slider.setAttribute('aria-valuetext', chapters[now].textContent);
    const word = playing ? 'Pause' : t >= T.end ? 'Replay' : 'Play';
    if (play.dataset.word !== word) { play.dataset.word = word; play.querySelector('span').textContent = word; play.querySelector('path').setAttribute('d', playing ? 'M4 3h4v14H4zM12 3h4v14h-4z' : 'M5 3l12 7-12 7z'); }
  };

  const draw = (now, dt) => {
    if (!act) return;
    if (playing) { t += dt; if (t >= T.end) { t = T.end; playing = scene.busy = false; told.textContent = `The verdict is signed. The stone now says ${TT.failure(fault).name}.`; } sync(); }
    if (scene.busy && scene.cost > 27 && act.keep < 3) { act.keep++; scene.cost = 18; }
    const time = TT.motion.on ? now : 2;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, L.W, L.H);
    const lamps = [[L.post.x + 12, L.post.y - L.post.h * 0.87, L.sh * 0.9 * act.lantern(t)], [L.agent.x0, L.hy + 10, L.sh * 0.6], [L.W * 0.95, L.hy, L.sh * 0.5]];
    TT.smoke.haze(ctx, L.W, L.H, time, [L.hy + L.sh * 0.1, L.sh * 0.75, L.sh * 0.5], 0.62, lamps, 1);
    grass(ctx, time);
    const lit = act.draw(ctx, t, time);
    TT.world.flame(ctx, L.post.x, L.post.y, L.post.h, lit, time);
    tuft(ctx, time, TT.smooth(T.stone, T.carve, t)); near(ctx, time); TT.smoke.haze(ctx, L.W, L.H, time * 1.3 + 40, [L.y + L.sh * 0.12, L.sh * 0.2, L.sh * 0.4], 0.5, lamps, 5); flies(ctx, time, 0.4 + 0.6 * lit);
  };
  const scene = TT.scene(stage, draw);
  TT.heroScene = scene;

  const start = (from) => { t = from; playing = scene.busy = true; told.textContent = ''; sync(); scene.touch(); };
  play.onclick = () => { if (playing) { playing = scene.busy = false; sync(); scene.touch(); } else start(t >= T.end ? 0 : t); };
  slider.oninput = () => { playing = scene.busy = false; t = toTime(+slider.value); sync(); scene.touch(); };
  chapters.forEach((c, i) => { c.onclick = () => { if (TT.motion.on) start(MARKS[i]); else { t = [2.2, 8.1, T.rest, T.end][i]; playing = scene.busy = false; sync(); scene.touch(); } }; });
  picks.forEach((b) => { b.onclick = () => {
    fault = b.dataset.fault; picks.forEach((k) => k.setAttribute('aria-pressed', k === b));
    act = new TT.Arrival(L, TT.failure(fault), dpr);
    if (TT.motion.on) start(0); else { t = T.end; sync(); scene.touch(); }
  }; });

  /* A slow shift between the layers gives the town its depth. */
  let mx = 0, my = 0, waiting = false;
  const shift = () => { waiting = false; if (!TT.motion.on) { mx = 0; } const y = Math.min(window.scrollY, 900); layers.sky && (layers.sky.style.transform = `translate3d(${mx * 5}px,${y * 0.22}px,0)`, layers.far.style.transform = `translate3d(${mx * 9}px,${y * 0.1}px,0)`, layers.mid.style.transform = `translate3d(${mx * 0}px,0,0)`); };
  const later = () => { if (!waiting && TT.motion.on) { waiting = true; requestAnimationFrame(shift); } };
  hero.addEventListener('pointermove', (e) => { mx = 0.5 - e.clientX / window.innerWidth; later(); }, { passive: true });
  window.addEventListener('scroll', later, { passive: true });

  TT.fontsReady.then(() => {
    TT.resized(stage, () => { layout(); if (!started) { started = true; if (TT.motion.on) start(0); else { t = T.end; } } sync(); });
  });
}
