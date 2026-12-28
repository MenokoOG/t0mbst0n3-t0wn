/* One made-up case, from the gate to the way out. */
{
  const TT = window.TT, $ = (s) => document.querySelector(s);
  const box = $('#case-scene'), yard = $('#case-back'), glass = $('#case-fx');
  const tabs = [...document.querySelectorAll('#stops button')], views = [...document.querySelectorAll('.stop')], ways = [...document.querySelectorAll('#ways button')];
  const REST = 'rest', DONE = 'done', PLAIN = { kind: 'plain', words: ['Not known yet'], tone: 'blue', set: 1 }, GOLD = { kind: 'loop', words: ['Runaway', 'loop'], tone: 'gold', signed: true, set: 1 };
  const ENDS = { revive: 'revived', sell: 'sold', retire: 'retired' };
  let gate = null, own = null, at = 0, arrived = false, signed = false, kind = '', wait = 0, coming = false;

  /* The gate shows the arrival. Every later stop shows the stone it became. */
  const show = () => {
    if (!own) return; const later = at > 0; box.dataset.at = later ? 'stone' : 'gate';
    if (later) { own.hall(at === 3); own.show(at === 3 && kind ? { ...GOLD, end: ENDS[kind] } : signed ? GOLD : PLAIN); }
  };

  const lost = () => !document.activeElement || document.activeElement === document.body;
  const landed = (by) => {
    const move = at === (by === REST ? 0 : 2) && lost();
    if (by === REST) { arrived = true; $('#gate-after').hidden = false; $('#let-in').hidden = true; $('#gate-say').textContent = 'It has arrived. Nobody knows what went wrong yet, and its stone says so.'; if (move) $('#gate-after').focus({ preventScroll: true }); }
    if (by === DONE) { signed = true; $('#desk-say').textContent = 'Signed. The old words have crumbled, and its stone now says what really went wrong.'; $('#desk-after').hidden = false; if (move) $('#desk-after').focus({ preventScroll: true }); }
  };

  /* Moving between stops never leaves the scene behind the words. */
  const go = (i, focus) => {
    at = i; kind = ''; clearTimeout(wait); if (signed && $('#desk-after').hidden) landed(DONE);
    tabs.forEach((b, k) => { b.setAttribute('aria-current', k === i ? 'step' : 'false'); b.parentElement.classList.toggle('past', k < i); });
    views.forEach((v, k) => { v.hidden = k !== i; });
    if (i > 0 && !arrived) { gate?.seek(gate.end); landed(REST); }
    if (i === 3) { signed = true; ink.classList.add('done'); $('#sign').hidden = true; $('#desk-after').hidden = false; }
    if (i === 3) { ways.forEach((w) => w.setAttribute('aria-pressed', 'false')); $('#way-more').hidden = true; }
    if (focus) { views[i].querySelector('h3').focus({ preventScroll: true }); top(); }
    show();
  };
  /* Bring the scene back into view when the words have pushed it away. */
  const top = () => { const el = $('.walk'); if (el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start', behavior: TT.motion.on ? 'smooth' : 'auto' }); };
  const ink = $('#ink');
  tabs.forEach((b, i) => { b.onclick = () => go(i); });
  document.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => go(+b.dataset.go, true); });
  $('#let-in').onclick = () => { if (!gate) return; coming = true; $('#let-in').hidden = true; $('#gate-say').textContent = 'In it comes, still circling.'; gate.enter(); };

  const steps = [...document.querySelectorAll('#flow button')], flow = $('#flow');
  const look = (i) => { const f = TT.steps[i]; steps.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); flow.classList.toggle('found', !!f.fault || flow.classList.contains('found')); $('#flow-say').textContent = f.say; };
  steps.forEach((b, i) => { b.onclick = () => look(i); });
  $('#flow-show').onclick = () => look(3);

  $('#sign').onclick = () => { $('#sign').hidden = true; ink.classList.add('done'); $('#desk-say').textContent = 'Watch the stone.'; if (box.getBoundingClientRect().bottom < 60) top(); signed = true; show(); if (TT.motion.on) wait = setTimeout(() => landed(DONE), 2600); else landed(DONE); };

  const pick = (way) => {
    const w = TT.endings[way], again = way === kind; kind = way; ways.forEach((b) => b.setAttribute('aria-pressed', b.dataset.way === way));
    $('#way-next').textContent = w.next; $('#way-cost').textContent = w.cost; $('#way-honest').textContent = w.honest; $('#way-more').hidden = false;
    if (again) own?.replay(); else show();
  };
  ways.forEach((b) => { b.onclick = () => pick(b.dataset.way); });
  $('#way-again').onclick = () => { if (kind) pick(kind); };

  TT.fontsReady.then(() => {
    gate = TT.client.arrival(yard, { gate: true, auto: false, onTime: (_, busy) => { if (coming && !busy && gate) { coming = false; landed(REST); } } });
    own = TT.client.stone(glass, { view: PLAIN }); show();
  });
}
