/* Shared helpers: maths, noise, colour, motion setting and one frame loop. */
window.HadesFire = {};
{
  const TT = window.HadesFire;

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
  try { saved = null; } catch (e) { /* storage may be off */ }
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
/* The agent: a human figure made of smoke. The body is sculpted once as a set of
   smooth volumes, sampled into points, then posed by a small skeleton. The faults
   show in how it moves. js/smoke.js draws it. */
{
  const TT = window.HadesFire;
  const { lerp, clamp, smooth, soft } = TT;
  const PI = Math.PI, PI2 = PI * 2;
  const N = (TT.COUNT = { skin: 32000, coat: 21000, fake: 2600, mist: 2600, strands: 230, beads: 110 });

  /* ---- the sculpture: feet at 0, crown at 1, facing +z ---- */
  const ell = (c, r) => (x, y, z) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = Math.sqrt(a * a + b * b + d * d), m = Math.sqrt((a / r[0]) ** 2 + (b / r[1]) ** 2 + (d / r[2]) ** 2) || 1e-6; return k * (k - 1) / m; };
  const cone = (a, b, ra, rb) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = u[0] ** 2 + u[1] ** 2 + u[2] ** 2; return (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * u[0] + py * u[1] + pz * u[2]) / q); return Math.hypot(px - u[0] * t, py - u[1] * t, pz - u[2] * t) - lerp(ra, rb, t); }; };
  const E = (c, r, w, k = 0.02) => ({ f: ell(c, r), c, r, w, k });
  const C = (a, b, ra, rb, w, k = 0.014) => ({ f: cone(a, b, ra, rb), a, b, ra, rb, w, k });
  const CORE = [
    E([0, 0.944, -0.008], [0.0445, 0.054, 0.058], 8), E([0, 0.925, -0.03], [0.038, 0.04, 0.036], 3), E([0, 0.905, 0.02], [0.032, 0.04, 0.036], 5), E([0, 0.876, 0.041], [0.014, 0.011, 0.013], 1.2, 0.012),
    E([0, 0.945, 0.044], [0.028, 0.007, 0.011], 0.8, 0.008), C([0, 0.94, 0.05], [0, 0.915, 0.065], 0.005, 0.0085, 1, 0.006), E([0, 0.896, 0.053], [0.013, 0.006, 0.007], 0.7, 0.005),
    E([0.044, 0.922, -0.006], [0.005, 0.015, 0.009], 0.5, 0.004), E([-0.044, 0.922, -0.006], [0.005, 0.015, 0.009], 0.5, 0.004),
    C([0, 0.8, -0.016], [0, 0.885, -0.004], 0.031, 0.026, 3, 0.022),
    C([0, 0.838, -0.018], [0.1, 0.795, -0.013], 0.017, 0.022, 1.6, 0.03), C([0, 0.838, -0.018], [-0.1, 0.795, -0.013], 0.017, 0.022, 1.6, 0.03),
    C([-0.092, 0.79, -0.012], [0.092, 0.79, -0.012], 0.03, 0.03, 5, 0.03), E([0, 0.725, -0.002], [0.094, 0.088, 0.058], 10, 0.03), E([0, 0.745, 0.022], [0.078, 0.05, 0.036], 2, 0.03),
    E([0, 0.625, 0], [0.071, 0.085, 0.049], 7, 0.04), E([0, 0.535, -0.004], [0.084, 0.056, 0.058], 6, 0.04)];
  const ARM = [
    E([0.108, 0.78, -0.011], [0.029, 0.03, 0.03], 2.4), C([0.12, 0.775, -0.01], [0.15, 0.63, -0.014], 0.028, 0.022, 5), E([0.128, 0.715, 0.004], [0.024, 0.045, 0.024], 1.5),
    C([0.15, 0.63, -0.014], [0.168, 0.49, 0.004], 0.0235, 0.0145, 4.5), C([0.168, 0.485, 0.005], [0.171, 0.44, 0.011], 0.0155, 0.0165, 1.8, 0.01),
    ...[-0.013, -0.004, 0.005, 0.014].map((d, i) => C([0.171, 0.436, 0.011 + d], [0.17, 0.396 + Math.abs(i - 1.4) * 0.007, 0.016 + d * 1.15], 0.0062, 0.0045, 0.5, 0.004)), C([0.166, 0.462, 0.02], [0.16, 0.425, 0.036], 0.007, 0.005, 0.5, 0.005)];
  const LEG = [
    C([0.046, 0.52, -0.002], [0.05, 0.285, 0.004], 0.052, 0.033, 9), E([0.044, 0.52, -0.032], [0.045, 0.045, 0.036], 2), C([0.05, 0.285, 0.004], [0.05, 0.055, -0.014], 0.032, 0.0185, 6), E([0.05, 0.21, -0.014], [0.03, 0.065, 0.03], 2.4),
    C([0.05, 0.026, -0.03], [0.054, 0.015, 0.075], 0.022, 0.014, 3), E([0.052, 0.034, 0.01], [0.02, 0.02, 0.045], 1.2)];

  const field = (list) => (x, y, z) => { let d = 9; for (const p of list) { const e = p.f(x, y, z), h = clamp(0.5 + 0.5 * (d - e) / p.k); d = d > 8 ? e : lerp(d, e, h) - p.k * h * (1 - h); } return d; };
  const ELBOW = 0.63, KNEE = 0.285, ANKLE = 0.055;

  /* Flat arrays of points: place, normal, bones, chance, kind. */
  TT.figure = () => {
    if (TT.figure.made) return TT.figure.made;
    const r = TT.rng(77), out = [], groups = { core: field(CORE), arm: field(ARM), leg: field(LEG) };
    const pick = (list) => { let s = r() * list.reduce((a, p) => a + p.w, 0); for (const p of list) if ((s -= p.w) <= 0) return p; return list[0]; };
    const point = (list, f) => {
      const p = pick(list), a = r() * PI2, u = r() * 2 - 1, v = Math.sqrt(1 - u * u), d = [Math.cos(a) * v, u, Math.sin(a) * v]; let q;
      if (p.c) q = d.map((e, i) => p.c[i] + e * p.r[i]); else { const t = r() * 1.1 - 0.05, R = lerp(p.ra, p.rb, t); q = d.map((e, i) => lerp(p.a[i], p.b[i], t) + e * R); }
      let n = [0, 0, 1]; const h = 0.0012;
      for (let i = 0; i < 4; i++) { const s = f(...q); n = [f(q[0] + h, q[1], q[2]) - f(q[0] - h, q[1], q[2]), f(q[0], q[1] + h, q[2]) - f(q[0], q[1] - h, q[2]), f(q[0], q[1], q[2] + h) - f(q[0], q[1], q[2] - h)]; const l = Math.hypot(...n) || 1; n = n.map((e) => e / l); if (i < 3) q = q.map((e, j) => e - n[j] * s * 0.9); }
      return [q, n];
    };
    const bones = (part, [x, y]) => {
      if (part === 'core') return y > 0.83 ? [1, 2, smooth(0.835, 0.885, y)] : [0, 1, smooth(0.54, 0.7, y)];
      if (part === 'arm') return y > 0.7 ? [1, 3, smooth(0.09, 0.125, x)] : [3, 4, smooth(ELBOW + 0.028, ELBOW - 0.028, y)];
      return y > 0.4 ? [0, 7, smooth(0.56, 0.47, y)] : y > 0.14 ? [7, 8, smooth(KNEE + 0.035, KNEE - 0.035, y)] : [8, 9, smooth(ANKLE + 0.02, ANKLE - 0.012, y)];
    };
    const emit = (q, n, b, kind, k) => out.push(q[0], q[1], q[2], n[0], n[1], n[2], b[0], b[1], b[2], r(), r(), r(), kind, k);
    const flip = (v) => [-v[0], v[1], v[2]];
    const body = (kind, sink = 0, k = 0) => {
      const w = r(), part = w < 0.46 ? 'core' : w < 0.68 ? 'arm' : 'leg';
      for (;;) {
        let [q, n] = point({ core: CORE, arm: ARM, leg: LEG }[part], groups[part]);
        if (part !== 'core' && groups.core(...q) < -0.004) continue;
        let b = bones(part, q); if (sink) q = q.map((e, i) => e - n[i] * sink * r());
        if (part !== 'core' && r() < 0.5) { q = flip(q); n = flip(n); const s = part === 'arm' ? 2 : 3; b = [b[0] < 3 ? b[0] : b[0] + s, b[1] + s, b[2]]; }
        return emit(q, n, b, kind, k);
      }
    };
    /* a long coat: it hangs from the ribs, opens at the front and follows the legs */
    const shape = (v, i) => { const K = [[0, 0.06, 0.045], [0.07, 0.094, 0.062], [0.16, 0.101, 0.073], [0.34, 0.081, 0.06], [0.5, 0.1, 0.078], [1, 0.15, 0.142]]; let k = 0; while (k < 4 && v > K[k + 1][0]) k++; return lerp(K[k][i + 1], K[k + 1][i + 1], smooth(K[k][0], K[k + 1][0], v)); };
    const coat = () => {
      if (r() < 0.07) { const a = (r() * 2 - 1) * 2.55, u = r(), R = lerp(0.044, 0.056, u) + 0.004 * Math.abs(a); return emit([-Math.sin(a) * R, 0.806 + 0.052 * u - 0.012 * Math.abs(a), -Math.cos(a) * R * 0.95 - 0.008], [-Math.sin(a), 0.25, -Math.cos(a)], [0, 1, 1], 3, 0); }
      const v = Math.pow(r(), 0.75), a = (r() * 2 - 1) * (PI - 0.03 - 0.5 * smooth(0.35, 1, v)), y = lerp(0.8, 0.2, v), at = (aa, vv) => { const f = 1 + 0.1 * vv * Math.sin(aa * 8 + 1) + 0.05 * vv * Math.sin(aa * 13); return [-Math.sin(aa) * shape(vv, 0) * f, -Math.cos(aa) * shape(vv, 1) * f]; };
      const [x, z] = at(a, v), [x2, z2] = at(a + 0.03, v), dx = x2 - x, dz = z2 - z, l = Math.hypot(dx, dz) || 1; let nx = -dz / l, nz = dx / l; if (nx * x + nz * z < 0) { nx = -nx; nz = -nz; }
      emit([x, y, z - 0.004], [nx, 0.1, nz], y > 0.56 ? [0, 1, smooth(0.54, 0.7, y)] : [0, x > 0 ? 7 : 10, 0.62 * smooth(0.45, 0.85, v) * smooth(0, 0.05, Math.abs(x))], 3, v);
    };
    const mix = N.skin + N.coat; for (let i = 0; i < mix; i++) (i * N.coat) % mix < N.coat ? coat() : body(0);
    for (let i = 0; i < N.fake; i++) { let [q, n] = point(ARM, groups.arm); const b = bones('arm', q); q = flip(q); n = flip(n); emit(q, n, [b[0] === 1 ? 13 : 13, b[1] === 3 ? 13 : 14, b[1] === 4 ? b[2] : 0], 4, 0); }
    for (let i = 0; i < N.mist; i++) body(1, 0.03);
    /* strands: every bead on one strand leaves the same spot at a different time */
    for (let i = 0; i < N.strands; i++) {
      const o = out.length; body(2); if (out[o + 5] > 0.35 && r() < 0.7) { out.length = o; i--; continue; }
      const one = out.slice(o, o + 14); out.length = o;
      for (let k = 0; k < N.beads; k++) { const c = one.slice(); c[9] = r(); c[13] = (k + 0.5 * r()) / N.beads; for (const d of c) out.push(d); }
    }
    return (TT.figure.made = { data: new Float32Array(out), solid: mix + N.fake, mist: N.mist, wisp: N.strands * N.beads });
  };

  /* ---- the skeleton ---- */
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const turn = (j, rx, ry = 0, rz = 0) => { /* rotate about joint j: z, then x, then y */
    const [cx, sx, cy, sy, cz, sz] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)];
    const m = [cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz, 0, -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz, 0, sy * cx, -sx, cy * cx, 0, 0, 0, 0, 1];
    for (let r = 0; r < 3; r++) m[12 + r] = j[r] - (m[r] * j[0] + m[4 + r] * j[1] + m[8 + r] * j[2]);
    return m;
  };
  const apply = (m, p) => [0, 1, 2].map((r) => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]);
  const bump = (u, c, w) => { let d = Math.abs(u - c); d = Math.min(d, 1 - d); return Math.exp(-((d / w) ** 2)); };

  TT.bones = (p, time) => {
    const g = p.gait ?? 1, bow = p.bow || 0, w = ((p.walk % 1) + 1) % 1, breath = Math.sin(time * 1.5) * 0.012, M = [];
    const swing = Math.cos(w * PI2);
    const base = turn([0, 0.53, 0], p.lean + bow * 0.05, p.yaw + 0.09 * swing * g);
    M[0] = base;
    M[1] = mul(base, turn([0, 0.6, 0], 0.02 + bow * 0.16 + breath, -0.2 * swing * g));
    M[2] = mul(M[1], turn([0, 0.85, -0.01], -0.03 + bow * 0.55, 0.11 * swing * g + (p.look || 0)));
    [[3, 7, 1, 0], [5, 10, -1, 0.5]].forEach(([a, l, s, ph]) => {
      const u = (w + ph) % 1, c = Math.cos(u * PI2);
      const hip = 0.1 * g + 0.37 * c * g, knee = 0.04 + g * (0.04 + 0.24 * bump(u, 0.14, 0.08) + 0.98 * bump(u, 0.73, 0.125)), foot = g * (0.42 * bump(u, 0.63, 0.09) - 0.2 * bump(u, 0.97, 0.09));
      M[l] = mul(M[0], turn([s * 0.046, 0.52, 0], -hip, 0, s * (0.035 * (1 - g))));
      M[l + 1] = mul(M[l], turn([s * 0.05, KNEE, 0.004], knee));
      M[l + 2] = mul(M[l + 1], turn([s * 0.05, ANKLE, -0.014], hip - knee + foot + (1 - g) * 0.04));
      M[a] = mul(M[1], turn([s * 0.115, 0.785, -0.01], 0.05 + 0.3 * c * g + (p.reach || 0) * (s > 0 ? -0.9 : -0.15), 0, s * -0.1));
      M[a + 1] = mul(M[a], turn([s * 0.15, ELBOW, -0.014], -(0.16 + g * (0.26 - 0.2 * c) + bow * 0.12 + (p.reach || 0) * 0.3)));
    });
    /* the arm that isn't there */
    M[13] = mul(M[1], turn([-0.1, 0.78, -0.01], -1.35 - 0.35 * Math.sin(time * 2.1), 0.5, 0.75 + 0.2 * Math.sin(time * 1.3)));
    M[14] = mul(M[13], turn([-0.15, ELBOW, -0.014], -0.7 - 0.5 * Math.sin(time * 2.7 + 1)));
    let low = 9; for (const [l, s] of [[9, 1], [12, -1]]) for (const q of [[s * 0.05, 0.004, -0.045], [s * 0.054, 0.001, 0.08]]) low = Math.min(low, apply(M[l], q)[1]);
    const all = new Float32Array(15 * 16); M.forEach((m, i) => { m[13] -= low; all.set(m, i * 16); });
    return all;
  };

  /* Where the figure is, t seconds in. L gives the far end of the road (x0, y0,
     s0 = size there) and the place beside the plot (x1, y, h). */
  const D = (TT.DRIFT = 6.6), STRIDE = 0.72;
  TT.pose = (fault, L, t) => {
    const s = clamp(t / D), s0 = L.s0 ?? 1, y0 = L.y0 ?? L.y, tall = L.steps ?? 4.6;
    const at = (k) => { const z = s0 >= 1 ? 1 : s0 / (1 - (1 - s0) * k), q = s0 >= 1 ? k : (z - s0) / (1 - s0); return [lerp(L.x0, L.x1, q), lerp(y0, L.y, q), z]; };
    const base = L.yaw ?? PI / 2 - 0.55, p = { lean: 0.05, walk: 0, turn: 0, yaw: base, bow: 0, grow: 0, look: 0, gait: 1, reach: 0 };
    let k, extra = 0, ox = 0, oy = 0;
    if (fault === 'runaway') {
      k = 0.8 * soft(-0.16, 0.5, s) / 1 + 0.2 * soft(0.78, 1.04, s); k = (k - 0.8 * soft(-0.16, 0.5, 0)) / (1 - 0.8 * soft(-0.16, 0.5, 0));
      const a = PI2 * smooth(0.36, 0.9, s), r = 0.4; p.turn = a; ox = Math.sin(a) * r; oy = -(1 - Math.cos(a)) * r * 0.2; extra = a * r / STRIDE; p.yaw += a; p.lean += 0.05 * Math.sin(a / 2);
    } else if (fault === 'stuck') {
      k = 0.72 * soft(-0.16, 0.34, s) + 0.28 * soft(0.8, 1.04, s); k = (k - 0.72 * soft(-0.16, 0.34, 0)) / (1 - 0.72 * soft(-0.16, 0.34, 0));
      const u = (s - 0.3) / 0.17; if (u > 0) p.tries = Math.min(u, 3);
      if (u > 0 && u < 3) { const c = u % 1, o = c < 0.42 ? soft(0, 0.42, c) : c < 0.58 ? 1 : 1 - soft(0.58, 1, c); ox = 0.24 * o; extra = 0.33 * o; p.lean += 0.09 * o; p.reach = o; }
    } else {
      k = soft(-0.16, 1.05, s); k = (k - soft(-0.16, 1.05, 0)) / (1 - soft(-0.16, 1.05, 0)); p.grow = smooth(0.22, 0.6, s); p.look = -0.5 * smooth(0.45, 0.6, s) * (1 - smooth(0.72, 0.9, s));
    }
    const [x, y, z] = at(k); p.h = L.h * z; p.x = x + ox * p.h; p.y = y + oy * p.h; p.walk = k * tall + extra;
    p.bow = soft(D - 0.8, D + 0.7, t); p.lean = lerp(p.lean, 0.03, p.bow); p.k = k;
    return p;
  };
  /* How hard it is striding, from how fast the steps go by. */
  TT.gait = (pose, t) => { const a = pose(t + 0.06).walk - pose(t - 0.06).walk; return smooth(0.0, 0.5, Math.abs(a) / 0.12); };
}
/* Smoke, drawn by the graphics card on one hidden canvas and copied into a scene:
   the drifting haze, and the human figure that forms from it and leaves with it. */
{
  const TT = window.HadesFire, S = (TT.smoke = { ok: false });
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 768;
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: true, powerPreference: 'high-performance' });

  const HAZE_V = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
  const HAZE_F = `precision highp float;varying vec2 v;uniform vec2 uS;uniform float uT,uA,uSeed;uniform vec3 uB;uniform vec3 uL[3];
  float h(vec2 p){p=fract(p*vec2(.1031,.1030)+vec2(uSeed*.0137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*17.3);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
  void main(){vec2 px=vec2(v.x,1.-v.y)*uS;float u=430.;float y=(uB.x-px.y)/uB.y;vec2 p=vec2(px.x,uS.y-px.y)/u;float t=uT;
    /* fire: tongues that climb, twist and thin out into smoke */
    vec2 r=vec2(p.x*2.3,p.y*1.25-t*.34);vec2 q=vec2(fb(r+vec2(0.,-t*.12)),fb(r*1.2+vec2(5.2,1.3)));
    float f=fb(r*1.35+vec2(1.9,.9)*(q-.5)*2.4+vec2(0.,-t*.22));
    float lick=pow(1.-abs(2.*fb(vec2(p.x*3.4+q.x*2.6,p.y*1.5-t*.55))-1.),3.);
    float h=0.;for(int i=0;i<3;i++){vec2 d=(px-uL[i].xy)/max(1.,uL[i].z);d.y*=d.y<0.?.62:1.5;h+=exp(-dot(d,d)*1.9)*step(1.,uL[i].z);}
    float floorHeat=exp(-max(0.,y)*2.6)*step(-9.,y)*uB.z;
    float heat=clamp((f*1.25+lick*.55-.42)*(h*1.25+floorHeat),0.,1.35);
    vec2 w=p*1.15+vec2(-t*.03,-t*.075);vec2 z=vec2(fb(w*1.6),fb(w*1.6+4.7));float sk=fb(w*1.7+z*2.7);float smoke=smoothstep(.36,.8,sk);float fil=pow(abs(sin(sk*12.+z.y*5.)),8.)*smoke;
    vec3 ash=mix(vec3(.045,.036,.038),vec3(.30,.26,.27),smoke*.75+fil*.25);
    ash+=vec3(.52,.10,.05)*(h*.55+floorHeat*.45)*(smoke*.8+.18);
    vec3 c=ash;c=mix(c,vec3(.50,.055,.03),smoothstep(.06,.34,heat));c=mix(c,vec3(.93,.27,.06),smoothstep(.30,.62,heat));c=mix(c,vec3(1.,.70,.32),smoothstep(.60,.95,heat));c=mix(c,vec3(1.,.93,.76),smoothstep(.98,1.3,heat));
    float a=clamp((smoke*.62+.10+smoothstep(.04,.4,heat))*uA,0.,1.);gl_FragColor=vec4(c*a,a);}`;

  /* p place, n normal, b bones, r chance, m kind; g where it goes: x, y, leaves, lands */
  const FIG_V = `precision highp float;attribute vec3 p,n,b,r;attribute vec2 m;attribute vec4 g;
  uniform mat4 uM[15];uniform vec2 uO,uS,uP;uniform float uH,uT,uE,uD,uPass,uDpr,uFade,uGrow,uTall,uWhole,uKeep;uniform vec3 uTrail[7];uniform vec3 uGold;
  varying vec4 c;
  vec2 flow(vec2 q,float t){return vec2(sin(q.y*3.1+t*.9)+.55*sin(q.y*6.7-t*1.3+q.x*2.3)+.3*sin(q.y*13.1+q.x*5.+t),cos(q.x*2.7-t*.7)+.5*sin(q.x*5.9+t*1.1+q.y*3.1)+.28*cos(q.x*12.3-t*1.4));}
  vec3 trail(float a){float k=a*6.;vec3 o=uTrail[6];for(int i=0;i<6;i++){float f=float(i);if(k>=f&&k<f+1.)o=mix(uTrail[i],uTrail[i+1],k-f);}return o;}
  void main(){
    mat4 A=uM[int(b.x+.5)],B=uM[int(b.y+.5)];vec4 w=mix(A*vec4(p,1.),B*vec4(p,1.),b.z);vec3 N=normalize(mix((A*vec4(n,0.)).xyz,(B*vec4(n,0.)).xyz,b.z));
    float kind=m.x,s=uH/430.;vec2 q=vec2(w.x,-w.y+w.z*.07);float z=w.z;
    float grain=sin(p.x*41.+uT*.6+sin(p.y*23.-uT*.8)*1.7)*sin(p.y*31.-uT*.9+sin(p.z*37.)*1.6)*.5+.5;
    vec2 fl=flow(p.xy*vec2(5.,3.)+r.x*.25,uT);
    float hem=kind>2.5&&kind<3.5?m.y*m.y:smoothstep(.2,.02,p.y)*.35;
    q+=fl*(.0022+.012*hem);
    float loose=step(.86,r.y);q+=N.xy*vec2(1.,-1.)*loose*r.z*.02+fl*loose*.012;
    vec2 at=uO+q*uH;float al=1.,sz=1.;
    /* light: silver moon behind the left shoulder, gold from the lanterns, blue in the shade, an ember of red */
    float moon=pow(max(0.,dot(N,normalize(vec3(-.72,.6,.2)))),1.3),gold=pow(max(0.,dot(N,normalize(vec3(.86,.16,.4)))),1.5),rim=pow(1.-abs(N.z),2.2),low=max(0.,dot(N,normalize(vec3(-.35,-.55,.5))));
    vec3 col=vec3(.030,.022,.024)+vec3(.80,.76,.76)*(moon*.30)+vec3(1.,.40,.11)*(gold*.62+rim*.62)+vec3(1.,.74,.36)*pow(gold,3.)*.6+vec3(.72,.08,.04)*(low*.7+rim*.35);
    if(kind<.5||kind>2.5){float face=smoothstep(-.12,.2,N.z);al=face*mix(.45,1.,smoothstep(.0,.9,grain))*.17*mix(.35,1.,smoothstep(.02,.34,p.y));sz=mix(6.,13.,r.x*r.x);if(p.y>.86){sz*=.42;al=face*.42;float hair=max(smoothstep(.955,.972,p.y+n.z*-.012),smoothstep(.02,-.25,n.z)*smoothstep(.9,.925,p.y));col*=mix(1.,.42,hair);at+=fl*uH*.002*hair;}
      if(kind>2.5&&kind<3.5){col=col*.82+vec3(.02,.03,.05);al*=mix(1.,.5,m.y*r.z);at+=fl*uH*.016*hem;}
      if(kind>3.5){col=mix(col,vec3(.86,.20,.15),.62)*1.15;al*=uGrow*(.55+.45*sin(uT*9.+r.x*30.));}
      if(loose>.5){al*=.55;}}
    else if(kind<1.5){sz=mix(26.,64.,r.x);at+=fl*uH*.02+vec2(-.03,0.)*uH*r.z;al=.02;col=mix(vec3(.26,.20,.20),vec3(.52,.42,.40),r.y)*(.55+.6*moon)+vec3(.9,.6,.3)*gold*.3;}
    else{float a=m.y;vec3 T=trail(a);float e=uT-a*2.6;at=mix(uO,uO+T.xy,1.)+q*uH*T.z;
      vec2 f=flow(p.xy*vec2(4.,2.4)+vec2(0.,a*1.1),e*.8);
      at+=uH*(f*vec2(.085,.05)*a*(.5+a)+vec2(-.05*a-.06*a*a,-.10*a-.30*a*a));at+=(r.x-.5)*uH*.012*a;
      al=smoothstep(0.,.05,a)*pow(1.-a,1.4)*.2;sz=mix(4.,16.,a);
      col=mix(vec3(1.,.42,.12),vec3(.34,.27,.27),smoothstep(.0,.5,a));if(r.y>.75)col=mix(vec3(1.,.72,.34),vec3(.55,.12,.07),a);al*=uWhole;}
    if(kind<.5||kind>2.5){sz*=sqrt(uKeep);al*=mix(1.,1.25,step(1.5,uKeep));}
    /* leaving for the stone, or coming back out of it */
    float k=uD>0.?(uE-g.z)/(g.w-g.z):1.-(uE-g.z)/(g.w-g.z);
    if(kind<1.5||kind>2.5){ if(k>=1.){al=0.;}
      else if(k>0.){float e=pow(k,1.5)*(1.+.9*(1.-k)*k),v=1.-e,l=floor(r.z*6.),bell=sin(3.1416*e);
        vec2 c1=at+uTall*vec2(-.12+.03*l,-(.26+.10*l)-r.y*.1),c2=g.xy+uTall*vec2(-(.42-.07*l),-(.42+.08*l));
        vec2 f=flow(vec2(e*1.5+l*.7,l*1.3+r.x*.16),uT*.7+l);
        at=v*v*v*at+3.*v*v*e*c1+3.*v*e*e*c2+e*e*e*g.xy+f*bell*uTall*.085+(r.xy-.5)*bell*uTall*.07;
        float o=smoothstep(0.,.25,k);vec3 sm=l<1.?vec3(.80,.60,.34):l<2.?vec3(.46,.15,.13):l<3.?vec3(.32,.42,.60):vec3(.70,.75,.82);
        col=mix(col,mix(sm,vec3(.52,.55,.6),smoothstep(.5,1.,k)),o);al=mix(al,kind>.5&&kind<1.5?.045:(r.x>.93?.4:.085),o);if(kind<.5||kind>2.5)sz=mix(sz,r.x>.93?2.4:7.+15.*bell*r.x,o);z=mix(z,.5,o);} }
    if(uPass<.5){if(k>0.||loose>.5||(kind>3.5)||N.z<-.3)al=0.;else{sz=6.4;al=al>0.?1.:0.;at+=-N.xy*vec2(1.,-1.)*uH*.004;al*=smoothstep(-.1,.4,p.y);if(kind>2.5)al*=1.-smoothstep(.3,.8,m.y);else al*=smoothstep(.0,.55,p.y);sz*=sqrt(uKeep);if(p.y>.86)sz*=.7;col=vec3(.040,.050,.068)+col*.08;}}
    al*=uFade;
    vec2 px=(at-uP)*uDpr;gl_Position=al<=.002?vec4(3.,3.,3.,1.):vec4(px.x/uS.x*2.-1.,1.-px.y/uS.y*2.,-z*.6+(uPass<.5?.045:0.),1.);
    gl_PointSize=max(kind>.5&&kind<2.5?1.:1.25,sz*s*uDpr);c=vec4(col,al);}`;
  const FIG_F = 'precision highp float;varying vec4 c;uniform float uPass;void main(){float d=length(gl_PointCoord-.5)*2.;if(uPass<.5){if(d>.92)discard;float q=.9*smoothstep(.95,.1,d)*c.a;gl_FragColor=vec4(c.rgb*q,q);return;}float a=1.-d;if(a<=0.)discard;a=a*a*(3.-2.*a)*c.a;gl_FragColor=vec4(c.rgb*a,a*.82);}';

  const make = (v, f) => { const P = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(P, o); } gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P)); const U = {}, n = gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(P, i).name; U[k.replace('[0]', '')] = gl.getUniformLocation(P, k); } return { P, U, a: (k) => gl.getAttribLocation(P, k) }; };
  let haze, fig, quad, body, info;
  const setup = () => {
    haze = make(HAZE_V, HAZE_F); fig = make(FIG_V, FIG_F);
    quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    info = TT.figure(); body = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, body); gl.bufferData(gl.ARRAY_BUFFER, info.data, gl.STATIC_DRAW);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); S.ok = true;
  };
  S.age = 0;
  if (gl) {
    try { setup(); } catch (e) { console.warn('Smoke is off:', e.message); }
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); S.ok = false; });
    cv.addEventListener('webglcontextrestored', () => { S.age++; try { setup(); } catch (e) { S.ok = false; } });
  }
  const room = (w, h) => { if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); } gl.viewport(0, cv.height - h, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, cv.height - h, w, h); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); };
  const only = (n) => { for (let i = 0; i < 8; i++) i < n ? gl.enableVertexAttribArray(i) : gl.disableVertexAttribArray(i); };

  /* Haze over a scene. band: [line, reach up, reach down]; lights: [x, y, reach]. */
  S.haze = (ctx, W, H, time, band, amount, lights = [], seed = 1) => {
    if (!S.ok) return;
    const k = Math.min(0.42, 620 / Math.max(W, H)), w = Math.ceil(W * k), h = Math.ceil(H * k); room(w, h);
    const { P, U, a } = haze; gl.useProgram(P); gl.disable(gl.DEPTH_TEST); for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(a('a')); gl.vertexAttribPointer(a('a'), 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(U.uS, W, H); gl.uniform1f(U.uT, time); gl.uniform1f(U.uA, amount); gl.uniform1f(U.uSeed, seed); gl.uniform3f(U.uB, ...band);
    const l = new Float32Array(9); lights.slice(0, 3).forEach((q, i) => l.set(q, i * 3)); gl.uniform3fv(U.uL, l);
    gl.drawArrays(gl.TRIANGLES, 0, 3); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(cv, 0, 0, w, h, 0, 0, W, H);
  };

  /* Where every point goes when the figure leaves: four numbers each. */
  S.goals = (list) => ({ list, buf: null, age: -1 });
  S.total = () => { const i = TT.figure(); return i.solid + i.mist + i.wisp; };

  /* o: pose, poseAt(seconds ago), time, clock, dir, goals, box [x, y, w, h], tall, whole, fade, dpr, keep */
  S.figure = (ctx, o) => {
    const p = o.pose; if (!S.ok) return plain(ctx, o);
    const { P, U, a } = fig, [bx, by, bw, bh] = o.box, w = Math.ceil(bw * o.dpr), h = Math.ceil(bh * o.dpr); if (w < 2 || h < 2) return;
    if (o.goals.age !== S.age) { o.goals.buf = gl.createBuffer(); o.goals.age = S.age; gl.bindBuffer(gl.ARRAY_BUFFER, o.goals.buf); gl.bufferData(gl.ARRAY_BUFFER, o.goals.list, gl.STATIC_DRAW); }
    room(w, h); gl.useProgram(P); for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i);
    gl.bindBuffer(gl.ARRAY_BUFFER, body); [['p', 3, 0], ['n', 3, 3], ['b', 3, 6], ['r', 3, 9], ['m', 2, 12]].forEach(([k, n, at]) => { const i = a(k); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 56, at * 4); });
    gl.bindBuffer(gl.ARRAY_BUFFER, o.goals.buf); gl.enableVertexAttribArray(a('g')); gl.vertexAttribPointer(a('g'), 4, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(U.uM, false, TT.bones(p, o.time)); gl.uniform2f(U.uO, p.x, p.y); gl.uniform2f(U.uS, w, h); gl.uniform2f(U.uP, bx, by);
    const tr = new Float32Array(21); for (let i = 0; i < 7; i++) { const q = o.poseAt ? o.poseAt(i / 6 * 1.1) : p; tr.set([q.x - p.x, q.y - p.y, q.h / p.h], i * 3); } gl.uniform3fv(U.uTrail, tr);
    for (const [k, v] of [['uH', p.h], ['uT', o.time], ['uE', o.clock], ['uD', o.dir], ['uDpr', o.dpr], ['uFade', o.fade], ['uGrow', p.grow || 0], ['uTall', o.tall], ['uWhole', o.whole], ['uKeep', o.keep || 1]]) if (U[k]) gl.uniform1f(U[k], v);
    const solid = Math.floor(info.solid / (o.keep || 1));
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    if (o.whole > 0) { gl.disable(gl.DEPTH_TEST); gl.uniform1f(U.uPass, 1); gl.drawArrays(gl.POINTS, info.solid + info.mist, info.wisp); gl.enable(gl.DEPTH_TEST); }
    if (o.fade > 0.55) { gl.uniform1f(U.uPass, 0); gl.uniform1f(U.uFade, 1); gl.drawArrays(gl.POINTS, 0, solid); gl.uniform1f(U.uFade, o.fade); }
    gl.uniform1f(U.uPass, 1); gl.depthMask(false); gl.disable(gl.DEPTH_TEST);
    gl.drawArrays(gl.POINTS, info.solid, info.mist); gl.enable(gl.DEPTH_TEST);
    gl.drawArrays(gl.POINTS, 0, solid); gl.disable(gl.DEPTH_TEST);
    if (o.whole > 0) { gl.uniform1f(U.uFade, o.fade * 0.55); gl.drawArrays(gl.POINTS, info.solid + info.mist, info.wisp * 0.3 | 0); }
    ctx.drawImage(cv, 0, 0, w, h, bx, by, bw, bh);
  };

  /* Without a graphics card: the same body, fewer points, no wisps. */
  const plain = (ctx, o) => {
    const { data, solid } = TT.figure(), M = TT.bones(o.pose, o.time), p = o.pose, g = o.goals.list, s = Math.max(1, p.h / 230);
    for (let i = 0; i < solid; i += 9) {
      const d = i * 14; if (data[d + 12] > 3.5) continue; const A = data[d + 6] * 16, B = data[d + 7] * 16, w = data[d + 8], v = (r, n) => { const q = (m) => M[m + r] * data[d + n] + M[m + 4 + r] * data[d + n + 1] + M[m + 8 + r] * data[d + n + 2] + (n ? 0 : M[m + 12 + r]); return q(A) * (1 - w) + q(B) * w; };
      const nz = v(2, 3); if (nz < 0) continue; let k = (o.clock - g[i * 4 + 2]) / (g[i * 4 + 3] - g[i * 4 + 2]); if (o.dir < 0) k = 1 - k; if (k >= 1) continue; k = TT.smooth(0, 1, k);
      const l = 90 + 130 * Math.max(0, -v(0, 3) * 0.7 + v(1, 3) * 0.6), y = 120 * Math.max(0, v(0, 3)); ctx.globalAlpha = 0.6 * o.fade; ctx.fillStyle = `rgb(${l + y | 0},${l + y * 0.7 | 0},${l + 12 | 0})`;
      ctx.fillRect(TT.lerp(p.x + v(0, 0) * p.h, g[i * 4], k), TT.lerp(p.y - v(1, 0) * p.h, g[i * 4 + 1], k) - Math.sin(k * 3.14) * o.tall * 0.3, s, s);
    }
    ctx.globalAlpha = 1;
  };
}
/* HADES: the two places the fire burns. A canvas with data-fire="gate" is the way in;
   data-fire="room" is the low fire behind the control room. */
{
  const TT = window.HadesFire, { lerp, smooth, clamp } = TT;

  /* The stone arch, lit from inside. */
  const arch = (W, H, dpr, A) => {
    const c = TT.canvas(W * dpr, H * dpr), g = c.getContext('2d'), r = TT.rng(9), { x, y, w, h } = A, R = w / 2, t = w * 0.24, top = y - h + R; g.scale(dpr, dpr);
    const block = (pts, k) => { g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); const l = 15 + r() * 11; g.fillStyle = `rgb(${l + 5},${l},${l + 1})`; g.fill(); g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineWidth = 1.6; g.stroke(); };
    for (const d of [-1, 1]) { let b = y; while (b > top + 1) { const s = Math.min(b - top, h * (0.075 + r() * 0.05)); const o = () => (r() - 0.5) * 3; block([[x + d * R, b], [x + d * (R + t) + o(), b], [x + d * (R + t) + o(), b - s], [x + d * R, b - s]]); b -= s; } }
    const n = 13; for (let i = 0; i < n; i++) { const a = Math.PI * i / n, b = Math.PI * (i + 1) / n, key = i === 6, o = R + t * (key ? 1.24 : 1 + (r() - 0.5) * 0.05), p = (q, m) => [x - Math.cos(q) * m, top - Math.sin(q) * m], m = (a + b) / 2; block([p(a, R), p(a, o), p(m, o * 1.012), p(b, o), p(b, R), p(m, R)]); }
    g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 2600; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,190,150,.035)' : 'rgba(0,0,0,.16)'; g.fillRect(x + (r() - 0.5) * (w + t * 2.6), y - r() * h * 1.3, 1 + r() * 5, 0.7 + r() * 2); }
    /* firelight runs along the inner faces */
    const edge = (wide, col, a) => { g.strokeStyle = col; g.globalAlpha = a; g.lineWidth = wide; g.beginPath(); g.moveTo(x - R, y); g.lineTo(x - R, top); g.arc(x, top, R, Math.PI, 0); g.lineTo(x + R, y); g.stroke(); g.globalAlpha = 1; };
    for (let i = 7; i > 0; i--) edge(t * 0.16 * i, '#d83a12', 0.085); edge(5, '#ff8a3d', 0.5); edge(1.8, '#ffd9a0', 0.75);
    const f = g.createLinearGradient(0, y - h * 0.4, 0, y); f.addColorStop(0, 'rgba(10,6,6,0)'); f.addColorStop(1, 'rgba(10,6,6,.6)'); g.fillStyle = f; g.fillRect(0, 0, W, H);
    return c;
  };

  const embers = (n, seed) => {
    const r = TT.rng(seed), E = Array.from({ length: n }, () => [r(), r(), 0.035 + r() * 0.075, r() * 6.3, 0.5 + r() * r() * 2, r()]);
    return (ctx, W, H, time, focus, a = 1) => {
      ctx.globalCompositeOperation = 'lighter';
      for (const [u, v, s, p, z, q] of E) {
        const k = (v + time * s) % 1, x0 = focus ? lerp(u * W, focus[0] + (u - 0.5) * focus[1], q > 0.35 ? 1 : 0) : u * W, x = x0 + Math.sin(k * 7 + p) * 26 + Math.sin(k * 17 + p * 2) * 9 + k * k * 70 * (u - 0.4), y = (focus ? focus[2] : H) - k * H * 0.95 + 10;
        const l = smooth(0, 0.08, k) * Math.pow(1 - k, 1.3) * (0.6 + 0.4 * Math.sin(time * 6 + p * 9)) * a; if (l < 0.02) continue;
        TT.stamp(ctx, '#ff4a14', x, y, z * 7, 0.42 * l); TT.stamp(ctx, k < 0.35 ? '#ffe2ac' : '#ff9a4a', x, y, z * 1.9, l);
      }
      ctx.globalCompositeOperation = 'source-over';
    };
  };

  const SCENES = {
    gate(cv) {
      const ctx = cv.getContext('2d'); let W = 0, H = 0, dpr = 1, A, stone, goals, keep = 1; const sparks = embers(95, 4);
      const fit = () => { W = cv.clientWidth; H = cv.clientHeight; if (!W || !H) return; dpr = TT.dpr(W); cv.width = W * dpr; cv.height = H * dpr; const wide = W > 820, h = Math.min(H * (wide ? 0.57 : 0.36), W * (wide ? 0.5 : 0.8)); A = { x: W * (wide ? 0.355 : 0.6), y: H * (wide ? 0.69 : 0.49), w: h * 0.56, h }; stone = arch(W, H, dpr, A); goals = goals || TT.smoke.goals(new Float32Array(TT.smoke.total() * 4).fill(1e6).map((v, i) => (i % 4 === 3 ? 2e6 : v))); s.touch(); };
      const pose = (time) => ({ x: A.x + A.w * 0.02, y: A.y + A.h * 0.055, h: A.h * 0.74, lean: 0.01, yaw: 0.5 + 0.05 * Math.sin(time * 0.35), walk: 0.13, gait: 0.12, bow: 0.1 + 0.06 * Math.sin(time * 0.27), grow: 0, look: 0.12 * Math.sin(time * 0.21) });
      const s = TT.scene(cv, (now) => {
        if (!A) return; const time = TT.motion.on ? now : 4; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (s.cost > 34 && keep < 3) { keep++; s.cost = 18; }
        ctx.fillStyle = '#0b0707'; ctx.fillRect(0, 0, W, H);
        const cy = A.y - A.h * 0.36;
        TT.smoke.haze(ctx, W, H, time, [H, H * 0.55, 0.42], 0.95, [[A.x, cy, A.h * 0.5]], 3);
        /* the heart of the fire, seen through the arch */
        ctx.save(); ctx.beginPath(); const R = A.w / 2, top = A.y - A.h + R; ctx.moveTo(A.x - R, A.y); ctx.lineTo(A.x - R, top); ctx.arc(A.x, top, R, Math.PI, 0); ctx.lineTo(A.x + R, A.y); ctx.closePath(); ctx.clip();
        ctx.fillStyle = '#160605'; ctx.fillRect(A.x - R, A.y - A.h, A.w, A.h); TT.smoke.haze(ctx, W, H, time * 1.15 + 20, [A.y, A.h * 0.6, 0.45], 1, [[A.x, A.y + A.h * 0.02, A.h * 0.5], [A.x - A.w * 0.1, A.y - A.h * 0.5, A.h * 0.2]], 9); ctx.restore();
        ctx.drawImage(stone, 0, 0, W, H);
        ctx.globalCompositeOperation = 'lighter'; TT.stamp(ctx, '#e2470f', A.x, cy, A.h * 0.95, 0.20 + 0.03 * Math.sin(time * 5.1) * Math.sin(time * 2.3)); ctx.save(); ctx.translate(A.x, A.y + A.h * 0.05); ctx.scale(1, 0.15); TT.stamp(ctx, '#ff6a20', 0, 0, A.h * 0.72, 0.55); ctx.restore(); ctx.globalCompositeOperation = 'source-over';
        const p = pose(time), m = p.h * 0.7, bx = Math.max(0, p.x - m), by = Math.max(0, p.y - p.h * 1.5);
        ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1, 0.15); const f = ctx.createRadialGradient(0, 0, 0, 0, 0, p.h * 0.34); f.addColorStop(0, 'rgba(5,2,2,.9)'); f.addColorStop(1, 'rgba(5,2,2,0)'); ctx.fillStyle = f; ctx.beginPath(); ctx.arc(0, 0, p.h * 0.34, 0, 7); ctx.fill(); ctx.restore();
        TT.smoke.figure(ctx, { pose: p, poseAt: () => p, time, clock: 0, dir: 1, goals, box: [bx, by, Math.min(W, p.x + m) - bx, Math.min(H, p.y + p.h * 0.1) - by], tall: p.h, whole: 1, fade: 1, dpr, keep });
        sparks(ctx, W, H, time, [A.x, A.w * 1.5, A.y + 10]);
      });
      const ro = new ResizeObserver(fit); ro.observe(cv);
    },
    /* The figure walks out of the fire once, then stands and waits. It fills the
       element marked data-fire-spot beside the canvas. */
    walk(cv) {
      const ctx = cv.getContext('2d'); let W = 0, H = 0, dpr = 1, A = null, goals, keep = 1, t0 = 0; const sparks = embers(80, 21), LONG = 7.5;
      const fit = () => { W = cv.clientWidth; H = cv.clientHeight; const spot = cv.parentElement.querySelector('[data-fire-spot]'); if (!W || !H || !spot) return; dpr = TT.dpr(W); cv.width = W * dpr; cv.height = H * dpr; const a = cv.getBoundingClientRect(), b = spot.getBoundingClientRect(); A = { x: b.left - a.left + b.width * 0.52, y: b.bottom - a.top - b.height * 0.03, h: Math.min(b.height * 0.94, b.width * 1.5) }; goals = goals || TT.smoke.goals(new Float32Array(TT.smoke.total() * 4).fill(1e6).map((v, i) => (i % 4 === 3 ? 2e6 : v))); s.touch(); };
      const at = (e, time) => { const k = clamp(e / LONG), q = 1 - (1 - k) * (1 - k), z = 0.3 / (1 - 0.7 * q), n = (z - 0.3) / 0.7, go = 1 - smooth(0.8, 1, k); return { x: A.x + (1 - n) * A.h * 0.16, y: A.y - (1 - n) * A.h * 0.2, h: A.h * z, lean: 0.01 + 0.04 * go, yaw: -0.42 + 0.03 * Math.sin(time * 0.35), walk: 0.13 + q * 5, gait: Math.max(0.1, go), bow: 0.04 * (1 - go), grow: 0, look: 0.1 * Math.sin(time * 0.23) * (1 - go) }; };
      const s = TT.scene(cv, (now) => {
        if (!A) return; const time = TT.motion.on ? now : 4; t0 = t0 || now; const e = TT.motion.on ? now - t0 : LONG;
        s.busy = e < LONG; if (s.cost > 34 && keep < 3) { keep++; s.cost = 18; }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#0c0808'; ctx.fillRect(0, 0, W, H);
        TT.smoke.haze(ctx, W, H, time, [A.y, A.h * 0.8, 0.2], 0.95, [[A.x + A.h * 0.12, A.y - A.h * 0.02, A.h * 0.5], [A.x + A.h * 0.3, A.y - A.h * 0.3, A.h * 0.24]], 13);
        const p = at(e, time), fade = smooth(0, 1.6, e), m = p.h * 0.75, bx = Math.max(0, p.x - m), by = Math.max(0, p.y - p.h * 1.5);
        ctx.globalCompositeOperation = 'lighter'; TT.stamp(ctx, '#e2470f', A.x + A.h * 0.1, A.y - A.h * 0.3, A.h * 0.95, 0.2); ctx.globalCompositeOperation = 'source-over';
        ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1, 0.14); const f = ctx.createRadialGradient(0, 0, 0, 0, 0, p.h * 0.34); f.addColorStop(0, `rgba(5,2,2,${0.9 * fade})`); f.addColorStop(1, 'rgba(5,2,2,0)'); ctx.fillStyle = f; ctx.beginPath(); ctx.arc(0, 0, p.h * 0.34, 0, 7); ctx.fill(); ctx.restore();
        TT.smoke.figure(ctx, { pose: p, poseAt: (u) => at(Math.max(0, e - u), time), time, clock: 0, dir: 1, goals, box: [bx, by, Math.min(W, p.x + m) - bx, Math.min(H, p.y + p.h * 0.1) - by], tall: p.h, whole: 1, fade, dpr, keep });
        sparks(ctx, W, H, time, [A.x, A.h * 1.1, A.y + 10]);
      });
      const ro = new ResizeObserver(fit); ro.observe(cv);
    },
    room(cv) {
      const ctx = cv.getContext('2d'); let W = 0, H = 0; const sparks = embers(42, 11);
      const fit = () => { W = cv.clientWidth; H = cv.clientHeight; if (!W || !H) return; cv.width = W; cv.height = H; s.touch(); };
      const s = TT.scene(cv, (now) => {
        if (!W) return; const time = TT.motion.on ? now * 0.7 : 4; ctx.fillStyle = '#0d0808'; ctx.fillRect(0, 0, W, H);
        TT.smoke.haze(ctx, W, H, time, [H * 1.02, H * 0.42, 0.40], 0.85, [[W * 0.9, H * 1.12, H * 0.34]], 5);
        sparks(ctx, W, H, time, null, 0.85);
      });
      const ro = new ResizeObserver(fit); ro.observe(cv);
    }
  };
  const find = () => document.querySelectorAll('canvas[data-fire]').forEach((c) => { if (c.fireLit) return; c.fireLit = true; SCENES[c.dataset.fire]?.(c); });
  const watch = new MutationObserver(find); watch.observe(document.documentElement, { childList: true, subtree: true }); find();
}
