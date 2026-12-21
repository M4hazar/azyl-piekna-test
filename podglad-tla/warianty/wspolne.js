/* Wspólne dla wariantów podglądu: płótno w sekcji, pętla, rozmiar, drobinka jako gotowy obrazek. */
window.TLO_PLOTNO = (host, opts, { init, step, draw }) => {
  const cv = document.createElement('canvas'), c = cv.getContext('2d');
  host.append(cv);
  const s = { cv, c, W: 0, H: 0, dpr: 1, t: Math.random() * 40, host };
  let raf = 0, last = 0;
  const fit = () => {
    s.W = host.clientWidth; s.H = host.clientHeight; s.dpr = Math.min(devicePixelRatio || 1, 1.5);
    cv.width = Math.round(s.W * s.dpr); cv.height = Math.round(s.H * s.dpr);
    init(s); c.setTransform(s.dpr, 0, 0, s.dpr, 0, 0); draw(s);
  };
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    if (document.hidden) { last = now; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now; s.t += dt;
    step(s, dt); c.setTransform(s.dpr, 0, 0, s.dpr, 0, 0); draw(s);
  };
  const ro = new ResizeObserver(fit); ro.observe(host); fit();
  if (!opts.calm) { last = performance.now(); raf = requestAnimationFrame(loop); }
  return () => { cancelAnimationFrame(raf); ro.disconnect(); cv.remove(); };
};
window.TLO_DROBINA = (() => {
  const make = (rgb) => {
    const s = document.createElement('canvas'); s.width = s.height = 64;
    const x = s.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    [[0, 1], [0.2, 0.75], [0.45, 0.22], [0.75, 0.04], [1, 0]].forEach(([at, a]) => g.addColorStop(at, `rgba(${rgb},${a})`));
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return s;
  };
  return [make('255,228,168'), make('218,176,102')];
})();
// ile ekranów wysokości ma sekcja (do liczby drobin) i czy to telefon
window.TLO_SKALA = (s) => ({ ekrany: Math.max(0.6, s.H / (innerHeight || 800)), tel: s.W < 700 });
