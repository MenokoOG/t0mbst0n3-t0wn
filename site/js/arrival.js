/* The arrival. Every frame is worked out from the time alone, so the slider
   can stop it anywhere and run it backwards. */
{
  const TT = window.TT, { lerp, clamp, smooth } = TT, C = TT.C, TAU = Math.PI * 2;
  const T = (TT.T = { drift: 0, apart: 6.9, stone: 8.7, carve: 10.0, rest: 11.0, crumble: 11.8, green: 12.35, end: 13.9 });
  const { Z0, ZFAR, TALL } = TT.HALL, R = 1.25;

  class Arrival {
    /* L is a view from TT.view, with the plot at L.x, L.y and a monolith L.sh tall. */
    constructor(L, failure, dpr) {
      this.L = L; this.f = failure; this.dpr = dpr; this.keep = 1; this.glow = 1; this.bright = 0;
      const kind = failure.family, sh = TT.SHAPES[kind], s = L.sh, pad = Math.ceil(s * 0.1), w = Math.ceil(sh.w * s + pad * 2), h = Math.ceil(sh.h * s + pad * 2);
      const one = (edge) => { const c = TT.canvas(w * dpr, h * dpr), g = c.getContext('2d'); g.scale(dpr, dpr); TT.mono(g, kind, w / 2, h - pad, s, { side: -1, edge, hy: h - pad - TT.HALL.EYE * L.unit }); return c; };
      const below = (src) => { const c = TT.canvas(src.width, L.under * dpr), g = c.getContext('2d'); g.translate(0, (h - pad) * dpr); g.scale(1, -1); g.drawImage(src, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; const q = g.createLinearGradient(0, 0, 0, c.height); q.addColorStop(0, 'rgba(0,0,0,.34)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, c.width, c.height); return c; };
      const silver = one(C.blue), gold = one(C.gold);
      this.face = { silver, gold, under: below(silver), underGold: below(gold), w, h, pad, sh };
      this.S = { x: L.x, y: L.y, s, kind, fault: failure.id, threads: TT.threads(kind, L.W < 600 ? 42 : 58) };
      this.lines = TT.linesFor(failure);
    }

    /* Where it is, from the time alone. The fault lives in this path. */
    pose(time, turn) {
      const L = this.L, k = clamp(time / T.apart), id = this.f.id; let e, dX = 0, dZ = 0, lap = 0;
      if (turn != null) { e = 0.705; lap = 1; dX = R * Math.sin(turn); dZ = R * (1 - Math.cos(turn)); } /* waiting at the gate, going round */
      else if (id === 'runaway') { /* it circles and comes back to where it was */
        e = lerp(0, 0.7, smooth(0, 0.36, k)) + 0.06 * smooth(0.34, 0.84, k) + 0.24 * smooth(0.82, 1, k);
        const a = smooth(0.34, 0.88, k) * TAU * 2; lap = smooth(0.34, 0.42, k) * (1 - smooth(0.8, 0.88, k));
        dX = R * lap * Math.sin(a); dZ = R * lap * (1 - Math.cos(a));
      } else if (id === 'stuck') { /* one step forward, and the same step again */
        e = lerp(0, 0.5, smooth(0, 0.32, k)) + 0.06 * smooth(0.3, 0.84, k) + 0.44 * smooth(0.82, 1, k);
        if (k > 0.3 && k < 0.84) { lap = (0.5 - 0.5 * Math.cos((k - 0.3) / 0.54 * 4 * TAU)) * smooth(0.3, 0.36, k) * (1 - smooth(0.8, 0.84, k)); e += 0.15 * lap; }
      } else e = lerp(smooth(0, 1, k), 1 - Math.pow(1 - k, 2.3), 0.5);
      const Z = 1 / lerp(1 / ZFAR, 1 / Z0, e) + dZ, X = lerp(L.lane, L.Xh, smooth(0.5, 1, e)) + dX, [x, y, sc] = TT.project(L, X, Z);
      return { x, y, h: TALL * sc, lap };
    }
    /* The moment in the arrival that matches a given place on the circle. */
    match(angle) { const want = ((angle % TAU) + TAU) % TAU; let best = 3, gap = 9; for (let k = 0.44; k < 0.74; k += 0.002) { const a = (smooth(0.34, 0.88, k) * TAU * 2) % TAU, d = Math.min(Math.abs(a - want), TAU - Math.abs(a - want)); if (d < gap) { gap = d; best = k * T.apart; } } return best; }

    /* Before it is let in, it circles on the spot. angle runs on and on. */
    wait(ctx, angle, time) {
      const at = (a) => this.pose(0, a);
      TT.figure(ctx, this.S, at(angle), { time, k: 0, kk: 0, fade: 1, whole: 1, hint: true, keep: this.keep, trail: (ago) => at(angle - ago * 1.9) });
    }

    draw(ctx, t, time) {
      const { L, face, S } = this, s = L.sh, { w, h, pad } = face, g = ctx;
      const land = clamp((t - (T.stone - 0.62)) / 1.86), gilt = smooth(T.green, T.green + 1.1, t);
      if (land > 0) {
        const x0 = L.x - w / 2, y0 = L.y - h + pad, rise = (h - pad) * land + (land >= 1 ? pad : 0);
        g.globalAlpha = land; g.drawImage(face.under, x0, L.y + 3, w, L.under); if (gilt > 0) { g.globalAlpha = gilt; g.drawImage(face.underGold, x0, L.y + 3, w, L.under); } g.globalAlpha = 1;
        g.save(); g.beginPath(); g.rect(x0, L.y + pad - rise, w, rise); g.clip(); /* the glass sets from the floor up */
        g.drawImage(face.silver, x0, y0, w, h); if (gilt > 0) { g.globalAlpha = gilt; g.drawImage(face.gold, x0, y0, w, h); }
        g.restore();
        if (land < 1) { g.globalCompositeOperation = 'lighter'; TT.light(g, C.blue, L.x, L.y - (h - pad) * land, face.sh.w * s * 0.8, 5, 0.9); g.globalCompositeOperation = 'source-over'; }
      }
      TT.figure(g, S, this.pose(t), { time, k: (th) => smooth(T.apart + th.late, T.apart + th.late + 1.25, t), kk: smooth(T.apart + 0.2, T.apart + 1.4, t), fade: smooth(0, 1.3, t), whole: 1 - smooth(T.apart, T.apart + 1.7, t), land, gilt, known: t >= T.green, hint: t > 1.6, glow: lerp(1, this.glow, land), keep: this.keep, trail: (ago) => this.pose(Math.max(0, t - ago)) });
      if (t > T.carve) {
        const all = ['Not known', 'yet', ...this.lines];
        TT.etch(g, S, ['Not known', 'yet'], all, clamp((t - T.carve) / 0.78), 1 - clamp((t - T.crumble) / 0.5), C.blue);
        TT.etch(g, S, this.lines, all, clamp((t - T.green - 0.15) / 0.95), 1, C.gold);
      }
      const warm = gilt * this.glow + this.bright;
      if (warm > 0) { g.globalCompositeOperation = 'lighter'; TT.light(g, C.gold, L.x, L.y, s * 0.7, s * 0.045, 0.55 * warm); TT.light(g, C.gold, L.x, L.y - s * 0.5, s * 0.5, s * 0.75, 0.1 * warm); g.globalCompositeOperation = 'source-over'; }
    }
  }
  TT.Arrival = Arrival;
}
