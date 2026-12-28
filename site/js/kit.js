/* Shared colour, a soft light, a doorway of light and the wait for fonts. */
{
  const TT = window.TT;
  const C = (TT.C = { blue: [157, 182, 210], gold: [217, 171, 85], red: [168, 67, 58], ink: [241, 239, 234] });
  const rgba = (TT.rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`);

  /* A soft light of any colour, stretched to any shape. */
  const lights = {};
  const light = (TT.light = (g, c, x, y, rx, ry, a) => {
    if (a <= 0.004) return;
    const k = c.join(); let n = lights[k];
    if (!n) { n = lights[k] = TT.canvas(128, 128); const q = n.getContext('2d'), f = q.createRadialGradient(64, 64, 0, 64, 64, 64); f.addColorStop(0, rgba(c, 1)); f.addColorStop(0.16, rgba(c, 0.5)); f.addColorStop(0.45, rgba(c, 0.13)); f.addColorStop(1, rgba(c, 0)); q.fillStyle = f; q.fillRect(0, 0, 128, 128); }
    g.globalAlpha = Math.min(1, a); g.drawImage(n, x - rx, y - ry, rx * 2, ry * 2); g.globalAlpha = 1;
  });

  /* A door-high frame of light, for a place in the hall. Returns where its light sits. */
  TT.frame = (g, x, y, h, a = 1) => {
    const w = h * 0.5;
    g.strokeStyle = rgba(C.blue, 0.55 * a); g.lineWidth = 1; g.strokeRect(Math.round(x - w / 2) + 0.5, Math.round(y - h) + 0.5, w, h);
    g.fillStyle = rgba(C.blue, 0.05 * a); g.fillRect(x - w / 2, y - h, w, h);
    g.fillStyle = rgba(C.gold, 0.8 * a); g.fillRect(x - w / 2, y, w, 1);
    return [x, y - h / 2, h];
  };

  TT.fontsReady = Promise.race([
    Promise.all([document.fonts.load('500 20px "Instrument Sans"'), document.fonts.load('400 20px "Instrument Sans"')]).catch(() => {}),
    new Promise((done) => setTimeout(done, 1800))
  ]);
}
