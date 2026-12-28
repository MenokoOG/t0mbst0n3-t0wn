/* The look in one place: colour, the five machined shapes, a monolith of dark glass,
   the hall they stand in, and an agent drawn as threads of light. */
{
  const TT = window.TT, { clamp, lerp, smooth } = TT, TAU = Math.PI * 2;
  const C = (TT.C = { blue: [157, 182, 210], gold: [217, 171, 85], red: [168, 67, 58], ink: [241, 239, 234] });
  const rgba = (TT.rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`);
  const mix = TT.mix;

  /* A soft light of any colour, stretched to any shape. */
  const lights = {};
  const light = (TT.light = (g, c, x, y, rx, ry, a) => {
    if (a <= 0.004) return;
    const k = c.join(); let n = lights[k];
    if (!n) { n = lights[k] = TT.canvas(128, 128); const q = n.getContext('2d'), f = q.createRadialGradient(64, 64, 0, 64, 64, 64); f.addColorStop(0, rgba(c, 1)); f.addColorStop(0.16, rgba(c, 0.5)); f.addColorStop(0.45, rgba(c, 0.13)); f.addColorStop(1, rgba(c, 0)); q.fillStyle = f; q.fillRect(0, 0, 128, 128); }
    g.globalAlpha = Math.min(1, a); g.drawImage(n, x - rx, y - ry, rx * 2, ry * 2); g.globalAlpha = 1;
  });

  /* Five silhouettes, one for each family of failure. Each draws around x with its base on y,
     for a standard height s. top(u) is how high the face runs at u, from -1 on the left to 1 on the right. */
  const SHAPES = (TT.SHAPES = {
    loop: { w: 0.42, h: 1, text: 0.6,
      draw(g, x, y, s) { const r = 0.21 * s; g.moveTo(x - r, y); g.lineTo(x - r, y - s + r); g.arc(x, y - s + r, r, Math.PI, 0); g.lineTo(x + r, y); g.closePath(); g.moveTo(x + r * 0.34, y - s + r); g.arc(x, y - s + r, r * 0.34, 0, TAU, true); g.closePath(); } },
    tools: { w: 0.42, h: 1, text: 0.76,
      draw(g, x, y, s) { const w = 0.21 * s; g.moveTo(x - w, y); g.lineTo(x - w, y - s); g.lineTo(x + w * 0.18, y - s); g.lineTo(x + w * 0.18, y - s * 0.9); g.lineTo(x + w * 0.62, y - s * 0.9); g.lineTo(x + w * 0.62, y - s); g.lineTo(x + w, y - s); g.lineTo(x + w, y); g.closePath(); } },
    state: { w: 0.42, h: 1, text: 0.7,
      draw(g, x, y, s) { const w = 0.4 * s, k = s / 4, o = [-0.012, 0.022, -0.006, 0.028]; for (let i = 0; i < 4; i++) g.rect(x - w / 2 + o[i] * s, y - (i + 1) * k + (i < 3 ? s * 0.012 : 0), w, k - (i < 3 ? s * 0.012 : 0)); } },
    trust: { w: 0.3, h: 1.12, text: 0.47,
      draw(g, x, y, s) { const w = 0.15 * s, d = 0.012 * s; g.moveTo(x - w, y); g.lineTo(x - w, y - 0.5 * s); g.lineTo(x + w, y - 0.6 * s); g.lineTo(x + w, y); g.closePath(); g.moveTo(x - w + d, y - 0.516 * s); g.lineTo(x - w + d, y - 1.12 * s); g.lineTo(x + w + d, y - 1.12 * s); g.lineTo(x + w + d, y - 0.616 * s); g.closePath(); } },
    setup: { w: 0.94, h: 0.42, text: 0.36,
      draw(g, x, y, s) { g.rect(x - 0.47 * s, y - 0.42 * s, 0.94 * s, 0.42 * s); } }
  });
  const KINDS = Object.keys(SHAPES);

  /* One monolith: a dark glass face, a side that shows its depth, and light caught on the edge nearest the horizon. */
  const mono = (TT.mono = (g, kind, x, y, s, o) => {
    const sh = SHAPES[kind], w = sh.w * s, dir = o.side, edge = o.edge || C.blue;
    g.save(); g.globalAlpha = o.alpha ?? 1;
    if (s > 30) { g.beginPath(); sh.draw(g, x + dir * s * 0.045, y, s); g.fillStyle = '#050608'; g.fill('evenodd'); g.strokeStyle = rgba(edge, 0.16); g.lineWidth = 1; g.stroke(); }
    g.beginPath(); sh.draw(g, x, y, s);
    const a = x + dir * w / 2, b = x - dir * w / 2, f = g.createLinearGradient(a, 0, b, 0);
    f.addColorStop(0, '#1e242d'); f.addColorStop(0.1, '#12161c'); f.addColorStop(0.62, '#0b0e12'); f.addColorStop(1, '#0f1318');
    g.fillStyle = f; g.fill('evenodd');
    g.save(); g.clip('evenodd');
    const top = y - sh.h * s, v = g.createLinearGradient(0, top, 0, y);
    v.addColorStop(0, rgba(C.blue, 0.17)); v.addColorStop(0.28, rgba(C.blue, 0.025)); v.addColorStop(1, rgba(C.blue, 0));
    g.fillStyle = v; g.fillRect(x - w, top, w * 2, sh.h * s);
    if (o.hy != null && s > 30) { /* the horizon, caught in the glass */
      const q = g.createLinearGradient(0, o.hy - s * 0.04, 0, o.hy + s * 0.2);
      q.addColorStop(0, rgba(C.blue, 0)); q.addColorStop(0.16, rgba(C.blue, 0.13)); q.addColorStop(0.2, rgba(C.gold, 0.12)); q.addColorStop(0.3, rgba(C.blue, 0.035)); q.addColorStop(1, rgba(C.blue, 0));
      g.fillStyle = q; g.fillRect(x - w, o.hy - s * 0.04, w * 2, s * 0.24);
    }
    g.restore();
    const e = g.createLinearGradient(a, 0, b, 0);
    e.addColorStop(0, rgba(edge, 0.85)); e.addColorStop(0.4, rgba(edge, 0.26)); e.addColorStop(1, rgba(edge, 0.14));
    g.strokeStyle = e; g.lineWidth = 1; g.stroke();
    g.restore();
  });

  /* The hall is seen from eye height. A view turns a place on the floor into a place on the screen. */
  const HM = 3.1, EYE = 1.7, Z0 = 6, ZFAR = 90, GAP = 5.2;
  TT.HALL = { HM, EYE, Z0, ZFAR, GAP, TALL: 1.78 };
  TT.view = (W, H, o) => {
    const unit = o.sh / HM, V = { W, H, wide: o.wide, sh: o.sh, unit, x: o.x, y: o.y, vx: o.vx, hy: o.y - EYE * unit, f: unit * Z0, Xh: (o.x - o.vx) / unit };
    V.lane = V.Xh - (o.lane ?? GAP / 2); V.under = o.under ?? 40;
    return V;
  };
  const project = (TT.project = (V, X, Z, up = 0) => { const k = V.f / Z; return [V.vx + X * k, V.hy + (EYE - up) * k, k]; });

  /* A door-high frame of light, for a place in the hall. Returns where its light sits. */
  TT.frame = (g, x, y, h, a = 1) => {
    const w = h * 0.5;
    g.strokeStyle = rgba(C.blue, 0.55 * a); g.lineWidth = 1; g.strokeRect(Math.round(x - w / 2) + 0.5, Math.round(y - h) + 0.5, w, h);
    g.fillStyle = rgba(C.blue, 0.05 * a); g.fillRect(x - w / 2, y - h, w, h);
    g.fillStyle = rgba(C.gold, 0.8 * a); g.fillRect(x - w / 2, y, w, 1);
    return [x, y - h / 2, h];
  };

  /* The archive: one horizon, light at the far end, and rows that run out of sight. */
  TT.hall = (g, V, o = {}) => {
    const { W, H, hy, vx, wide } = V, r = TT.rng(o.seed ?? 11);
    let f = g.createLinearGradient(0, 0, 0, hy); f.addColorStop(0, '#0b0d10'); f.addColorStop(0.55, '#0c0f13'); f.addColorStop(1, '#131921');
    g.fillStyle = f; g.fillRect(0, 0, W, hy);
    f = g.createLinearGradient(0, hy, 0, H); f.addColorStop(0, '#141a22'); f.addColorStop(0.16, '#0e1217'); f.addColorStop(1, '#090b0e');
    g.fillStyle = f; g.fillRect(0, hy, W, Math.max(0, H - hy));
    g.globalCompositeOperation = 'lighter';
    light(g, C.blue, vx, hy, W * 0.95, W * 0.13, 0.34); light(g, C.gold, vx + W * 0.04, hy, W * 0.42, W * 0.022, 0.42); light(g, C.red, vx - W * 0.2, hy, W * 0.3, W * 0.014, 0.5);
    { /* what the floor returns of the light overhead */
      const up = -9 + EYE * 2, zs = [ZFAR * 3, 2.2]; g.beginPath(); for (const [sx, z] of [[-1, zs[0]], [-1, zs[1]], [1, zs[1]], [1, zs[0]]]) { const [px, py] = project(V, V.lane + sx * 0.8, z, up); g.lineTo(px, py); } g.closePath();
      const far = project(V, V.lane, zs[0], up)[1], near = project(V, V.lane, zs[1], up)[1], q = g.createLinearGradient(0, far, 0, near); q.addColorStop(0, rgba(C.blue, 0.06)); q.addColorStop(0.22, rgba(C.blue, 0.03)); q.addColorStop(0.6, rgba(C.blue, 0)); q.addColorStop(1, rgba(C.blue, 0)); g.fillStyle = q; g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    const list = [], skip = o.skip || (() => false);
    for (let k = -9; k <= 7; k++) for (let j = k < 0 && wide ? (o.open ?? 3) : 1; j < 34; j++) {
      const X = V.Xh + k * GAP, Z = Z0 + j * 6.2, [x, y, sc] = project(V, X, Z), s = HM * sc, pick = r(), m = { x, y, s, Z, kind: pick < 0.06 ? 'setup' : KINDS[(pick * 97 | 0) % 4], gold: r() < 0.72, red: r() < 0.14 };
      if (x < -s || x > W + s || skip(m)) continue;
      list.push(m);
    }
    list.sort((p, q) => q.Z - p.Z);
    const fade = (Z) => Math.pow(clamp(1 - (Z - Z0) / 215), 2.2);
    for (const m of list) { g.save(); g.translate(m.x, m.y); g.scale(1, -0.55); g.globalAlpha = 0.3 * fade(m.Z); g.beginPath(); SHAPES[m.kind].draw(g, 0, 0, m.s); g.fillStyle = '#07090c'; g.fill('evenodd'); g.restore(); }
    f = g.createLinearGradient(0, hy, 0, H); f.addColorStop(0, 'rgba(12,15,19,0)'); f.addColorStop(0.5, 'rgba(10,12,15,.5)'); f.addColorStop(1, 'rgba(9,11,14,.86)');
    g.fillStyle = f; g.fillRect(0, hy, W, Math.max(0, H - hy));
    for (const m of list) {
      const a = fade(m.Z), sh = SHAPES[m.kind], c = m.gold ? C.gold : C.blue, top = m.y - (sh.text - 0.2) * m.s, base = m.y - m.s * 0.06;
      mono(g, m.kind, m.x, m.y, m.s, { side: Math.sign(vx - m.x) || 1, alpha: 0.1 + 0.9 * a, hy });
      /* the run it keeps: one line of light, a few steps on it */
      g.globalCompositeOperation = 'lighter';
      g.strokeStyle = rgba(c, 0.5 * a + 0.1); g.lineWidth = 1; g.beginPath(); g.moveTo(m.x, base); g.lineTo(m.x, top); g.stroke();
      if (m.s > 22) { for (let i = 0; i < 4; i++) { const yy = lerp(base, top, (i + 0.5) / 4), hot = m.red && i === 2, d = Math.max(1.2, m.s * 0.012); g.fillStyle = rgba(hot ? C.red : c, hot ? 1 : 0.8 * a + 0.1); g.fillRect(m.x - d / 2, yy - d / 2, d, d); if (hot) light(g, C.red, m.x, yy, m.s * 0.07, m.s * 0.07, 0.8); } light(g, c, m.x, lerp(base, top, 0.5), m.s * 0.2, m.s * 0.5, 0.1 * a); }
      g.globalCompositeOperation = 'source-over';
    }
    g.globalCompositeOperation = 'lighter'; light(g, C.blue, vx, hy, W * 0.7, W * 0.05, 0.2); g.globalCompositeOperation = 'source-over';
    const line = g.createLinearGradient(0, 0, W, 0), at = vx / W;
    line.addColorStop(0, rgba(C.blue, 0)); line.addColorStop(clamp(at - 0.32), rgba(C.red, 0.75)); line.addColorStop(clamp(at - 0.1), rgba(C.blue, 0.8)); line.addColorStop(clamp(at + 0.03), rgba(C.gold, 0.95)); line.addColorStop(clamp(at + 0.3), rgba(C.blue, 0.45)); line.addColorStop(1, rgba(C.blue, 0.06));
    g.fillStyle = line; g.fillRect(0, hy - 0.5, W, 1);
    if (o.plot !== false) TT.plinth(g, V.x, V.y, SHAPES.loop.w * V.sh * 0.66);
  };
  /* The open plot: a low seam of light, set into the floor. */
  TT.plinth = (g, x, y, hw, c = C.blue) => { const e = g.createLinearGradient(x - hw, 0, x + hw, 0); e.addColorStop(0, rgba(c, 0)); e.addColorStop(0.2, rgba(c, 0.5)); e.addColorStop(0.8, rgba(c, 0.5)); e.addColorStop(1, rgba(c, 0)); g.fillStyle = '#07090b'; g.fillRect(x - hw * 0.8, y, hw * 1.6, 3); g.fillStyle = e; g.fillRect(x - hw, y, hw * 2, 1); };

  /* Threads. As an agent they wind round a spine, and its outline is only as much of a person as a
     column of light can be. As a trace they stand straight inside the glass. k blends one into the other. */
  const girth = (TT.girth = (u) => lerp(0.045, 0.125, smooth(0, 0.74, u)) * (1 - 0.7 * smooth(0.76, 0.9, u)));
  const STEPS = 6, stepAt = (i) => 0.14 + 0.135 * i;
  TT.threads = (kind, n, seed = 29) => {
    const r = TT.rng(seed), sh = SHAPES[kind], order = [...Array(n).keys()].sort(() => r() - 0.5);
    return order.map((slot, i) => ({ u: -0.86 + 1.72 * (slot + 0.5) / n, top: sh.text - 0.2 - r() * 0.07, ph: r() * TAU, rad: 0.35 + 0.65 * Math.sqrt(r()), tw: (0.18 + r() * 0.5) * (r() < 0.3 ? -1 : 1), sp: 0.1 + r() * 0.14, off: r(), late: r() * 0.55, gold: i % 6 === 0, lo: r() * 0.07, hi: 0.86 + r() * 0.14, run: i % 3 === 0 }));
  };
  /* The mark each failure leaves in its trace, at the step where it happened. */
  const MARK = {
    runaway(g, x, y, u) { g.beginPath(); g.arc(x + u * 4.5, y, u * 4.5, 0, TAU); g.stroke(); },
    liar(g, x, y, u) { for (const k of [3, 5.2]) { g.beginPath(); g.arc(x, y, u * k, 0, TAU); g.stroke(); } },
    stuck(g, x, y, u) { for (let q = 1; q < 4; q++) { g.beginPath(); g.moveTo(x + u * 2.2, y - q * u * 1.5); g.lineTo(x + u * 7, y - q * u * 1.5); g.stroke(); } },
    phantom() { /* drawn as a reach, with the tools */ },
    silent(g, x, y, u) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + u * 8, y - u * 2); g.stroke(); g.beginPath(); g.moveTo(x + u * 8, y - u * 4.5); g.lineTo(x + u * 8, y + u * 0.5); g.stroke(); },
    collapse(g, x, y, u) { for (const a of [-2.4, -1.2, 0, 1.2, 2.4]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + a * u * 4, y - u * 9); g.stroke(); } },
    amnesia(g, x, y, u) { g.beginPath(); g.moveTo(x - u * 3, y - u * 3); g.lineTo(x + u * 3, y - u * 3); g.moveTo(x - u * 3, y - u * 8); g.lineTo(x + u * 3, y - u * 8); g.stroke(); },
    brake(g, x, y, u) { g.setLineDash([u * 1.6, u * 1.6]); g.beginPath(); g.moveTo(x - u * 7, y - u * 4); g.lineTo(x + u * 7, y - u * 4); g.stroke(); g.setLineDash([]); },
    key(g, x, y, u) { g.beginPath(); g.arc(x + u * 6, y, u * 3, 0.5, TAU - 0.5); g.stroke(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + u * 3, y); g.stroke(); }
  };
  /* S is the monolith: { x, y, s, kind, threads, fault }. p is the agent: { x, y, h, lap }.
     o: time, k(th) and kk for the blend, fade, glow, gilt, land, known, whole, trail(j), keep. */
  TT.figure = (g, S, p, o) => {
    const sh = SHAPES[S.kind], s = S.s, fw = sh.w * s, { time, fade = 1, gilt = 0, land = 0, kk = 0, whole = 1 } = o, glow = o.glow ?? 1;
    const far = lerp(p.h, s, kk) < 46, M = far ? 12 : 26, keep = o.keep || 1;
    g.globalCompositeOperation = 'lighter';
    if (o.trail && whole > 0.01 && fade > 0) { /* memory: where it has been, drawn back along its own path */
      const past = []; for (let j = 0; j < 40; j++) past.push(o.trail(j * 0.075));
      for (const [up, side] of [[0.04, 0], [0.3, -0.5], [0.52, 0.6], [0.7, -0.3], [0.9, 0.15]]) for (let q = 0; q < 4; q++) {
        g.beginPath(); for (let j = q * 10; j <= Math.min(39, q * 10 + 10); j++) { const a = past[j], w = j / 39; g.lineTo(a.x + side * a.h * girth(up) * (1 - w), a.y - up * a.h * (1 - 0.25 * w)); }
        g.strokeStyle = rgba(up === 0.04 ? C.gold : C.blue, (0.34 - q * 0.085) * whole * fade); g.lineWidth = 1; g.stroke();
      }
    }
    const cx = lerp(S.x, p.x, whole), cy = lerp(S.y, p.y, whole), hh = lerp(s * (sh.text - 0.15), p.h, whole), tone = mix(C.blue, C.gold, gilt), rest = lerp(1, 0.5, smooth(0.4, 1, land)) * glow;
    light(g, tone, cx, cy + 1, hh * 0.5, hh * 0.05, 0.5 * fade * rest);
    light(g, tone, cx, cy - hh * lerp(0.4, 0.55, whole), hh * 0.36, hh * lerp(0.5, 0.62, whole), 0.2 * fade * rest);

    const spin = time * 0.55 + (p.lap || 0) * 2.4, pts = new Float32Array((M + 1) * 2);
    for (let i = 0; i < S.threads.length; i++) {
      const th = S.threads[i]; if ((far && i % 3) || (keep > 1 && i % keep)) continue;
      const k = typeof o.k === 'function' ? o.k(th) : o.k, col = mix(th.gold ? C.gold : C.blue, C.gold, gilt);
      let depth = 0; g.beginPath();
      for (let j = 0; j <= M; j++) {
        const v = j / M, av = lerp(th.lo, th.hi, v), a = th.ph + th.tw * TAU * av + spin, r = th.rad * girth(av) * p.h * (1 + 0.22 * Math.sin(av * 5 + th.ph + time * 0.7));
        const x = lerp(p.x + r * Math.cos(a), S.x + th.u * 0.5 * fw, k), y = lerp(p.y - av * p.h, S.y - s * 0.035 - v * (th.top - 0.035) * s, k);
        pts[j * 2] = x; pts[j * 2 + 1] = y; depth += 0.5 + 0.5 * Math.sin(a); g.lineTo(x, y);
      }
      depth = lerp(0.3 + 0.7 * depth / (M + 1), 0.62, k);
      const al = (far ? 0.9 : 0.62) * depth * fade * lerp(1, 0.72, smooth(0.4, 1, land)) * glow, tp = g.createLinearGradient(0, pts[1], 0, pts[M * 2 + 1] - 0.01);
      tp.addColorStop(0, rgba(col, 0)); tp.addColorStop(0.1, rgba(col, al)); tp.addColorStop(0.78, rgba(col, al)); tp.addColorStop(1, rgba(col, 0));
      g.strokeStyle = tp; g.lineWidth = far ? 1 : th.gold ? 1.2 : 0.95; g.stroke();
      if (!th.run || far) continue;
      const at = ((time * th.sp + th.off) % 1) * (M - 2), j = at | 0, w = at - j; /* work moving along it */
      g.beginPath(); g.moveTo(lerp(pts[j * 2], pts[j * 2 + 2], w), lerp(pts[j * 2 + 1], pts[j * 2 + 3], w)); g.lineTo(pts[j * 2 + 2], pts[j * 2 + 3]); g.lineTo(lerp(pts[j * 2 + 2], pts[j * 2 + 4], w), lerp(pts[j * 2 + 3], pts[j * 2 + 5], w));
      g.strokeStyle = rgba(mix(col, C.ink, 0.55), 0.8 * fade * glow); g.lineWidth = 1.5; g.stroke();
    }

    /* spine and steps */
    const fault = S.fault, clean = o.clean, mid = S.kind === 'tools' ? -0.3 : 0, crown = lerp(0.9, sh.text - 0.2, kk);
    const sx = lerp(p.x, S.x + mid * 0.5 * fw, kk), sy = lerp(p.y, S.y - s * 0.035, kk), sH = lerp(p.h, s, kk), col = mix(C.blue, C.gold, gilt), size = Math.max(1.3, sH * lerp(0.011, 0.0075, kk));
    g.strokeStyle = rgba(mix(col, C.ink, 0.4), 0.75 * fade * glow); g.lineWidth = 1; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx, sy - crown * sH); g.stroke();
    const beat = time * 2.3;
    let lit = (beat | 0) % STEPS;
    if (!clean && fault === 'stuck') lit = [0, 1, 2, 3, 3, 2, 3, 3, 2, 3][(beat | 0) % 10];
    if (!clean && fault === 'runaway') lit = ((beat * (1 + 1.6 * (p.lap || 0))) | 0) % 4;
    const halts = !clean && (fault === 'stuck' || fault === 'runaway');
    for (let i = 0; i < STEPS; i++) {
      const y = sy - stepAt(i) * crown * sH, dead = halts && i > 3, bad = !clean && i === 3 && (o.known || (halts && land < 1 && o.hint));
      const on = i === lit && !dead, c = bad ? C.red : col;
      g.fillStyle = rgba(bad ? C.red : mix(col, C.ink, on ? 0.7 : 0.2), (dead ? 0.3 : 1) * fade);
      g.beginPath(); g.arc(sx, y, size * (on ? 1.5 : 1), 0, TAU); g.fill();
      if ((on || bad) && !far) light(g, c, sx, y, sH * 0.07, sH * 0.07, (bad ? 0.95 : 0.7 * glow) * fade);
      if (bad && !far && MARK[fault]) { g.strokeStyle = rgba(C.red, fade); g.lineWidth = 1.2; MARK[fault](g, sx, y, sH * 0.01); MARK[fault](g, sx, y, sH * 0.01); }
    }
    if (!far) { /* tools: short reaches off the spine, each ending in a port */
      const reach = (i, dir, len, c, a, ghost) => {
        const y0 = sy - (stepAt(i) + 0.02) * crown * sH, grow = ghost ? lerp(0.25 + 0.75 * (0.5 + 0.5 * Math.sin(time * 1.5)), 1, land) : 1;
        const out = lerp(len * sH, Math.min(len * sH, fw * (dir > 0 ? 0.5 - mid * 0.5 : 0.5 + mid * 0.5) * 0.74), kk) * grow, ex = sx + dir * out, ey = y0 - sH * 0.05;
        g.strokeStyle = rgba(c, a * fade); g.lineWidth = ghost ? 1.3 : 1; g.beginPath(); g.moveTo(sx, y0); g.quadraticCurveTo(sx + dir * out * 0.55, y0, ex, ey); g.stroke(); if (ghost) g.stroke();
        const rr = Math.max(2.2, sH * 0.012) * (ghost ? 2 : 1);
        if (ghost) { g.setLineDash([2.5, 3]); g.strokeStyle = rgba(C.red, fade * lerp(0.35 + 0.65 * Math.abs(Math.sin(time * 2.1)), 1, land)); g.beginPath(); g.arc(ex + dir * rr, ey, rr, 0, TAU); g.stroke(); g.stroke(); g.setLineDash([]); }
        else { g.beginPath(); g.arc(ex + dir * rr, ey, rr, 0, TAU); g.stroke(); }
      };
      reach(1, -1, 0.2, col, 0.7 * glow); reach(2, 1, 0.24, col, 0.7 * glow); reach(4, -1, 0.17, col, (halts ? 0.3 : 0.7) * glow);
      if (!clean && fault === 'phantom') reach(3, 1, 0.34, C.red, 1, true);
    }
    light(g, mix(col, C.ink, 0.4), sx, sy - lerp(0.93, crown, kk) * sH, sH * 0.1, sH * 0.1, 0.55 * fade * (1 - kk)); /* the crown: where the threads meet */
    g.globalCompositeOperation = 'source-over';
  };

  /* The failure, etched in light on the clear glass above the trace. cut wipes it in from the left. */
  TT.etch = (g, S, lines, all, cut, a, c) => {
    if (cut <= 0 || a <= 0) return;
    const sh = SHAPES[S.kind], s = S.s, fw = sh.w * s, left = S.x - fw / 2 + fw * (S.kind === 'setup' ? 0.07 : 0.12), room = fw * (S.kind === 'setup' ? 0.86 : 0.78);
    const font = (z) => `500 ${z}px "Instrument Sans", "Segoe UI", sans-serif`; let size = Math.max(11, Math.min(s * 0.07, 25));
    g.font = font(size); const widest = Math.max(...all.map((w) => g.measureText(w).width)); if (widest > room) size *= room / widest; g.font = font(size);
    const y0 = S.y - sh.text * s + size, lh = size * 1.22;
    g.save(); g.textBaseline = 'alphabetic'; g.beginPath(); g.rect(left - 4, y0 - size * 2 - 16, (room + 12) * cut, lh * 5 + 30); g.clip();
    g.globalAlpha = a; g.fillStyle = rgba(c, 0.9); g.fillRect(left, y0 - size - 9, 18, 1);
    g.shadowColor = rgba(c, 0.9); g.shadowBlur = 10; g.fillStyle = rgba(mix(c, C.ink, 0.45), 1);
    lines.forEach((w, i) => g.fillText(w, left, y0 + i * lh));
    g.restore();
    if (cut < 1) { g.globalCompositeOperation = 'lighter'; light(g, c, left + room * cut, y0 + lh * 0.2, size * 0.5, size * 2.2, 0.8); g.globalCompositeOperation = 'source-over'; }
  };
  /* A setup block is low and wide, so its words sit on one line beside the trace. */
  const linesFor = (f) => (f.family === 'setup' ? [f.name] : f.lines);
  TT.linesFor = linesFor;

  /* A finished monolith as a picture: glass, trace and words. 'green' is signed, in gold. */
  TT.stonePicture = (failure, size, dpr, tone, seed = 6) => {
    const kind = failure.family, sh = SHAPES[kind], s = size, pad = Math.ceil(s * 0.06), w = Math.ceil(sh.w * s + pad * 2), h = Math.ceil(sh.h * s + pad * 2);
    const c = TT.canvas(w * dpr, h * dpr), g = c.getContext('2d'), gold = tone === 'green'; g.scale(dpr, dpr);
    const S = { x: w / 2, y: h - pad, s, kind, fault: failure.id, threads: TT.threads(kind, Math.max(18, Math.min(48, Math.round(sh.w * s / 3.4))), 23 + seed) };
    mono(g, kind, S.x, S.y, s, { side: -1, edge: gold ? C.gold : C.blue, hy: S.y - s * 0.52 });
    g.save(); g.beginPath(); sh.draw(g, S.x, S.y, s); g.clip('evenodd');
    TT.figure(g, S, { x: S.x, y: S.y, h: s, lap: 0 }, { time: 2 + seed, k: 1, kk: 1, land: 1, whole: 0, gilt: gold ? 1 : 0, known: true });
    g.restore();
    const lines = linesFor(failure); TT.etch(g, S, lines, lines, 1, 1, gold ? C.gold : C.blue);
    c.style.width = w + 'px'; c.style.height = h + 'px'; c.setAttribute('aria-hidden', 'true');
    return c;
  };

  TT.fontsReady = Promise.race([
    Promise.all([document.fonts.load('500 20px "Instrument Sans"'), document.fonts.load('400 20px "Instrument Sans"')]).catch(() => {}),
    new Promise((done) => setTimeout(done, 1800))
  ]);
}
