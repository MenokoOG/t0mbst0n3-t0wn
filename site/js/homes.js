/* The homes page: repaired systems on one side, a buyer on the other, and a signature between them. */
{
  const D = window.TTD, TT = window.TT, { esc, money } = D, root = document.querySelector('#homes-room');
  const STOPS = ['Look around', 'Check the fit', 'The owner agrees', 'A person signs', 'New home'], AT = { look: 0, fit: 1, owner: 2, sign: 3, home: 4 };
  const fresh = () => ({ at: 'look', id: TT.homes[0].id, job: 'all', ticks: [], receipt: null, gone: [] });
  let H = fresh();
  D.resetHomes = () => { H = fresh(); };

  /* A system the visitor repaired in the client portal, once they chose to sell it. */
  const own = () => {
    const S = D.S; if (!S.listed) return [];
    const c = D.current(), app = c.kind === 'app';
    return [{ id: 'own', own: true, no: c.no, failure: c.failure, job: c.job, name: c.title, does: `${esc(S.purpose)}.`, why: 'You put it here, from the client’s side.', broke: c.what, fixed: c.fixed, test: c.test, runs: app ? 'App with a small server' : 'n8n', month: c.month, ask: c.ask, needs: [app ? 'Somewhere to host a small app' : 'An n8n account of your own', 'Your own keys and logins'] }];
  };
  const all = () => [...own(), ...TT.homes], here = () => all().filter((h) => H.job === 'all' || h.job === H.job), one = () => all().find((h) => h.id === H.id) || all()[0];
  const failure = (h) => (typeof h.failure === 'string' ? TT.failure(h.failure) : h.failure);
  const facts = (list) => `<dl class="facts">${list.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
  const bill = (list) => facts(list).replace('facts', 'facts bill');
  const list = (items, kind) => `<ul class="${kind}">${items.map((t) => `<li>${t}</li>`).join('')}</ul>`;
  const gone = (h) => H.gone.includes(h.id);

  const card = (h) => `<li><button type="button" data-home="${h.id}" aria-pressed="${h.id === H.id}"><b>${h.name}</b><span>${h.does}</span><small>${gone(h) ? 'Found a home' : `${money(h.ask)}, ${h.runs}`}${h.own ? '. Yours' : ''}</small></button></li>`;
  const detail = (h) => `<article class="lot" aria-labelledby="lot-name"><div class="lot-top"><div id="lot-stone"></div><div><p class="now-at">Case ${h.no}. Repaired, tested and signed</p><h2 id="lot-name" tabindex="-1">${h.name}</h2><p class="lede">${h.does}</p></div></div>
    <div class="lot-cols"><section><h3>How it failed</h3><p><strong>${failure(h).name}.</strong> ${h.broke}</p></section><section><h3>What we fixed</h3>${list(h.fixed, 'ticks')}</section>
    <section><h3>The test it passed</h3><p>${h.test}</p></section><section><h3>Why it’s here</h3><p>${h.why}</p></section></div>
    ${bill([['Asking price', money(h.ask)], ['To run it, about', `${money(h.month)} a month`], ['Runs on', h.runs]])}
    ${gone(h) ? '<p class="note">This one has found a home.</p>' : '<button class="btn gold" type="button" data-h="fit">See if it fits</button>'}</article>`;
  const trail = () => `<ol class="trail" aria-label="Where this is">${STOPS.map((s, i) => `<li class="${i < AT[H.at] || H.at === 'home' ? 'past' : i === AT[H.at] ? 'here' : ''}"${i === AT[H.at] ? ' aria-current="step"' : ''}>${s}</li>`).join('')}</ol>`;
  const step = (title, lede, body) => { const h = one(); return `<div class="room"><div class="left">${trail()}<div class="view-in" aria-hidden="true"><img src="img/${H.at === 'sign' ? 'desk' : 'out'}.jpg" alt="" width="1200" height="670"></div><h1 tabindex="-1">${title}</h1><p class="lede">${lede}</p></div><div class="right"><div class="panel"><h2>${h.name}</h2>${body(h)}</div></div></div>`; };

  const V = {
    look: () => `<div class="homes-head"><h1 tabindex="-1">Looking for a new home.</h1><p class="lede">Each of these broke, got repaired and passed its test. Now it needs somebody who’ll use it. They’re all made up, and so are the prices.</p>
      <p class="note">Selling isn’t open yet. This is how it’ll work when it is, and we’ll never promise that anyone will buy.</p></div>
      <div class="homes-grid"><div class="homes-list"><h2 id="jobs-name">What do you need done?</h2><div class="jobs" role="group" aria-labelledby="jobs-name">${Object.entries(TT.jobs).map(([k, n]) => `<button type="button" data-job="${k}" aria-pressed="${k === H.job}">${n}</button>`).join('')}</div>
      <p class="sr" role="status">${here().length} systems shown</p><ul class="lots">${here().map(card).join('')}</ul></div>${detail(one())}</div>
      <p class="quiet homes-foot">Have one you’d like to pass on? <a href="#portal">Bring it in as the client</a>, get it repaired, then choose Sell.</p>`,
    fit: () => step('Would it fit?', 'It leaves its old keys and customers behind, so you bring your own.', (h) => `<p>Tick what you have. A system only moves when it has what it needs.</p><div class="shut">${h.needs.map((t, i) => `<label for="fit${i}"><input type="checkbox" id="fit${i}" data-need="${i}"${H.ticks[i] ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div><p class="note" role="status" id="fit-say">${say(h)}</p><button class="btn gold" type="button" data-h="owner"${ready(h) ? '' : ' disabled'}>Ask the owner</button><button class="btn" type="button" data-h="look">Keep looking</button>`),
    owner: () => step(one().own ? 'You own it, so you decide.' : 'The owner says yes.', one().own ? 'Somebody wants your system. You’re both sides in this demo.' : 'We passed your request on. Neither of you sees a name until you’ve both agreed.', (h) => `<h3>What moves to you</h3>${list(['The repaired system, with its notes', 'Its signed record, from the day it arrived'], 'ticks')}<h3>What stays behind</h3>${list(['Customer details', 'Old keys and logins', 'The owner’s name, unless they share it'], 'stays')}${bill([['Asking price', money(h.ask)], ['To run it, about', `${money(h.month)} a month`]])}<button class="btn gold" type="button" data-h="sign">${h.own ? 'Agree to the sale' : `Agree to ${money(h.ask)} in play money`}</button><button class="btn" type="button" data-h="look">Keep looking</button>`),
    sign: () => step('It’s at the signing desk.', 'Buyer and owner agree. It still doesn’t move until a person signs the handover.', () => `<p>The signer checks three things:</p>${list(['The repair still passes its test', 'No customer details or keys are left inside', 'Buyer and owner both said yes'], 'ticks')}<button class="btn gold" type="button" data-h="home">Skip to the signature</button>`),
    home: () => step('It has a new home.', 'It’s yours now, and its record came with it.', (h) => `${facts([['Handover receipt', H.receipt.n], ['Record code', H.receipt.code]])}<h3>Its story so far</h3><ol class="tests story"><li><b>Arrived</b>${failure(h).name}</li><li><b>Repaired</b>Passed its test</li><li class="good"><b>Moved</b>Signed by the demo signer</li></ol><p class="quiet">Nothing was sold. The money and the system are both made up.</p><button class="btn gold" type="button" data-h="look">See who else is waiting</button><a class="btn" href="#portal">Go to the client’s side</a>`)
  };
  const left = (h) => h.needs.filter((_, i) => !H.ticks[i]).length, ready = (h) => left(h) === 0;
  const say = (h) => (ready(h) ? 'It fits. You have everything it needs.' : `${left(h)} still to go before it can move.`);

  const draw = (focus) => {
    if (!here().some((h) => h.id === H.id) && H.at === 'look') H.id = here()[0].id;
    root.innerHTML = V[H.at]();
    const plot = root.querySelector('#lot-stone'), f = failure(one());
    if (plot) TT.fontsReady.then(() => { if (plot.isConnected) plot.replaceChildren(TT.stonePicture(f, f.family === 'setup' ? 120 : 170, TT.dpr(400), 'green', 6)); });
    if (focus) { scrollTo(0, 0); root.querySelector('h1').focus({ preventScroll: true }); }
  };
  D.drawHomes = () => { if (H.at !== 'look' && !all().some((h) => h.id === H.id)) H.at = 'look'; if (D.S.listed && !H.met) { H.met = true; H.id = 'own'; H.job = 'all'; H.at = 'look'; } draw(true); };

  const go = (at) => {
    const h = one();
    if (at === 'fit') H.ticks = [];
    if (at === 'home') { const n = `${h.no}-H`; H.receipt = { n, code: D.code([n, failure(h).name, 'Handover: new home', 'APPROVE'].join('|')) }; H.gone.push(h.id); if (h.own) { D.S.moved = true; D.add('Handover: new home', 'APPROVE'); const r = D.S.receipts.at(-1); H.receipt = { n: r.n, code: r.code }; } }
    H.at = at; draw(true);
  };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.h) go(d.h);
    else if (d.job) { H.job = d.job; draw(false); root.querySelector(`[data-job=${d.job}]`).focus({ preventScroll: true }); }
    else if (d.home) { const y = scrollY; H.id = d.home; draw(false); scrollTo(0, y); const stacked = matchMedia('(max-width:900px)').matches; root.querySelector(stacked ? '#lot-name' : `[data-home=${d.home}]`).focus({ preventScroll: !stacked }); }
  });
  root.addEventListener('change', (e) => { const i = e.target.dataset.need; if (i === undefined) return; const h = one(); H.ticks[i] = e.target.checked; root.querySelector('#fit-say').textContent = say(h); root.querySelector('[data-h=owner]').disabled = !ready(h); });
}
