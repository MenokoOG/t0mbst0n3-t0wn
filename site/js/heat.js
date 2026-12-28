/* HADES and Ag3nt24: heat held in glass and metal.
   Twenty-four threads, one for each role, run to a pane of dark glass and are held there.
   A person signs, and they pass. Every frame is worked out from the time alone.
   A canvas marked data-heat="walk" plays it once; "gate" holds it unsigned; "room" is the quiet behind the desk. */
{
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const EMBER = [255, 154, 85], RED = [165, 42, 26], GOLD = [242, 185, 92], INK = [244, 236, 230], SILVER = [223, 227, 232], DENY = [255, 106, 82];
  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const TAU = Math.PI * 2, END = 9.4, CREW = 24;

  /* Motion follows the device setting until the visitor presses the button. The town keeps the same choice. */
  const motion = window.TT?.motion || (() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)'), heard = []; let saved = null;
    try { saved = localStorage.getItem('tt-motion'); } catch (e) { /* storage may be off */ }
    const m = { on: saved ? saved === 'on' : !query.matches, set(on, keep) { m.on = on; if (keep) { saved = on ? 'on' : 'off'; try { localStorage.setItem('tt-motion', saved); } catch (e) { /* fine */ } } heard.forEach((f) => f(on)); }, listen(f) { heard.push(f); } };
    query.addEventListener?.('change', () => { if (!saved) m.set(!query.matches); });
    return m;
  })();
  window.Heat = { motion };

  const glow = {};
  const stampOf = (c) => { const k = c.join(); if (glow[k]) return glow[k]; const n = document.createElement('canvas'); n.width = n.height = 128; const g = n.getContext('2d'), f = g.createRadialGradient(64, 64, 0, 64, 64, 64); f.addColorStop(0, rgba(c, 1)); f.addColorStop(0.16, rgba(c, 0.5)); f.addColorStop(0.45, rgba(c, 0.13)); f.addColorStop(1, rgba(c, 0)); g.fillStyle = f; g.fillRect(0, 0, 128, 128); return (glow[k] = n); };
  const stamp = (g, c, x, y, rx, ry, a) => { if (a <= 0.004) return; g.globalAlpha = Math.min(1, a); g.drawImage(stampOf(c), x - rx, y - ry, rx * 2, ry * 2); g.globalAlpha = 1; };
  const bez = (p0, p1, p2, p3, n) => { const out = new Float32Array((n + 1) * 2); for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u; out[i * 2] = a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0]; out[i * 2 + 1] = a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]; } return out; };
  const at = (pts, u) => { const n = pts.length / 2 - 1, k = clamp(u) * n, i = Math.min(n - 1, k | 0), w = k - i; return [lerp(pts[i * 2], pts[i * 2 + 2], w), lerp(pts[i * 2 + 1], pts[i * 2 + 3], w)]; };
  const run = (g, pts, to) => { const n = pts.length / 2 - 1, k = clamp(to) * n, i = k | 0; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let j = 1; j <= i; j++) g.lineTo(pts[j * 2], pts[j * 2 + 1]); if (i < n) { const [x, y] = at(pts, to); g.lineTo(x, y); } };
  const girth = (u) => lerp(0.045, 0.125, smooth(0, 0.74, u)) * (1 - 0.7 * smooth(0.76, 0.9, u));

  /* Where the pane and the person stand. Phone and desktop are composed apart. */
  const PLACE = {
    walk(W, H, wide, cv) { const words = cv.closest('section')?.querySelector('.words'), box = cv.getBoundingClientRect(), edge = words ? words.getBoundingClientRect().top - box.top : H * 0.6; const base = wide ? H * 0.87 : edge - 30, top = wide ? Math.max(120, base - Math.min(H * 0.66, 620)) : 92; return { base, top, px: wide ? W * 0.655 : W * 0.5, hx: wide ? W * 0.83 : W * 0.8, quiet: wide ? 'left' : 'low' }; },
    gate(W, H, wide) { const base = wide ? H * 0.86 : H * 0.47, top = wide ? Math.max(110, base - Math.min(H * 0.64, 600)) : 96; return { base, top, px: wide ? W * 0.27 : W * 0.5, hx: wide ? W * 0.41 : W * 0.8, quiet: wide ? 'right' : 'low' }; }
  };

  const scene = (cv, mode) => {
    const ctx = cv.getContext('2d'), back = document.createElement('canvas');
    let L = null, dpr = 1, t = motion.on ? 0 : END, playing = false, seen = false, started = false, crew = [], body = [], keep = 1, cost = 16;

    const layout = () => {
      const W = cv.clientWidth, H = cv.clientHeight, wide = W >= 860; if (!W || !H) return false;
      dpr = Math.min(window.devicePixelRatio || 1, wide ? 1.5 : 2);
      const P = PLACE[mode](W, H, wide, cv), { base, top, px, hx } = P, ph = base - top, pw = ph * (wide ? 0.2 : 0.21), hh = ph * 0.64, gap = wide ? 3.1 : 2.3, band = gap * (CREW - 1);
      const cy = base - hh * 0.5, sy = cy - band / 2 - (wide ? 16 : 11);
      L = { W, H, wide, base, top, ph, pw, px, hx, hh, cy, sy, gap, band, left: px - pw / 2, right: px + pw / 2, hy: base - ph * 0.15, quiet: P.quiet };
      for (const c of [cv, back]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
      const r = rng(41); crew = [];
      for (let i = 0; i < CREW; i++) {
        const k = i / (CREW - 1), y1 = cy + (i - (CREW - 1) / 2) * gap, y0 = wide ? lerp(H * 0.1, H * 0.985, k) + (r() - 0.5) * 16 : lerp(top - 34, base + 16, k) + (r() - 0.5) * 8;
        const x0 = -30, span = L.left - x0, out = wide ? gap * 3.4 : gap * 3.2, y2 = cy + (i - (CREW - 1) / 2) * out + (wide ? 0 : -hh * 0.1);
        crew.push({ i, y1, a: bez([x0, y0], [x0 + span * (0.5 + r() * 0.12), y0], [L.left - span * (0.36 + r() * 0.1), y1], [L.left, y1], 44),
          c: bez([L.right, y1], [L.right + (W - L.right) * 0.3, y1], [W - (W - L.right) * 0.4, y2], [W + 30, y2], 26),
          d: r() * 1.1, e: r() * 0.9, w: r(), sp: 0.07 + r() * 0.06, off: r(), deny: i === 6 || i === 19 });
      }
      body = []; for (let i = 0; i < (wide ? 40 : 30); i++) body.push({ ph: r() * TAU, rad: 0.35 + 0.65 * Math.sqrt(r()), tw: (0.18 + r() * 0.5) * (r() < 0.3 ? -1 : 1), lo: r() * 0.07, hi: 0.86 + r() * 0.14, gold: i % 3 === 0 });
      backdrop(); return true;
    };

    /* A dark room, one warm horizon, and the pane. */
    const backdrop = () => {
      const { W, H, wide, base, top, ph, pw, px, left, right, hy, quiet } = L, g = back.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      let f = g.createLinearGradient(0, 0, 0, hy); f.addColorStop(0, '#0b0808'); f.addColorStop(0.6, '#0d0909'); f.addColorStop(1, '#170d0c'); g.fillStyle = f; g.fillRect(0, 0, W, hy);
      f = g.createLinearGradient(0, hy, 0, H); f.addColorStop(0, '#180e0c'); f.addColorStop(0.2, '#100a0a'); f.addColorStop(1, '#0b0808'); g.fillStyle = f; g.fillRect(0, hy, W, H - hy);
      g.globalCompositeOperation = 'lighter';
      stamp(g, RED, px, hy, W * 0.9, W * 0.1, 0.5); stamp(g, EMBER, px + W * 0.06, hy, W * 0.4, W * 0.02, 0.3);
      g.globalCompositeOperation = 'source-over';
      const line = g.createLinearGradient(0, 0, W, 0), k = px / W;
      line.addColorStop(0, rgba(RED, 0)); line.addColorStop(clamp(k - 0.3), rgba(RED, 0.9)); line.addColorStop(clamp(k - 0.04), rgba(EMBER, 0.85)); line.addColorStop(clamp(k + 0.1), rgba(GOLD, 0.9)); line.addColorStop(1, rgba(RED, 0.2));
      g.fillStyle = line; g.fillRect(0, hy - 0.5, W, 1);
      /* what the floor returns of the pane */
      f = g.createLinearGradient(0, base, 0, base + ph * 0.22); f.addColorStop(0, 'rgba(40,20,17,.55)'); f.addColorStop(1, 'rgba(40,20,17,0)'); g.fillStyle = f; g.fillRect(left, base + 2, pw, ph * 0.22);
      /* the pane: side, face, light on the near edge */
      const d = pw * 0.2;
      g.fillStyle = '#060404'; g.fillRect(left + d, top, pw, ph); g.strokeStyle = rgba(EMBER, 0.2); g.lineWidth = 1; g.strokeRect(left + d + 0.5, top + 0.5, pw, ph);
      f = g.createLinearGradient(left, 0, right, 0); f.addColorStop(0, '#2a1715'); f.addColorStop(0.1, '#150d0c'); f.addColorStop(0.62, '#0c0808'); f.addColorStop(1, '#130b0a'); g.fillStyle = f; g.fillRect(left, top, pw, ph);
      f = g.createLinearGradient(0, top, 0, base); f.addColorStop(0, rgba(EMBER, 0.16)); f.addColorStop(0.25, rgba(EMBER, 0.02)); f.addColorStop(1, rgba(EMBER, 0)); g.fillStyle = f; g.fillRect(left, top, pw, ph);
      f = g.createLinearGradient(0, hy - ph * 0.03, 0, hy + ph * 0.12); f.addColorStop(0, rgba(EMBER, 0)); f.addColorStop(0.18, rgba(EMBER, 0.16)); f.addColorStop(0.24, rgba(GOLD, 0.14)); f.addColorStop(0.4, rgba(RED, 0.08)); f.addColorStop(1, rgba(RED, 0)); g.fillStyle = f; g.fillRect(left, hy - ph * 0.03, pw, ph * 0.15);
      f = g.createLinearGradient(left, 0, right, 0); f.addColorStop(0, rgba(EMBER, 0.9)); f.addColorStop(0.4, rgba(EMBER, 0.26)); f.addColorStop(1, rgba(EMBER, 0.16)); g.strokeStyle = f; g.strokeRect(left + 0.5, top + 0.5, pw - 1, ph - 1);
      /* quiet where the words sit */
      if (quiet === 'left') { f = g.createLinearGradient(0, 0, W * 0.56, 0); f.addColorStop(0, 'rgba(11,8,8,.8)'); f.addColorStop(0.7, 'rgba(11,8,8,.35)'); f.addColorStop(1, 'rgba(11,8,8,0)'); g.fillStyle = f; g.fillRect(0, 0, W * 0.56, H); }
      else if (quiet === 'right') { f = g.createLinearGradient(W * 0.46, 0, W * 0.62, 0); f.addColorStop(0, 'rgba(11,8,8,0)'); f.addColorStop(1, 'rgba(11,8,8,.86)'); g.fillStyle = f; g.fillRect(W * 0.46, 0, W * 0.54, H); }
      else { f = g.createLinearGradient(0, base + 4, 0, base + 60); f.addColorStop(0, 'rgba(11,8,8,0)'); f.addColorStop(1, 'rgba(11,8,8,.92)'); g.fillStyle = f; g.fillRect(0, base + 4, W, H - base); }
    };

    /* The person: a standing column of light, and no more of a figure than that. */
    const person = (g, time, lit) => {
      const { hx, base, hh } = L, M = 24, spin = time * 0.4;
      stamp(g, GOLD, hx, base + 1, hh * 0.45, hh * 0.045, 0.5 * lit); stamp(g, GOLD, hx, base - hh * 0.55, hh * 0.36, hh * 0.62, 0.17 * lit);
      for (let n = 0; n < body.length; n += keep) {
        const th = body[n]; let depth = 0, y0 = 0, y1 = 0; g.beginPath();
        for (let j = 0; j <= M; j++) { const v = lerp(th.lo, th.hi, j / M), a = th.ph + th.tw * TAU * v + spin, r = th.rad * girth(v) * hh * (1 + 0.22 * Math.sin(v * 5 + th.ph + time * 0.6)), x = hx + r * Math.cos(a), y = base - v * hh; if (!j) y0 = y; y1 = y; depth += 0.5 + 0.5 * Math.sin(a); g.lineTo(x, y); }
        const c = th.gold ? GOLD : mix(INK, GOLD, 0.25), al = 0.6 * (0.3 + 0.7 * depth / (M + 1)) * lit, tp = g.createLinearGradient(0, y0, 0, y1 - 0.01);
        tp.addColorStop(0, rgba(c, 0)); tp.addColorStop(0.1, rgba(c, al)); tp.addColorStop(0.78, rgba(c, al)); tp.addColorStop(1, rgba(c, 0)); g.strokeStyle = tp; g.lineWidth = th.gold ? 1.15 : 0.9; g.stroke();
      }
      stamp(g, mix(GOLD, INK, 0.5), hx, base - hh * 0.93, hh * 0.1, hh * 0.1, 0.5 * lit);
    };

    const draw = (now) => {
      const time = motion.on ? now : 3, g = ctx, { W, H, left, right, px, pw, cy, sy, base, top, ph, hx, hh, band, wide } = L;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalCompositeOperation = 'source-over'; g.drawImage(back, 0, 0, W, H);
      const hold = smooth(1.8, 4.4, t), reach = smooth(4.6, 5.5, t), sign = smooth(5.4, 6.3, t), after = smooth(6.2, 8.8, t), breath = 0.5 + 0.5 * Math.sin(time * 0.7);
      g.globalCompositeOperation = 'lighter';

      /* heat in the frame: two thin molten lines, and a slow glow */
      const heat = 0.35 + 0.65 * hold, warm = mix(RED, GOLD, sign * 0.55);
      for (const x of [left + pw * 0.07, right - pw * 0.07]) { const f = g.createLinearGradient(0, top, 0, base); f.addColorStop(0, rgba(warm, 0)); f.addColorStop(0.3, rgba(warm, 0.95 * heat)); f.addColorStop(0.75, rgba(mix(warm, EMBER, 0.4), heat)); f.addColorStop(1, rgba(warm, 0.2 * heat)); g.fillStyle = f; g.fillRect(x - 0.5, top + 6, 1, ph - 12); stamp(g, warm, x, cy, pw * 0.16, ph * 0.5, (0.3 + 0.1 * breath) * heat); }
      stamp(g, RED, px, base + 2, pw * 1.5, ph * 0.04, 0.7 * heat); stamp(g, GOLD, px, base + 2, pw * 1.3, ph * 0.03, 0.5 * sign);

      person(g, time, lerp(0.42, 1, smooth(4.0, 5.4, t)));

      /* the crew */
      for (const th of crew) {
        const come = smooth(th.d, th.d + 2.5, t), inside = th.deny ? 0 : smooth(th.d + 2.4, th.d + 3.1, t), pass = th.deny ? 0 : smooth(6.1 + th.e, 7.7 + th.e, t);
        const hot = mix(mix(RED, EMBER, 0.35 + 0.65 * th.w), GOLD, pass * 0.4), dim = th.deny ? lerp(1, 0.45, after) : 1;
        let f = g.createLinearGradient(wide ? W * 0.3 : -30, 0, left, 0); if (wide && L.quiet === 'left') { f.addColorStop(0, rgba(hot, 0.03)); f.addColorStop(0.4, rgba(hot, 0.09 * dim)); f.addColorStop(0.75, rgba(hot, 0.5 * dim)); } else { f.addColorStop(0, rgba(hot, 0.16)); f.addColorStop(0.55, rgba(hot, 0.42 * dim)); } f.addColorStop(1, rgba(hot, 0.95 * dim));
        run(g, th.a, come); g.strokeStyle = f; g.lineWidth = 1; g.stroke();
        if (come < 1 && come > 0) { const [x, y] = at(th.a, come); stamp(g, EMBER, x, y, 9, 9, 0.9 * smooth(0, 0.2, come)); }
        if (inside > 0) { /* held in the glass */
          const c = mix(EMBER, GOLD, pass); g.strokeStyle = rgba(c, 0.5 + 0.4 * pass); g.lineWidth = 1; g.beginPath(); g.moveTo(left, th.y1); g.lineTo(lerp(left, right, lerp(inside * 0.5, 1, pass)), th.y1); g.stroke();
          if (pass < 1) stamp(g, EMBER, lerp(left, right, lerp(inside * 0.5, 1, pass)), th.y1, 7, 5, 0.75 * inside);
        }
        if (pass > 0) { f = g.createLinearGradient(right, 0, W, 0); f.addColorStop(0, rgba(mix(GOLD, SILVER, 0.5), 0.95)); f.addColorStop(0.2, rgba(SILVER, 0.75)); f.addColorStop(1, rgba(SILVER, 0.22)); run(g, th.c, pass); g.strokeStyle = f; g.lineWidth = 1; g.stroke(); if (pass < 1) { const [x, y] = at(th.c, pass); stamp(g, SILVER, x, y, 9, 9, 0.8); } }
        if (th.deny && after > 0) { g.fillStyle = rgba(DENY, after); g.fillRect(left - 5, th.y1 - 4, 2, 8); stamp(g, DENY, left - 4, th.y1, 9, 9, 0.6 * after); }
        if (keep > 1 && th.i % keep) continue;
        /* work moving along it */
        const u = (time * th.sp + th.off) % 1, far = smooth(0.75, 1, pass), near = come >= 1 ? 1 - far : 0;
        const dash = (pts, k, c, a) => { if (a <= 0.01) return; const [x0, y0] = at(pts, k), [x1, y1] = at(pts, k + 0.035); g.strokeStyle = rgba(c, a); g.lineWidth = 1.6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
        const lead = wide && L.quiet === 'left' ? 0.6 : 0.1;
        if (near > 0) dash(th.a, u * 0.96, mix(hot, INK, 0.5), near * dim * smooth(lead, lead + 0.35, u) * (1 - smooth(0.82, 0.96, u)));
        if (far > 0) { const w = u * 1.7; if (w < 0.96) dash(th.a, w, mix(hot, INK, 0.5), far * smooth(lead, lead + 0.35, w)); else if (w > 1.04 && w < 1.66) dash(th.c, (w - 1.04) / 0.66, INK, far * 0.9 * (1 - smooth(0.7, 0.95, (w - 1.04) / 0.66))); }
      }
      /* what waits at the glass */
      const wait = hold * (1 - 0.7 * after);
      stamp(g, RED, left, cy, pw * 0.9, band * 1.5, 0.75 * wait * (0.85 + 0.15 * breath)); stamp(g, EMBER, left, cy, pw * 0.3, band * 0.7, 0.5 * wait);
      stamp(g, GOLD, px, cy, pw * 1.1, band * 1.6, 0.4 * sign * (1 - 0.4 * after)); stamp(g, SILVER, right, cy, pw * 0.5, band, 0.3 * after);

      /* the signature: one reach from the person, one line across the glass */
      if (reach > 0) {
        const hand = [hx - girth(0.6) * hh * 0.9, base - hh * 0.6], pts = bez(hand, [lerp(hand[0], right, 0.35), hand[1] - hh * 0.05], [lerp(hand[0], right, 0.7), sy], [right, sy], 24);
        run(g, pts, reach); g.strokeStyle = rgba(GOLD, 0.9); g.lineWidth = 1.2; g.stroke();
        if (reach < 1) { const [x, y] = at(pts, reach); stamp(g, GOLD, x, y, 10, 10, 0.9); }
        if (sign > 0) { const x = lerp(right, left, sign); g.strokeStyle = rgba(mix(GOLD, INK, 0.3), 1); g.lineWidth = 1.6; g.beginPath(); g.moveTo(right, sy); g.lineTo(x, sy); g.stroke(); stamp(g, GOLD, (x + right) / 2, sy, (right - x) * 0.7 + 4, 10, 0.55); if (sign < 1) stamp(g, mix(GOLD, INK, 0.5), x, sy, 14, 14, 1); }
      }
      g.globalCompositeOperation = 'source-over';
    };

    let last = 0, queued = false;
    const frame = (now) => {
      queued = false; if (!seen || !L) return;
      const gap = now - last, dt = Math.min(0.05, gap / 1000); last = now;
      if (gap < 120) { cost = cost * 0.92 + gap * 0.08; if (cost > 27 && keep < 3) { keep++; cost = 18; } } /* slow frames: less moving work first */
      if (playing) { t += dt; if (t >= END) { t = END; playing = false; } }
      draw(now / 1000); if (playing || motion.on) touch();
    };
    const touch = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
    new IntersectionObserver((list) => { seen = list[list.length - 1].isIntersecting; if (seen) fit(); }, { rootMargin: '60px' }).observe(cv);
    motion.listen((on) => { if (!on && mode === 'walk') { playing = false; t = END; } touch(); });

    let w0 = 0, h0 = 0, wait = 0;
    const fit = () => {
      const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
      if (w !== w0 || Math.abs(h - h0) > 1) { w0 = w; h0 = h; if (!layout()) return; }
      if (!started) { started = true; if (mode === 'gate') t = 4.5; else if (motion.on) { t = 0; playing = true; } else t = END; }
      touch();
    };
    (document.fonts?.ready || Promise.resolve()).then(() => { new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(fit, started ? 140 : 0); }).observe(cv); fit(); });
  };

  /* Behind the desk: one warm horizon low on the wall, and heat that rises and falls slowly. */
  const room = (cv) => {
    const ctx = cv.getContext('2d'); let W = 0, H = 0, seen = false, queued = false;
    const draw = (now) => {
      queued = false; if (!seen || !W) return;
      const time = motion.on ? now / 1000 : 3, y = H * 0.9, breath = 0.5 + 0.5 * Math.sin(time * 0.5);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#0b0808'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter';
      stamp(ctx, RED, W * 0.5, y, W * 0.8, H * 0.16, 0.2 + 0.08 * breath); stamp(ctx, EMBER, W * (0.5 + 0.2 * Math.sin(time * 0.11)), y, W * 0.3, H * 0.03, 0.22);
      const line = ctx.createLinearGradient(0, 0, W, 0); line.addColorStop(0, rgba(RED, 0)); line.addColorStop(0.3, rgba(RED, 0.7)); line.addColorStop(0.55, rgba(EMBER, 0.7)); line.addColorStop(0.7, rgba(GOLD, 0.6)); line.addColorStop(1, rgba(RED, 0)); ctx.fillStyle = line; ctx.fillRect(0, y, W, 1);
      ctx.globalCompositeOperation = 'source-over';
      if (motion.on) touch();
    };
    const touch = () => { if (!queued) { queued = true; setTimeout(() => requestAnimationFrame(draw), 66); } }; /* it moves slowly, so it is drawn seldom */
    const fit = () => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; W = cv.width = Math.round(w / 2); H = cv.height = Math.round(h / 2); touch(); };
    new IntersectionObserver((list) => { seen = list[list.length - 1].isIntersecting; if (seen) fit(); }).observe(cv);
    new ResizeObserver(fit).observe(cv); motion.listen(touch);
  };

  document.querySelectorAll('canvas[data-heat]').forEach((cv) => { if (cv.dataset.lit) return; cv.dataset.lit = '1'; if (cv.dataset.heat === 'room') room(cv); else scene(cv, cv.dataset.heat); });
}
