/* The first screen: the hall, the arrival and the instrument that plays it. */
{
  const TT = window.TT, $ = (s) => document.querySelector(s), { lerp, clamp } = TT;
  const stage = $('#hero-scene'), slider = $('#scrub'), play = $('#play'), told = $('#hero-told');
  const chapters = [...document.querySelectorAll('#chapters button')], picks = [...document.querySelectorAll('#faults button')];
  const KIND = { runaway: 'loop', stuck: 'stuck', phantom: 'halluc' };
  let run = null, t = 0, playing = false, fault = 'runaway';

  /* The slider gives each of the four parts a quarter of its length. */
  const MARKS = [0, 2.6, 7.85, 11.5, 14.1], END = MARKS[4], RESTS = [2.2, 5, 11, END];
  const toTime = (v) => { const k = clamp(v / 250, 0, 3.9999), i = k | 0; return lerp(MARKS[i], MARKS[i + 1], v >= 1000 ? 1 : k - i); };
  const toValue = (s) => { for (let i = 0; i < 4; i++) if (s <= MARKS[i + 1]) return 250 * (i + (s - MARKS[i]) / (MARKS[i + 1] - MARKS[i])); return 1000; };

  /* Beside the words on a wide screen, under them on a narrow one. */
  const room = (h) => {
    const box = stage.getBoundingClientRect(), copy = $('#hero-copy').getBoundingClientRect(), bar = $('#player').getBoundingClientRect(), wide = h.w >= 860;
    return { top: wide ? 104 : copy.bottom - box.top + 12, low: bar.top - box.top - (wide ? 40 : 24) };
  };
  const veil = (g, h) => { /* quiet where the words and the instrument sit */
    const { top, low } = room(h); let f;
    if (h.w >= 860) { f = g.createLinearGradient(0, 0, h.w * 0.56, 0); f.addColorStop(0, 'rgba(11,13,16,.9)'); f.addColorStop(0.7, 'rgba(11,13,16,.66)'); f.addColorStop(1, 'rgba(11,13,16,0)'); g.fillStyle = f; g.fillRect(0, 0, h.w * 0.56, h.h); }
    else { f = g.createLinearGradient(0, 0, 0, top + 60); f.addColorStop(0, 'rgba(11,13,16,.94)'); f.addColorStop(0.8, 'rgba(11,13,16,.86)'); f.addColorStop(1, 'rgba(11,13,16,0)'); g.fillStyle = f; g.fillRect(0, 0, h.w, top + 60); }
    f = g.createLinearGradient(0, low + 6, 0, h.h); f.addColorStop(0, 'rgba(11,13,16,0)'); f.addColorStop(0.6, 'rgba(11,13,16,.9)'); f.addColorStop(1, 'rgba(11,13,16,1)'); g.fillStyle = f; g.fillRect(0, low + 6, h.w, h.h - low);
  };

  const sync = () => {
    slider.value = Math.round(toValue(t)); slider.style.setProperty('--p', slider.value / 10 + '%');
    const i = MARKS.findIndex((m, k) => t < MARKS[k + 1]), now = i < 0 ? 3 : i;
    chapters.forEach((c, k) => c.setAttribute('aria-current', k === now ? 'step' : 'false'));
    slider.setAttribute('aria-valuetext', chapters[now].textContent);
    const word = playing ? 'Pause' : t >= END ? 'Replay' : 'Play';
    if (play.dataset.word !== word) { play.dataset.word = word; play.querySelector('span').textContent = word; play.querySelector('path').setAttribute('d', playing ? 'M4 3h4v14H4zM12 3h4v14h-4z' : 'M5 3l12 7-12 7z'); }
  };
  const onTime = (at, busy) => {
    if (playing && !busy && at >= END - 0.01) told.textContent = `The verdict is signed. The stone now says ${TT.failure(fault).name}.`;
    t = at >= END - 0.01 ? END : at; playing = busy; sync();
  };
  const start = (from) => { told.textContent = ''; run.seek(from, true); }, hold = (at) => run.seek(at);
  play.onclick = () => { if (playing) hold(t); else if (TT.motion.on) start(t >= END ? 0 : t); else hold(END); };
  slider.oninput = () => hold(toTime(+slider.value));
  chapters.forEach((c, i) => { c.onclick = () => { if (TT.motion.on) start(MARKS[i]); else hold(RESTS[i]); }; });
  picks.forEach((b) => { b.onclick = () => {
    fault = b.dataset.fault; picks.forEach((k) => k.setAttribute('aria-pressed', k === b));
    run.choose(KIND[fault]); if (TT.motion.on) start(0); else hold(END);
  }; });
  TT.fontsReady.then(() => { run = TT.client.arrival($('#hero-fx'), { sign: true, room, veil, onTime }); });
}
