/* The signer's side: a tour of HADES around the same made-up case. */
{
  const D = window.TTD, { esc } = D, room = document.querySelector('#hades'), main = room.querySelector('.desk'), nav = room.querySelector('.rail'), coach = room.querySelector('.coach');
  const T = D.STAGE, U = { in: false, at: 'pipeline', tour: 0, ticks: [false, false, false], open: false, note: '', refused: false, broke: false, checked: false, said: '' };
  const NAMES = { pipeline: 'Pipeline', telemetry: 'Telemetry', queue: 'Authorization queue', ledger: 'Receipt ledger', roster: 'Roster' };
  const TOUR = [
    ['pipeline', 'One system, one case', 'This is the case you brought in. Every number here is counted from what the crew found.'],
    ['telemetry', 'What the crew did', 'Every step the crew took is written down as it happens. Look for the request that was refused.'],
    ['queue', 'Your turn', 'The crew can only suggest. Read the verdict, tick the three checks, then sign it or say no.'],
    ['ledger', 'It’s on the record', 'Each decision gets a receipt that’s tied to the one before it. Try breaking one.'],
    ['roster', 'The 24 roles', 'This case needed two of them. The others join as the town grows.']
  ];
  const OLD = [['0006-1', 'Amnesia bug', 'Verdict: revive it', 'DENY'], ['0006-2', 'Amnesia bug', 'Verdict: retire it', 'APPROVE'], ['0005-1', 'Context collapse', 'Verdict: retire it', 'APPROVE'], ['0004-1', 'Exposed key', 'Verdict: revive it', 'TIMEOUT'], ['0004-2', 'Exposed key', 'Verdict: revive it', 'APPROVE']];
  const old = []; for (const [n, failure, what, decision] of OLD) { const p = old.at(-1), prev = p && p.n.slice(0, 4) === n.slice(0, 4) ? p.code : ''; old.push({ n, failure, what, decision, prev, code: D.code([prev, n, failure, what, decision].join('|')) }); }
  const WORD = { APPROVE: 'Signed', DENY: 'Denied', TIMEOUT: 'Timed out' };
  const waiting = () => D.S.stage === T.desk && D.S.sign !== 'denied', signed = () => D.S.sign === 'signed';

  const V = {
    pipeline(c) {
      const total = c.parts.reduce((a, b) => a + b, 0) - c.parts[4], state = waiting() ? 'Waiting on you' : signed() ? 'Signed' : 'Back with the crew';
      const stages = [['Arrived', 'Keys and private details masked', 'done'], ['Read', 'Every part listed', 'done'], ['Explained', `Named as ${c.failure.name.toLowerCase()}`, 'done'], ['Verdict written', signed() || waiting() ? `${D.ending(c.verdict)}` : 'Being redone', signed() || waiting() ? 'done' : 'now'], ['Signed or denied', D.S.sign === 'denied' ? `Stopped. You said no${D.S.note ? `: “${esc(D.S.note)}”` : ', with no note'}` : state, signed() ? 'done' : D.S.sign === 'denied' ? 'halted' : 'now'], ['Handed back', signed() ? 'The client has it' : 'Only after a signature', signed() ? 'done' : ''], ['Repaired and tested', c.verdict === 'retire' ? 'Not in this case' : 'Only if the client picks it', c.verdict === 'retire' ? 'unused' : '']];
      return `<div class="nums">${[['Parts found', total], ['Parts missing', c.parts[4]], ['Unsafe parts', c.parts[2]], ['Decisions waiting', (waiting() ? 1 : 0) + (U.refused ? 0 : 1)]].map(([a, b]) => `<div><b>${b}</b>${a}</div>`).join('')}</div>
      <div class="cols"><section class="slab"><h2>What the crew found</h2><ul class="bars">${D.kinds.map(([n, w, k], i) => `<li><span><b>${n}</b> ${w}</span><i style="width:${Math.round(c.parts[i] / Math.max(...c.parts) * 100)}%;background:${k}"></i><em>${c.parts[i]}</em></li>`).join('')}</ul></section>
      <section class="slab"><h2>Where it is</h2><ol class="stages">${stages.map(([a, b, k]) => `<li class="${k}"><b>${a}</b>${b}</li>`).join('')}</ol></section></div>`;
    },
    telemetry(c) {
      const L = [['09:41:00', 'Town lead', 'Opened the case in a sandbox of its own'], ['09:41:02', 'Intake', `${c.file} accepted. ${c.secrets.length} things masked, client told`], ['09:41:09', 'Scouts', `${c.parts.reduce((a, b) => a + b, 0) - c.parts[4]} parts listed, ${c.parts[4]} missing`], ['09:43:48', 'Dan-Gun', `Finding added. “${c.steps[c.fault]}” ${c.tries}`], ['09:44:17', 'Dan-Gun', 'Asked to read a step from another client’s case', 'no'], ['09:44:17', 'Access check', 'Refused. Nothing was opened', 'no'], ['09:46:40', 'Tong-Il', `Verdict suggested. ${D.ending(c.verdict)}`], ['09:46:41', 'HADES', 'Stopped here for a signature', 'wait']];
      D.S.receipts.forEach((r) => L.push(['just now', 'HADES', `${r.what}. ${WORD[r.decision]}, receipt ${r.n}`, r.decision === 'DENY' ? 'no' : 'yes']));
      return `<section class="slab"><h2>What happened, in order</h2><ol class="log">${L.map(([t, who, w, k]) => `<li class="${k || ''}"><time>${t}</time><b>${who}</b><span>${w}</span></li>`).join('')}</ol></section>`;
    },
    queue(c) {
      const ok = U.ticks.every(Boolean), S = D.S;
      const card = waiting() ? `<section class="slab card"><p class="who">From Tong-Il</p><h2>Verdict: ${c.verdict} it</h2><p>${c.say}</p>${S.redo ? `<p class="note">Redone after a denial.${S.note ? ` Your note was “${esc(S.note)}”.` : ''}</p>` : ''}
        <button class="read" type="button" data-u="open" aria-expanded="${U.open}">${U.open ? 'Close the verdict' : 'Read the verdict'}</button>${U.open ? `<div class="paper-in"><p><strong>What it was for</strong><br>${esc(S.purpose)}</p><p><strong>How it failed</strong><br>${c.failure.name}. ${c.what}</p><p><strong>Where</strong><br>${c.where}</p><p><strong>What’s unsafe</strong><br>${c.unsafe}</p></div>` : ''}
        <dl class="risks"><div><dt>Worst case</dt><dd>${c.worst}</dd></div><div><dt>Undo plan</dt><dd>Reopen the case and sign a corrected verdict. The first receipt stays.</dd></div><div><dt>Access touched</dt><dd>Our masked copy only.</dd></div></dl>
        <fieldset><legend>Before you sign</legend>${D.checks.map((t, i) => `<label for="ck${i}"><input type="checkbox" id="ck${i}" data-tick="${i}"${U.ticks[i] ? ' checked' : ''}><span>${t}</span></label>`).join('')}</fieldset>
        <label class="why-no" for="deny-note">Note, if you say no<input id="deny-note" type="text" maxlength="120" value="${esc(U.note)}"></label>
        <div class="row"><button class="btn no" type="button" data-u="deny">Deny</button><button class="btn oath" type="button" data-u="sign"${ok ? '' : ' disabled'}>Sign and approve</button></div><p class="quiet" id="sign-say">${ok ? 'Ready when you are.' : 'Tick all three checks to sign.'}</p></section>` : '';
      const back = S.sign === 'denied' ? `<section class="slab"><h2>It’s back with the crew</h2><p>They’ll read it again${S.note ? ' with your note beside it' : ''}, then bring you a new verdict.</p><button class="btn oath" type="button" data-u="redo">Bring me the new verdict</button></section>` : '';
      const no = U.refused ? '' : `<section class="slab card"><p class="who">From Dan-Gun</p><h2>Read a step from another client’s case</h2><p>The access check refused this. A role can only read its own case.</p><div class="row"><button class="btn no" type="button" data-u="refuse">Deny</button><button class="btn oath" type="button" disabled>Can’t be signed</button></div><p class="quiet">Nobody can approve it, not even you.</p></section>`;
      const clear = !card && !no && !back ? '<section class="slab clear"><img src="img/hades-mark.svg" alt="" width="64" height="64"><h2>Nothing is waiting</h2><p>Every decision has its receipt.</p></section>' : '';
      return `<p class="note said" role="status"${U.said ? '' : ' hidden'}>${U.said}</p>${signed() ? '<p><a class="btn oath" href="#portal">See what the client sees now</a></p>' : ''}${card}${back}${no}${clear}`;
    },
    ledger() {
      const rows = [...D.S.receipts, ...old].map((r) => ({ ...r })); if (U.broke) rows.find((r) => r.n === '0006-1').what = 'Verdict: sell it';
      const now = {}; rows.sort((a, b) => (a.n < b.n ? -1 : 1)).forEach((r) => { const k = r.n.slice(0, 4), p = now[k]; r.real = D.code([p ? p.real : '', r.n, r.failure, r.what, r.decision].join('|')); r.ok = r.real === r.code; now[k] = r; });
      const mine = D.current().no; rows.sort((a, b) => (b.n.startsWith(mine) - a.n.startsWith(mine)) || (a.n < b.n ? 1 : -1));
      const bad = rows.filter((r) => !r.ok).length;
      return `<section class="slab"><h2>One chain for each case</h2><p>Each code is made from the decision and the code before it. Change an old one and every later one stops matching.</p><div class="row"><button class="btn no" type="button" data-u="break">${U.broke ? 'Put it back' : 'Change an old decision'}</button><button class="btn oath" type="button" data-u="check">Check every receipt</button></div>
      <p class="note ${U.checked ? (bad ? 'no' : 'yes') : ''}" role="status"${U.checked || U.broke ? '' : ' hidden'}>${U.checked ? (bad ? `Caught it. ${bad} receipts in case 0006 don’t match any more.` : 'Every receipt matches.') : 'Somebody just changed receipt 0006-1 from “revive” to “sell”. Now check every receipt.'}</p>
      ${[...new Set(rows.map((r) => r.n.slice(0, 4)))].map((no) => `<h3 class="case-no">Case ${no}</h3><ul class="chain">${rows.filter((r) => r.n.startsWith(no)).map((r) => `<li class="${U.checked && !r.ok ? 'bad' : ''}"><b>${r.n}</b><span>${r.what}<small>${r.failure}</small></span><em class="${r.decision}">${WORD[r.decision]}</em><code>${U.checked && !r.ok ? 'Doesn’t match' : r.code}</code></li>`).join('')}</ul>`).join('')}</section>`;
    },
    roster: () => `<section class="slab"><h2>Two roles worked this case</h2><p>Dan-Gun read it. Tong-Il wrote the verdict. Every role can suggest, and none of them can sign.</p><p class="quiet">${D.inService()}</p><ol class="roles">${D.roles.map(([n, w], i) => `<li class="${i === 1 || i === 23 ? 'on' : ''}"><b>${n}</b>${w}</li>`).join('')}</ol></section>`
  };

  const draw = (focus) => {
    room.classList.toggle('inside', U.in); if (!U.in) { if (focus) room.querySelector('.gate h1').focus({ preventScroll: true }); return; }
    const c = D.current(); room.querySelector('.now-on').innerHTML = `Case ${c.no}, ${c.title}`; room.querySelector('.desk-head h1').textContent = NAMES[U.at];
    nav.querySelectorAll('button').forEach((b) => { if (b.dataset.at === U.at) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); b.querySelector('i')?.remove(); if (b.dataset.at === 'queue') { const n = (waiting() ? 1 : 0) + (U.refused ? 0 : 1); if (n) b.insertAdjacentHTML('beforeend', `<i>${n}<span class="sr"> waiting</span></i>`); } });
    const on = nav.querySelector('[aria-current]'); if (nav.scrollWidth > nav.clientWidth) nav.scrollLeft = on.offsetLeft - 20;
    main.innerHTML = V[U.at](c);
    const t = TOUR[U.tour]; coach.hidden = !t; room.classList.toggle('touring', !!t); room.querySelector('[data-u=tour]').hidden = !!t;
    if (t) { coach.querySelector('b').textContent = t[1]; coach.querySelector('p').textContent = t[0] === 'pipeline' && !D.S.own ? 'This is a made-up case, and the crew has already read it. Every number is counted from what they found.' : t[0] === 'queue' && signed() ? 'You signed it, and the client can see their verdict now.' : t[0] === 'queue' && D.S.sign === 'denied' ? 'You said no, so it goes back to be redone. Ask for the new verdict when you’re ready.' : t[2]; coach.querySelector('small').textContent = `Stop ${U.tour + 1} of ${TOUR.length}`; coach.querySelector('[data-u=prev]').disabled = !U.tour; coach.querySelector('[data-u=next]').textContent = U.tour === TOUR.length - 1 ? 'Finish' : 'Next'; }
    if (focus) { scrollTo(0, 0); room.querySelector('.desk-head h1').focus({ preventScroll: true }); }
  };
  const go = (at, focus = true) => { U.at = at; U.said = ''; U.checked = false; draw(focus); };
  const keep = (sel) => { draw(false); main.querySelector(sel)?.focus({ preventScroll: true }); };

  let lit = false;
  D.resetHades = () => Object.assign(U, { in: false, at: 'pipeline', tour: 0, ticks: [false, false, false], open: false, note: '', refused: false, broke: false, checked: false, said: '' });
  D.openHades = () => { D.jump(); if (!lit) { lit = true; const s = document.createElement('script'); s.src = 'js/heat.js'; document.body.append(s); } if (waiting() && !D.S.redo) { U.ticks = [false, false, false]; U.open = false; U.note = ''; } if (!U.in) U.refused = false; draw(true); };

  const DO = {
    enter() { U.in = true; U.tour = 0; go('pipeline'); }, look() { U.in = true; U.tour = -1; go('queue'); },
    tour() { U.tour = 0; go(TOUR[0][0]); }, stop() { U.tour = -1; draw(false); room.querySelector('[data-u=tour]').focus(); },
    prev() { U.tour--; go(TOUR[U.tour][0]); }, next() { if (U.tour === TOUR.length - 1) { U.tour = -1; if (signed()) location.hash = 'portal'; else go('queue'); return; } U.tour++; go(TOUR[U.tour][0]); },
    open() { U.open = !U.open; keep('[data-u=open]'); },
    sign() { if (!U.ticks.every(Boolean) || !waiting()) return; D.sign('you, the signer'); U.said = `Signed. Receipt ${D.S.receipts.at(-1).n} is in the ledger.`; draw(false); scrollTo(0, 0); main.querySelector('a')?.focus({ preventScroll: true }); },
    deny() { const S = D.S; S.note = U.note.trim(); S.sign = 'denied'; D.add(`Verdict: ${D.current().verdict} it`, 'DENY'); U.said = `Denied. Receipt ${S.receipts.at(-1).n} is in the ledger.`; draw(false); scrollTo(0, 0); main.querySelector('[data-u=redo]').focus({ preventScroll: true }); },
    redo() { D.S.sign = null; D.S.redo = true; U.ticks = [false, false, false]; U.open = false; U.note = ''; U.said = 'Here’s the new verdict. The denied one stays in the ledger.'; draw(false); scrollTo(0, 0); main.querySelector('[data-u=open]').focus({ preventScroll: true }); },
    refuse() { U.refused = true; U.said = 'Denied. That request never opened anything.'; draw(false); scrollTo(0, 0); },
    break() { U.broke = !U.broke; U.checked = false; keep('[data-u=break]'); }, check() { U.checked = true; keep('[data-u=check]'); }
  };
  room.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.at) { const i = TOUR.findIndex((t) => t[0] === b.dataset.at); if (U.tour >= 0) U.tour = i; go(b.dataset.at); } else if (b.dataset.u) DO[b.dataset.u](); });
  room.addEventListener('change', (e) => { const i = e.target.dataset.tick; if (i === undefined) return; U.ticks[i] = e.target.checked; const ok = U.ticks.every(Boolean); main.querySelector('[data-u=sign]').disabled = !ok; main.querySelector('#sign-say').textContent = ok ? 'Ready when you are.' : 'Tick all three checks to sign.'; });
  room.addEventListener('input', (e) => { if (e.target.id === 'deny-note') U.note = e.target.value; });
}
