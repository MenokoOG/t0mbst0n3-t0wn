/* The first screen: the hall, the arrival and the instrument that plays it. */
{
  const TT = window.TT, $ = (s) => document.querySelector(s);
  const { lerp, clamp } = TT, T = TT.T;
  const stage = $('#hero-scene'), back = $('#hero-back'), fx = $('#hero-fx'), ctx = fx.getContext('2d');
  const slider = $('#scrub'), play = $('#play'), chapters = [...document.querySelectorAll('#chapters button')], picks = [...document.querySelectorAll('#faults button')], told = $('#hero-told');
  let act = null, t = TT.motion.on ? 0 : T.end, playing = false, fault = 'runaway', L = null, dpr = 1, started = false;

  /* The slider gives each of the four parts a quarter of its length. */
  const MARKS = [0, T.apart, T.stone, T.crumble, T.end];
  const toTime = (v) => { const k = clamp(v / 250, 0, 3.9999), i = k | 0; return lerp(MARKS[i], MARKS[i + 1], v >= 1000 ? 1 : k - i); };
  const toValue = (s) => { for (let i = 0; i < 4; i++) if (s <= MARKS[i + 1]) return 250 * (i + (s - MARKS[i]) / (MARKS[i + 1] - MARKS[i])); return 1000; };

  /* Phone and desktop are composed apart: beside the words on a wide screen, under them on a narrow one. */
  const layout = () => {
    const box = stage.getBoundingClientRect(), W = stage.clientWidth, H = stage.clientHeight, wide = W >= 860; dpr = TT.dpr(W);
    const copy = $('#hero-copy').getBoundingClientRect(), bar = $('#player').getBoundingClientRect();
    const top = wide ? 100 : copy.bottom - box.top + 16, low = bar.top - box.top - (wide ? 54 : 26), room = low - top;
    const sh = Math.max(150, wide ? Math.min(room * 0.6, W * 0.26, 380) : Math.min(room * 0.98, 320));
    L = TT.view(W, H, { wide, sh, x: wide ? W * 0.775 : W * 0.7, y: low, vx: wide ? W * 0.6 : W * 0.3, lane: wide ? undefined : 1.3, under: wide ? 46 : 20 });
    for (const c of [back, fx]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    const g = back.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    TT.hall(g, L);
    let f; /* quiet where the words and the instrument sit */
    if (wide) { f = g.createLinearGradient(0, 0, W * 0.56, 0); f.addColorStop(0, 'rgba(11,13,16,.74)'); f.addColorStop(0.7, 'rgba(11,13,16,.3)'); f.addColorStop(1, 'rgba(11,13,16,0)'); g.fillStyle = f; g.fillRect(0, 0, W * 0.56, H); }
    else { const end = L.y - sh * 1.02; f = g.createLinearGradient(0, 0, 0, end + 40); f.addColorStop(0, 'rgba(11,13,16,.9)'); f.addColorStop(0.82, 'rgba(11,13,16,.78)'); f.addColorStop(1, 'rgba(11,13,16,0)'); g.fillStyle = f; g.fillRect(0, 0, W, end + 40); }
    f = g.createLinearGradient(0, L.y + 6, 0, H); f.addColorStop(0, 'rgba(11,13,16,0)'); f.addColorStop(0.5, 'rgba(11,13,16,.8)'); f.addColorStop(1, 'rgba(11,13,16,.94)'); g.fillStyle = f; g.fillRect(0, L.y + 6, W, H - L.y);
    act = new TT.Arrival(L, TT.failure(fault), dpr);
    scene.touch();
  };

  const sync = () => {
    slider.value = Math.round(toValue(t)); slider.style.setProperty('--p', slider.value / 10 + '%');
    const i = MARKS.findIndex((m, k) => t < MARKS[k + 1]), now = i < 0 ? 3 : i;
    chapters.forEach((c, k) => c.setAttribute('aria-current', k === now ? 'step' : 'false'));
    slider.setAttribute('aria-valuetext', chapters[now].textContent);
    const word = playing ? 'Pause' : t >= T.end ? 'Replay' : 'Play';
    if (play.dataset.word !== word) { play.dataset.word = word; play.querySelector('span').textContent = word; play.querySelector('path').setAttribute('d', playing ? 'M4 3h4v14H4zM12 3h4v14h-4z' : 'M5 3l12 7-12 7z'); }
  };

  const draw = (now, dt) => {
    if (!act) return;
    if (playing) { t += dt; if (t >= T.end) { t = T.end; playing = scene.busy = false; told.textContent = `The verdict is signed. The stone now says ${TT.failure(fault).name}.`; } sync(); }
    if (scene.busy && scene.cost > 27 && act.keep < 3) { act.keep++; scene.cost = 18; } /* slow frames: fewer threads first */
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, L.W, L.H);
    act.draw(ctx, t, TT.motion.on ? now : 2);
  };
  const scene = TT.scene(stage, draw);
  TT.heroScene = scene;

  const start = (from) => { t = from; playing = scene.busy = true; told.textContent = ''; sync(); scene.touch(); };
  const hold = (at) => { t = at; playing = scene.busy = false; sync(); scene.touch(); };
  play.onclick = () => { if (playing) hold(t); else start(t >= T.end ? 0 : t); };
  slider.oninput = () => hold(toTime(+slider.value));
  chapters.forEach((c, i) => { c.onclick = () => { if (TT.motion.on) start(MARKS[i]); else hold([2.2, 8.1, T.rest, T.end][i]); }; });
  picks.forEach((b) => { b.onclick = () => {
    fault = b.dataset.fault; picks.forEach((k) => k.setAttribute('aria-pressed', k === b));
    act = new TT.Arrival(L, TT.failure(fault), dpr);
    if (TT.motion.on) start(0); else hold(T.end);
  }; });
  TT.motion.listen((on) => { if (!on && playing) hold(T.end); });

  TT.fontsReady.then(() => {
    TT.resized(stage, () => { layout(); if (!started) { started = true; if (TT.motion.on) start(0); else t = T.end; } sync(); });
  });
}
