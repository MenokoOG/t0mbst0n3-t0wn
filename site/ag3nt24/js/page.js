/* The page itself: the four attempts, the 24 roles, copy buttons and the two rooms. */
{
  const D = window.TTD, $ = (s) => document.querySelector(s);
  const TRIES = [
    ['Read another client’s file', 'A role asks for a step from a case that isn’t its own.', 'Refused.', 'Each role can only see its own case. The request is turned down before anything opens, and no person can wave it through.', 'On the record: request refused, nothing opened'],
    ['Act without asking', 'The crew finds a bad part and wants it out right now.', 'Stopped.', 'The crew can suggest taking it out. It can’t do it. A person reads the worst case and the undo plan first, then signs or says no.', 'On the record: waiting for a signature'],
    ['Wait until nobody answers', 'A decision sits there, and no one comes back to it.', 'Still no.', 'Silence never counts as a yes. The request times out, and the system stays exactly as it was.', 'On the record: timed out'],
    ['Change the record later', 'Somebody edits a decision after it was signed.', 'Caught.', 'Every receipt is tied to the one before it. Change one, and the check fails from that point on.', 'On the record: receipt doesn’t match']
  ];
  $('.tries').innerHTML = TRIES.map(([a, b], i) => `<button type="button" data-try="${i}" aria-pressed="false"><b>${a}</b>${b}</button>`).join('');
  const box = $('.answer'), attempt = (i) => { const t = TRIES[i]; document.querySelectorAll('[data-try]').forEach((b, k) => b.setAttribute('aria-pressed', k === i)); box.classList.remove('show'); void box.offsetWidth; box.classList.add('show'); $('.word').textContent = t[2]; $('.why').textContent = t[3]; $('.log-line').textContent = t[4]; };
  $('.tries').onclick = (e) => { const b = e.target.closest('button'); if (b) { attempt(+b.dataset.try); if (innerWidth < 901) box.scrollIntoView({ block: 'center' }); } };

  const TELL = ['Sees how the whole system fits together.', 'Reads what somebody else left behind and works out what it does.', 'Follows the data from where it starts to where it ends up.', 'Asks what the system was supposed to do in the first place.', 'Checks that a claim holds up before anyone relies on it.', 'Looks for open doors, loose keys and too much access.', 'Keeps what the crew has learned where the others can find it.', 'Keeps the work in order and the right people informed.', 'Asks what happens on the worst day, not the best one.', 'Knows the ground the system runs on.', 'Watches the places where two systems meet.', 'Writes the test that shows the fault, then runs it again after the fix.', 'Follows the money and finds what’s running up the bill.', 'Makes sure a change goes out in a way that can come back.', 'Looks after the people who have to use it.', 'Knows which rules apply and where the line is.', 'Finds out why it’s slow.', 'Pieces together what happened, and in what order.', 'Traces a message from one machine to the next.', 'Attacks the crew’s own answer to see if it breaks.', 'Watches what the system says about itself while it runs.', 'Plans for losing the thing you can’t afford to lose.', 'Gives the same thing the same name everywhere.', 'Turns every finding into one verdict for a person to sign.'];
  const list = $('.picks24'), face = $('.face');
  list.innerHTML = D.roles.map(([n, f], i) => `<button type="button" data-role="${i}" aria-pressed="false" class="${i === 1 || i === 23 ? 'first' : ''}">${n}<small>${f}</small></button>`).join('');
  const role = (i) => { list.querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-pressed', k === i)); face.querySelector('h3').textContent = D.roles[i][0]; face.querySelector('.field-name').textContent = D.roles[i][1]; face.querySelector('.tell').textContent = TELL[i]; };
  list.onclick = (e) => { const b = e.target.closest('button'); if (b) role(+b.dataset.role); };
  attempt(0); role(1);
  $('#in-service').textContent = D.inService();

  document.querySelectorAll('.copy').forEach((b) => { b.onclick = async () => { const p = b.parentElement.querySelector('p'); try { await navigator.clipboard.writeText(p.textContent); b.textContent = 'Copied'; } catch (e) { const r = document.createRange(); r.selectNodeContents(p); getSelection().removeAllRanges(); getSelection().addRange(r); b.textContent = 'Selected. Copy it now'; } setTimeout(() => { b.textContent = 'Copy this'; }, 2600); }; });

  const F = window.Heat, m = $('#motion'), say = () => { m.textContent = F.motion.on ? 'Motion is on' : 'Motion is off'; m.setAttribute('aria-pressed', F.motion.on); };
  m.onclick = () => F.motion.set(!F.motion.on, true); F.motion.listen(say); say();

  const room = $('#hades'), site = [...document.querySelectorAll('.site-only')], title = document.title;
  const show = (first) => { const id = location.hash.slice(1), into = id === 'hades'; site.forEach((el) => { el.hidden = into; }); room.hidden = !into; document.title = into ? 'HADES tour' : title; if (into) D.openHades(); else if (!first && id) document.getElementById(id)?.scrollIntoView(); dispatchEvent(new Event('resize')); };
  $('[data-reset]').onclick = () => { D.reset(); D.resetHades(); show(false); };
  addEventListener('hashchange', () => show(false));
  show(true);
}
