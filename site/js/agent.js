/* The agent: a human figure made of smoke. The body is sculpted once as a set of
   smooth volumes, sampled into points, then posed by a small skeleton. The faults
   show in how it moves. js/smoke.js draws it. */
{
  const TT = window.TT;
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
