/* The three ways out, each worked out from the seconds since it was chosen. */
{
  const TT = window.TT;
  const { lerp, clamp, smooth, soft } = TT;
  TT.ENDING = { revive: 3.6, sell: 5, retire: 4.2 };

  class Ending {
    constructor(kind, arrival, L) {
      this.kind = kind; this.act = arrival; this.L = L; const r = TT.rng(31);
      const { stone } = arrival, [cx, cy] = stone.corner(L.x, L.y);
      const n = TT.smoke.total(), G = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { let x, y; do { x = stone.pad + r() * stone.w; y = stone.pad + r() * stone.h; } while (stone.mask[Math.round(y * stone.dpr) * stone.cw + Math.round(x * stone.dpr)] < 0.5); const go = 0.2 + (1 - stone.threshold(x, y)) * 0.7 + r() * 0.3; G.set([cx + x, cy + y, go, go + 1.25], i * 4); }
      this.goals = TT.smoke.goals(G);
      this.stars = Array.from({ length: 26 }, (_, i) => [L.x + (r() - 0.5) * stone.w * 0.8, L.y - stone.h * (0.35 + r() * 0.6), L.W * (0.06 + 0.88 * ((i * 0.618) % 1)), L.H * (0.04 + 0.2 * r()), r() * 1.1, r() * 6.3]);
      this.grass = TT.world.grass({ count: 150, x0: L.x - stone.w * 0.62, x1: L.x + stone.w * 0.62, y0: L.y - 2, y1: L.y + 9, h: L.sh * 0.17, seed: 12, w: 1.6, tone: ['#23282c', '#3d454a', '#6a737a'] });
    }

    pose(e, time) {
      const L = this.L, h = L.agent.h, p = { x: L.agent.x1, y: L.y, h, lean: 0.03, yaw: Math.PI / 2 - 0.75, bow: 0, gait: 0, walk: 0.12, grow: 0 };
      if (this.kind === 'revive') { p.bow = 0.9 * (1 - smooth(1.7, 3, e)); p.lean = 0.02; return p; }
      const k = soft(1.75, 4.7, e), R = L.road, i = Math.min(R.length - 2, Math.floor(k * (R.length - 1))), u = k * (R.length - 1) - i, m = (a) => { const q = (j) => R[clamp(j, 0, R.length - 1)][a], p0 = q(i - 1), p1 = q(i), p2 = q(i + 1), p3 = q(i + 2); return 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u); };
      p.x = m(0); p.y = m(1); p.h = h * m(2); p.walk = 0.12 + k * 7; p.gait = smooth(0.005, 0.05, k); p.yaw += 1.5 * smooth(0, 0.12, k); p.lean = 0.05; p.away = smooth(0.88, 1, k); p.k = k;
      return p;
    }

    /* What the ending does to the stone's own light. Call before the stone is drawn. */
    mood(e) {
      const { act, kind } = this;
      act.bright = kind === 'retire' ? 0 : 0.95 * smooth(0, 0.35, e) * (1 - 0.72 * smooth(1.5, 2.6, e));
      act.glow = kind === 'retire' ? lerp(1, 0.42, smooth(0.2, 2, e)) : 1;
    }

    draw(ctx, e, time) {
      const { L, kind } = this;
      if (kind === 'retire') return this.rest(ctx, e, time);
      const p = this.pose(e, time), h = p.h, vis = 1 - (p.away || 0), made = smooth(0.9, 2, e);
      ctx.globalCompositeOperation = 'lighter';
      if (kind === 'sell') { const [lx, ly] = L.light, a = smooth(0.6, 2, e) * (0.75 + 0.5 * (p.away || 0)); TT.stamp(ctx, '#e2b45c', lx, ly, L.sh * (0.2 + 0.12 * (p.away || 0)), 0.5 * a); TT.stamp(ctx, '#fff3dc', lx, ly, L.sh * 0.045, a); }
      TT.stamp(ctx, '#e2b45c', p.x, p.y - h * 0.6, h * 0.7, 0.16 * made * vis); ctx.globalCompositeOperation = 'source-over';
      const early = e < 2.6, x = Math.max(0, p.x - h * 0.8), right = Math.min(L.W, early ? L.x + L.sh : p.x + h * 0.8), top = Math.max(0, early ? L.y - L.sh * 2 : p.y - h * 1.5);
      TT.smoke.figure(ctx, { pose: p, poseAt: (u) => this.pose(Math.max(1.75, e - u), time), time, clock: e, dir: -1, goals: this.goals, box: [x, top, Math.max(1, right - x), Math.min(L.H, (early ? L.y : p.y) + h * 0.12) - top], tall: L.agent.h, whole: made * vis, fade: vis, dpr: this.act.dpr, keep: h < L.agent.h * 0.5 ? 3 : 1 });
    }

    rest(ctx, e, time) {
      this.grass(ctx, time, smooth(0.3, 3.4, e));
      ctx.globalCompositeOperation = 'lighter';
      for (const [x, y, sx, sy, wait, ph] of this.stars) {
        const u = clamp((e - 0.3 - wait) / 2.6); if (u <= 0) continue;
        const k = u * u * (3 - 2 * u), px = lerp(x, sx, k * k) + Math.sin(u * 5 + ph) * 12 * (1 - k), py = lerp(y, sy, k), tw = u < 1 ? 1 : 0.72 + 0.28 * Math.sin(time * 1.6 + ph);
        TT.stamp(ctx, k > 0.75 ? '#cfd6ff' : '#e2b45c', px, py, lerp(9, 11, k), 0.6 * tw); TT.stamp(ctx, '#fff3dc', px, py, 2.6, tw);
      }
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  TT.Ending = Ending;
}
