/* Which room is open: the page, the client portal, the homes page or HADES. The address decides. */
{
  const D = window.TTD, rooms = { portal: document.querySelector('#portal'), homes: document.querySelector('#homes'), hades: document.querySelector('#hades') }, site = [...document.querySelectorAll('.site-only')], title = document.title;
  const TITLES = { portal: 'Client portal demo', homes: 'New homes demo', hades: 'HADES tour' };
  const show = (first) => {
    const id = location.hash.slice(1), room = Object.hasOwn(rooms, id) ? rooms[id] : null;
    site.forEach((el) => { el.hidden = !!room; }); Object.entries(rooms).forEach(([k, el]) => { el.hidden = k !== id; });
    document.title = room ? TITLES[id] : title;
    if (id === 'portal') D.drawPortal(); else if (id === 'homes') D.drawHomes(); else if (id === 'hades') D.openHades(); else if (!first && id) document.getElementById(id)?.scrollIntoView();
    dispatchEvent(new Event('resize'));
  };
  document.querySelectorAll('[data-reset]').forEach((b) => { b.onclick = () => { D.reset(); D.resetHomes(); D.resetHades(); show(false); }; });
  addEventListener('hashchange', () => show(false));
  show(true);
}
