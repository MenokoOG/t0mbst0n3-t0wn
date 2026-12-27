/* One made-up case, from the gate to the way out. */
{
  const TT = window.TT, $ = (s) => document.querySelector(s), W = TT.world, T = TT.T;
  const box = $('#case-scene'), back = $('#case-back'), fx = $('#case-fx'), ctx = fx.getContext('2d');
  const tabs = [...document.querySelectorAll('#stops button')], views = [...document.querySelectorAll('.stop')], ways = [...document.querySelectorAll('#ways button')];
  const ORDER = ['gate', 'workshop', 'desk', 'out'], X = [0.13, 0.375, 0.62, 0.865];
  let angle = 0, L = null, act = null, dpr = 1, glows = [], tuft, near, flies, at = 0, t = 0, goal = 0, arrived = false, signed = false, end = null, e = 0, light = [1, 0, 0, 0];

  const layout = (w, h) => {
    dpr = TT.dpr(w); const sh = Math.min(h * 0.46, w * 0.42), y = h * 0.945, x = w * 0.61, s = h / 520, hy = h * 0.46, k = Math.min(w / 640, h / 520) * 0.86;
    L = { W: w, H: h, x, y, sh, agent: { x0: -sh * 0.6, x1: Math.max(w * 0.2, x - sh * 1.0), y: y + 2, h: sh * 1.22, steps: 2.2 } };
    L.road = [[L.agent.x1, y, 1], [w * 0.2, h * 0.76, 0.66], [w * 0.27, h * 0.62, 0.48], [w * 0.52, hy + h * 0.075, 0.36], [w * 0.8, hy + h * 0.07, 0.3], [w * 0.985, hy + h * 0.012, 0.15]];
    L.light = [w * 0.975, hy - h * 0.03];
    back.width = fx.width = w * dpr; back.height = fx.height = h * dpr;
    const g = back.getContext('2d'), o = { horizon: hy, scale: s * 0.8, seed: 9, moon: { x: w * 0.1, y: h * 0.13, r: 20 * s + 5 } }, r = TT.rng(8);
    g.drawImage(W.sky(w, h, dpr, o), 0, 0); g.drawImage(W.far(w, h, dpr, o), 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    W.ground(g, w, h, hy + 3 * s, s);
    W.skyline(g, -10, w + 10, hy + 3 * s, 50 * s, 4, 0, dpr); W.bank(g, -10, hy - 70 * s, w + 20, 110 * s, '#7d8899', 0.5, 4);
    g.beginPath(); const R = L.road; g.moveTo(R[5][0], R[5][1] - 1); g.bezierCurveTo(w * 0.9, hy + h * 0.055, w * 0.85, hy + h * 0.055, w * 0.78, hy + h * 0.055); g.lineTo(w * 0.12, hy + h * 0.05); g.quadraticCurveTo(-w * 0.02, hy + h * 0.06, -10, hy + h * 0.06); g.lineTo(-10, hy + h * 0.105); g.lineTo(w * 0.13, hy + h * 0.1); g.bezierCurveTo(w * 0.2, h * 0.63, w * 0.1, h * 0.75, w * 0.02, h * 1.02); g.lineTo(w * 0.34, h * 1.02); g.bezierCurveTo(w * 0.27, h * 0.78, w * 0.26, h * 0.66, w * 0.42, hy + h * 0.1); g.lineTo(w * 0.8, hy + h * 0.095); g.bezierCurveTo(w * 0.9, hy + h * 0.09, w * 0.95, hy + h * 0.05, w * 0.995, hy + h * 0.016); g.closePath();
    const f = g.createLinearGradient(0, hy, 0, h); f.addColorStop(0, '#5b5a5c'); f.addColorStop(0.3, '#3a3d43'); f.addColorStop(1, '#1c1f24'); g.fillStyle = f; g.fill(); g.strokeStyle = 'rgba(255,205,110,.18)'; g.stroke();
    glows = ORDER.map((n, i) => W.places[n](g, X[i] * w, hy + h * 0.045, k));
    for (let i = 0; i < 9; i++) { const u = w * (0.42 + r() * 0.56), v = h * (0.62 + r() * 0.16); if (u < x - sh * 0.5 && u > w * 0.36) W.farStone(g, u, v, 26 * s * (v / h + 0.3), r() * 5 | 0, '#2b3038'); }
    const post = (L.post = { x: x + sh * 0.56, y: y + 3, h: sh * 0.66 }); W.post(g, post.x, post.y, post.h);
    W.grass({ count: Math.round(w * 0.9), x0: w * 0.36, x1: w, y0: h * 0.62, y1: y - 4, h: 20 * s + 5, far: 0.45, seed: 3 })(g, 1.5);
    tuft = W.grass({ count: 60, x0: x - sh * 0.44, x1: x + sh * 0.44, y0: y - 1, y1: y + 7, h: 20 * s + 5, seed: 6 });
    near = W.grass({ count: Math.round(w / 4), x0: -5, x1: w + 5, y0: y + 6, y1: h + 12, h: 30 * s + 10, w: 1.8, seed: 8, tone: ['#07090b', '#12161a', '#262d33'] });
    flies = W.fireflies(7, x + sh * 0.3, y - sh * 0.3, sh * 0.9, sh * 0.3);
    act = new TT.Arrival(L, TT.failure('runaway'), dpr);
    if (end) { const p = end.play; end = new TT.Ending(end.kind, act, L); end.play = p; }
    scene.touch();
  };

  const scene = TT.scene(box, (now, dt) => {
    if (!act) return;
    const time = TT.motion.on ? now : 2;
    if (t < goal) { t = Math.min(goal, t + dt); if (t >= goal) landed(); }
    if (end && end.play && e < TT.ENDING[end.kind]) e = Math.min(TT.ENDING[end.kind], e + dt);
    let turning = false; light = light.map((v, i) => { const to = i === at ? 1 : 0, n = TT.motion.on ? v + (to - v) * Math.min(1, dt * 4) : to; if (Math.abs(n - to) > 0.01) turning = true; return n; });
    scene.busy = t < goal || (!!end && end.play && e < TT.ENDING[end.kind]) || turning;
    if (scene.cost > 27 && act.keep < 3 && t < goal) { act.keep++; scene.cost = 18; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, L.W, L.H);
    ctx.globalCompositeOperation = 'lighter'; glows.forEach((g, i) => g.forEach(([x, y, r]) => TT.stamp(ctx, '#e29a45', x, y, r * 0.95 * Math.min(L.W / 640, L.H / 520) + 12, 0.12 + 0.8 * light[i]))); ctx.globalCompositeOperation = 'source-over';
    const lamps = [[L.post.x + 10, L.post.y - L.post.h * 0.87, L.sh * act.lantern(t)], [X[at] * L.W, L.H * 0.45, L.H * 0.3]];
    TT.smoke.haze(ctx, L.W, L.H, time, [L.H * 0.55, L.H * 0.2, L.H * 0.2], 0.5, lamps, 3);
    act.glow = 1; act.bright = 0; if (end) end.mood(e);
    const behind = !!end && end.kind === 'sell' && end.pose(e, time).y < L.y - L.sh * 0.1; /* further off than the stone */
    if (behind) end.draw(ctx, e, time);
    const waiting = t === 0 && goal === 0;
    if (waiting) { angle = TT.motion.on ? angle + dt * 1.9 : 0.4; act.wait(ctx, angle, time); } else act.draw(ctx, t, time);
    if (end && !behind) end.draw(ctx, e, time);
    W.flame(ctx, L.post.x, L.post.y, L.post.h, act.lantern(t), time);
    tuft(ctx, time, TT.smooth(T.stone, T.carve, t)); near(ctx, time); TT.smoke.haze(ctx, L.W, L.H, time * 1.2 + 9, [L.H, L.H * 0.13, L.H * 0.2], 0.5, lamps, 7); flies(ctx, time, act.lantern(t));
  });
  const run = (to) => { goal = to; if (!TT.motion.on) { t = to; landed(); } scene.busy = true; scene.touch(); };

  const lost = () => !document.activeElement || document.activeElement === document.body;
  const landed = (by = t) => {
    const move = at === (by === T.rest ? 0 : 2) && lost();
    if (by === T.rest) { arrived = true; $('#gate-after').hidden = false; $('#let-in').hidden = true; $('#gate-say').textContent = 'It has arrived. Nobody knows what went wrong yet, and its stone says so.'; if (move) $('#gate-after').focus({ preventScroll: true }); }
    if (by === T.end) { signed = true; $('#desk-say').textContent = 'Signed. The old words have crumbled, and its stone now says what really went wrong.'; $('#desk-after').hidden = false; if (move) $('#desk-after').focus({ preventScroll: true }); }
  };

  /* Moving between stops never leaves the scene behind the words. */
  const go = (i, focus) => {
    at = i; end = null; e = 0;
    tabs.forEach((b, k) => { b.setAttribute('aria-current', k === i ? 'step' : 'false'); b.parentElement.classList.toggle('past', k < i); });
    views.forEach((v, k) => { v.hidden = k !== i; });
    if (i === 0) { t = goal = arrived ? T.rest : 0; } else if (i === 3) { t = goal = T.end; signed = true; ink.classList.add('done'); $('#sign').hidden = true; $('#desk-after').hidden = false; } else { if (!arrived) landed(T.rest); t = goal = signed ? T.end : T.rest; }
    if (i === 3) { ways.forEach((w) => w.setAttribute('aria-pressed', 'false')); $('#way-more').hidden = true; }
    if (focus) { views[i].querySelector('h3').focus({ preventScroll: true }); top(); }
    scene.busy = true; scene.touch();
  };
  /* Bring the scene back into view when the words have pushed it away. */
  const top = () => { const el = $('.walk'); if (el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start', behavior: TT.motion.on ? 'smooth' : 'auto' }); };
  const ink = $('#ink');
  tabs.forEach((b, i) => { b.onclick = () => go(i); });
  document.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => go(+b.dataset.go, true); });
  $('#let-in').onclick = () => { t = act.match(angle); $('#let-in').hidden = true; $('#gate-say').textContent = 'In it comes, still circling.'; run(T.rest); };

  const steps = [...document.querySelectorAll('#flow button')], flow = $('#flow');
  const look = (i) => { const f = TT.steps[i]; steps.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); flow.classList.toggle('found', !!f.fault || flow.classList.contains('found')); $('#flow-say').textContent = f.say; };
  steps.forEach((b, i) => { b.onclick = () => look(i); });
  $('#flow-show').onclick = () => look(3);

  $('#sign').onclick = () => { $('#sign').hidden = true; ink.classList.add('done'); $('#desk-say').textContent = 'Watch the stone.'; if (box.getBoundingClientRect().bottom < 60) top(); t = Math.max(t, T.rest + 0.5); run(T.end); };

  const pick = (kind) => {
    const w = TT.endings[kind]; ways.forEach((b) => b.setAttribute('aria-pressed', b.dataset.way === kind));
    $('#way-next').textContent = w.next; $('#way-cost').textContent = w.cost; $('#way-honest').textContent = w.honest; $('#way-more').hidden = false;
    end = new TT.Ending(kind, act, L); e = TT.motion.on ? 0 : kind === 'sell' ? 3.3 : TT.ENDING[kind]; end.play = TT.motion.on;
    scene.busy = true; scene.touch();
  };
  ways.forEach((b) => { b.onclick = () => pick(b.dataset.way); });
  $('#way-again').onclick = () => { if (end) pick(end.kind); };

  TT.fontsReady.then(() => TT.resized(box, layout));
}
