/* The made-up case behind the HADES tour. A fresh one comes up each time you start over. */
{
  const D = window.TTD, ORDER = ['invoice', 'booking', 'crm', 'digest']; let turn = 0;
  D.STAGE = { desk: 3, verdict: 4 };
  D.onward = ['#crew', 'Meet the rest of the crew'];
  const fresh = () => { const id = ORDER[turn % ORDER.length], c = D.cases[id]; return { id, purpose: c.purpose, shape: c.shape, stage: 3, sign: null, by: '', note: '', redo: false, receipts: [] }; };
  D.S = fresh();
  D.reset = () => { turn++; D.S = fresh(); };
  D.jump = () => {};
  D.current = () => D.cases[D.S.id];
  D.ending = (k) => ({ revive: 'Revive it.', retire: 'Retire it.' })[k];
  D.add = (what, decision) => { const S = D.S, c = D.current(), prev = S.receipts.at(-1), n = `${c.no}-${S.receipts.length + 1}`, row = { n, failure: c.failure.name, what, decision, prev: prev ? prev.code : '' }; row.code = D.code([row.prev, n, row.failure, what, decision].join('|')); S.receipts.push(row); return row; };
  D.sign = (by) => { const S = D.S; S.sign = 'signed'; S.by = by; D.add(`Verdict: ${D.current().verdict} it`, 'APPROVE'); S.stage = D.STAGE.verdict; };
}
