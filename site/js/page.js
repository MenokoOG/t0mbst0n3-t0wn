/* The one setting on the page: motion on or off. */
{
  const TT = window.TT, b = document.querySelector('#motion');
  const show = () => { b.textContent = TT.motion.on ? 'Motion is on' : 'Motion is off'; b.setAttribute('aria-pressed', TT.motion.on); };
  b.onclick = () => TT.motion.set(!TT.motion.on, true);
  TT.motion.listen(show); show();
}
