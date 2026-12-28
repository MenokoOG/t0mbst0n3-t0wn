/* One made-up case, from the gate to the way out. */
{
  const TT = window.TT, $ = (s) => document.querySelector(s), T = TT.T;
  const box = $('#case-scene'), back = $('#case-back'), fx = $('#case-fx'), ctx = fx.getContext('2d');
  const tabs = [...document.querySelectorAll('#stops button')], views = [...document.querySelectorAll('.stop')], ways = [...document.querySelectorAll('#ways button')];
  const ORDER = ['gate', 'workshop', 'desk', 'out'], X = [0.08, 0.25, 0.43, 0.92];
  let angle = 0, L = null, act = null, dpr = 1, marks = [], at = 0, t = 0, goal = 0, arrived = false, signed = false, end = null, e = 0, light = [1, 0, 0, 0];

  const layout = (w, h) => {
    dpr = TT.dpr(w); const C = TT.C, sh = Math.min(h * 0.68, w * 0.62), y = h * 0.9, x = w * 0.68;
    L = TT.view(w, h, { wide: w >= 560, sh, x, y, vx: w * 0.36, lane: 1.5, under: Math.round(h * 0.08) });
    L.light = [X[3] * w, L.hy];
    back.width = fx.width = w * dpr; back.height = fx.height = h * dpr;
    const g = back.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    TT.hall(g, L, { seed: 9, open: 4, skip: (m) => m.Z < 20 || Math.abs(m.x - x) < sh * 0.5 });
    /* the four stops, far down the hall */
    g.globalCompositeOperation = 'lighter'; const fh = Math.max(20, sh * 0.13);
    marks = ORDER.map((n, i) => { const at = TT.frame(g, X[i] * w, L.hy + fh * 0.62, fh, 0.8); return [at[0], L.hy + fh * 0.62, fh]; });
    g.globalCompositeOperation = 'source-over';
    act = new TT.Arrival(L, TT.failure('runaway'), dpr);
    if (end) { const p = end.play; end = new TT.Ending(end.kind, act, L); end.play = p; }
    scene.touch();
  };

  const scene = TT.scene(box, (now, dt) => {
    if (!act) return;
    const time = TT.motion.on ? now : 2, C = TT.C;
    if (t < goal) { t = Math.min(goal, t + dt); if (t >= goal) landed(); }
    if (end && end.play && e < TT.ENDING[end.kind]) e = Math.min(TT.ENDING[end.kind], e + dt);
    let turning = false; light = light.map((v, i) => { const to = i === at ? 1 : 0, n = TT.motion.on ? v + (to - v) * Math.min(1, dt * 4) : to; if (Math.abs(n - to) > 0.01) turning = true; return n; });
    scene.busy = t < goal || (!!end && end.play && e < TT.ENDING[end.kind]) || turning;
    if (scene.cost > 27 && act.keep < 3 && t < goal) { act.keep++; scene.cost = 18; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, L.W, L.H);
    /* the stop the case is at is the one that is lit */
    ctx.globalCompositeOperation = 'lighter';
    marks.forEach(([mx, my, mh], i) => { const a = light[i]; if (a < 0.01) return; TT.light(ctx, C.gold, mx, my, mh * 2.2, mh * 0.3, 0.9 * a); TT.light(ctx, C.gold, mx, my - mh / 2, mh * 0.9, mh * 1.1, 0.5 * a); ctx.strokeStyle = TT.rgba(C.gold, a); ctx.lineWidth = 1; ctx.strokeRect(Math.round(mx - mh / 4) + 0.5, Math.round(my - mh) + 0.5, mh / 2, mh); });
    ctx.globalCompositeOperation = 'source-over';
    act.glow = 1; act.bright = 0; if (end) end.mood(e);
    const behind = !!end && end.kind === 'sell' && end.pose(e, time).y < L.y - L.sh * 0.1; /* further off than the monolith */
    if (behind) end.draw(ctx, e, time);
    const waiting = t === 0 && goal === 0;
    if (waiting) { angle = TT.motion.on ? angle + dt * 1.9 : 0.4; act.wait(ctx, angle, time); } else act.draw(ctx, t, time);
    if (end && !behind) end.draw(ctx, e, time);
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
