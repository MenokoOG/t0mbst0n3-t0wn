/* The arrival. Every frame is worked out from the time alone, so the slider
   can stop it anywhere and run it backwards. */
{
  const TT = window.TT;
  const { lerp, clamp, smooth, soft } = TT;
  const T = (TT.T = { drift: 0, apart: 6.9, stone: 8.7, carve: 10.0, rest: 11.0, crumble: 11.8, green: 12.35, end: 13.9 });

  const WHITE = '#fff0cf';

  class Arrival {
    constructor(L, failure, dpr) {
      this.L = L; this.f = failure; this.dpr = dpr; this.keep = 1;
      this.stone = new TT.Stone(failure.family, L.sh, dpr, 6);
      this.unknown = this.stone.words(['Not known', 'yet']);
      this.known = this.stone.words(failure.lines, '#fff6e2');
      this.plan();
    }

    pose(t) { return TT.pose(this.f.id, this.L.agent, t); }

    /* Give each point of the figure a grain of the stone. The lowest grains land first,
       and the smoke lifts off the head and shoulders last. */
    plan() {
      const { stone, L } = this, r = TT.rng(23), n = TT.smoke.total(), G = new Float32Array(n * 4), [cx, cy] = stone.corner(L.x, L.y), D = TT.figure().data;
      for (let i = 0; i < n; i++) {
        let x, y; do { x = stone.pad + r() * stone.w; y = stone.pad + r() * stone.h; } while (stone.mask[Math.round(y * stone.dpr) * stone.cw + Math.round(x * stone.dpr)] < 0.5);
        const th = stone.threshold(x, y), go = T.apart + 0.1 + 1.0 * D[i * 14 + 1] + r() * 0.6;
        G.set([cx + x, cy + y, go, Math.max(T.stone - 0.62 + th * 1.86, go + 1.1)], i * 4);
      }
      this.goals = TT.smoke.goals(G);
    }

    /* Before it is let in, it circles on the spot. angle runs on and on. */
    wait(ctx, angle, time) {
      const L = this.L.agent, w = (a) => { const q = TT.pose('runaway', L, TT.DRIFT * 0.6), c = TT.pose('runaway', L, TT.DRIFT * 0.36), h = L.h, z = 0.4; c.k = 0.8; return { ...q, h, x: this.rest + Math.sin(a) * z * h, y: L.y - (1 - Math.cos(a)) * z * 0.2 * h, yaw: (L.yaw ?? Math.PI / 2 - 0.55) + a, walk: a * z / 0.72, bow: 0, gait: 1, lean: 0.08 }; };
      this.points(ctx, 3, time, w(angle), (ago) => w(angle - ago * 1.9));
    }
    get rest() { return lerp(this.L.agent.x0, this.L.agent.x1, 0.8); }
    /* The moment in the arrival that matches a given place on the circle. */
    match(angle) { const want = angle % (Math.PI * 2); let best = 3, gap = 9; for (let t = TT.DRIFT * 0.4; t < TT.DRIFT * 0.86; t += 0.01) { const d = Math.abs(this.pose(t).turn - want); if (d < gap) { gap = d; best = t; } } return best; }

    lantern(t) { return smooth(T.carve + 0.35, T.rest + 0.1, t) * (this.glow ?? 1); }

    draw(ctx, t, time) {
      const { L, stone } = this, s = L.x;
      const land = clamp((t - (T.stone - 0.62)) / 1.86);
      /* shadow and the soft light the agent throws on the ground */
      if (land > 0) { ctx.save(); ctx.translate(s, L.y + 1); ctx.scale(1, 0.13); const f = ctx.createRadialGradient(0, 0, 0, 0, 0, stone.w * 0.95); f.addColorStop(0, `rgba(3,3,12,${0.75 * smooth(0, 0.3, land)})`); f.addColorStop(1, 'rgba(3,3,12,0)'); ctx.fillStyle = f; ctx.beginPath(); ctx.arc(0, 0, stone.w * 0.95, 0, 7); ctx.fill(); ctx.restore(); }
      const lit = this.lantern(t);
      if (land > 0) {
        stone.put(ctx, land >= 1 ? stone.purple : stone.reveal('up', land * 0.99), s, L.y);
        const turn = clamp((t - T.green) / 1.2);
        if (turn > 0) stone.put(ctx, turn >= 1 ? stone.green : stone.reveal('out', turn), s, L.y);
        if (lit > 0) { ctx.globalCompositeOperation = 'lighter'; stone.put(ctx, stone.warm, s, L.y, lit * (1 - 0.45 * turn) * (0.86 + 0.06 * Math.sin(time * 7.3) * Math.sin(time * 3.1))); ctx.globalCompositeOperation = 'source-over'; }
        this.words(ctx, t);
        const vein = 0.35 * smooth(0.5, 1, land) * (1 - smooth(T.rest, T.rest + 1, t)) + 0.12 + 0.08 * Math.sin(time * 1.3);
        if (land >= 1) { ctx.globalCompositeOperation = 'lighter'; stone.put(ctx, stone.vein, s, L.y, clamp(vein + (this.bright || 0))); ctx.globalCompositeOperation = 'source-over'; }
      }
      if (t < T.rest + 0.2) this.points(ctx, t, time);
      return lit;
    }

    words(ctx, t) {
      const { stone, L, unknown: U, known: K } = this, [cx, cy] = stone.corner(L.x, L.y), W = stone.cw / stone.dpr, H = stone.ch / stone.dpr;
      const show = (w, from, to) => { if (to <= from) return; ctx.save(); ctx.beginPath(); ctx.rect(cx + from, cy, to - from, H); ctx.clip(); ctx.drawImage(w.canvas, cx, cy, W, H); ctx.restore(); };
      const span = (w, k) => lerp(w.x0 - 2, w.x1 + 2, k);
      const sparks = (w, k, seed) => { /* light at the cutting edge */
        if (k <= 0 || k >= 1) return; const x = span(w, k), r = TT.rng(seed + (k * 40 | 0)); ctx.globalCompositeOperation = 'lighter';
        const top = w.pts[0][1], low = w.pts[w.pts.length - 1][1];
        TT.stamp(ctx, '#e2b45c', cx + x, cy + (top + low) / 2, w.size * 2.1, 0.55);
        ctx.fillStyle = WHITE; for (let i = 0; i < 16; i++) { const a = r(); ctx.globalAlpha = 1 - a * 0.7; ctx.fillRect(cx + x - a * a * 26 + r() * 5, cy + lerp(top, low, r()) + a * a * 22, 1.7, 1.7); }
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      };
      const cut = clamp((t - T.carve) / 0.78), gone = clamp((t - T.crumble) / 0.55);
      if (cut > 0 && gone < 1) { show(U, span(U, gone) * (gone > 0 ? 1 : 0), span(U, cut)); sparks(U, cut, 3); }
      if (gone > 0 && t < T.crumble + 1.7) { /* the old words fall as grit */
        ctx.fillStyle = '#cfd5dc';
        const n = U.pts.length, by = Math.max(1, Math.round(n / 420));
        for (let i = 0; i < n; i += by) {
          const [x, y] = U.pts[i], a = t - T.crumble - (x - U.x0) / (U.x1 - U.x0) * 0.55 - (i * 0.618 % 1) * 0.12; if (a < 0) continue;
          const j = (i * 0.382) % 1 - 0.5, Y = cy + y + a * 12 + 330 * a * a * (0.7 + (i * 0.27 % 1) * 0.6); if (a > 0.95 || Y > L.y + 4) continue;
          ctx.globalAlpha = 1 - a; ctx.fillRect(cx + x + j * 46 * a, Y, 1.9, 1.9);
        }
        ctx.globalAlpha = 1;
      }
      const cut2 = clamp((t - T.green - 0.15) / 0.95);
      if (cut2 > 0) { show(K, 0, cut2 >= 1 ? W : span(K, cut2)); sparks(K, cut2, 9); }
    }

    points(ctx, t, time, pose, ago) {
      const { L } = this, at = (u) => this.pose(Math.max(0, u)), p = pose || at(t), h = p.h;
      if (!pose) p.gait = TT.gait(at, Math.max(0.07, t)) * (1 - p.bow);
      const fade = smooth(0, L.agent.s0 < 1 ? 1.5 : 0.5, t), whole = 1 - smooth(T.apart - 0.1, T.apart + 1.1, t);
      /* a pool of shade under the feet, and the lantern light it stands in */
      if (whole > 0) { ctx.save(); ctx.translate(p.x + h * 0.02, p.y + 1); ctx.scale(1, 0.15); const f = ctx.createRadialGradient(0, 0, 0, 0, 0, h * 0.3); f.addColorStop(0, `rgba(4,5,8,${0.8 * whole * fade})`); f.addColorStop(1, 'rgba(4,5,8,0)'); ctx.fillStyle = f; ctx.beginPath(); ctx.arc(0, 0, h * 0.3, 0, 7); ctx.fill(); ctx.restore();
        ctx.globalCompositeOperation = 'lighter'; TT.stamp(ctx, '#7f93b0', p.x, p.y - h * 0.6, h * 0.8, 0.12 * whole * fade); ctx.globalCompositeOperation = 'source-over'; }
      const m = h * 0.75, left = Math.min(p.x - m, t > T.apart ? L.x - L.sh : 9e9), top = Math.max(0, Math.min(p.y - h * 1.5, t > T.apart ? L.y - L.sh * 1.9 : 9e9)), right = Math.min(L.W, Math.max(p.x + m, t > T.apart ? L.x + L.sh : 0)), x = Math.max(0, left);
      TT.smoke.figure(ctx, { pose: p, poseAt: ago || ((u) => at(t - u)), time, clock: t, dir: 1, goals: this.goals, box: [x, top, Math.max(1, right - x), Math.min(L.H, Math.max(p.y, L.y) + h * 0.12) - top], tall: L.agent.h, whole, fade, dpr: this.dpr, keep: this.keep });
    }
  }
  TT.Arrival = Arrival;
}
