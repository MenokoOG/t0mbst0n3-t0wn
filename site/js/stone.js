/* The hall, the arrival, the stones and the client’s own stone, drawn on a 2D canvas.
   Both follow the motion button, stop when off screen, and drop glow before threads when frames run slow. */
(function () {
  'use strict';

  /* ---------- maths ---------- */
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a === undefined ? 0 : a, Math.min(b === undefined ? 1 : b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); };
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const col = (c, a) => 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + clamp(a).toFixed(3) + ')';
  const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  const SILVER = [228, 233, 240], BLUE = [157, 182, 210], GOLD = [217, 171, 85],
    PALEGOLD = [246, 220, 160], RED = [168, 67, 58], EMBER = [222, 104, 90];
  const SANS = '"Instrument Sans", "Helvetica Neue", Arial, sans-serif';
  const motion = window.TT.motion, reduced = { get matches() { return !motion.on; }, addEventListener(_, f) { motion.listen(f); }, removeEventListener() {} };

  /* ---------- camera ---------- */
  const px = (c, X, Z) => c.vx + (X - c.x) * c.f / Z;
  const py = (c, Y, Z) => c.hy + (c.y - Y) * c.f / Z;

  /* ---------- the five silhouettes, plus the plain unsigned slab ---------- */
  function shape(kind, w, h, p) {
    const a = w / 2; p = p === undefined ? 1 : p;
    if (kind === 'loop') {
      const r = Math.max(0.012, a * p), pts = [[-a, 0], [a, 0]], n = 26;
      for (let i = 0; i <= n; i++) { const t = i / n * Math.PI / 2; pts.push([a - r + Math.cos(t) * r, h - r + Math.sin(t) * r]); }
      for (let i = 0; i <= n; i++) { const t = Math.PI / 2 + i / n * Math.PI / 2; pts.push([-a + r + Math.cos(t) * r, h - r + Math.sin(t) * r]); }
      return [pts];
    }
    if (kind === 'tools') {
      const n = Math.max(0.001, w * 0.27 * p);
      return [[[-a, 0], [a, 0], [a, h * 0.62], [a - n, h * 0.62], [a - n, h * 0.74], [a, h * 0.74], [a, h], [-a, h]]];
    }
    if (kind === 'state') {
      const off = [0, 0.055, -0.05, 0.075, -0.03], hs = [0.24, 0.19, 0.17, 0.19, 0.21], out = []; let y = 0;
      for (let i = 0; i < 5; i++) {
        const o = off[i] * p, t = y + h * hs[i] - 0.022;
        out.push([[-a + o, y], [a + o, y], [a + o, t], [-a + o, t]]); y += h * hs[i];
      }
      return out;
    }
    if (kind === 'trust') {
      const l = h * 0.34, r = h * 0.5, g = 0.034, s = 0.022;
      return [[[-a, 0], [a, 0], [a, r], [-a, l]], [[-a + s, l + g], [a + s, r + g], [a + s, h], [-a + s, h]]];
    }
    return [[[-a, 0], [a, 0], [a, h], [-a, h]]];
  }
  const DIMS = {
    plain: [1.2, 2.4, 0.34], loop: [1.2, 2.4, 0.34], tools: [1.24, 2.3, 0.36],
    state: [1.24, 2.25, 0.4], trust: [0.84, 2.85, 0.3], setup: [1.86, 1.08, 0.6]
  };
  function clipY(pts, m) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], ai = a[1] <= m, bi = b[1] <= m;
      if (ai) out.push(a);
      if (ai !== bi) { const t = (m - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * t, m]); }
    }
    return out;
  }

  function tracePoly(ctx, pts) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) i ? ctx.lineTo(pts[i][0], pts[i][1]) : ctx.moveTo(pts[i][0], pts[i][1]);
    ctx.closePath();
  }

  /* One monolith. part: 'all' | 'back' | 'front'. glass: threads show through. */
  function slab(ctx, c, s, o) {
    o = o || {};
    const part = o.part || 'all', sg = o.mirror ? -1 : 1, A = o.alpha === undefined ? 1 : o.alpha;
    const d = DIMS[s.kind] || DIMS.plain, W = s.w || d[0], H = s.h || d[1], D = s.d || d[2], y0 = s.lift || 0;
    const z = s.z, z2 = s.z + D, k = c.f / z, toward = c.x - s.x >= 0 ? 1 : -1, gold = o.gold || 0;
    const tint = mix(SILVER, PALEGOLD, gold);
    if (H * k < 13) {
      ctx.fillStyle = 'rgba(17,20,25,' + (0.92 * A).toFixed(3) + ')';
      ctx.fillRect(px(c, s.x - W / 2, z), sg > 0 ? py(c, H, z) : py(c, 0, z), W * k, H * k);
      if (!o.mirror) {
        ctx.fillStyle = col(tint, 0.5 * A);
        ctx.fillRect(px(c, s.x + toward * W / 2, z) - 0.4, py(c, H, z), 0.8, H * k);
      }
      return;
    }
    const pieces = shape(s.kind, W, H, s.p);
    for (let q = 0; q < pieces.length; q++) {
      let pts = pieces[q];
      if (o.clip !== undefined && o.clip < H) { pts = clipY(pts, o.clip); if (pts.length < 3) continue; }
      const F = pts.map((p) => [px(c, s.x + p[0], z), py(c, sg * (p[1] + y0), z)]);
      const B = pts.map((p) => [px(c, s.x + p[0], z2), py(c, sg * (p[1] + y0), z2)]);
      const yT = py(c, sg * (H + y0), z), yB = py(c, sg * y0, z);
      if (part !== 'front') {
        if (o.glass) {
          tracePoly(ctx, B); ctx.fillStyle = 'rgba(14,17,22,' + (0.62 * A).toFixed(3) + ')'; ctx.fill();
          ctx.strokeStyle = col(tint, 0.14 * A); ctx.lineWidth = 0.7; ctx.stroke();
        }
        for (let i = 0; i < pts.length; i++) {
          const j = (i + 1) % pts.length, a = pts[i], b = pts[j], nx = b[1] - a[1], ny = -(b[0] - a[0]);
          const len = Math.hypot(nx, ny) || 1;
          if (nx * (c.x - s.x - a[0]) + ny * (c.y - a[1] - y0) <= 0) continue;
          const facing = nx / len * toward;
          const lit = facing > 0 ? 0.2 + 0.4 * facing : 0.12;
          const base = mix([18, 21, 27], [136, 147, 163], lit);
          ctx.beginPath(); ctx.moveTo(F[i][0], F[i][1]); ctx.lineTo(F[j][0], F[j][1]);
          ctx.lineTo(B[j][0], B[j][1]); ctx.lineTo(B[i][0], B[i][1]); ctx.closePath();
          const g = ctx.createLinearGradient(0, yT, 0, yB), al = (o.glass ? 0.5 : 0.96) * A;
          g.addColorStop(0, col(mix(base, tint, 0.1), al)); g.addColorStop(0.55, col(base, al));
          g.addColorStop(1, col(mix(base, [14, 16, 20], 0.66), al));
          ctx.fillStyle = g; ctx.fill();
        }
      }
      if (part === 'back') continue;
      tracePoly(ctx, F);
      const g = ctx.createLinearGradient(F[0][0], yT, F[0][0] + W * k * 0.35, yB), a = (o.glass ? 0.4 : 0.97) * A;
      g.addColorStop(0, 'rgba(33,39,48,' + a.toFixed(3) + ')');
      g.addColorStop(0.42, 'rgba(18,21,27,' + a.toFixed(3) + ')');
      g.addColorStop(1, 'rgba(12,14,18,' + a.toFixed(3) + ')');
      ctx.fillStyle = g; ctx.fill();
      if (o.mirror) continue;
      if (k > 48) { /* a long soft reflection travelling down the glass */
        ctx.save(); ctx.clip();
        const x0 = px(c, s.x - W / 2, z), sw = W * k;
        const sh = ctx.createLinearGradient(x0, yT, x0 + sw * 1.15, yT + H * k * 0.55);
        const tl = toward < 0;
        sh.addColorStop(0, 'rgba(210,222,238,' + ((tl ? 0.15 : 0.03) * A).toFixed(3) + ')');
        sh.addColorStop(0.34, 'rgba(210,222,238,' + (0.055 * A).toFixed(3) + ')');
        sh.addColorStop(0.345, 'rgba(210,222,238,' + (0.012 * A).toFixed(3) + ')');
        sh.addColorStop(1, 'rgba(210,222,238,' + ((tl ? 0.0 : 0.1) * A).toFixed(3) + ')');
        ctx.fillStyle = sh; ctx.fillRect(x0 - 20, Math.min(yT, yB) - 4, sw + 40, H * k + 8);
        ctx.restore();
      }
      /* light caught on one edge */
      tracePoly(ctx, F); ctx.strokeStyle = col(tint, 0.16 * A); ctx.lineWidth = 0.75; ctx.stroke();
      const eg = ctx.createLinearGradient(0, yT, 0, yB);
      eg.addColorStop(0, col(tint, 0.95 * A)); eg.addColorStop(0.5, col(tint, 0.6 * A)); eg.addColorStop(1, col(tint, 0.14 * A));
      ctx.strokeStyle = eg; ctx.lineWidth = clamp(k * 0.0075, 0.8, 1.7); ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const j = (i + 1) % pts.length, nx = pts[j][1] - pts[i][1], ny = pts[i][0] - pts[j][0], l = Math.hypot(nx, ny) || 1;
        if (nx / l * toward > 0.12 && l > 0.004) { ctx.moveTo(F[i][0], F[i][1]); ctx.lineTo(F[j][0], F[j][1]); }
      }
      ctx.stroke();
    }
    /* the ring worn into a loop stone */
    if (s.kind === 'loop' && part !== 'back' && !o.mirror && (s.p === undefined || s.p > 0.02) && (o.clip === undefined || o.clip >= H)) {
      const rp = s.p === undefined ? 1 : s.p, cx = px(c, s.x, z), cy = py(c, H - W / 2 + y0, z), r = W * 0.355 * k, lw = clamp(k * 0.034, 1, 9);
      ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(5,6,8,' + (0.72 * A * rp).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
      ctx.lineWidth = clamp(k * 0.007, 0.6, 1.4);
      const lg = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      lg.addColorStop(0, col(tint, 0.1 * A * rp)); lg.addColorStop(1, col(tint, 0.85 * A * rp));
      ctx.strokeStyle = lg; ctx.beginPath(); ctx.arc(cx, cy, r + lw / 2, 0, TAU); ctx.stroke();
      const li = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      li.addColorStop(0, col(tint, 0.6 * A * rp)); li.addColorStop(1, col(tint, 0.05 * A * rp));
      ctx.strokeStyle = li; ctx.beginPath(); ctx.arc(cx, cy, r - lw / 2, 0, TAU); ctx.stroke();
    }
  }

  /* the seam of light at a stone's foot */
  function seam(ctx, c, s, a, g, tone) {
    const d = DIMS[s.kind] || DIMS.plain, W = (s.w || d[0]), k = c.f / s.z, x0 = px(c, s.x - W / 2, s.z), y = py(c, 0, s.z), w = W * k;
    const cc = tone || mix(BLUE, GOLD, g);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.translate(x0 + w / 2, y); ctx.scale(w * 0.95, k * 0.15);
    const r = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    r.addColorStop(0, col(cc, 0.42 * a)); r.addColorStop(0.4, col(cc, 0.12 * a)); r.addColorStop(1, col(cc, 0));
    ctx.fillStyle = r; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
    ctx.fillStyle = col(mix(cc, SILVER, 0.2), 0.95 * a); ctx.fillRect(x0, y - 0.8, w, 1.6);
  }

  /* a door-high frame of light */
  function door(ctx, c, X, Z, W, H, cc, a) {
    const k = c.f / Z, x0 = px(c, X - W / 2, Z), x1 = px(c, X + W / 2, Z), yT = py(c, H, Z), yB = py(c, 0, Z), yR = py(c, -H, Z);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'miter';
    const g = ctx.createLinearGradient(0, yT, 0, yB);
    g.addColorStop(0, col(cc, 0.1 * a)); g.addColorStop(1, col(cc, 0.02 * a));
    ctx.fillStyle = g; ctx.fillRect(x0, yT, x1 - x0, yB - yT);
    [[k * 0.16, 0.16], [k * 0.05, 0.3], [0, 0.95]].forEach((l) => {
      ctx.shadowColor = col(cc, l[0] ? 0.9 * a : 0); ctx.shadowBlur = l[0] * 1.6;
      ctx.lineWidth = clamp(k * 0.014, 0.9, 2.2); ctx.strokeStyle = col(mix(cc, SILVER, l[0] ? 0 : 0.45), l[1] * a);
      ctx.beginPath(); ctx.moveTo(x0, yB); ctx.lineTo(x0, yT); ctx.lineTo(x1, yT); ctx.lineTo(x1, yB); ctx.stroke();
    });
    ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;
    const m = ctx.createLinearGradient(0, yB, 0, yR);
    m.addColorStop(0, col(cc, 0.32 * a)); m.addColorStop(0.16, col(cc, 0.09 * a)); m.addColorStop(0.36, col(cc, 0));
    ctx.strokeStyle = m; ctx.lineWidth = clamp(k * 0.02, 0.9, 3);
    ctx.beginPath(); ctx.moveTo(x0, yB); ctx.lineTo(x0, yR); ctx.moveTo(x1, yB); ctx.lineTo(x1, yR); ctx.stroke();
    ctx.translate((x0 + x1) / 2, yB); ctx.scale((x1 - x0) * 1.1, k * 0.3);
    const p = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    p.addColorStop(0, col(cc, 0.2 * a)); p.addColorStop(1, col(cc, 0));
    ctx.fillStyle = p; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
  }

  let noise = null;
  function grain(ctx, w, h) {
    if (!noise) {
      noise = document.createElement('canvas'); noise.width = noise.height = 160;
      const n = noise.getContext('2d'), im = n.createImageData(160, 160), r = rng(77);
      for (let i = 0; i < im.data.length; i += 4) { const v = r() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 9; }
      n.putImageData(im, 0, 0);
    }
    ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = ctx.createPattern(noise, 'repeat'); ctx.fillRect(0, 0, w, h); ctx.restore();
  }

  /* resample a falloff so no ring shows where its slope changes */
  const cache = new Map();
  function soften(stops) {
    const key = stops.join('|'); let out = cache.get(key); if (out) return out;
    const q = stops.map((s) => [s[0], s[1].match(/[\d.]+/g).map(Number)]); out = [];
    const at = (x) => { let i = 0; while (i < q.length - 2 && x > q[i + 1][0]) i++; const a = q[i], b = q[i + 1], t = clamp((x - a[0]) / (b[0] - a[0])); return a[1].map((v, j) => lerp(v, b[1][j], t)); };
    for (let i = 0; i <= 14; i++) {
      const x = i / 14, s = [0, 0, 0, 0]; let w = 0;
      for (let d = -4; d <= 4; d++) { const v = at(clamp(Math.abs(x + d * 0.045))), k = Math.exp(-d * d / 7); w += k; for (let j = 0; j < 4; j++) s[j] += v[j] * k; }
      const fade = 1 - smooth(0.55, 1, x);
      out.push([x, 'rgba(' + (s[0] / w | 0) + ',' + (s[1] / w | 0) + ',' + (s[2] / w | 0) + ',' + (s[3] / w * fade).toFixed(4) + ')']);
    }
    if (cache.size > 400) cache.clear(); cache.set(key, out); return out;
  }
  function blob(ctx, x, y, rx, ry, stops) {
    ctx.save(); ctx.translate(x, y); ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    soften(stops).forEach((s) => g.addColorStop(s[0], s[1])); ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
  }

  /* the hall itself: far light, one horizon line, polished floor, long rows */
  function hall(ctx, w, h, c, rows, o) {
    o = o || {}; const L = o.light === undefined ? 1 : o.light;
    ctx.fillStyle = '#0b0d10'; ctx.fillRect(0, 0, w, h);
    const lw = Math.max(w * 0.62, h * 0.7);
    blob(ctx, c.vx, c.hy, lw, h * 0.62, [[0, 'rgba(150,166,188,' + 0.34 * L + ')'], [0.22, 'rgba(96,112,136,' + 0.2 * L + ')'], [0.55, 'rgba(44,54,68,' + 0.12 * L + ')'], [1, 'rgba(11,13,16,0)']]);
    blob(ctx, c.vx, c.hy, lw * 0.78, h * 0.11, [[0, 'rgba(240,214,160,' + 0.42 * L + ')'], [0.35, 'rgba(217,171,85,' + 0.16 * L + ')'], [0.75, 'rgba(168,67,58,' + 0.08 * L + ')'], [1, 'rgba(168,67,58,0)']]);
    blob(ctx, c.vx, c.hy, lw * 0.36, h * 0.15, [[0, 'rgba(236,232,224,' + 0.34 * L + ')'], [0.4, 'rgba(180,190,206,' + 0.13 * L + ')'], [1, 'rgba(180,196,216,0)']]);
    blob(ctx, c.vx, c.hy, lw * 0.1, h * 0.085, [[0, 'rgba(255,250,240,' + 0.8 * L + ')'], [0.3, 'rgba(232,232,234,' + 0.36 * L + ')'], [1, 'rgba(180,196,216,0)']]);
    ctx.save(); ctx.beginPath(); ctx.rect(0, c.hy, w, h - c.hy); ctx.clip();
    const f = ctx.createLinearGradient(0, c.hy, 0, h);
    f.addColorStop(0, 'rgba(13,16,20,.35)'); f.addColorStop(0.18, 'rgba(12,14,18,.82)'); f.addColorStop(1, 'rgba(9,11,13,.97)');
    ctx.fillStyle = f; ctx.fillRect(0, c.hy, w, h - c.hy);
    blob(ctx, c.vx, c.hy, lw * 0.13, (h - c.hy) * 0.95, [[0, 'rgba(236,232,224,' + 0.42 * L + ')'], [0.3, 'rgba(170,184,204,' + 0.13 * L + ')'], [1, 'rgba(120,140,170,0)']]);
    blob(ctx, c.vx, c.hy, lw * 0.7, (h - c.hy) * 0.3, [[0, 'rgba(217,171,85,' + 0.14 * L + ')'], [1, 'rgba(168,67,58,0)']]);
    ctx.restore();
    const vis = rows.filter((s) => { const x = px(c, s.x, s.z), e = 2.4 * c.f / s.z; return x > -e && x < w + e; }).sort((a, b) => b.z - a.z);
    const fog = (z) => clamp(1.06 - (z - 8) / 95, 0.3, 1);
    vis.forEach((s) => { if (c.f / s.z * 2 > 9) slab(ctx, c, s, { mirror: true, alpha: 0.2 * fog(s.z) }); });
    const v = clamp(c.vx / w), hz = ctx.createLinearGradient(0, 0, w, 0);
    hz.addColorStop(0, 'rgba(168,67,58,.16)'); hz.addColorStop(v * 0.28, 'rgba(190,84,66,.62)'); hz.addColorStop(v * 0.62, 'rgba(217,171,85,.8)');
    hz.addColorStop(v, 'rgba(255,253,248,1)');
    hz.addColorStop(lerp(v, 1, 0.38), 'rgba(217,171,85,.8)'); hz.addColorStop(lerp(v, 1, 0.72), 'rgba(190,84,66,.62)'); hz.addColorStop(1, 'rgba(168,67,58,.16)');
    ctx.fillStyle = hz;
    [[16, 0.05], [6, 0.13], [1.4, 1]].forEach((q) => { ctx.globalAlpha = q[1]; ctx.fillRect(0, c.hy - q[0] / 2, w, q[0]); });
    ctx.globalAlpha = 1;
    vis.forEach((s) => slab(ctx, c, s, { alpha: fog(s.z) * (s.a || 1) }));
    ctx.fillStyle = hz; [[7, 0.08], [1.2, 0.5]].forEach((q) => { ctx.globalAlpha = q[1]; ctx.fillRect(0, c.hy - q[0] / 2, w, q[0]); }); ctx.globalAlpha = 1;
    grain(ctx, w, h);
  }

  /* ---------- the living structure of light ---------- */
  const THREADS = (function () {
    const r = rng(4021), out = [];
    for (let i = 0; i < 64; i++) {
      const c = r();
      out.push({ th: r() * TAU, r: 0.25 + 0.75 * Math.sqrt(r()), ph: r() * TAU, lag: r(), top: 0.84 + 0.16 * r(), bot: 0.05 * r(), j: r() - 0.5, a: 0.34 + 0.5 * r(), c: c < 0.6 ? 0 : c < 0.8 ? 1 : 2, sp: 0.05 + 0.05 * r() });
    }
    return out;
  })();
  const ORDER = THREADS.map((_, q) => (q * 41 + 20) % 64); /* any first n are evenly spread */
  const NODES = [0.16, 0.34, 0.52, 0.7, 0.88];
  const REACH = [{ s: 0.3, d: -1, l: 0.3, r: 0.1 }, { s: 0.44, d: 1, l: 0.26, r: -0.03 }, { s: 0.62, d: -1, l: 0.22, r: 0.06 }, { s: 0.76, d: 1, l: 0.32, r: 0.09 }];

  /* S: {pos(lag)->[x,z], k, H, width, gold, clock, n, alpha, wave} */
  function spine(S, s, lagExtra) {
    const lag = (1 - S.k) * (0.62 * Math.pow(1 - s, 1.35) + (lagExtra || 0));
    const p = S.pos(lag), sway = (1 - S.k) * 0.035 * Math.sin(s * 4.2 - S.clock * 1.5);
    return [p[0] + sway, 0.05 + (S.lift || 0) + s * S.H, p[1]];
  }
  function threadPoint(S, t, i, s) {
    const c = spine(S, s, 0.1 * t.lag), f = 1 - S.k;
    const prof = 0.085 + 0.25 * Math.pow(Math.abs(s - 0.42) / 0.58, 1.8);
    const an = t.th + 1.9 * s * f + 0.3 * Math.sin(S.clock * 0.45 + t.ph) * f;
    const fx = t.r * prof * Math.cos(an) + f * 0.022 * Math.sin(s * 7 - S.clock * 1.8 + t.ph), fz = t.r * prof * Math.sin(an);
    const u = ((i + 0.5) / THREADS.length * 2 - 1) + t.j * 0.05;
    return [c[0] + lerp(fx, u * S.width / 2, S.k), c[1], c[2] + lerp(fz, t.j * 0.12, S.k)];
  }
  function agent(ctx, c, S, o) {
    o = o || {}; const sg = o.mirror ? -1 : 1, A = (S.alpha === undefined ? 1 : S.alpha) * (o.alpha || 1);
    if (A < 0.01) return;
    const p0 = S.pos(0), k = c.f / p0[1], big = clamp(k / 80, 0.3, 1);
    const n = Math.max(8, Math.round((S.n || 56) * big * (o.mirror ? 0.4 : 1))), M = o.mirror ? 9 : S.k > 0.995 ? 5 : 17;
    const yT = py(c, sg * (S.H + 0.05 + (S.lift || 0)), p0[1]), yB = py(c, sg * (S.lift || 0), p0[1]);
    const pal = [mix(BLUE, GOLD, S.gold), mix(SILVER, PALEGOLD, S.gold), mix(GOLD, PALEGOLD, S.gold * 0.5)];
    const grads = pal.map((q) => {
      const g = ctx.createLinearGradient(0, yT, 0, yB);
      g.addColorStop(0, col(q, 0)); g.addColorStop(0.16, col(q, 0.85)); g.addColorStop(0.7, col(q, 0.75)); g.addColorStop(1, col(q, o.mirror ? 0.5 : 0.16)); return g;
    });
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const lw = (o.fat || 1) * clamp(k * 0.0052, 0.55, 1.35);
    const pts = [];
    for (let q = 0; q < n; q++) {
      const i = ORDER[q], t = THREADS[i], P = [];
      for (let j = 0; j <= M; j++) {
        const s = lerp(t.bot, t.top, j / M), v = threadPoint(S, t, i, s);
        P.push([px(c, v[0], v[2]), py(c, sg * v[1], v[2])]);
      }
      pts.push(P);
      ctx.globalAlpha = Math.min(1, A * t.a * (o.dim || 1) * lerp(0.46 * lerp(0.35, 1, big), 0.92, S.k) * (o.fat ? 0.8 : 1));
      ctx.strokeStyle = grads[t.c]; ctx.lineWidth = lw * (t.c === 1 ? 1.15 : 1);
      ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]);
      for (let j = 1; j < M; j++) ctx.quadraticCurveTo(P[j][0], P[j][1], (P[j][0] + P[j + 1][0]) / 2, (P[j][1] + P[j + 1][1]) / 2);
      ctx.lineTo(P[M][0], P[M][1]); ctx.stroke();
    }
    if (!o.mirror && !o.bare) {
      /* light moving slowly along the threads */
      const m = Math.min(n, 18), bright = mix([255, 255, 255], [255, 236, 190], S.gold);
      ctx.lineWidth = lw * 1.5;
      for (let q = 0; q < m; q++) {
        const i = ORDER[q], t = THREADS[i], f = (S.clock * t.sp * (S.pulse === undefined ? 1 : S.pulse) + t.ph) % 1, seg = 7;
        for (let j = 0; j < seg; j++) {
          const s0 = f - 0.13 + 0.13 * j / seg, s1 = f - 0.13 + 0.13 * (j + 1) / seg;
          if (s0 < t.bot || s1 > t.top) continue;
          const a = threadPoint(S, t, i, s0), b = threadPoint(S, t, i, s1);
          ctx.globalAlpha = A * 0.85 * (S.glint === undefined ? 1 : S.glint) * ((j + 1) / seg) * Math.sin(Math.PI * clamp(f)) * (o.dim || 1);
          ctx.strokeStyle = col(bright, 1); ctx.beginPath();
          ctx.moveTo(px(c, a[0], a[2]), py(c, a[1], a[2])); ctx.lineTo(px(c, b[0], b[2]), py(c, b[1], b[2])); ctx.stroke();
        }
      }
      if (k > 26) structure(ctx, c, S, A * (o.dim || 1), lw);
    }
    ctx.restore();
  }

  /* steps are nodes on the spine, tools are reaches that end in a ring */
  function structure(ctx, c, S, A, lw) {
    const cc = mix(SILVER, PALEGOLD, S.gold), k = c.f / S.pos(0)[1], vis = clamp((k - 26) / 50);
    ctx.globalAlpha = A * vis; ctx.strokeStyle = col(cc, 0.7); ctx.lineWidth = lw * 1.3; ctx.beginPath();
    for (let j = 0; j <= 14; j++) { const v = spine(S, 0.08 + 0.86 * j / 14, 0); const x = px(c, v[0], v[2]), y = py(c, v[1], v[2]); j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke();
    REACH.forEach((R, i) => {
      const v = spine(S, R.s, 0), red = S.fail === 'halluc' && i === 3, ex = red ? S.reach || 0 : 0;
      const breathe = 1 + 0.06 * (1 - S.k) * Math.sin(S.clock * 0.9 + i * 2);
      const L = lerp(R.l * lerp(1, 0.86, S.k) * breathe, 1.2, ex), rise = lerp(R.r, 0.3, ex);
      const x0 = px(c, v[0], v[2]), y0 = py(c, v[1], v[2]), x1 = px(c, v[0] + R.d * L, v[2]), y1 = py(c, v[1] + rise, v[2]);
      const rc = red ? mix(EMBER, mix(RED, EMBER, 0.6), S.k) : cc, rr = k * lerp(0.034, 0.075, ex);
      ctx.globalAlpha = A * vis * (red ? 1 : 0.85); ctx.strokeStyle = col(rc, red ? 0.95 : 0.7); ctx.lineWidth = lw * (red ? 1.6 : 1.15);
      const an = Math.atan2(y1 - y0, x1 - x0);
      ctx.beginPath(); ctx.moveTo(x0, y0);
      ctx.bezierCurveTo(lerp(x0, x1, 0.45), y0, lerp(x0, x1, 0.6), y1, x1 - Math.cos(an) * rr, y1 - Math.sin(an) * rr * 0.2); ctx.stroke();
      if (red && (ex > 0.02 || S.k > 0.5)) { /* the tool that isn't there: a ring that never closes */
        ctx.setLineDash([rr * 0.42, rr * 0.5]); ctx.beginPath(); ctx.arc(x1, y1, rr, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      } else { ctx.beginPath(); ctx.arc(x1, y1, rr, 0, TAU); ctx.stroke(); }
    });
    NODES.forEach((s, i) => {
      const v = spine(S, s, 0), x = px(c, v[0], v[2]), y = py(c, v[1], v[2]), hot = S.fail === 'stuck' && i === 2 ? 1 : 0, r = k * (0.0135 + 0.008 * hot * (S.press || 0));
      ctx.globalAlpha = A * vis; ctx.fillStyle = col(mix([255, 255, 255], PALEGOLD, S.gold), 1);
      ctx.beginPath(); ctx.arc(x, y, Math.max(1, r), 0, TAU); ctx.fill();
      ctx.globalAlpha = A * vis * 0.5; ctx.strokeStyle = col(cc, 0.8); ctx.lineWidth = lw;
      ctx.beginPath(); ctx.arc(x, y, r * 2.3, 0, TAU); ctx.stroke();
      if (hot && S.k > 0.5) for (let q = 1; q < 4; q++) { ctx.globalAlpha = A * vis * (0.55 - q * 0.13); ctx.beginPath(); ctx.arc(x, y, r * (2.3 + q * 1.5), 0, TAU); ctx.stroke(); }
    });
    if (S.fail === 'loop' && S.k > 0.3) { /* the circle it kept walking, held in the glass */
      const v = spine(S, 0.43, 0), x = px(c, v[0], v[2]), y = py(c, v[1], v[2]);
      for (let q = 0; q < 3; q++) { ctx.globalAlpha = A * (0.62 - q * 0.17) * smooth(0.3, 1, S.k); ctx.strokeStyle = col(cc, 1); ctx.lineWidth = lw * 1.1; ctx.beginPath(); ctx.ellipse(x, y + q * k * 0.03, k * (0.3 - q * 0.02), k * (0.062 - q * 0.008), 0, 0, TAU); ctx.stroke(); }
    }
  }

  /* memory is a faint trail */
  function trail(ctx, c, S, len) {
    const A = (1 - S.k) * (S.alpha === undefined ? 1 : S.alpha); if (A < 0.01) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'butt';
    const N = 56;
    [[0.02, 0, 0.6, 0], [0.34, 0.05, 0.22, 1], [0.72, -0.04, 0.26, 0], [1.08, 0.03, 0.2, 2], [1.42, -0.05, 0.15, 0]].forEach((l) => {
      let prev = null; const cc = [BLUE, SILVER, GOLD][l[3]];
      for (let j = 0; j <= N; j++) {
        const u = j / N, lag = 0.5 + u * len, p = S.pos(lag);
        const y = l[0] * (1 - u * 0.25) + 0.03 * Math.sin(u * 6 + l[1] * 40), q = [px(c, p[0] + l[1], p[1]), py(c, y, p[1])];
        if (prev) { ctx.strokeStyle = col(cc, A * l[2] * Math.pow(1 - u, 1.5) * smooth(0, 0.12, u + 0.03)); ctx.lineWidth = clamp(c.f / p[1] * 0.006, 0.6, 1.5); ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); }
        prev = q;
      }
    });
    ctx.restore();
  }

  /* Words cut into the glass. The upper wall of each stroke sits in shadow, the floor of the
     cut catches the light of the threads below, and the lower lip holds a fine bright edge. */
  const LEAD = 1.12, TRACK = 0.006, cuts = new Map();
  function cut(lines, size, cc, scale) {
    size = Math.round(size * 2) / 2; const q = cc.map((v) => Math.round(v / 4) * 4), key = lines.join('|') + size + q + scale;
    let hit = cuts.get(key); if (hit) return hit;
    const mk = (w, h) => { const e = document.createElement('canvas'); e.width = Math.ceil(w * scale); e.height = Math.ceil(h * scale); const x = e.getContext('2d'); x.scale(scale, scale); x.font = '500 ' + size + 'px ' + SANS; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; if ('letterSpacing' in x) x.letterSpacing = (size * TRACK).toFixed(2) + 'px'; return [e, x]; };
    const m = mk(8, 8)[1], tw = Math.max.apply(null, lines.map((l) => m.measureText(l).width)), pad = size * 0.5, W = tw + pad * 2, H = size * (LEAD * (lines.length - 1) + 1.3) + pad, base = pad * 0.5 + size * 0.82;
    const say = (x, dy) => lines.forEach((l, i) => x.fillText(l, W / 2, base + i * size * LEAD + dy));
    const [face, f] = mk(W, H), d = Math.max(0.7, size * 0.042);
    f.fillStyle = col(mix(q, [6, 7, 10], 0.86), 1); say(f, 0);
    f.globalCompositeOperation = 'source-atop';
    lines.forEach((l, i) => { const y = base + i * size * LEAD, g = f.createLinearGradient(0, y - size * 0.74, 0, y + size * 0.1); g.addColorStop(0, col(mix(q, [40, 46, 56], 0.3), 1)); g.addColorStop(1, col(mix(q, [255, 255, 255], 0.34), 1)); f.fillStyle = g; f.fillText(l, W / 2, y + d); });
    const [out, o] = mk(W, H);
    o.fillStyle = col(mix(q, [255, 255, 255], 0.3), 0.5); say(o, Math.max(0.6, size * 0.026)); /* lower lip */
    o.globalCompositeOperation = 'source-over'; o.fillStyle = 'rgba(2,3,5,.95)'; say(o, -Math.max(0.4, size * 0.014));
    o.setTransform(1, 0, 0, 1, 0, 0); o.drawImage(face, 0, 0);
    hit = { img: out, w: W, h: H, base: base, tw: tw }; if (cuts.size > 90) cuts.clear(); cuts.set(key, hit); return hit;
  }
  let mask = null;
  function etch(ctx, lines, cx, y, size, cc, reveal, a, glow) {
    if (a <= 0.004 || reveal <= 0.004) return;
    const scale = Math.max(1, Math.min(3, ctx.getTransform().a || 1)), t = cut(lines, size, cc, scale), x0 = cx - t.w / 2, y0 = y - t.base;
    ctx.save(); ctx.globalAlpha *= a;
    if (glow) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; blob(ctx, cx, y + size * (LEAD * (lines.length - 1) + 0.15), t.tw * 0.6, size * 1.15, [[0, col(cc, 0.075 * glow * reveal)], [1, col(cc, 0)]]); ctx.restore(); }
    let img = t.img;
    if (reveal < 0.999) { /* the cut opens from left to right */
      if (!mask) mask = document.createElement('canvas'); mask.width = img.width; mask.height = img.height; const m = mask.getContext('2d'); m.drawImage(img, 0, 0);
      const e = reveal * 1.35 - 0.35, g = m.createLinearGradient(0, 0, img.width, 0), at = (p) => clamp(1 - (p - e) / 0.35); for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, 'rgba(0,0,0,' + at(i / 10).toFixed(3) + ')');
      m.globalCompositeOperation = 'destination-in'; m.fillStyle = g; m.fillRect(0, 0, img.width, img.height); img = mask;
    }
    ctx.drawImage(img, x0, y0, t.w, t.h); ctx.restore();
  }
  function fit(ctx, lines, width, max) {
    ctx.save(); ctx.font = '500 100px ' + SANS; if ('letterSpacing' in ctx) ctx.letterSpacing = 100 * TRACK + 'px'; const w = Math.max.apply(null, lines.map((l) => ctx.measureText(l).width)); ctx.restore();
    return Math.min(max, width / w * 100);
  }

  /* ---------- scene host: sizing, pausing, quality ---------- */
  const live = new Set(); let raf = 0, last = 0;
  function tick(now) {
    raf = 0; const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); const real = last ? now - last : 16; last = now;
    live.forEach((h) => h.frame(dt, real));
    pump();
  }
  function pump() {
    if (raf || document.hidden || reduced.matches) return;
    for (const h of live) if (h.visible) { raf = requestAnimationFrame(tick); return; }
    last = 0;
  }
  document.addEventListener('visibilitychange', () => { last = 0; pump(); });

  function host(canvas, scene) {
    const ctx = canvas.getContext('2d', { alpha: false }), back = document.createElement('canvas'), bctx = back.getContext('2d', { alpha: false });
    const g1 = document.createElement('canvas'), g2 = document.createElement('canvas');
    const h = { visible: false, w: 0, h: 0, q: 1, clock: 0, stale: true, odd: 0, slow: 0, reduced: () => reduced.matches };
    const cap = () => Math.min(window.devicePixelRatio || 1, h.w < 700 ? 2 : 1.5) * (h.q < 0.6 ? 0.75 : 1);
    h.threads = () => Math.round((h.w < 700 ? 48 : 60) * Math.max(h.q, 0.6)) /* slow machines lose glow and pixels first, threads last */;
    h.size = () => {
      const w = canvas.clientWidth, hh = canvas.clientHeight; if (!w || !hh) return;
      const d = Math.max(1, cap()); h.w = w; h.h = hh; h.d = d;
      canvas.width = Math.round(w * d); canvas.height = Math.round(hh * d);
      h.bd = scene.soft ? Math.min(d, 1) : d; back.width = Math.round(w * h.bd); back.height = Math.round(hh * h.bd);
      g1.width = Math.ceil(w / 4); g1.height = Math.ceil(hh / 4); g2.width = Math.ceil(w / 14); g2.height = Math.ceil(hh / 14);
      if (scene.layout) scene.layout(h); h.stale = true; h.paint();
    };
    h.paint = () => {
      if (!h.w) return;
      if (h.stale) { bctx.setTransform(h.bd, 0, 0, h.bd, 0, 0); scene.back(bctx, h); h.stale = false; }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(back, 0, 0, canvas.width, canvas.height);
      ctx.setTransform(h.d, 0, 0, h.d, 0, 0); scene.draw(ctx, h);
    };
    /* bloom from a small buffer, laid only around the agent, so the glow stays cheap */
    h.bloom = (fn, a, c, S) => {
      if (h.q < 0.45) return;
      const p = S.pos(0), k = c.f / p[1], x = px(c, p[0], p[1]), y = py(c, 0, p[1]), X0 = Math.max(0, Math.floor((x - k * 1.25) / 4)), X1 = Math.min(g1.width, Math.ceil((x + k * 1.25) / 4)), Y0 = Math.max(0, Math.floor((y - k * 2.2) / 4)), Y1 = Math.min(g1.height, Math.ceil((y + k * 0.35) / 4)), W = X1 - X0, H = Y1 - Y0;
      if (W < 2 || H < 2) return;
      const a1 = g1.getContext('2d'), a2 = g2.getContext('2d'), sw = Math.ceil(W / 3.5), sh = Math.ceil(H / 3.5);
      a1.setTransform(1, 0, 0, 1, 0, 0); a1.clearRect(X0, Y0, W, H); a1.save(); a1.beginPath(); a1.rect(X0, Y0, W, H); a1.clip(); a1.setTransform(0.25, 0, 0, 0.25, 0, 0); fn(a1); a1.restore();
      a2.clearRect(0, 0, sw + 1, sh + 1); a2.drawImage(g1, X0, Y0, W, H, 0, 0, sw, sh);
      /* both glows meet in the small buffer, so the big canvas is blended once */
      a1.save(); a1.setTransform(1, 0, 0, 1, 0, 0); a1.globalCompositeOperation = 'copy'; a1.beginPath(); a1.rect(X0, Y0, W, H); a1.clip(); a1.globalAlpha = 0.3; a1.drawImage(g1, X0, Y0, W, H, X0, Y0, W, H);
      a1.globalCompositeOperation = 'lighter'; a1.globalAlpha = 0.75; a1.drawImage(g2, 0, 0, sw, sh, X0, Y0, W, H); a1.restore();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(g1, X0, Y0, W, H, X0 * 4, Y0 * 4, W * 4, H * 4); ctx.restore();
    };
    h.frame = (dt, real) => {
      if (!h.visible) return;
      h.clock += dt; const busy = scene.step ? scene.step(dt, h) : false;
      /* a scene at rest, or a big one, draws every second frame: filling a wide screen is most of the cost */
      const gap = busy ? canvas.width * canvas.height > 900000 ? 30 : 0 : scene.gap || 30; h.odd += real; if (h.odd < gap) return; h.odd = 0;
      if (busy && real < 200) { h.slow = h.slow * 0.94 + real * 0.06; if (h.slow > 27 && h.q > 0.4) { h.q -= 0.22; h.slow = 14; if (h.q < 0.6) { h.size(); return; } } }
      h.paint();
    };
    h.now = () => { if (reduced.matches || !h.visible) h.paint(); else pump(); };
    const ro = new ResizeObserver(() => { if (canvas.clientWidth !== h.w || canvas.clientHeight !== h.h) h.size(); }); ro.observe(canvas);
    const io = new IntersectionObserver((e) => { h.visible = e[e.length - 1].isIntersecting; if (h.visible) { if (scene.seen) scene.seen(h); pump(); } }, { threshold: 0.05 }); io.observe(canvas);
    const onR = () => { if (scene.reduce) scene.reduce(h); h.paint(); pump(); }; reduced.addEventListener('change', onR);
    if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('500 40px "Instrument Sans"')]).then(() => { h.stale = true; h.paint(); }, () => {});
    h.destroy = () => { ro.disconnect(); io.disconnect(); reduced.removeEventListener('change', onR); live.delete(h); };
    live.add(h); h.size();
    return h;
  }

  /* long rows to the vanishing point */
  const KINDS = ['loop', 'trust', 'tools', 'trust', 'loop', 'setup', 'tools', 'loop', 'trust', 'state'];
  function aisle(xs, z0, step, count, seed) {
    const r = rng(seed || 11), out = [];
    xs.forEach((x, i) => { let z = z0[i] === undefined ? z0[z0.length - 1] : z0[i]; for (let j = 0; j < count; j++) { const kind = KINDS[(i * 3 + j * 7 + (r() < 0.3 ? 1 : 0) + (seed || 0)) % KINDS.length]; out.push({ x: x, z: z, kind: kind }); z += step * (1 + j * 0.05); } });
    return out;
  }

  /* ================= the arrival ================= */
  const LEN = 11, HOLD = 0.5, SIGN = 2.6;
  /* Seconds. Each beat ends before the next one asks for attention. */
  const BEAT = { cross: 3.4, show: [2.6, 6.7], go: [6.0, 7.5], stand: [6.3, 7.7], glass: [7.85, 9.55], etch: [9.55, 10.45] };
  const glide = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const WORDS = { loop: ['Runaway', 'loop'], stuck: ['Stuck', 'agent'], halluc: ['Tool', 'hallucination'], none: ['Not known yet'] };
  const STONE = { loop: 'loop', stuck: 'loop', halluc: 'tools', none: 'plain' };

  function arrival(canvas, opt) {
    opt = opt || {};
    const st = { T: reduced.matches && opt.auto !== false && !opt.gate ? LEN : 0, playing: false, begun: false, fail: opt.fail || 'loop', signed: false, g: 0, hold: 0, ring: opt.gate ? 0 : -1 };
    let c, plot, turn, R, dir;
    const pos = (T) => {
      if (st.ring >= 0) { const a = st.ring - (st.T - T) * 1.9; return [turn[0] + R * Math.sin(a), turn[1] + R * 1.05 * Math.cos(a)]; }
      T = clamp(T, 0, LEN);
      const e = 0.5 - 0.5 * Math.cos(Math.PI * clamp((T + 0.35) / (BEAT.cross + 0.35))), z0 = 1 / lerp(1 / 30, 1 / turn[1], e);
      let x = lerp(0, turn[0], smooth(0.5, BEAT.cross, T)) + 0.3 * Math.sin(T * 1.4) * smooth(0, 1, T) * (1 - smooth(1.8, 3.2, T)), z = z0;
      if (st.fail === 'loop') {
        const amp = smooth(2.6, 3.7, T) * (1 - smooth(5.7, 6.9, T)), ph = TAU * 1.75 * glide(2.0, 7.2, T);
        x += amp * R * Math.sin(ph); z += amp * R * 1.05 * Math.cos(ph);
      } else if (st.fail === 'stuck') {
        const u = clamp((T - 3.2) / 2.9), a = 0.5 - 0.5 * Math.cos(TAU * 2 * u);
        x += dir[0] * a * R * 0.8; z += dir[1] * a * R * 0.8;
      } else { x += 0.05 * Math.sin((T - 3.0) * 1.6) * smooth(2.8, 3.6, T) * (1 - smooth(5.7, 6.5, T)); }
      const m = st.fail === 'none' ? smooth(3.4, 7.2, T) : smooth(BEAT.go[0], BEAT.go[1], T);
      return [lerp(x, plot[0], m), lerp(z, plot[1], m)];
    };
    const scene = {
      layout(h) {
        const small = h.w < 700, Z = 6, room = opt.room ? opt.room(h) : null;
        const k = room ? Math.min((room.low - room.top) / 2.52, h.w * (small ? 0.47 : 0.17)) : small ? Math.min(h.w * 0.47, h.h * 0.3) : Math.min(h.h * 0.262, h.w * 0.17);
        c = { x: 0, y: 1.32, f: k * Z, vx: h.w * (small ? 0.4 : 0.575), hy: room ? room.low - 1.36 * k : h.h * (small ? 0.475 : 0.485) };
        plot = [((small ? h.w * 0.585 : h.w * 0.775) - c.vx) / k, Z]; turn = [small ? 0.12 : 0.55, 7.6]; R = small ? 0.72 : 1.0;
        const dx = plot[0] - turn[0], dz = plot[1] - turn[1], l = Math.hypot(dx, dz); dir = [dx / l, dz / l];
        scene.rows = aisle(small ? [-2.9, 3.4, -5.8, 6.3, -8.7, 9.2, -11.6, 12.1] : [-3.1, 3.7, -6, 6.7, -8.6, 9.1, -11.4, 11.9, -14.2, 14.7], small ? [19, 17, 21] : [19, 15.5, 20, 17, 22, 18, 23], 5.2, 14, 8);
      },
      back(b, h) {
        hall(b, h.w, h.h, c, scene.rows);
        door(b, c, 0, 40, 1.7, 2.5, SILVER, 0.75);
        /* the empty plot */
        const a = 0.6, z1 = plot[1] - 0.17, z2 = plot[1] + 0.17, y1 = py(c, 0, z1), y2 = py(c, 0, z2);
        b.strokeStyle = col(BLUE, 0.55); b.lineWidth = 1; b.beginPath();
        b.moveTo(px(c, plot[0] - a, z1), y1); b.lineTo(px(c, plot[0] + a, z1), y1);
        b.lineTo(px(c, plot[0] + a, z2), y2); b.lineTo(px(c, plot[0] - a, z2), y2); b.closePath(); b.stroke();
        b.fillStyle = col(BLUE, 0.045); b.fill(); if (opt.veil) opt.veil(b, h);
      },
      draw(ctx, h) {
        const T = st.T, k = smooth(BEAT.stand[0], BEAT.stand[1], T), set = smooth(BEAT.glass[0], BEAT.glass[1], T), g = st.g, clip = set * 2.42;
        let reach = 0; if (st.fail === 'halluc') reach = Math.max(smooth(2.8, 3.8, T) * (1 - smooth(4.1, 4.7, T)) * 0.82, smooth(4.6, 5.5, T) * (1 - smooth(5.8, 6.7, T)));
        const S = { pos: (l) => pos(T - l), k: k, H: lerp(1.68, 1.62, k), width: 0.8, gold: g, clock: h.reduced() ? 3 : h.clock, n: h.threads(), alpha: st.ring >= 0 ? 1 : smooth(0, 0.7, T), fail: st.fail, reach: reach, press: 0 };
        if (st.fail === 'stuck') S.press = 0.5 - 0.5 * Math.cos(TAU * 2 * clamp((T - 3.2) / 2.9));
        const stone = { x: plot[0], z: plot[1] - 0.17, kind: STONE[st.fail], p: g, w: 1.2, h: 2.4, d: 0.34 };
        const p = S.pos(0), kk = c.f / p[1], lc = mix(BLUE, GOLD, g);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        blob(ctx, px(c, p[0], p[1]), py(c, 0, p[1]), kk * 1.15, kk * 0.24, [[0, col(lc, 0.26 * S.alpha)], [0.4, col(lc, 0.08 * S.alpha)], [1, col(lc, 0)]]);
        blob(ctx, px(c, p[0], p[1]), py(c, 0.95, p[1]), kk * 1.0, kk * 1.4, [[0, col(lc, 0.12 * S.alpha)], [1, col(lc, 0)]]);
        ctx.restore();
        if (st.fail === 'stuck') { /* the step it can't get past */
          const a = smooth(2.7, 3.4, T) * (1 - smooth(6.1, 6.8, T)), q = [turn[0] + dir[0] * R * 1.08, turn[1] + dir[1] * R * 1.08], nx = -dir[1], nz = dir[0];
          if (a > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; [[5, 0.12], [1.4, 0.9]].forEach((l) => { ctx.lineWidth = l[0]; ctx.strokeStyle = col(GOLD, a * l[1] * (0.55 + 0.45 * S.press)); ctx.beginPath(); ctx.moveTo(px(c, q[0] - nx * 0.55, q[1] - nz * 0.55), py(c, 0, q[1] - nz * 0.55)); ctx.lineTo(px(c, q[0] + nx * 0.55, q[1] + nz * 0.55), py(c, 0, q[1] + nz * 0.55)); ctx.stroke(); }); ctx.restore(); }
        }
        if (set > 0) slab(ctx, c, stone, { mirror: true, alpha: 0.34 * smooth(0, 0.3, set), clip: clip, glass: true });
        agent(ctx, c, S, { mirror: true, alpha: 0.24 });
        trail(ctx, c, S, st.fail === 'loop' ? 2.5 : 1.7);
        if (set > 0) slab(ctx, c, stone, { part: 'back', glass: true, clip: clip, gold: g });
        h.bloom((b) => agent(b, c, S, { fat: 3.2, bare: true, dim: 0.8 }), 1, c, S);
        agent(ctx, c, S);
        if (set > 0) {
          slab(ctx, c, stone, { part: 'front', glass: true, clip: clip, gold: g });
          if (set < 1) { /* the surface of the glass as it rises */
            const y = py(c, clip, stone.z), x0 = px(c, stone.x - 0.6, stone.z), w = 1.2 * c.f / stone.z, a = Math.pow(Math.sin(Math.PI * set), 0.5), y2 = py(c, clip, stone.z + 0.34);
            ctx.save(); ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = col(SILVER, 0.1 * a); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + w, y); ctx.lineTo(px(c, stone.x + 0.6, stone.z + 0.34), y2); ctx.lineTo(px(c, stone.x - 0.6, stone.z + 0.34), y2); ctx.closePath(); ctx.fill();
            blob(ctx, x0 + w / 2, y, w * 0.62, 20, [[0, col(SILVER, 0.3 * a)], [1, col(SILVER, 0)]]);
            ctx.fillStyle = col(SILVER, 0.95 * a); ctx.fillRect(x0, y - 0.7, w, 1.4); ctx.restore();
          }
          seam(ctx, c, stone, smooth(0.0, 0.25, set) * lerp(0.55, 1, g), g);
          const ks = c.f / stone.z, cx = px(c, stone.x, stone.z), W1 = ['Not known yet'], W2 = WORDS[st.fail];
          const topY = py(c, 1.98, stone.z), s1 = fit(ctx, W1, ks * 0.9, ks * 0.16);
          etch(ctx, W1, cx, topY, s1, SILVER, smooth(BEAT.etch[0], BEAT.etch[1], T), 1 - smooth(0, 0.42, g), 1);
          if (g > 0.3) {
            const loopy = STONE[st.fail] === 'loop', s2 = fit(ctx, W2, ks * (loopy ? 0.62 : 0.8), ks * 0.17);
            etch(ctx, W2, loopy ? cx : px(c, stone.x - (st.fail === 'halluc' ? 0.03 : 0), stone.z), loopy ? py(c, 1.8, stone.z) - s2 * 0.2 : py(c, 2.1, stone.z), s2, PALEGOLD, smooth(0.4, 1, g), 1, 1);
          }
        }
      },
      step(dt, h) {
        let busy = false;
        if (st.ring >= 0 && !st.playing) st.ring += dt * 1.9;
        else if (st.playing) {
          busy = true;
          if (st.T < LEN) st.T = Math.min(LEN, st.T + dt); else if (opt.sign) { st.hold += dt; if (st.hold >= HOLD) st.signed = true; }
          if (st.T >= LEN && (!opt.sign || st.g >= 1)) st.playing = false;
        }
        const goal = st.signed ? 1 : 0;
        if (st.playing && st.g !== goal) { busy = true; const v = dt / (goal ? 2.6 : 0.7); st.g = goal ? Math.min(1, st.g + v) : Math.max(0, st.g - v); }
        if (busy) tell();
        return busy;
      },
      seen() { if (!st.begun && opt.auto !== false) { if (reduced.matches) api.seek(api.end); else { st.begun = true; st.playing = true; tell(); } } },
      reduce() { if (reduced.matches && opt.auto !== false) api.seek(api.end); }
    };
    const tell = () => { if (opt.onTime) opt.onTime(st.T < LEN ? st.T : LEN + (st.g ? HOLD + st.g * SIGN : Math.min(st.hold, HOLD)), st.playing); };
    let api = null; const h = host(canvas, scene);
    api = {
      end: LEN + (opt.sign ? HOLD + SIGN : 0),
/* Any moment, from the first light to the signed stone. */
      seek(t, go) {
        st.begun = true; st.playing = !!go; st.T = clamp(t, 0, LEN); st.hold = t > LEN ? Math.min(t - LEN, HOLD) : 0;
        st.g = t >= api.end - 0.01 && opt.sign ? 1 : clamp((t - LEN - HOLD) / SIGN); st.signed = st.g > 0; tell(); if (go) h.now(); else h.paint();
      },
      choose(f) { st.fail = f; h.stale = true; },
      /* From the gate: leaves the circle at the same point the arrival is on it. */
      enter() {
        if (st.ring >= 0) { let best = 3.8, gap = 9; for (let T = 3.7; T < 5.6; T += 0.01) { const p = TAU * 1.75 * glide(2.0, 7.2, T), d = Math.abs(((p - st.ring) % TAU + TAU * 1.5) % TAU - Math.PI); if (d < gap) { gap = d; best = T; } } st.T = best; st.ring = -1; }
        st.begun = true; if (reduced.matches) st.T = LEN; else st.playing = true; tell(); h.now();
      },
      state: st, host: h, destroy: h.destroy
    };
    tell(); return api;
  }

  /* ================= the client app: the hall as one thin line ================= */
  function horizon(canvas, opt) {
    let c, now = opt.now; const at = opt.at;
    const spots = [0.2, 0.4, 0.6, 0.8];
    const scene = {
      gap: 80,
      layout(h) { c = { x: 0, y: 1.3, f: 260, vx: h.w * at, hy: h.h - 16 }; const xs = []; for (let i = -26; i <= 26; i++) xs.push(i * 15 + 7.5); scene.rows = aisle(xs, [48], 40, 2, 3); },
      back(b, h) {
        hall(b, h.w, h.h, c, scene.rows, { light: 0.62 });
        spots.forEach((u, i) => { const z = 27; door(b, c, (h.w * u - c.vx) * z / c.f, z, 1.24, 2.5, i === now ? GOLD : SILVER, i === now ? 1 : i < now ? 0.6 : 0.22); });
        const g = b.createLinearGradient(0, h.h - 14, 0, h.h); g.addColorStop(0, 'rgba(11,13,16,0)'); g.addColorStop(1, 'rgba(11,13,16,1)'); b.fillStyle = g; b.fillRect(0, h.h - 14, h.w, 14);
      },
      draw(ctx, h) {
        const u = h.reduced() ? at : (h.clock * 0.018 + at) % 1, x = u * h.w, a = 0.6 * Math.sin(Math.PI * u);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; blob(ctx, x, c.hy, 130, 1.6, [[0, col([255, 250, 238], a)], [1, 'rgba(255,250,238,0)']]); blob(ctx, x, c.hy, 90, 8, [[0, col([255, 250, 238], a * 0.16)], [1, 'rgba(255,250,238,0)']]); ctx.restore();
      }
    };
    const h = host(canvas, scene); return { at(n) { if (n === now) return; now = n; h.stale = true; h.paint(); }, destroy: h.destroy, host: h };
  }

  /* ================= one stone, close ================= */
  const TONES = { blue: [BLUE, SILVER, 0, 1], gold: [GOLD, PALEGOLD, 1, 1], silver: [[214, 220, 228], SILVER, 0, 0.8], grey: [[128, 135, 145], [182, 188, 196], 0, 0.34], red: [EMBER, SILVER, 0, 1] };
  /* view: {kind, words, tone, set, plot} plot: 'still' | 'loading' | 'error' */
  const REST = 4.7; /* each ending runs about 3 seconds, then settles */
  function stone(canvas, opt) {
    let c, v = opt.view, old = v; const m = { g: TONES[v.tone][2], p: v.words && v.signed ? 1 : 0, set: v.set, w: 1, dim: TONES[v.tone][3], T: 0, wait: 0.7, rew: 0 };
    const held = () => opt.still || reduced.matches; let last = v.end || '';
    let told = !!opt.seen; if (v.end && (held() || opt.seen)) m.T = REST; /* a later visit opens on the finished picture */
    const tell = () => { if (!told && v.end && m.T >= 3.4) { told = true; if (opt.onSeen) opt.onSeen(); } };
    const ease = (a, b, d) => { const n = a + (b - a) * d; return Math.abs(n - b) < 0.004 ? b : n; };
    const aim = () => ({ g: TONES[v.tone][2], p: v.signed ? 1 : 0, dim: TONES[v.tone][3] });
    const scene = {
      gap: 48,
      layout(h) {
        if (opt.hall) { /* room beside the stone for what leaves it */
          const k = Math.min(h.h * 0.3, h.w * 0.3); c = { x: 0, y: 1.25, f: k * 6, vx: h.w * 0.76, hy: h.h * 0.49 }; scene.x = (h.w * 0.325 - c.vx) / k;
          scene.rows = aisle([-3.6, 3.6, -6.6, 6.8, -9.8, 10, -13, 13.4], [21, 19, 23], 6, 9, 12); return;
        }
        const k = Math.min(h.h * 0.335, h.w * (opt.fill || 0.44)); c = { x: 0, y: 1.25, f: k * 6, vx: h.w * (opt.vx || 0.3), hy: h.h * 0.485 }; scene.x = (h.w * 0.5 - c.vx) / k;
      },
      back(b, h) {
        if (opt.hall) {
          hall(b, h.w, h.h, c, scene.rows, { light: 0.8 }); edges(b, h, 0.2, 0.14); return;
        }
        b.fillStyle = '#0b0d10'; b.fillRect(0, 0, h.w, h.h); const k = c.f / 6; blob(b, h.w * 0.5, c.hy - k * 0.1, Math.min(h.w * 0.5, k * 1.7), Math.min(h.h * 0.48, k * 1.6), [[0, 'rgba(86,102,126,.26)'], [0.5, 'rgba(44,54,68,.13)'], [1, 'rgba(11,13,16,0)']]); },
      draw(ctx, h) {
        const t = h.reduced() ? 3 : h.clock, X = scene.x, k = c.f / 6, s = { x: X, z: 5.83, kind: v.kind === 'plain' ? old.kind === 'plain' ? 'loop' : old.kind : v.kind, p: m.p };
        const low = s.kind === 'setup' ? m.p : 0; ['w', 'h', 'd'].forEach((q, i) => { s[q] = lerp(DIMS.plain[i], DIMS[s.kind][i], m.p); });
        const clip = m.set * 2.42, T = m.T, en = T > 0 ? last : '', gone = en === 'revived' || en === 'sold' ? smooth(0.35, 1.3, T) : 0, rest = en === 'retired' ? smooth(0.1, 2.3, T) : 0, cool = en === 'sold' ? smooth(0.7, 2.4, T) : 0;
        const G = m.g * (1 - cool) * (1 - 0.62 * rest), bright = en === 'revived' ? smooth(0, 0.9, T) * (1 - 0.35 * smooth(1.4, 3, T)) : 0, glow = m.dim * lerp(1, 0.5, rest);
        const tone = mix(mix(mix(TONES[old.tone][0], TONES[v.tone][0], m.w), TONES.silver[0], cool), [186, 168, 134], rest), ink = mix(mix(TONES[v.tone][1], SILVER, cool), TONES.grey[1], rest);
        if (opt.hall) { ctx.fillStyle = 'rgba(11,13,16,' + lerp(0.66, en === 'retired' ? 0.2 : 0.06, smooth(0.3, 2, T)).toFixed(3) + ')'; ctx.fillRect(0, 0, h.w, h.h); if (last === 'sold') door(ctx, c, 0, 25, 1.7, 2.6, mix(SILVER, PALEGOLD, 0.4), smooth(0.9, 2.9, T)); }
        if (m.set < 1) { /* the empty plot */
          const P = [[-0.6, 5.83], [0.6, 5.83], [0.6, 6.17], [-0.6, 6.17]].map((q) => [px(c, X + q[0], q[1]), py(c, 0, q[1])]), a = 1 - m.set, pc = v.plot === 'error' ? EMBER : BLUE;
          tracePoly(ctx, P); ctx.fillStyle = col(pc, 0.06 * a); ctx.fill(); ctx.strokeStyle = col(pc, 0.7 * a); ctx.lineWidth = 1.2; ctx.stroke();
          /* where the stone will stand */
          const x0 = px(c, X - 0.6, 5.83), x1 = px(c, X + 0.6, 5.83), yb = py(c, 0, 5.83), yt = py(c, 2.4, 5.83), gg = ctx.createLinearGradient(0, yt, 0, yb);
          gg.addColorStop(0, col(pc, 0.13 * a)); gg.addColorStop(1, col(pc, 0.4 * a)); ctx.strokeStyle = gg; ctx.lineWidth = 1; ctx.strokeRect(x0, yt, x1 - x0, yb - yt);
          const gf = ctx.createLinearGradient(0, yt, 0, yb); gf.addColorStop(0, col(pc, 0)); gf.addColorStop(1, col(pc, 0.055 * a)); ctx.fillStyle = gf; ctx.fillRect(x0, yt, x1 - x0, yb - yt);
          if (v.plot === 'loading') { const u = (t * 0.16) % 1, yl = lerp(yb, yt, u); ctx.fillStyle = col([255, 250, 238], 0.55 * a * Math.sin(Math.PI * u)); ctx.fillRect(x0, yl, x1 - x0, 1.2); const L = 2.9 * k; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.setLineDash([L * 0.16, L * 0.84]); ctx.lineDashOffset = -((t * 0.22) % 1) * L; ctx.strokeStyle = col([255, 250, 238], 0.95 * a); ctx.lineWidth = 1.8; tracePoly(ctx, P); ctx.stroke(); ctx.restore(); }
        }
        if (m.set <= 0.002) return;
        const S = { pos: () => [X, 6], k: 1, H: lerp(1.62, 0.52, low), width: lerp(0.8, 1.4, low), gold: G, clock: t, n: h.threads(), fail: v.signed && s.kind === 'loop' ? 'loop' : '', alpha: glow * smooth(0, 0.6, m.set) * (1 - 0.8 * gone), pulse: v.tone === 'grey' ? 0.35 : 0.9, glint: (1 - rest) * (1 - gone) };
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; blob(ctx, px(c, X, 6), py(c, 0, 6), k * 1.05, k * 0.2, [[0, col(tone, 0.24 * glow * m.set)], [1, col(tone, 0)]]);
        if (bright) { blob(ctx, px(c, X, 6), py(c, 1.2, 6), k * 1.5, k * 1.9, [[0, col(GOLD, 0.24 * bright)], [1, col(GOLD, 0)]]); blob(ctx, px(c, X, 6), py(c, 0, 6), k * 1.7, k * 0.32, [[0, col(GOLD, 0.34 * bright)], [1, col(GOLD, 0)]]); }
        ctx.restore();
        slab(ctx, c, s, { mirror: true, alpha: 0.3 * m.set, clip: clip, glass: true }); agent(ctx, c, S, { mirror: true, alpha: 0.2 });
        slab(ctx, c, s, { part: 'back', glass: true, clip: clip, gold: G });
        if (rest) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; blob(ctx, px(c, X, 6), py(c, 0.5, 6), k * 0.6, k * 0.95, [[0, col([186, 168, 134], 0.15 * rest)], [1, col([186, 168, 134], 0)]]); ctx.restore(); }
        if (gone) { /* the glass keeps the light after the threads have gone */ ctx.save(); ctx.globalCompositeOperation = 'lighter'; blob(ctx, px(c, X, 6), py(c, 0.75, 6), k * 0.58, k * 1.1, [[0, col(tone, (en === 'revived' ? 0.44 : 0.1) * gone)], [1, col(tone, 0)]]); ctx.restore(); }
        ctx.save(); if (m.set < 1) { ctx.beginPath(); ctx.rect(0, py(c, clip, 6), h.w, h.h); ctx.clip(); }
        h.bloom((b) => agent(b, c, S, { fat: 3, bare: true, dim: 0.7 }), 0.8 * m.set * (1 + bright), c, S); agent(ctx, c, S); ctx.restore();
        slab(ctx, c, s, { part: 'front', glass: true, clip: clip, gold: G }); seam(ctx, c, s, m.set * (v.tone === 'grey' ? 0.6 : lerp(0.9, 0.5, rest)), G, tone);
        const write = (q, color, a) => {
          if (!q.words || a <= 0.01) return; const ring = q.signed && q.kind === 'loop', ks = c.f / s.z, size = fit(ctx, q.words, ks * (ring ? 0.62 : q.kind === 'setup' ? 1.5 : 0.9), ks * 0.17);
          etch(ctx, q.words, px(c, X, s.z), ring ? py(c, 1.8, s.z) - size * 0.2 : py(c, q.kind === 'setup' ? 0.82 : 1.98, s.z), size, color, 1, a * smooth(0.8, 1, m.set), 0.9);
        };
        if (gone) leave(ctx, h, en, T, t, X, bright); if (en === 'retired') settle(ctx, T, X);
        if (m.w < 1) write(old, TONES[old.tone][1], 1 - smooth(0, 0.45, m.w)); write(v, ink, m.w < 1 ? smooth(0.45, 1, m.w) : 1);
        if (opt.hall) edges(ctx, h, 0.12, 0.1);
      },
      reduce() { if (reduced.matches) { Object.assign(m, aim()); m.T = v.end ? REST : 0; m.set = v.set; m.w = 1; m.rew = 0; } },
      step(dt) {
        const a = aim(), e = 1 - Math.exp(-dt * 2.6), was = JSON.stringify(m);
        m.g = ease(m.g, a.g, e); m.p = ease(m.p, a.p, e); m.dim = ease(m.dim, a.dim, e);
        const d = v.set - m.set; m.set = Math.abs(d) < dt / 1.8 ? v.set : m.set + Math.sign(d) * dt / 1.8; m.w = Math.min(1, m.w + dt / 1.6);
        if (opt.still) { m.T = v.end ? REST : 0; } else if (m.rew || !v.end) { m.T = Math.max(0, m.T - dt * 4.2); if (!m.T && m.rew) { m.rew = 0; m.wait = 0.35; } } else if (m.w >= 1) { if (m.wait > 0) m.wait = Math.max(0, m.wait - dt); else m.T = Math.min(REST, m.T + dt); }
        tell(); return JSON.stringify(m) !== was;
      },
      seen() { tell(); }
    };
    /* everything falls off to the page before it reaches the frame */
    function edges(b, h, l, r) {
      [[0, 0, h.w * l, 0], [h.w, 0, h.w * (1 - r), 0], [0, 0, 0, h.h * 0.16], [0, h.h, 0, h.h * 0.8]].forEach((q) => { const g = b.createLinearGradient(q[0], q[1], q[2], q[3]); g.addColorStop(0, 'rgba(11,13,16,1)'); g.addColorStop(0.45, 'rgba(11,13,16,.5)'); g.addColorStop(1, 'rgba(11,13,16,0)'); b.fillStyle = g; b.fillRect(0, 0, h.w, h.h); });
    }
    /* the threads lift out, wind back into an agent, and it goes on its way */
    function leave(ctx, h, en, T, t, X, bright) {
      const pos = (q) => {
        const x0 = lerp(X, X + 0.12, smooth(0.3, 1.2, q)), z0 = lerp(6, 5.45, smooth(0.3, 1.3, q));
        if (en === 'revived') return [lerp(x0, -0.2, smooth(1.0, 3.1, q)), lerp(z0, 5.3, smooth(1.2, 3.1, q))];
        const e = smooth(1.15, 3.35, q); return [lerp(x0, 0, smooth(0.95, 2.35, q)), 1 / lerp(1 / z0, 1 / 30, e)];
      };
      const p = pos(T), kk = c.f / p[1], a = smooth(0.35, 1.0, T), sold = en === 'sold', g = sold ? 1 - 0.75 * smooth(0.8, 2.4, T) : 1;
      const S = { pos: (l) => pos(T - l), k: 1 - smooth(0.55, 1.9, T), H: v.kind === 'setup' ? lerp(0.52, 1.64, smooth(0.3, 1.6, T)) : 1.64, width: 0.8, gold: g, clock: t, n: Math.round(h.threads() * 0.9), fail: v.kind === 'loop' ? 'loop' : '', alpha: a, lift: 0.46 * smooth(0.3, 1.25, T) * (1 - smooth(1.25, 2.5, T)), pulse: 1.3 };
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      if (sold) { /* the way it went, left as one thin line of light */
        ctx.lineCap = 'round'; let q0 = null; for (let i = 0; i <= 40; i++) { const u = lerp(1, Math.min(T, 3.4), i / 40), w = pos(u), q = [px(c, w[0], w[1]), py(c, 0, w[1])]; if (q0) { ctx.strokeStyle = col(SILVER, 0.5 * smooth(1, 1.8, T) * smooth(0, 0.3, i / 40)); ctx.lineWidth = clamp(c.f / w[1] * 0.008, 0.7, 1.5); ctx.beginPath(); ctx.moveTo(q0[0], q0[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); } q0 = q; }
      }
      blob(ctx, px(c, p[0], p[1]), py(c, 0, p[1]), kk * 1.0, kk * 0.22, [[0, col(mix(SILVER, GOLD, g), 0.28 * a)], [1, col(GOLD, 0)]]);
      ctx.restore();
      agent(ctx, c, S, { mirror: true, alpha: 0.24 }); trail(ctx, c, S, 1.1);
      h.bloom((b) => agent(b, c, S, { fat: 3, bare: true, dim: 0.8 }), 0.9 + 0.5 * bright, c, S); agent(ctx, c, S);
    }
    /* a few lights leave the trace and take their place down the hall */
    function settle(ctx, T, X) {
      const to = [[-1.3, 0.6, 14.5], [1.25, 0.6, 16], [-1.02, 0.6, 21], [0.95, 0.6, 26]], from = [0.7, 0.34, 0.88, 0.52];
      const at = (i, q) => { const d = i * 0.17, e = smooth(0.3 + d, 2.95 + d, q), b = to[i], z = 1 / lerp(1 / 5.8, 1 / b[2], e), sx = lerp(px(c, X, 5.8), px(c, b[0], b[2]), e); return [(sx - c.vx) * z / c.f, lerp(0.05 + from[i] * 1.62, b[1], e) + 0.3 * Math.sin(Math.PI * e), z, e]; };
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      to.forEach((b, i) => {
        const p = at(i, T), k = c.f / p[2], x = px(c, p[0], p[2]), y = py(c, p[1], p[2]), a = smooth(0.25 + i * 0.2, 0.8 + i * 0.2, T), low = lerp(1, 0.8, smooth(2.6, 4, T)), r = Math.max(2.4, k * 0.024);
        let q0 = null; for (let j = 0; j <= 14; j++) { const w = at(i, T - j * 0.045), q = [px(c, w[0], w[2]), py(c, w[1], w[2])]; if (q0) { ctx.strokeStyle = col(PALEGOLD, 0.5 * a * Math.pow(1 - j / 14, 1.6)); ctx.lineWidth = Math.max(0.8, r * 0.7 * (1 - j / 16)); ctx.beginPath(); ctx.moveTo(q0[0], q0[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); } q0 = q; }
        const R = Math.max(15, k * 0.3); blob(ctx, x, y, R, R, [[0, col(GOLD, 0.46 * a * low)], [0.4, col(GOLD, 0.13 * a * low)], [1, col(GOLD, 0)]]);
        ctx.fillStyle = col(PALEGOLD, a * low); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
        const f = py(c, 0, p[2]), s = p[3] * a * low; blob(ctx, x, f, k * 0.5 + 8, k * 0.08 + 1.5, [[0, col(GOLD, 0.42 * s)], [1, col(GOLD, 0)]]); blob(ctx, x, f + (f - y), 3, Math.max(8, k * 0.4), [[0, col(GOLD, 0.3 * s)], [1, col(GOLD, 0)]]);
      });
      ctx.restore();
    }
    const h = host(canvas, scene);
    return { hall(on) { if (!!opt.hall === on) return; opt.hall = on; h.size(); }, replay() { if (!v.end || held()) return; m.rew = 1; h.now(); }, show(n) { if (JSON.stringify(n) === JSON.stringify(v)) return; const words = JSON.stringify(n.words) !== JSON.stringify(v.words); old = v; v = n; m.w = words ? 0 : 1; if (n.end) { if (old.end && old.end !== n.end) m.T = 0; last = n.end; m.wait = 0.35; } if (reduced.matches) { Object.assign(m, aim()); m.set = v.set; m.w = 1; m.T = v.end ? REST : 0; } h.now(); }, destroy: h.destroy, host: h };
  }

  /* ================= one stone as a picture ================= */
  const WORDS_AT = { loop: [0.6, 1.8, 0.17], tools: [0.96, 2.08, 0.18], state: [0.98, 1.98, 0.15], trust: [0.66, 2.42, 0.145], setup: [1.5, 0.82, 0.2] };
  const TALLEST = 2.4;
  /* size is how tall a round-topped stone would be. gold means signed. */
  function picture(failure, size, dpr, tone, seed) {
    const kind = failure.family, d = DIMS[kind], k = size / TALLEST, pad = Math.ceil(k * 0.16), w = Math.ceil(d[0] * k + pad * 2), hh = Math.ceil(d[1] * k + pad * 2), gold = tone === 'green' ? 1 : 0;
    const el = document.createElement('canvas'), ctx = el.getContext('2d'); el.width = Math.round(w * dpr); el.height = Math.round(hh * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const z = 6, c = { x: 0, y: 1.25, f: k * z, vx: w / 2, hy: hh - pad - 1.25 * k }, s = { x: 0, z: z, kind: kind }, side = { x: 0.9, y: 1.25, f: c.f, vx: w / 2 + 0.9 * k, hy: c.hy };
    shape(kind, d[0], d[1], 1).forEach((q) => { tracePoly(ctx, q.map((p) => [px(c, p[0], z), py(c, p[1], z)])); ctx.fillStyle = 'rgba(12,14,18,.86)'; ctx.fill(); });
    slab(ctx, side, s, { part: 'back', glass: true, gold: gold * 0.6 });
    const H = { loop: 1.42, tools: 1.4, state: 1.2, trust: 1.45, setup: 0.5 }[kind];
    agent(ctx, c, { pos: () => [0, z + 0.05], k: 1, H: H, width: d[0] * 0.68, gold: gold, clock: 3 + (seed || 0), n: k < 50 ? 34 : 48, fail: failure.id === 'runaway' ? 'loop' : failure.id === 'stuck' ? 'stuck' : '', alpha: 0.86, pulse: 0.8 }, { bare: k < 34 });
    slab(ctx, side, s, { part: 'front', glass: true, gold: gold }); seam(ctx, c, s, 0.45 + 0.4 * gold, gold);
    const at = WORDS_AT[kind], cc = gold ? PALEGOLD : SILVER, all = failure.lines, lines = all.length > 2 && kind !== 'trust' ? [all[0] + ' ' + all[1], all[2]] : all;
    const size1 = fit(ctx, lines, at[0] * k, at[2] * k), gap = [-0.03, 0.075];
    if (kind === 'state') lines.forEach((t, i) => etch(ctx, [t], px(c, gap[i], z), py(c, [1.955, 1.5][i], z), size1, cc, 1, 1, 0.5));
    else etch(ctx, lines, px(c, 0, z), py(c, at[1], z) - (kind === 'loop' ? size1 * 0.2 : 0), size1, cc, 1, 1, 0.5);
    el.style.width = w + 'px'; el.style.height = hh + 'px'; el.setAttribute('aria-hidden', 'true'); return el;
  }
  /* The hall far behind the street. */
  function distance(b, w, h, hy, k) {
    const c = { x: 0, y: 1.3, f: k * 7, vx: w / 2, hy: hy }, xs = []; for (let i = -9; i <= 8; i++) xs.push(i * 4.2 + 2.1);
    hall(b, w, h, c, aisle(xs, [21], 7, 8, 41), { light: 1.2 });
  }

  window.TT.client = { arrival: arrival, horizon: horizon, stone: stone, distance: distance };
  window.TT.stonePicture = picture;
})();
