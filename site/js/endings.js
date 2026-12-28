/* The three ways out, each worked out from the seconds since it was chosen. */
{
  const TT = window.TT, { lerp, clamp, smooth, soft } = TT, C = TT.C;
  TT.ENDING = { revive: 3.6, sell: 5, retire: 4.2 };

  class Ending {
    constructor(kind, arrival, L) {
      this.kind = kind; this.act = arrival; this.L = L; const r = TT.rng(31), s = L.sh;
      this.S = { ...arrival.S, threads: TT.threads(arrival.S.kind, L.W < 600 ? 30 : 42, 53) };
      this.side = { x: L.x - s * 0.62, y: L.y + 2, h: s * 0.6 };
      /* a few lights that leave the trace and take their place far down the hall */
      this.lights = Array.from({ length: 18 }, (_, i) => [L.x + (r() - 0.5) * s * 0.3, L.y - s * (0.08 + r() * 0.36), L.vx + (r() - 0.5) * L.W * 0.5 * (0.2 + r()), L.hy - 2 - r() * s * 0.05, r() * 1.2, r() * 6.3]);
    }

    /* Out of the glass and standing beside it; for a sale, on down the hall to the light at the far end. */
    pose(e) {
      const { L, side } = this, p = { ...side, lap: 0, away: 0 };
      if (this.kind !== 'sell') return p;
      const k = soft(1.9, 4.8, e), [fx, fy] = L.light;
      p.x = lerp(side.x, fx, k * k * (3 - 2 * k)); p.y = lerp(side.y, fy, k); p.h = side.h * lerp(1, 0.1, k); p.away = smooth(0.86, 1, k);
      return p;
    }

    /* What the ending does to the monolith's own light. Call before the monolith is drawn. */
    mood(e) {
      const { act, kind } = this;
      act.bright = kind === 'retire' ? 0 : 0.9 * smooth(0, 0.35, e) * (1 - 0.7 * smooth(1.5, 2.6, e));
      act.glow = kind === 'retire' ? lerp(1, 0.42, smooth(0.2, 2.4, e)) : 1;
    }

    draw(ctx, e, time) {
      const { L, kind } = this;
      if (kind === 'retire') return this.rest(ctx, e, time);
      const p = this.pose(e), vis = 1 - p.away;
      if (kind === 'sell') { const [lx, ly] = L.light, a = smooth(0.6, 2, e) * (0.7 + 0.5 * p.away); ctx.globalCompositeOperation = 'lighter'; TT.light(ctx, C.gold, lx, ly, L.sh * (0.22 + 0.12 * p.away), L.sh * 0.1, 0.6 * a); TT.light(ctx, C.ink, lx, ly, L.sh * 0.04, L.sh * 0.04, a); ctx.globalCompositeOperation = 'source-over'; }
      /* the threads lift out of the glass and wind back into an agent, with no fault left in how it moves */
      TT.figure(ctx, this.S, p, { time, k: (th) => 1 - smooth(0.3 + th.late, 1.7 + th.late, e), kk: 1 - smooth(0.5, 1.8, e), fade: smooth(0.15, 0.9, e) * vis, whole: smooth(0.6, 2, e), gilt: 1, clean: true, keep: p.h < L.sh * 0.2 ? 3 : 1 });
    }

    rest(ctx, e, time) {
      ctx.globalCompositeOperation = 'lighter';
      for (const [x, y, fx, fy, wait, ph] of this.lights) {
        const u = clamp((e - 0.4 - wait) / 2.6); if (u <= 0) continue;
        const k = u * u * (3 - 2 * u), px = lerp(x, fx, k * k), py = lerp(y, fy, k) - Math.sin(k * Math.PI) * this.L.sh * 0.3, size = lerp(7, 3, k), calm = u < 1 ? 1 : 0.8 + 0.2 * Math.sin(time * 0.9 + ph);
        TT.light(ctx, k > 0.7 ? C.blue : C.gold, px, py, size * 2.2, size * 2.2, 0.6 * calm); TT.light(ctx, C.ink, px, py, size * 0.5, size * 0.5, calm);
      }
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  TT.Ending = Ending;
}
