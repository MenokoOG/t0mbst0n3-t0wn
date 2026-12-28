/* The menu: opens on small screens, and marks the section you are in. */
{
  const bar = document.querySelector('.bar'), menu = document.querySelector('#menu'), nav = document.querySelector('#nav');
  /* A link to another room isn't a section of this page, so it never gets the mark. */
  const links = [...nav.querySelectorAll('a')].filter((a) => document.querySelector(a.hash).closest('main')), parts = links.map((a) => document.querySelector(a.hash));
  const open = (yes) => { bar.classList.toggle('open', yes); menu.setAttribute('aria-expanded', yes); };
  menu.onclick = () => open(!bar.classList.contains('open'));
  nav.onclick = (e) => { if (e.target.closest('a')) open(false); };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && bar.classList.contains('open')) { open(false); menu.focus(); } });
  document.addEventListener('pointerdown', (e) => { if (!bar.contains(e.target)) open(false); });
  bar.addEventListener('focusout', (e) => { if (e.relatedTarget && !bar.contains(e.relatedTarget)) open(false); });
  let due = false;
  const mark = () => {
    due = false; bar.classList.toggle('solid', scrollY > 24);
    const line = innerHeight * 0.35, end = innerHeight + scrollY > document.documentElement.scrollHeight - 4;
    let here = -1; parts.forEach((p, i) => { if (p.getBoundingClientRect().top <= line) here = i; });
    if (end) here = parts.length - 1;
    links.forEach((a, i) => (i === here ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  };
  addEventListener('scroll', () => { if (!due) { due = true; requestAnimationFrame(mark); } }, { passive: true });
  addEventListener('resize', mark); mark();
}
