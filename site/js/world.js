/* The town at night: sky, hills, trees, houses, the four places on the path,
   and the few things that move at rest (grass, fireflies, lantern light). */
{
  const TT = window.TT;
  const { lerp, clamp, hex } = TT;
  const W = (TT.world = {});

  /* A bank of painted smoke, worked out small and stretched. */
  const banks = {};
  W.bank = (g, x, y, w, h, tint, a, seed) => {
    const id = tint + seed; let c = banks[id];
    if (!c) {
      const cw = 260, ch = 90, q = (c = banks[id] = TT.canvas(cw, ch)).getContext('2d'), im = q.createImageData(cw, ch), col = hex(tint);
      for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
        const u = i / 34 + seed * 7, v = j / 20, k = TT.fbm(u + seed, v, 4), n = TT.fbm(u + k * 2.6, v * 1.3 + k * 2, 5), o = (j * cw + i) * 4, edge = Math.sin(Math.PI * j / ch);
        const l = 0.7 + n * 0.6; im.data[o] = col[0] * l; im.data[o + 1] = col[1] * l; im.data[o + 2] = col[2] * l; im.data[o + 3] = 255 * clamp((n - 0.3) * 2.4) * edge * edge;
      }
      q.putImageData(im, 0, 0);
    }
    g.globalAlpha = a; g.imageSmoothingQuality = 'high'; g.drawImage(c, x, y, w, h); g.globalAlpha = 1;
  };

  W.sky = (w, h, dpr, o) => {
    const c = TT.canvas(w * dpr, h * dpr), g = c.getContext('2d'), r = TT.rng(o.seed || 3), hy = o.horizon;
    g.scale(dpr, dpr);
    const f = g.createLinearGradient(0, 0, 0, hy);
    f.addColorStop(0, '#07090d'); f.addColorStop(0.4, '#10161f'); f.addColorStop(0.75, '#25303f'); f.addColorStop(0.93, '#4b4f57'); f.addColorStop(1, '#75634f');
    g.fillStyle = f; g.fillRect(0, 0, w, h);
    for (let i = 0, n = Math.round(w * hy / 5200); i < n; i++) { const y = Math.pow(r(), 1.5) * hy * 0.7; g.globalAlpha = (0.12 + r() * 0.5) * (1 - y / hy); g.fillStyle = r() > 0.8 ? '#f3dcae' : '#d5deea'; g.beginPath(); g.arc(r() * w, y, 0.4 + r() * 0.6, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    if (o.moon) {
      const { x, y, r: R } = o.moon;
      TT.stamp(g, '#8ea6c8', x, y, R * 9, 0.3); TT.stamp(g, '#dfe6ee', x, y, R * 3.2, 0.5);
      const m = TT.canvas(R * 2 * dpr, R * 2 * dpr), k = m.getContext('2d'), n = m.width, im = k.createImageData(n, n);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1, v = (j + 0.5) / n * 2 - 1, d = Math.hypot(u, v), q = (j * n + i) * 4, z = Math.sqrt(Math.max(0, 1 - d * d)), sea = smoothish(TT.fbm(u * 1.7 + 4, v * 1.7 + 2, 5)), l = (0.6 + 0.4 * z) * (0.78 + 0.22 * clamp(0.6 - u * 0.5 - v * 0.4 + z * 0.3)) * (1 - 0.2 * sea); im.data[q] = 236 * l; im.data[q + 1] = 234 * l; im.data[q + 2] = 228 * l; im.data[q + 3] = 255 * clamp((1 - d) * R * dpr * 0.6); }
      k.putImageData(im, 0, 0); g.drawImage(m, x - R, y - R, R * 2, R * 2);
    }
    /* smoke across the sky: blue, silver, and a breath of red and gold low down */
    W.bank(g, -w * 0.1, -hy * 0.1, w * 1.3, hy * 0.75, '#5a6c86', 0.42, 1); W.bank(g, -w * 0.3, hy * 0.2, w * 1.5, hy * 0.6, '#9aa5b3', 0.3, 2);
    W.bank(g, -w * 0.05, hy * 0.5, w * 1.2, hy * 0.5, '#7c2f28', 0.42, 5); W.bank(g, -w * 0.2, hy * 0.62, w * 1.4, hy * 0.45, '#b98a4e', 0.34, 9);
    return c;
  };
  const smoothish = (n) => { const t = clamp((n - 0.42) / 0.2); return t * t * (3 - 2 * t); };

  const ridge = (g, w, base, amp, freq, seed, bottom) => {
    g.beginPath(); g.moveTo(0, bottom);
    for (let x = 0; x <= w + 4; x += 4) g.lineTo(x, base - amp * TT.fbm(x * freq + seed, seed, 5));
    g.lineTo(w + 6, bottom); g.closePath();
  };

  /* Hills, each one paler and closer to the smoke behind it. */
  W.far = (w, h, dpr, o) => {
    const c = TT.canvas(w * dpr, h * dpr), g = c.getContext('2d'), hy = o.horizon, s = o.scale;
    g.scale(dpr, dpr);
    [['#46505e', '#5f6570', 150, 0.0030, 4, 0.7], ['#2f3843', '#4d545e', 96, 0.0050, 11, 0.85], ['#1f262e', '#3b424b', 52, 0.0085, 23, 1]].forEach(([a, b, amp, fr, sd, al], i) => {
      const f = g.createLinearGradient(0, hy - amp * s * 0.7, 0, hy + 20 * s); f.addColorStop(0, a); f.addColorStop(1, b);
      g.globalAlpha = al; g.fillStyle = f; ridge(g, w, hy + (12 + i * 6) * s, amp * s, fr / s, sd + (o.seed || 0), h); g.fill(); g.globalAlpha = 1;
      W.bank(g, -w * 0.1, hy - (90 - i * 20) * s, w * 1.2, 120 * s, ['#8492a6', '#7b8797', '#98938c'][i], 0.4, 11 + i);
    });
    return c;
  };

  /* A run of roofs. depth 0 is far off, 2 is close by. */
  W.skyline = (g, x0, x1, y, size, seed, depth, res = 1) => {
    if (x1 - x0 < 8) return;
    const r = TT.rng(seed + 100), pad = 20, H = size * 2.4, c = TT.canvas((x1 - x0) * res, H * res), q = c.getContext('2d'); q.scale(res, res); q.translate(-x0, 0);
    const wall = ['#333b46', '#20262d', '#101317'][depth], base = H - 2, lights = [];
    q.fillStyle = wall;
    for (let u = x0 - r() * size * 0.4; u < x1;) {
      const w = size * (0.42 + r() * 0.5), h = size * (0.45 + r() * 0.62), pitch = size * (0.24 + r() * 0.3), k = r();
      q.beginPath();
      if (k < 0.1) { const m = u + w / 2, t = w * 0.3; q.rect(m - t, base - h * 1.35, t * 2, h * 1.4); q.moveTo(m - t * 1.2, base - h * 1.34); q.lineTo(m, base - h * 1.35 - pitch * 2.3); q.lineTo(m + t * 1.2, base - h * 1.34); }
      else if (k < 0.62) { q.rect(u, base - h, w, h + 4); q.moveTo(u - w * 0.05, base - h + 1); q.lineTo(u + w * 0.5, base - h - pitch); q.lineTo(u + w * 1.05, base - h + 1); }
      else { q.rect(u, base - h, w, h + 4); q.moveTo(u - w * 0.04, base - h + 1); q.lineTo(u + w * 0.13, base - h - pitch * 0.72); q.lineTo(u + w * 0.87, base - h - pitch * 0.72); q.lineTo(u + w * 1.04, base - h + 1); }
      q.fill(); if (r() > 0.35) q.fillRect(u + w * (0.18 + r() * 0.5), base - h - pitch * 1.05, w * 0.09, pitch);
      const n = Math.max(1, Math.round(w / (size * 0.2))), rows = h > size * 0.75 ? 2 : 1; if (k >= 0.1) for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) if (r() < 0.27) lights.push([u + w * (i + 0.5) / n, base - h * (rows > 1 ? 0.76 - j * 0.38 : 0.6), size * 0.042, r()]);
      u += w * (0.92 + r() * (depth ? 0.45 : 0.2));
    }
    /* moonlight along the roofs, smoke rising up the walls */
    q.globalCompositeOperation = 'source-atop'; let f = q.createLinearGradient(0, 0, 0, H); f.addColorStop(0.25, 'rgba(176,190,208,.30)'); f.addColorStop(0.62, 'rgba(120,132,150,0)'); q.fillStyle = f; q.fillRect(x0, 0, x1 - x0, H);
    f = q.createLinearGradient(0, H * 0.6, 0, H); f.addColorStop(0, 'rgba(116,124,136,0)'); f.addColorStop(1, `rgba(116,124,136,${[0.7, 0.5, 0.24][depth]})`); q.fillStyle = f; q.fillRect(x0, 0, x1 - x0, H); q.globalCompositeOperation = 'source-over';
    for (const [x, yy, k, v] of lights) { TT.stamp(q, '#e09a48', x, yy, k * 5, 0.34); q.globalAlpha = 0.55 + v * 0.45; q.fillStyle = v > 0.4 ? '#f2c680' : '#d08a4a'; q.beginPath(); q.rect(x - k * 0.5, yy - k * 0.7, k, k * 1.7); q.arc(x, yy - k * 0.7, k * 0.5, Math.PI, 0); q.fill(); q.globalAlpha = 1; }
    /* far roofs lose their edge */
    const soft = [0.4, 0.75, 1][depth]; let out = c; if (soft < 1) { out = TT.canvas(c.width * soft, c.height * soft); const z = out.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(c, 0, 0, out.width, out.height); }
    g.imageSmoothingQuality = 'high'; g.globalAlpha = [0.85, 0.94, 1][depth]; g.drawImage(out, x0, y - H + 2, x1 - x0, H); g.globalAlpha = 1;
  };

  /* A lantern on a post. The flame is drawn live, on top. */
  W.post = (g, x, y, h) => {
    const k = h / 100;
    g.strokeStyle = '#090b0d'; g.lineCap = 'round'; g.lineWidth = 4.4 * k; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 96 * k); g.quadraticCurveTo(x, y - 108 * k, x + 12 * k, y - 107 * k); g.stroke();
    g.strokeStyle = '#4a525c'; g.lineWidth = 1 * k; g.beginPath(); g.moveTo(x + 1.4 * k, y); g.lineTo(x + 1.4 * k, y - 94 * k); g.stroke();
    g.fillStyle = '#090b0d'; g.beginPath(); g.moveTo(x + 5 * k, y - 98 * k); g.lineTo(x + 12 * k, y - 106 * k); g.lineTo(x + 19 * k, y - 98 * k); g.closePath(); g.fill();
    g.fillRect(x + 5.5 * k, y - 76 * k, 13 * k, 3 * k);
    g.strokeStyle = '#090b0d'; g.lineWidth = 1.5 * k; g.strokeRect(x + 6.5 * k, y - 98 * k, 11 * k, 22 * k);
  };
  W.flame = (ctx, x, y, h, a, time) => {
    if (a <= 0.01) return;
    const k = h / 100, fx = x + 12 * k, fy = y - 87 * k;
    const f = a * (0.92 + 0.08 * Math.sin(time * 7.3) * Math.sin(time * 3.1 + x));
    ctx.globalCompositeOperation = 'lighter';
    TT.stamp(ctx, '#d9853a', fx, fy, 150 * k, 0.42 * f); TT.stamp(ctx, '#edbd6a', fx, fy, 44 * k, 0.8 * f); TT.stamp(ctx, '#fff0d0', fx, fy, 11 * k, f);
    ctx.save(); ctx.translate(fx, y); ctx.scale(1, 0.16); TT.stamp(ctx, '#e29a45', 0, 0, 105 * k, 0.4 * f); ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
  };

  const PLACES = (W.places = {
    gate(g, x, y, s) {
      for (const d of [-1, 1]) {
        g.fillStyle = '#3a4048'; g.fillRect(x + d * 46 * s - 13 * s, y - 104 * s, 26 * s, 104 * s);
        g.fillStyle = '#1e2227'; g.fillRect(x + d * 46 * s + 4 * s, y - 104 * s, 9 * s, 104 * s);
        g.fillStyle = '#545b65'; g.fillRect(x + d * 46 * s - 17 * s, y - 112 * s, 34 * s, 9 * s);
        g.strokeStyle = 'rgba(190,200,212,.16)'; g.lineWidth = 1; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(x + d * 46 * s - 13 * s, y - i * 21 * s); g.lineTo(x + d * 46 * s + 13 * s, y - i * 21 * s); g.stroke(); }
      }
      g.strokeStyle = '#3a4048'; g.lineWidth = 9 * s; g.beginPath(); g.arc(x, y - 104 * s, 46 * s, Math.PI, 0); g.stroke();
      g.strokeStyle = '#b9c3cf'; g.lineWidth = 1.4 * s; g.beginPath(); g.arc(x, y - 104 * s, 50.5 * s, Math.PI, 0); g.stroke();
      g.strokeStyle = '#090b0d'; g.lineWidth = 2 * s; g.beginPath(); g.moveTo(x, y - 146 * s); g.lineTo(x, y - 128 * s); g.stroke();
      return [[x, y - 118 * s, 64 * s]];
    },
    workshop(g, x, y, s) {
      g.fillStyle = '#3a4048'; g.fillRect(x - 66 * s, y - 78 * s, 132 * s, 78 * s);
      g.fillStyle = '#1e2227'; g.fillRect(x + 34 * s, y - 78 * s, 32 * s, 78 * s);
      g.fillStyle = '#2e333a'; g.fillRect(x + 32 * s, y - 146 * s, 17 * s, 50 * s); g.fillStyle = '#545b65'; g.fillRect(x + 29 * s, y - 150 * s, 23 * s, 6 * s);
      g.fillStyle = '#545b65'; g.beginPath(); g.moveTo(x - 78 * s, y - 76 * s); g.lineTo(x - 12 * s, y - 128 * s); g.lineTo(x + 78 * s, y - 76 * s); g.closePath(); g.fill();
      g.strokeStyle = '#b9c3cf'; g.lineWidth = 1.4 * s; g.beginPath(); g.moveTo(x - 12 * s, y - 128 * s); g.lineTo(x + 78 * s, y - 76 * s); g.stroke();
      g.fillStyle = '#dba35a'; g.fillRect(x - 46 * s, y - 56 * s, 46 * s, 56 * s);
      g.fillStyle = '#8a4f28'; g.fillRect(x - 46 * s, y - 14 * s, 46 * s, 14 * s);
      g.fillStyle = '#2a1a10'; g.fillRect(x - 40 * s, y - 20 * s, 34 * s, 5 * s); g.fillRect(x - 37 * s, y - 16 * s, 4 * s, 16 * s); g.fillRect(x - 13 * s, y - 16 * s, 4 * s, 16 * s);
      g.strokeStyle = '#2a1a10'; g.lineWidth = 3 * s; g.beginPath(); g.arc(x - 23 * s, y - 36 * s, 7.5 * s, 0, 7); g.stroke();
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(x - 23 * s + Math.cos(a) * 8 * s, y - 36 * s + Math.sin(a) * 8 * s); g.lineTo(x - 23 * s + Math.cos(a) * 11.5 * s, y - 36 * s + Math.sin(a) * 11.5 * s); g.stroke(); }
      g.fillStyle = '#f0c276'; g.fillRect(x + 11 * s, y - 52 * s, 15 * s, 18 * s); g.fillRect(x + 42 * s, y - 52 * s, 13 * s, 18 * s);
      return [[x - 23 * s, y - 28 * s, 92 * s], [x + 34 * s, y - 43 * s, 42 * s]];
    },
    desk(g, x, y, s) {
      g.fillStyle = '#545b65'; g.beginPath(); g.moveTo(x - 74 * s, y - 92 * s); g.lineTo(x, y - 132 * s); g.lineTo(x + 74 * s, y - 92 * s); g.closePath(); g.fill();
      g.strokeStyle = '#b9c3cf'; g.lineWidth = 1.4 * s; g.beginPath(); g.moveTo(x, y - 132 * s); g.lineTo(x + 74 * s, y - 92 * s); g.stroke();
      g.fillStyle = '#3a4048'; for (const d of [-62, 54]) g.fillRect(x + d * s, y - 92 * s, 8 * s, 92 * s);
      g.fillStyle = 'rgba(255,190,70,.16)'; g.fillRect(x - 54 * s, y - 92 * s, 108 * s, 92 * s);
      g.fillStyle = '#4b2f1a'; g.fillRect(x - 42 * s, y - 38 * s, 84 * s, 8 * s); g.fillStyle = '#2f1c10'; g.fillRect(x - 36 * s, y - 30 * s, 8 * s, 30 * s); g.fillRect(x + 28 * s, y - 30 * s, 8 * s, 30 * s);
      g.fillStyle = '#ece7dc'; g.beginPath(); g.moveTo(x - 24 * s, y - 38 * s); g.lineTo(x - 17 * s, y - 50 * s); g.lineTo(x + 13 * s, y - 50 * s); g.lineTo(x + 7 * s, y - 38 * s); g.closePath(); g.fill();
      g.strokeStyle = '#edbd6a'; g.lineWidth = 2.6 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 5 * s, y - 43 * s); g.lineTo(x + 18 * s, y - 66 * s); g.stroke();
      g.strokeStyle = '#090b0d'; g.lineWidth = 1.6 * s; g.beginPath(); g.moveTo(x, y - 110 * s); g.lineTo(x, y - 88 * s); g.stroke();
      g.fillStyle = '#f0c276'; g.beginPath(); g.moveTo(x - 10 * s, y - 76 * s); g.lineTo(x, y - 89 * s); g.lineTo(x + 10 * s, y - 76 * s); g.closePath(); g.fill();
      return [[x, y - 74 * s, 100 * s]];
    },
    out(g, x, y, s) {
      g.fillStyle = '#4a4f57'; g.fillRect(x - 5 * s, y - 128 * s, 10 * s, 128 * s); g.fillStyle = '#545b65'; g.fillRect(x + 1 * s, y - 128 * s, 4 * s, 128 * s);
      const arm = (yy, d, col, word) => {
        g.fillStyle = col; g.beginPath(); g.moveTo(x - d * 9 * s, yy); g.lineTo(x + d * 52 * s, yy); g.lineTo(x + d * 63 * s, yy + 10 * s); g.lineTo(x + d * 52 * s, yy + 20 * s); g.lineTo(x - d * 9 * s, yy + 20 * s); g.closePath(); g.fill();
        g.fillStyle = '#14161a'; g.font = `400 ${13 * s}px Marcellus, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(word, x + d * 23 * s, yy + 10.5 * s);
      };
      arm(y - 122 * s, 1, '#d9ab55', 'Revive'); arm(y - 97 * s, -1, '#9db6d2', 'Sell'); arm(y - 72 * s, 1, '#a8433a', 'Retire');
      return [[x + 4 * s, y - 92 * s, 84 * s]];
    }
  });

  /* Give the buildings weight: a worn surface, light from the left, smoke at the foot. */
  for (const k of Object.keys(PLACES)) {
    const draw = PLACES[k];
    PLACES[k] = (g, x, y, s) => {
      const res = g.getTransform().a || 1, w = 220 * s, h = 180 * s, c = TT.canvas(w * res, h * res), q = c.getContext('2d'); q.scale(res, res); q.translate(w / 2 - x, h - 8 * s - y);
      const glow = draw(q, x, y, s); q.setTransform(res, 0, 0, res, 0, 0); q.globalCompositeOperation = 'source-atop';
      const r = TT.rng(6); for (let i = 0; i < 1500; i++) { q.fillStyle = r() > 0.5 ? 'rgba(220,226,234,.05)' : 'rgba(0,0,0,.10)'; q.fillRect(r() * w, r() * h, (2 + r() * 9) * s, (0.6 + r() * 1.6) * s); }
      let f = q.createLinearGradient(w * 0.2, 0, w * 0.8, 0); f.addColorStop(0, 'rgba(200,212,226,.16)'); f.addColorStop(0.5, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(0,0,0,.38)'); q.fillStyle = f; q.fillRect(0, 0, w, h);
      f = q.createLinearGradient(0, h * 0.55, 0, h); f.addColorStop(0, 'rgba(110,118,130,0)'); f.addColorStop(1, 'rgba(110,118,130,.45)'); q.fillStyle = f; q.fillRect(0, 0, w, h);
      g.drawImage(c, x - w / 2, y - h + 8 * s, w, h); return glow;
    };
  }

  /* Ground, the lit path and what stands beside it. */
  W.ground = (g, w, h, hy, s) => {
    const f = g.createLinearGradient(0, hy, 0, h);
    f.addColorStop(0, '#454b54'); f.addColorStop(0.16, '#2b3037'); f.addColorStop(0.5, '#181b20'); f.addColorStop(1, '#0a0c0f');
    g.fillStyle = f; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w + 8; x += 8) g.lineTo(x, hy - 9 * s * TT.fbm(x * 0.006 / s, 8, 2) + 5 * s); g.lineTo(w + 8, h); g.closePath(); g.fill();
    const r = TT.rng(19); g.save(); g.clip();
    for (let i = 0, n = Math.round(w * (h - hy) / 220); i < n; i++) { const y = hy + Math.pow(r(), 1.4) * (h - hy), k = (y - hy) / (h - hy), x = r() * w; g.fillStyle = r() > 0.5 ? 'rgba(150,160,172,.09)' : 'rgba(5,8,12,.22)'; g.fillRect(x, y, (3 + r() * 12) * (0.3 + k), 0.8 + k * 1.2); }
    g.restore();
  };
  W.path = (ctx, pts, s) => { /* pts: x, y, half width, from far to near */
    const g = new Path2D(); g.moveTo(pts[0][0] - pts[0][2], pts[0][1]);
    for (let i = 1; i < pts.length; i++) { const [ax, ay, aw] = pts[i - 1], [bx, by, bw] = pts[i], my = (ay + by) / 2; g.bezierCurveTo(ax - aw, my, bx - bw, my, bx - bw, by); }
    const z = pts[pts.length - 1]; g.lineTo(z[0] + z[2], z[1]);
    for (let i = pts.length - 2; i >= 0; i--) { const [ax, ay, aw] = pts[i + 1], [bx, by, bw] = pts[i], my = (ay + by) / 2; g.bezierCurveTo(ax + aw, my, bx + bw, my, bx + bw, by); }
    g.closePath();
    const f = ctx.createLinearGradient(0, pts[0][1], 0, z[1]); f.addColorStop(0, '#7d6f5d'); f.addColorStop(0.35, '#43454a'); f.addColorStop(1, '#1a1d21');
    ctx.fillStyle = f; ctx.fill(g); ctx.strokeStyle = 'rgba(226,180,92,.12)'; ctx.lineWidth = 1.4 * s; ctx.stroke(g);
    return g;
  };
  W.lamp = (g, x, y, k) => { /* a small path light, always lit */
    g.fillStyle = '#090b0d'; g.fillRect(x - 1.2 * k, y - 22 * k, 2.4 * k, 22 * k);
    TT.stamp(g, '#e29a45', x, y - 24 * k, 30 * k, 0.55); g.fillStyle = '#ffdca0'; g.fillRect(x - 2.6 * k, y - 28 * k, 5.2 * k, 7 * k);
    g.save(); g.translate(x, y); g.scale(1, 0.25); TT.stamp(g, '#e29a45', 0, 0, 34 * k, 0.4); g.restore();
  };
  W.farStone = (g, x, y, h, kind, tone) => {
    const w = h * [0.74, 0.78, 0.5, 1.4, 0.8][kind]; if (kind === 3) h *= 0.6;
    const fg = g.createLinearGradient(x - w * 0.3, y - h, x + w * 0.3, y); fg.addColorStop(0, '#77818d'); fg.addColorStop(0.35, tone); fg.addColorStop(1, '#15181c'); g.fillStyle = fg; g.beginPath(); g.moveTo(x - w / 2, y);
    if (kind === 0) { g.lineTo(x - w / 2, y - h + w / 2); g.arc(x, y - h + w / 2, w / 2, Math.PI, 0); }
    else if (kind === 1) { g.lineTo(x - w / 2, y - h); g.lineTo(x + w * 0.1, y - h); g.lineTo(x + w * 0.1, y - h * 0.82); g.lineTo(x + w * 0.3, y - h * 0.82); g.lineTo(x + w * 0.3, y - h); g.lineTo(x + w / 2, y - h); }
    else { g.lineTo(x - w / 2, y - h * 0.95); g.lineTo(x + w / 2, y - h); }
    g.lineTo(x + w / 2, y); g.closePath(); g.fill();
  };

  /* Grass is one batched path per shade, so hundreds of blades stay cheap. */
  W.grass = (o) => {
    const r = TT.rng(o.seed || 1), rows = [[], [], []];
    for (let i = 0; i < o.count; i++) {
      const t = r(), x = o.x0 + r() * (o.x1 - o.x0), y = o.y0 + Math.pow(t, o.bias || 1) * (o.y1 - o.y0);
      if (o.skip && o.skip(x, y)) continue;
      rows[r() * 3 | 0].push(x, y, (0.55 + r() * 0.7) * o.h * lerp(o.far || 1, 1, t), r() * 6.3, (r() - 0.5) * 0.7);
    }
    const tone = o.tone || ['#0d1013', '#23292f', '#4a535b'];
    return (ctx, time, grow = 1, wind = 1) => {
      if (grow <= 0) return;
      ctx.lineCap = 'round';
      rows.forEach((b, k) => {
        ctx.strokeStyle = tone[k]; ctx.lineWidth = o.w || 1.5; ctx.beginPath();
        for (let i = 0; i < b.length; i += 5) {
          const x = b[i], y = b[i + 1], h = b[i + 2] * grow;
          const s = (Math.sin(time * 0.9 + x * 0.011 + b[i + 3] * 0.35) * 0.16 + Math.sin(time * 2.1 + b[i + 3]) * 0.05) * wind + b[i + 4];
          ctx.moveTo(x, y); ctx.quadraticCurveTo(x + h * s * 0.3, y - h * 0.6, x + h * s, y - h);
        }
        ctx.stroke();
      });
    };
  };

  W.fireflies = (n, x, y, rx, ry, seed = 2) => {
    const r = TT.rng(seed), f = Array.from({ length: n }, () => [r() * 6.3, r() * 6.3, 0.2 + r() * 0.35, 0.15 + r() * 0.3, r() * 6.3, r()]);
    return (ctx, time, a = 1) => {
      ctx.globalCompositeOperation = 'lighter';
      for (const [p, q, u, v, w, k] of f) {
        const X = x + Math.sin(time * u + p) * rx * (0.3 + 0.7 * k) + Math.sin(time * 0.9 + q) * 8, Y = y + ry - (((time * v * 0.16 + p) % 1 + 1) % 1) * ry * 2.4;
        const on = Math.pow(Math.max(0, Math.sin(time * 0.8 + w)), 2) * a;
        TT.stamp(ctx, '#e07a3a', X, Y, 7, 0.4 * on); TT.stamp(ctx, '#ffe2ac', X, Y, 1.7, on);
      }
      ctx.globalCompositeOperation = 'source-over';
    };
  };
}
