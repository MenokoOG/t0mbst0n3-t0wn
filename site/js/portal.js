/* The client's side: one made-up system, from the gate to the way out. */
{
  const D = window.TTD, { esc, money } = D, root = document.querySelector('#portal-room'), TT = window.TT;
  const STAGE = { bring: 0, check: 1, read: 2, desk: 3, verdict: 4, way: 5, work: 6, done: 7 };
  D.STAGE = STAGE;
  const fresh = () => ({ id: null, stage: 0, purpose: '', shape: '', paid: 0, sign: null, by: '', note: '', redo: false, receipts: [], pick: null, step: 0, share: false, said: '', test: '', listed: false, moved: false });
  D.S = fresh();
  const calm = () => !TT.motion.on;
  D.reset = () => { D.S = fresh(); };
  D.current = () => D.cases[D.S.id];
  D.add = (what, decision) => { const S = D.S, c = D.current(), prev = S.receipts.at(-1), n = `${c.no}-${S.receipts.length + 1}`; const row = { n, failure: c.failure.name, what, decision, prev: prev ? prev.code : '' }; row.code = D.code([row.prev, n, row.failure, what, decision].join('|')); S.receipts.push(row); return row; };
  D.ending = (k) => ({ revive: 'Revive it.', sell: 'Sell it.', retire: 'Retire it.' })[k];

  const STOPS = ['The gate', 'Workshop', 'Signing desk', 'The way out'], AT = [0, 0, 1, 2, 2, 3, 3, 3];
  const stops = (n) => `<ol class="trail" aria-label="Where the case is">${STOPS.map((s, i) => `<li class="${i < AT[n] || n === 7 ? 'past' : i === AT[n] ? 'here' : ''}"${i === AT[n] && n !== 7 ? ' aria-current="step"' : ''}>${s}</li>`).join('')}</ol>`;
  const STATUS = { revive: 'Revived', sell: 'Sold', retire: 'Retired' };
  /* One stone for the whole trip, so it changes in place as the case moves on. */
  const glass = Object.assign(document.createElement('canvas'), { className: 'own' }), line = document.querySelector('#portal .hall-line');
  let own = null, strip = null;
  const ended = () => { const S = D.S; return S.stage === STAGE.done && (S.pick !== 'sell' || S.moved); };
  const face = () => {
    const S = D.S, c = D.current(), blank = { kind: 'plain', words: ['Not known yet'], tone: 'blue', set: S.stage ? 1 : 0, plot: 'still' };
    if (S.stage < STAGE.verdict) return blank;
    const w = c.failure.lines, view = { kind: c.failure.family, words: w.length > 2 ? [`${w[0]} ${w[1]}`, w[2]] : w, tone: 'gold', signed: true, set: 1 };
    return ended() ? { ...view, end: { revive: 'revived', sell: 'sold', retire: 'retired' }[S.pick] } : view;
  };
  const place = () => {
    const S = D.S, view = face(), aside = S.stage >= STAGE.way, box = root.querySelector('.stage'); box.prepend(glass);
    Object.assign(glass.dataset, { tone: view.tone, end: view.end || '', words: view.set ? view.words.join(' ') : '' });
    if (own) { own.hall(aside); own.show(view); } else own = TT.client.stone(glass, { view, hall: aside });
    if (strip) strip.at(AT[S.stage]); else strip = TT.client.horizon(line, { at: 0.5, now: AT[S.stage] });
    moving();
  };
  const moving = () => { const b = root.querySelector('[data-do=motion]'); if (!b) return; b.textContent = TT.motion.on ? 'Pause the motion' : 'Turn the motion on'; const a = root.querySelector('[data-do=replay]'); if (a) a.hidden = !TT.motion.on; };
  TT.motion.listen(moving);
  const scene = () => `<div class="stage"><div class="stage-row"><button type="button" class="plain" data-do="motion"></button>${ended() ? '<button type="button" class="plain" data-do="replay">Watch it again</button>' : ''}</div></div>`;
  const status = () => { const S = D.S, k = ended() ? S.pick : ''; return S.stage ? `<p class="status ${k}">${k ? STATUS[k] : S.stage < STAGE.verdict ? 'In checkup' : S.stage === STAGE.work ? S.pick === 'retire' ? 'Shutting down' : 'In repair' : S.stage === STAGE.done ? 'Looking for a home' : 'Signed'}<span>Only you can see this page</span></p>` : ''; };
  const page = (n, title, lede, body, under = '') => `<div class="room"><div class="left">${stops(n)}${status()}<h1 tabindex="-1">${title}</h1><p class="lede">${lede}</p>${scene()}${under}</div><div class="right">${body}</div></div>`;
  const facts = (list) => `<dl class="facts">${list.map(([a, b, k]) => `<div${k ? ` class="${k}"` : ''}><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;

  const V = {
    bring: () => page(0, 'Bring in a system.', 'You’re the client now. Pick one of these made-up systems and hand it over at the gate.',
      `<div class="panel"><h2>Sample files</h2><p class="quiet">Press one to hand it over.</p><div class="files">${Object.entries(D.cases).map(([id, c]) => `<button type="button" draggable="true" data-file="${id}"><b>${c.title}</b><span>${c.hook}</span><small>${c.kind === 'app' ? 'App built with a tool like Replit or Lovable' : 'n8n workflow'}</small></button>`).join('')}</div>
      <div class="drop" id="drop"><strong>Or drag one here</strong><span>The demo only takes the samples above.</span></div><p class="note" id="drop-say" role="status" hidden></p></div>`),
    check: (S, c) => page(1, 'Checked at the gate.', `We looked through ${c.file} for keys and private details before anyone reads it.`,
      `<div class="sealed"><h2><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 10h16v11H4zM8 10V7a4 4 0 0 1 8 0v3"/></svg>Sealed in its own sandbox</h2><p>${c.file} went straight in here. This sandbox was made for this case alone.</p><ul class="ticks"><li>Nothing in the file gets run</li><li>No other case can reach it</li><li>It closes when the reading is done</li></ul></div>
      <div class="panel"><h2>What we masked</h2><ul class="masks">${c.secrets.map(([w, a, b]) => `<li><span>${w}</span><s>${a}</s><ins>${b}</ins></li>`).join('')}</ul></div>
      <form class="panel" id="hand-over"><div class="field"><label for="p-purpose">What was it supposed to do?</label><textarea id="p-purpose" rows="2" maxlength="160">${esc(S.purpose)}</textarea></div>
      <div class="field"><label for="p-shape">What shape is it in today?</label><textarea id="p-shape" rows="2" maxlength="160">${esc(S.shape)}</textarea></div>
      ${facts([[c.kind === 'app' ? 'Checkup of one app' : 'Checkup of one n8n workflow', money(D.FEE)], ['If we can’t give you a verdict', 'You pay nothing']]).replace('facts', 'facts bill')}
      <button class="btn gold" type="submit">Pay ${money(D.FEE)} in play money</button><p class="quiet">No card, no account. Nothing you type leaves this page.</p></form>
      <button class="btn" type="button" data-do="again">Pick a different system</button>`),
    read: (S, c) => page(2, 'It’s in the workshop.', S.redo ? 'The signer sent it back, so the crew is reading it again.' : 'We’re reading it step by step. Nobody runs it.',
      `<div class="panel"><h2>${c.title}</h2><ol class="reading">${c.steps.map((s) => `<li>${s}</li>`).join('')}</ol><p class="note" role="status" id="read-say">Reading the first step.</p><button class="btn gold" type="button" data-do="to-desk" hidden>Take it to the signing desk</button><button class="btn" type="button" data-do="hurry">Skip the wait</button></div>`),
    desk: (S, c) => S.sign === 'denied'
      ? page(3, 'The signer said no.', 'It happens. A denied verdict goes back to be redone, and the denial stays on record.', `<div class="panel"><h2>What they wrote</h2><p>${S.note ? `“${esc(S.note)}”` : 'They left no note this time.'}</p>${facts([['On record as', `Receipt ${S.receipts.at(-1).n}`]])}<button class="btn gold" type="button" data-do="redo">Watch it get redone</button></div>`)
      : page(3, 'It’s at the signing desk.', 'The findings are written. You can’t see them yet, because no person has signed them.',
        `<div class="panel duo"><h2>Two ways to go on</h2><p>In real life you’d wait for us here. In the demo you can cross over and be the one who signs.</p><a class="btn fire" href="#hades">Go to HADES and sign it yourself</a><button class="btn" type="button" data-do="auto">Stay here and skip to the signature</button></div>`),
    verdict: (S, c) => page(4, D.ending(c.verdict), c.say,
      `<div class="panel"><h2>How it failed</h2>${facts([['What it was for', esc(S.purpose)], ['Failure type', c.failure.name, 'bad'], ['Where', c.where], ['What happens', c.what], ['What’s missing', c.missing], ['What’s unsafe', c.unsafe], [c.verdict === 'retire' ? 'Price to shut it down' : `Price for a ${c.size.toLowerCase()}`, `${money(c.verdict === 'retire' ? D.SHUTDOWN : c.price)}, less the ${money(D.FEE)} you paid`]])}</div>
      <button class="btn gold" type="button" data-do="to-way">Pick an ending</button>`,
      `<div class="panel seal"><svg aria-hidden="true" viewBox="0 0 56 56"><circle cx="28" cy="28" r="26"/><path d="M17 29l8 8 14-17"/></svg><p><strong>Signed by ${esc(S.by)}</strong><br>Receipt ${S.receipts.at(-1).n}</p>
      <div class="row"><button class="btn" type="button" data-do="prove">Check this record</button><button class="btn" type="button" data-do="forge">Change one word, then check</button></div><p class="note" role="status" id="proof" hidden></p></div>`),
    way: (S, c) => { const W = [['revive', 'Revive', 'We repair it, then test it again.', c.price], ['retire', 'Retire', 'We shut it down safely.', D.SHUTDOWN], ['sell', 'Sell', 'We repair it, then look for a new owner.', c.price]], k = S.pick || c.verdict, w = W.find((x) => x[0] === k), rest = w[3] - D.FEE;
      return page(5, 'Which way out?', `The verdict says ${c.verdict}. The choice is still yours.`,
        `<div class="panel"><div class="picks" role="group" aria-label="Pick an ending">${W.map(([id, n, t]) => `<button type="button" data-pick="${id}" aria-pressed="${id === k}"><b>${n}</b><span>${t}</span></button>`).join('')}</div>
        ${k === 'sell' && c.verdict === 'retire' ? '<p class="note">We wouldn’t list this one. It does a job nobody needed done, so a new owner would have the same problem.</p>' : (k === 'sell' ? '<p>A buyer needs proof, so it gets repaired and tested first. Then it goes on the new homes page.</p><p class="note">Selling isn’t open yet. This shows how it’ll work, and we’ll never promise that anyone will buy.</p>' : '') + facts([[k !== 'retire' ? `${c.size}` : 'Safe shutdown', money(w[3])], ['Your checkup fee comes off', `-${money(D.FEE)}`], ...(k !== 'retire' ? [['Half to start', money(rest / 2)], ['Half when the test passes', money(rest / 2)]] : [['To pay', money(rest)]])]).replace('facts', 'facts bill')
        + (k === 'revive' && c.verdict === 'retire' ? '<p class="note">We’d advise against this one. It would mean building most of it again.</p>' : '')
        + (k !== 'retire' ? `<p><strong>The test we’d agree on</strong><br>${c.test}</p>` : '<p><strong>What you’d get</strong><br>A signed checklist, and an export of the parts worth keeping. You turn off your own keys.</p>')
        + `<button class="btn gold" type="button" data-do="yes">${k !== 'retire' ? `Say yes and pay ${money(rest / 2)}` : `Say yes and pay ${money(rest)}`}</button>`}</div>`); },
    work: (S, c) => S.pick !== 'retire'
      ? page(6, S.test === 'passed' ? 'The test passes.' : 'It’s being repaired.', S.test === 'passed' ? 'Same test, same system. This time it does the right thing.' : 'First we prove the fault with the test we agreed on. Then we fix it and run the same test again.',
        `<div class="panel"><h2>The test</h2><p>${c.test}</p><ol class="tests"><li class="bad"><b>On arrival</b>Failed, as expected</li><li class="${S.test === 'passed' ? 'good' : ''}"><b>After the repair</b>${S.test === 'passed' ? 'Passed' : 'Not run yet'}</li></ol>${S.test === 'passed' ? `<h3>What changed</h3><ul class="ticks">${c.fixed.map((f) => `<li>${f}</li>`).join('')}</ul><button class="btn gold" type="button" data-do="collect">Pay the other ${money((c.price - D.FEE) / 2)} and ${S.pick === 'sell' ? 'find it a home' : 'take it home'}</button>` : '<button class="btn gold" type="button" data-do="fix">Repair it and run the test again</button>'}</div>`)
      : page(6, 'It’s shutting down.', 'Everything goes off in a safe order, and a person signs the list.',
        `<div class="panel"><h2>The checklist</h2><div class="shut">${['Save the parts worth keeping', 'Turn the schedule off', 'Close its way in from outside', 'You replace the old keys'].map((t, i) => `<label for="sh${i}"><input type="checkbox" id="sh${i}"${i < 0 ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div><button class="btn gold" type="button" data-do="collect" disabled>Sign off the shutdown</button></div>`),
    done: (S, c) => page(7, S.pick === 'sell' ? (S.moved ? 'It found a home.' : 'Looking for a home.') : S.pick === 'revive' ? 'Back to work.' : 'At rest.', S.pick === 'sell' ? (S.moved ? 'A person signed the handover, and its record went with it.' : 'It’s repaired, it passed its test, and now buyers can see it.') : S.pick === 'revive' ? 'It’s home, it’s fixed, and you know what went wrong.' : 'It’s off, the good parts are saved, and nothing is left running.',
      `${S.pick === 'sell' && !S.moved ? '<a class="btn gold" href="#homes">See it on the new homes page</a>' : ''}<div class="panel"><h2>What strangers see on its stone</h2><div class="picks two" role="group" aria-label="What the stone shows"><button type="button" data-share="0" aria-pressed="${!S.share}"><b>Only how it failed</b><span>Just the failure.</span></button><button type="button" data-share="1" aria-pressed="${S.share}"><b>The whole story</b><span>Adds its history.</span></button></div>
      <div class="plot"><div id="own-stone"></div><div class="told"><strong>${c.failure.name}</strong><p>${c.stone}</p>${S.share ? `<p>Arrived: ${esc(S.shape)}.</p><p>Signed by ${esc(S.by)}, then ${S.pick === 'sell' ? `repaired and ${S.moved ? 'moved to a new home' : 'listed for a new home'}` : S.pick === 'revive' ? 'repaired and sent home' : 'shut down safely'}.</p>` : '<p class="quiet">Whose it was stays private.</p>'}</div></div></div>
      <div class="panel"><h2>That’s the whole trip</h2>${facts([['Play money spent', money(S.paid)], ['Decisions on record', S.receipts.length]])}<a class="btn fire" href="#hades">See the signer’s side in HADES</a><button class="btn" type="button" data-do="again">Bring in another system</button><a class="btn" href="#checkup">See the real prices</a></div>`)
  };

  let clock = 0;
  const draw = (focus = true) => {
    clearTimeout(clock); const S = D.S, name = Object.keys(STAGE)[S.stage]; root.innerHTML = V[name](S, D.current()); place();
    if (name === 'read') reading();
    if (name === 'done') { const f = D.current().failure, put = () => { const el = document.querySelector('#own-stone'); if (el) { el.textContent = ''; el.append(TT.stonePicture(f, f.family === 'setup' ? 150 : 210, TT.dpr(400), 'green', 6)); } }; TT.fontsReady.then(put); }
    if (focus && !root.closest('[hidden]')) { scrollTo(0, 0); root.querySelector('h1').focus({ preventScroll: true }); }
  };
  D.drawPortal = draw;
  const to = (stage) => { D.S.stage = STAGE[stage]; draw(); };

  const reading = () => {
    const c = D.current(), li = [...root.querySelectorAll('.reading li')], say = root.querySelector('#read-say'); let i = 0;
    const end = () => { clearTimeout(clock); li.forEach((x, k) => { x.className = k === c.fault ? 'found' : 'seen'; }); say.textContent = 'We’ve read all of it, and we think we know what went wrong.'; root.querySelector('[data-do=hurry]').hidden = true; const b = root.querySelector('[data-do=to-desk]'); b.hidden = false; if (root.contains(document.activeElement)) b.focus({ preventScroll: true }); };
    D.hurry = end;
    const tick = () => { if (i) li[i - 1].className = i - 1 === c.fault ? 'found' : 'seen'; if (i >= li.length) return end(); li[i].className = 'now'; say.textContent = `Reading “${c.steps[i]}”.`; i++; clock = setTimeout(tick, 1100); };
    if (calm()) end(); else tick();
  };

  const take = (id) => { const c = D.cases[id]; D.S = fresh(); Object.assign(D.S, { id, own: true, purpose: c.purpose, shape: c.shape }); to('check'); };
  D.sign = (by) => { const S = D.S, c = D.current(); S.sign = 'signed'; S.by = by; D.add(`Verdict: ${c.verdict} it`, 'APPROVE'); S.stage = STAGE.verdict; };
  D.jump = () => { const S = D.S; if (S.stage >= STAGE.desk) return; const c = D.cases[S.id || 'invoice']; if (!S.id) Object.assign(S, { id: 'invoice', purpose: c.purpose, shape: c.shape }); if (!S.paid) S.paid = D.FEE; S.stage = STAGE.desk; };

  const DO = {
    again() { D.S = fresh(); to('bring'); }, hurry() { D.hurry(); }, 'to-desk'() { D.S.sign = null; to('desk'); }, redo() { D.S.redo = true; to('read'); },
    auto() { D.sign('the demo signer'); draw(); }, 'to-way'() { D.S.pick = D.S.pick || D.current().verdict; to('way'); },
    yes() { const S = D.S, c = D.current(); S.paid += S.pick !== 'retire' ? (c.price - D.FEE) / 2 : D.SHUTDOWN - D.FEE; S.test = ''; to('work'); },
    fix() { D.S.test = 'passed'; draw(); },
    collect() { const S = D.S, c = D.current(); if (S.pick !== 'retire') { S.paid += (c.price - D.FEE) / 2; S.listed = S.pick === 'sell'; D.add(S.listed ? 'Listing: ready for a new home' : 'Hand-back: repaired', 'APPROVE'); } else D.add('Shutdown finished', 'APPROVE'); to('done'); },
    motion() { TT.motion.set(!TT.motion.on, true); }, replay() { own.replay(); }, prove() { proof(false); }, forge() { proof(true); }
  };
  const proof = (bad) => { const r = D.S.receipts.at(-1), what = bad ? r.what.replace(/ it$/, ' them') : r.what, now = D.code([r.prev, r.n, r.failure, what, r.decision].join('|')), p = root.querySelector('#proof'); p.hidden = false; p.className = bad ? 'note no' : 'note yes'; p.innerHTML = `<strong>${now === r.code ? 'It matches.' : 'It doesn’t match.'}</strong> ${now === r.code ? 'Nothing has changed since it was signed.' : `We changed “${r.what}” to “${what}”, and the record gave it away.`}<br><small>Signed code ${r.code}<br>Code now ${now}</small>`; };

  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.file) take(d.file); else if (d.do) DO[d.do]();
    else if (d.pick) { D.S.pick = d.pick; draw(false); root.querySelector(`[data-pick=${d.pick}]`).focus({ preventScroll: true }); }
    else if (d.share) { D.S.share = d.share === '1'; draw(false); root.querySelector(`[data-share="${d.share}"]`).focus({ preventScroll: true }); }
  });
  root.addEventListener('submit', (e) => { e.preventDefault(); D.S.paid = D.FEE; to('read'); });
  root.addEventListener('input', (e) => { if (e.target.id === 'p-purpose') D.S.purpose = e.target.value; if (e.target.id === 'p-shape') D.S.shape = e.target.value; });
  root.addEventListener('change', () => { const all = [...root.querySelectorAll('.shut input')]; if (all.length) root.querySelector('[data-do=collect]').disabled = !all.every((x) => x.checked); });
  root.addEventListener('dragstart', (e) => { const f = e.target.closest?.('[data-file]'); if (f) { e.dataTransfer.setData('text/plain', 'sample:' + f.dataset.file); e.dataTransfer.effectAllowed = 'copy'; } });
  const box = (e) => e.target.closest?.('#drop');
  root.addEventListener('dragover', (e) => { e.preventDefault(); root.querySelector('#drop')?.classList.toggle('over', !!box(e)); });
  root.addEventListener('drop', (e) => {
    e.preventDefault(); const z = root.querySelector('#drop'); if (!z) return; z.classList.remove('over');
    const m = /^sample:(\w+)$/.exec(e.dataTransfer.getData('text/plain')); if (m && D.cases[m[1]] && box(e)) return take(m[1]);
    if (e.dataTransfer.files.length) { const p = root.querySelector('#drop-say'); p.hidden = false; p.textContent = 'We didn’t open that file. The demo only takes the made-up samples, so please keep your own at home.'; }
  });
}
