/* Shared helpers: maths, noise, colour, motion setting and one frame loop. */
window.TT = {};
{
  const TT = window.TT;

  TT.clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  TT.lerp = (a, b, t) => a + (b - a) * t;
  TT.smooth = (a, b, x) => { const t = TT.clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  TT.soft = (a, b, x) => { const t = TT.clamp((x - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10); };

  TT.rng = (seed) => {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  TT.gauss = (r) => (r() + r() + r() + r() - 2) * 0.86;

  const lattice = new Float32Array(65536);
  { const r = TT.rng(7); for (let i = 0; i < 65536; i++) lattice[i] = r(); }
  TT.noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    let fx = x - xi, fy = y - yi;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const x0 = xi & 255, x1 = (xi + 1) & 255, y0 = (yi & 255) << 8, y1 = ((yi + 1) & 255) << 8;
    const a = lattice[y0 + x0], b = lattice[y0 + x1], c = lattice[y1 + x0], d = lattice[y1 + x1];
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
  TT.fbm = (x, y, oct = 4) => {
    let v = 0, a = 0.5, n = 0;
    for (let i = 0; i < oct; i++) { v += a * TT.noise(x, y); n += a; a *= 0.5; x = x * 2.03 + 17; y = y * 2.03 + 31; }
    return v / n;
  };

  TT.hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  TT.mix = (a, b, t) => [TT.lerp(a[0], b[0], t), TT.lerp(a[1], b[1], t), TT.lerp(a[2], b[2], t)];
  TT.css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

  TT.canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  TT.dpr = (w) => Math.min(window.devicePixelRatio || 1, w < 600 ? 2 : 1.5);

  /* A soft round light, drawn once and stamped wherever a glow is needed. */
  const glows = {};
  TT.glow = (hex) => {
    if (glows[hex]) return glows[hex];
    const c = TT.canvas(128, 128), g = c.getContext('2d'), rgb = TT.hex(hex);
    const f = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    f.addColorStop(0, TT.css(rgb, 1)); f.addColorStop(0.16, TT.css(rgb, 0.55));
    f.addColorStop(0.42, TT.css(rgb, 0.16)); f.addColorStop(1, TT.css(rgb, 0));
    g.fillStyle = f; g.fillRect(0, 0, 128, 128);
    return (glows[hex] = c);
  };
  TT.stamp = (ctx, hex, x, y, r, a) => {
    if (a <= 0.004) return;
    ctx.globalAlpha = Math.min(1, a);
    ctx.drawImage(TT.glow(hex), x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  };

  /* Motion: follows the device setting until the visitor presses the button. */
  const query = window.matchMedia('(prefers-reduced-motion: reduce)');
  let saved = null;
  try { saved = localStorage.getItem('tt-motion'); } catch (e) { /* storage may be off */ }
  const heard = [];
  TT.motion = {
    on: saved ? saved === 'on' : !query.matches,
    set(on, keep) {
      this.on = on;
      if (keep) { saved = on ? 'on' : 'off'; try { localStorage.setItem('tt-motion', saved); } catch (e) { /* fine */ } }
      heard.forEach((f) => f(on));
    },
    listen(f) { heard.push(f); }
  };
  query.addEventListener?.('change', () => { if (!saved) TT.motion.set(!query.matches); });

  /* One loop for every scene. A scene draws only while it is on screen,
     at full rate while something is happening and at half rate at rest. */
  const scenes = [];
  let running = false;
  const tick = (now) => {
    let live = false;
    for (const s of scenes) {
      if (!s.seen) continue;
      const moving = s.busy || TT.motion.on;
      if (!moving && !s.dirty) continue;
      live = live || moving;
      if (!s.busy && !s.dirty && now - s.last < 30) continue;
      const dt = Math.min(0.05, (now - s.last) / 1000);
      if (s.busy && now - s.last < 120) s.cost = s.cost * 0.92 + (now - s.last) * 0.08;
      s.last = now; s.dirty = false;
      s.draw(now / 1000, dt);
    }
    running = live || scenes.some((s) => s.seen && s.dirty);
    if (running) requestAnimationFrame(tick);
  };
  TT.wake = () => { if (!running) { running = true; requestAnimationFrame(tick); } };
  TT.scene = (el, draw) => {
    const s = { el, draw, seen: false, busy: false, dirty: true, last: 0, cost: 16, touch() { s.dirty = true; TT.wake(); } };
    const seenBy = new IntersectionObserver((list) => {
      s.seen = list[list.length - 1].isIntersecting;
      if (s.seen) { s.dirty = true; TT.wake(); }
    }, { rootMargin: '60px' });
    seenBy.observe(el);
    scenes.push(s);
    return s;
  };
  TT.motion.listen(() => { scenes.forEach((s) => { s.dirty = true; }); TT.wake(); });

  /* Run a rebuild once a resize has settled, and only when the size changed. */
  TT.resized = (el, f) => {
    let w = 0, h = 0, wait = 0;
    const sizes = new ResizeObserver(() => {
      const nw = el.clientWidth, nh = el.clientHeight;
      if (!nw || (nw === w && Math.abs(nh - h) < 2)) return;
      const first = !w; w = nw; h = nh;
      clearTimeout(wait);
      if (first) f(w, h); else wait = setTimeout(() => f(w, h), 140);
    });
    sizes.observe(el);
  };
}
