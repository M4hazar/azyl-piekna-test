/* Brokat: drobne złote płatki powoli opadają, kołyszą się i obracają; płatek błyska, gdy odwróci się do światła. */
(window.TLA = window.TLA || []).push({
  id: 'brokat',
  start(host, opts) {
    const rnd = (a, b) => a + Math.random() * (b - a);
    let F = [];
    // kolor płatka: od ciemnego złota (bokiem) do jasnego (przodem do światła)
    const kolor = (f) => `rgb(${Math.round(150 + 105 * f)},${Math.round(110 + 122 * f)},${Math.round(60 + 120 * f)})`;
    return window.TLO_PLOTNO(host, opts, {
      init(s) {
        const { ekrany, tel } = window.TLO_SKALA(s);
        const n = Math.round((tel ? 40 : 80) * ekrany);
        F = Array.from({ length: n }, () => ({
          x: Math.random(), y: Math.random() * s.H, vy: rnd(9, 20), A: rnd(8, 22), sw: rnd(0.3, 0.8), ph: rnd(0, 6.283),
          phi: rnd(0, 6.283), spin: rnd(1.3, 3.2) * (Math.random() > 0.5 ? 1 : -1), rot: rnd(0, 6.283), rs: rnd(-0.6, 0.6),
          w: rnd(3, 6.5), h: rnd(1.6, 3.2),
        }));
      },
      step(s, dt) {
        for (const f of F) { f.y += f.vy * dt; if (f.y > s.H + 10) { f.y = -10; f.x = Math.random(); } }
      },
      draw(s) {
        const c = s.c;
        c.clearRect(0, 0, s.W, s.H);
        for (const f of F) {
          const cos = Math.cos(f.phi + s.t * f.spin), przod = Math.abs(cos), blysk = Math.pow(przod, 10);
          c.save();
          c.translate(f.x * s.W + f.A * Math.sin(s.t * f.sw + f.ph), f.y);
          c.rotate(f.rot + s.t * f.rs);
          c.scale(Math.max(0.12, przod), 1);
          c.globalAlpha = 0.45 + 0.55 * blysk;
          c.fillStyle = kolor(0.25 + 0.75 * blysk);
          c.fillRect(-f.w / 2, -f.h / 2, f.w, f.h);
          c.restore();
        }
        c.globalAlpha = 1;
      },
    });
  },
});
