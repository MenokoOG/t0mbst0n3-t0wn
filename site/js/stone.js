/* Stones: five silhouettes, weathered basalt lit from two sides, carved words,
   and a grain-by-grain reveal that can be set to any moment. */
{
  const TT = window.TT;
  const { clamp, lerp, hex } = TT;

  const FAMILY = {
    loop: { asp: 0.76, tall: 1, box: { cy: 0.63, w: 0.8, h: 0.34 } },
    tools: { asp: 0.8, tall: 0.95, box: { cy: 0.55, w: 0.86, h: 0.44 } },
    state: { asp: 0.84, tall: 0.96, box: { cy: 0.47, w: 0.76, h: 0.44, slab: true } },
    trust: { asp: 0.56, tall: 1.14, box: { cy: 0.285, w: 0.8, h: 0.29 } },
    setup: { asp: 1.72, tall: 0.62, box: { cy: 0.52, w: 0.84, h: 0.56 } }
  };
  const SLABS = [[0, 0.22, 0.1, 0.9], [0.22, 0.47, 0.0, 0.93], [0.47, 0.73, 0.06, 1.0], [0.73, 1, 0.01, 0.96]];

  const outline = (family, w, h) => {
    const p = [];
    if (family === 'loop') {
      const r = w / 2, k = 0.94;
      p.push([0, h]);
      for (let i = 0; i <= 28; i++) { const a = Math.PI * (1 - i / 28); p.push([r + Math.cos(a) * r, r * k - Math.sin(a) * r * k]); }
      p.push([w, h]);
      return [p];
    }
    const U = (list) => list.map(([x, y]) => [x * w, y * h]);
    if (family === 'tools') return [U([[0, 1], [0.01, 0.06], [0.05, 0], [0.58, 0], [0.59, 0.17], [0.79, 0.17], [0.8, 0], [0.95, 0.005], [0.99, 0.05], [1, 1]])];
    if (family === 'state') return SLABS.map(([y0, y1, x0, x1]) => U([[x0, y1], [x0 + 0.008, y0 + 0.012], [x0 + 0.03, y0], [x1 - 0.02, y0], [x1, y0 + 0.02], [x1, y1]]));
    if (family === 'trust') return [
      U([[0.07, 0.52], [0.09, 0.07], [0.16, 0.012], [0.88, 0], [1, 0.08], [1, 0.4]]),
      U([[0, 1], [0.01, 0.56], [0.95, 0.435], [0.96, 1]])];
    return [U([[0, 1], [0.015, 0.14], [0.05, 0.02], [0.94, 0], [0.985, 0.1], [1, 1]])];
  };

  /* Break the clean outline: a fine wobble everywhere and a few real chips. */
  const weather = (poly, seed, s) => {
    const r = TT.rng(seed), out = [], n = poly.length;
    for (let i = 0; i < n - 1; i++) {
      const [ax, ay] = poly[i], [bx, by] = poly[i + 1];
      const len = Math.hypot(bx - ax, by - ay), steps = Math.max(1, Math.round(len / (s * 0.012)));
      const nx = (by - ay) / (len || 1), ny = -(bx - ax) / (len || 1);
      for (let k = 0; k < steps; k++) {
        const t = k / steps, x = lerp(ax, bx, t), y = lerp(ay, by, t);
        let d = (TT.noise(x / s * 46 + seed, y / s * 46) - 0.5) * s * 0.012;
        const chip = TT.noise(x / s * 9 + seed * 3, y / s * 9 + 5);
        if (chip > 0.74) d += (chip - 0.74) * s * 0.13;
        out.push([x - nx * d + (r() - 0.5) * s * 0.002, y - ny * d]);
      }
    }
    out.push(poly[n - 1]);
    return out;
  };

  const blur = (src, w, h, r) => {
    const tmp = new Float32Array(src.length), out = new Float32Array(src.length), k = 1 / (2 * r + 1);
    for (let y = 0; y < h; y++) {
      let sum = 0; const o = y * w;
      for (let x = -r; x <= r; x++) sum += src[o + clamp(x, 0, w - 1)];
      for (let x = 0; x < w; x++) { tmp[o + x] = sum * k; sum += src[o + Math.min(w - 1, x + r + 1)] - src[o + Math.max(0, x - r)]; }
    }
    for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let y = -r; y <= r; y++) sum += tmp[clamp(y, 0, h - 1) * w + x];
      for (let y = 0; y < h; y++) { out[y * w + x] = sum * k; sum += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; }
    }
    return out;
  };

  const PURPLE = { base: hex('#565d67'), low: hex('#24282e'), rim: hex('#cdd6e0'), side: '#0f1114' };
  const GREEN = { base: hex('#5a4c3b'), low: hex('#221c18'), rim: hex('#e6c17c'), side: '#120d09' };

  class Stone {
    constructor(family, size, dpr, seed = 1) {
      const F = FAMILY[family];
      this.family = family; this.F = F; this.dpr = dpr; this.seed = seed;
      this.h = size * F.tall; this.w = this.h * F.asp;
      this.pad = Math.ceil(size * 0.07);
      this.cw = Math.round((this.w + this.pad * 2) * dpr); this.ch = Math.round((this.h + this.pad) * dpr);
      this.shape(); this.light();
    }

    shape() {
      const { cw, ch, dpr, pad, w, h, family, seed } = this;
      const c = TT.canvas(cw, ch), g = c.getContext('2d', { willReadFrequently: true });
      g.setTransform(dpr, 0, 0, dpr, pad * dpr, pad * dpr);
      const polys = outline(family, w, h).map((p, i) => weather(p, seed + i * 13, Math.max(w, h)));
      g.fillStyle = '#fff';
      for (const p of polys) { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }
      this.maskCanvas = c;
      const d = g.getImageData(0, 0, cw, ch).data, m = new Float32Array(cw * ch);
      for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] / 255;
      this.mask = m;

      const near = blur(m, cw, ch, Math.max(1, Math.round(w * dpr * 0.011)));
      const far = blur(m, cw, ch, Math.max(2, Math.round(w * dpr * 0.045)));
      const H = new Float32Array(cw * ch), S = Math.max(w, h) * dpr;
      const ring = family === 'loop' ? { x: (pad + w / 2) * dpr, y: (pad + h * 0.27) * dpr, r: w * 0.165 * dpr, t: w * 0.026 * dpr } : null;
      this.dark = new Float32Array(cw * ch).fill(1);
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
        const i = y * cw + x;
        if (!m[i]) continue;
        let v = near[i] * 0.026 * S * 0.5 + far[i] * 0.05 * S * 0.5;
        v += TT.fbm(x / S * 9 + seed, y / S * 9, 5) * S * 0.02;
        v += TT.noise(x / S * 90, y / S * 90 + seed) * S * 0.0026;
        if (ring) {
          const q = (Math.hypot(x - ring.x, (y - ring.y) * 1.02) - ring.r) / ring.t, groove = Math.exp(-q * q * 1.1);
          v -= groove * S * 0.02; this.dark[i] = 1 - groove * 0.5;
        }
        H[i] = v;
      }
      if (family === 'state') for (const s of SLABS.slice(1)) {
        const yy = Math.round((pad + h * s[0]) * dpr), t = Math.max(1, Math.round(h * dpr * 0.008));
        for (let y = yy - t * 2; y <= yy + t; y++) for (let x = 0; x < cw; x++) { const i = y * cw + x, k = Math.exp(-(((y - yy) / t) ** 2)); H[i] -= k * S * 0.012; this.dark[i] *= 1 - k * 0.7; }
      }
      this.height = H;
    }

    light() {
      const { cw, ch, mask, height: H, dark, seed, w, h, dpr, pad } = this;
      const paint = (pal, warm) => {
        const c = TT.canvas(cw, ch), g = c.getContext('2d', { willReadFrequently: true });
        if (!warm) {
          const depth = Math.round(w * 0.05 * dpr), side = TT.canvas(cw, ch), q = side.getContext('2d');
          q.drawImage(this.maskCanvas, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = pal.side; q.fillRect(0, 0, cw, ch);
          for (let k = depth; k > 0; k--) g.drawImage(side, -k, -k * 0.28);
        }
        const im = g.getImageData(0, 0, cw, ch), d = im.data, S = Math.max(w, h) * dpr;
        for (let y = 1; y < ch - 1; y++) for (let x = 1; x < cw - 1; x++) {
          const i = y * cw + x, a = mask[i], o = i * 4;
          if (!a) continue;
          let nx = H[i - 1] - H[i + 1], ny = H[i - cw] - H[i + cw];
          const len = 1 / Math.sqrt(nx * nx + ny * ny + 1.6); nx *= len; ny *= len; const nz = 1.265 * len;
          let R, G, B;
          if (warm) {
            const k = Math.max(0, nx * 0.84 + ny * 0.1 + nz * 0.2 - 0.12), fall = clamp(0.1 + x / cw * 1.05) * clamp(0.35 + y / ch * 0.8);
            const v = k * fall * 1.25; R = 255 * v; G = 176 * v; B = 50 * v;
            d[o] = R; d[o + 1] = G; d[o + 2] = B; d[o + 3] = 255 * a;
            continue;
          }
          const moon = Math.max(0, nx * 0.56 - ny * 0.66 + nz * 0.5), rim = Math.max(0, nx * 0.6 - ny * 0.72 - 0.36) * 1.7;
          const patch = TT.fbm(x / S * 5 + seed * 2, y / S * 5, 3), speck = (TT.noise(x * 0.9, y * 0.9 + seed) - 0.5) * 20;
          const b = TT.mix(pal.low, pal.base, clamp(patch * 1.7 - 0.25)), lit = (0.42 + moon * 1.08) * dark[i] * (1.06 - 0.3 * (y / ch));
          R = b[0] * lit + pal.rim[0] * rim * 0.75 + speck; G = b[1] * lit + pal.rim[1] * rim * 0.75 + speck; B = b[2] * lit + pal.rim[2] * rim * 0.75 + speck * 1.2;
          const moss = clamp((y / ch - 0.8) * 5) * clamp(TT.fbm(x / S * 14, y / S * 14 + 9, 3) * 2.4 - 0.8);
          R = lerp(R, 26, moss * 0.7); G = lerp(G, 29, moss * 0.7); B = lerp(B, 31, moss * 0.7);
          d[o] = lerp(d[o], R, a); d[o + 1] = lerp(d[o + 1], G, a); d[o + 2] = lerp(d[o + 2], B, a); d[o + 3] = Math.max(d[o + 3], 255 * a);
        }
        g.putImageData(im, 0, 0);
        return c;
      };
      this.vein = this.drawVein();
      const withVein = (c, a) => { const g = c.getContext('2d'); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.drawImage(this.vein, 0, 0); return c; };
      this.purple = withVein(paint(PURPLE), 0.75);
      this.green = withVein(paint(GREEN), 0.5);
      this.warm = paint(PURPLE, true);
      this.order();
    }

    drawVein() {
      const { cw, ch, dpr, pad, w, h, seed } = this, c = TT.canvas(cw, ch), g = c.getContext('2d'), r = TT.rng(seed + 90);
      g.setTransform(dpr, 0, 0, dpr, pad * dpr, pad * dpr);
      const paths = [];
      const grow = (x, y, a, n, wide) => {
        const p = [[x, y]];
        for (let i = 0; i < n; i++) {
          a += (r() - 0.5) * 0.95; a = lerp(a, -Math.PI / 2, 0.1);
          x += Math.cos(a) * h * 0.034; y += Math.sin(a) * h * 0.034; p.push([x, y]);
          if (wide > 0.7 && r() < 0.24) grow(x, y, a + (r() < 0.5 ? -0.9 : 0.9), 3 + r() * 3 | 0, wide * 0.55);
        }
        paths.push([p, wide]);
      };
      grow(w * 0.16, h * 1.01, -1.25, 9, 1.5); grow(w * 0.86, h * 1.01, -1.9, 6, 1.1);
      g.lineJoin = g.lineCap = 'round';
      for (const [lw, a] of [[7, 0.1], [3.4, 0.22], [1, 1]]) {
        g.strokeStyle = `rgba(226,176,92,${a})`;
        for (const [p, k] of paths) { g.lineWidth = lw * k * (h / 320); g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
      }
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(this.maskCanvas, 0, 0);
      return c;
    }

    /* When does each grain arrive? Low grains first, with a ragged front. */
    order() {
      const { cw, ch } = this, n = cw * ch, up = new Uint8Array(n), out = new Uint8Array(n), r = TT.rng(5);
      const cy = this.F.box.cy * ch, cx = cw / 2, far = Math.hypot(cx, ch * 0.7);
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
        const i = y * cw + x, f = TT.fbm(x / cw * 7, y / cw * 7, 3), j = r();
        up[i] = clamp((1 - y / ch) * 0.8 + f * 0.24 - 0.07 + j * 0.07) * 250;
        out[i] = clamp(Math.hypot(x - cx, y - cy) / far * 0.8 + f * 0.24 - 0.07 + j * 0.05) * 250;
      }
      this.up = up; this.out = out;
    }
    threshold(px, py) { return this.up[clamp(Math.round(py * this.dpr), 0, this.ch - 1) * this.cw + clamp(Math.round(px * this.dpr), 0, this.cw - 1)] / 250; }

    /* The stone as far as it has been built (or turned green) at progress p. */
    reveal(kind, p) {
      const src = this[kind === 'up' ? 'purple' : 'green'];
      if (p >= 1) return src;
      const { cw, ch } = this;
      if (!this.work) { this.work = TT.canvas(cw, ch); this.wctx = this.work.getContext('2d'); this.frame = this.wctx.createImageData(cw, ch); this.data = {}; }
      const from = this.data[kind] || (this.data[kind] = src.getContext('2d').getImageData(0, 0, cw, ch).data);
      const th = this[kind], to = this.frame.data, edge = p * 262, band = 26;
      for (let i = 0, o = 0; i < th.length; i++, o += 4) {
        const age = edge - th[i], a = from[o + 3];
        if (age <= 0 || !a) { to[o + 3] = 0; continue; }
        if (age < band) {
          const k = 1 - age / band, v = k * 0.85;
          to[o] = from[o] + (226 - from[o]) * v; to[o + 1] = from[o + 1] + ((kind === 'up' ? 226 : 178) - from[o + 1]) * v; to[o + 2] = from[o + 2] + ((kind === 'up' ? 236 : 96) - from[o + 2]) * v;
        } else { to[o] = from[o]; to[o + 1] = from[o + 1]; to[o + 2] = from[o + 2]; }
        to[o + 3] = a;
      }
      this.wctx.putImageData(this.frame, 0, 0);
      return this.work;
    }

    /* Carved words, plus the points a grain can land on to cut them. */
    words(lines, color = '#e9edf2') {
      const { cw, ch, dpr, pad, w, h, F } = this, c = TT.canvas(cw, ch), g = c.getContext('2d', { willReadFrequently: true }), b = F.box;
      g.setTransform(dpr, 0, 0, dpr, pad * dpr, pad * dpr);
      const font = (s) => `700 ${s}px Cinzel, Georgia, serif`;
      g.font = font(100);
      const widest = Math.max(...lines.map((l) => g.measureText(l).width)), step = 1.16;
      const s = Math.min(100 * (b.w * w) / widest, (b.h * h) / (lines.length * step), h * 0.2);
      g.font = font(s); g.textAlign = 'center'; g.textBaseline = 'middle';
      const place = lines.map((l, i) => {
        if (b.slab && lines.length === 2) { const q = SLABS[i + 1]; return [l, w * (q[2] + q[3]) / 2, h * (q[0] + q[1]) / 2 + s * 0.02]; }
        return [l, w * (this.family === 'trust' ? 0.53 : 0.5), h * b.cy + (i - (lines.length - 1) / 2) * s * step];
      });
      const e = Math.max(0.7, s * 0.045);
      for (const [l, x, y] of place) { g.fillStyle = 'rgba(5,6,8,.95)'; g.fillText(l, x - e, y - e); g.fillText(l, x - e * 0.4, y - e * 1.3); g.fillStyle = 'rgba(226,232,240,.3)'; g.fillText(l, x + e * 0.8, y + e * 0.9); g.fillStyle = color; g.fillText(l, x, y); }
      const probe = TT.canvas(cw, ch), q = probe.getContext('2d', { willReadFrequently: true });
      q.setTransform(dpr, 0, 0, dpr, pad * dpr, pad * dpr); q.font = font(s); q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#fff';
      for (const [l, x, y] of place) q.fillText(l, x, y);
      const d = q.getImageData(0, 0, cw, ch).data, pts = []; let x0 = cw, x1 = 0;
      const gap = Math.max(2, Math.round(s * dpr * 0.07));
      for (let y = 0; y < ch; y += gap) for (let x = 0; x < cw; x += gap) if (d[(y * cw + x) * 4 + 3] > 128) { pts.push([x / dpr, y / dpr]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
      return { canvas: c, pts, x0: x0 / dpr - 2, x1: x1 / dpr + 2, size: s, color };
    }

    /* Top left corner on the page for a stone standing at x on ground line y. */
    corner(x, y) { return [x - this.w / 2 - this.pad, y - this.h - this.pad + this.h * 0.02]; }
    put(ctx, layer, x, y, a = 1) { const [px, py] = this.corner(x, y); ctx.globalAlpha = a; ctx.drawImage(layer, px, py, this.cw / this.dpr, this.ch / this.dpr); ctx.globalAlpha = 1; }
  }
  TT.Stone = Stone;
  TT.stoneFamily = FAMILY;

  /* A finished stone on its own canvas, for buttons and the close-up. */
  TT.stonePicture = (failure, size, dpr, tone, seed) => {
    const s = new Stone(failure.family, size, dpr, seed), c = TT.canvas(s.cw, s.ch), g = c.getContext('2d');
    g.drawImage(tone === 'green' ? s.green : s.purple, 0, 0);
    if (tone !== 'green') { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.35; g.drawImage(s.warm, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    g.drawImage(s.words(failure.lines, tone === 'green' ? '#fff6e2' : '#e9edf2').canvas, 0, 0);
    /* grass over the foot of the stone, so it sits in the ground */
    g.globalCompositeOperation = 'destination-out'; const f = g.createLinearGradient(0, s.ch - 7 * dpr, 0, s.ch); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = f; g.fillRect(0, s.ch - 7 * dpr, s.cw, 7 * dpr); g.globalCompositeOperation = 'source-over';
    g.setTransform(dpr, 0, 0, dpr, 0, 0); TT.world.grass({ count: Math.round(s.w * 0.42), x0: s.pad * 0.6, x1: s.w + s.pad * 1.4, y0: s.h + s.pad - 5, y1: s.h + s.pad + 2, h: size * 0.13, seed })(g, 1.4);
    c.style.width = s.cw / dpr + 'px'; c.style.height = s.ch / dpr + 'px';
    c.setAttribute('aria-hidden', 'true');
    return c;
  };

  TT.fontsReady = Promise.race([
    Promise.all([document.fonts.load('700 40px Cinzel'), document.fonts.load('400 18px Marcellus')]).catch(() => {}),
    new Promise((r) => setTimeout(r, 2500))
  ]);
}
