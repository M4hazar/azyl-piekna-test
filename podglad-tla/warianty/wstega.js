/* Wstęga z pyłu: drobiny płyną wzdłuż falujących, skręcających się wstęg (na każdy ekran wysokości dwie: u góry i u dołu),
   jak szarfa z brokatu. Tam, gdzie wstęga skręca się bokiem, drobiny gęstnieją i jaśnieją. */
(window.TLA = window.TLA || []).push({
  id: 'wstega',
  start(host, opts) {
    const rnd = (a, b) => a + Math.random() * (b - a), gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
    let P = [], B = 2;
    const sciezka = (s, b, x) => {
      const base = (b + 0.5) / B * s.H + (b % 2 ? 0.08 : -0.08) * Math.min(s.H / B, innerHeight);
      const A = Math.min(s.H / B, innerHeight) * 0.08, k = x / s.W * 6.283;
      return {
        y: base + A * Math.sin(k * 0.8 + s.t * 0.28 + b * 1.7) + A * 0.45 * Math.sin(k * 1.9 - s.t * 0.42 + b * 2.3),
        w: (s.W < 700 ? 22 : 34) * Math.sin(k * 0.9 + s.t * 0.33 + b * 1.1) + (s.W < 700 ? 6 : 9) * Math.sin(k * 2.3 - s.t * 0.5),
      };
    };
    return window.TLO_PLOTNO(host, opts, {
      init(s) {
        const { ekrany, tel } = window.TLO_SKALA(s);
        B = Math.max(2, Math.round(ekrany * 2));
        const n = Math.round((tel ? 140 : 260) * Math.min(ekrany, 3));
        P = Array.from({ length: n }, (_, i) => ({ b: i % B, u: Math.random(), d: gauss(), v: rnd(0.012, 0.03) * (tel ? 1.4 : 1), r: rnd(1.1, 3.2), ph: rnd(0, 6.283), g: rnd(0.4, 1.1), k: Math.random() > 0.5 ? 1 : 0 }));
      },
      step() {},
      draw(s) {
        const c = s.c;
        c.clearRect(0, 0, s.W, s.H);
        c.globalCompositeOperation = 'lighter';
        for (const p of P) {
          const x = (((p.u + s.t * p.v) % 1) + 1) % 1 * (s.W + 80) - 40, q = sciezka(s, p.b, x);
          const y = q.y + p.d * q.w + 3 * Math.sin(s.t * 1.3 + p.ph);
          const bok = 1 - Math.min(1, Math.abs(q.w) / (s.W < 700 ? 28 : 43));
          const blysk = Math.pow(Math.max(0, Math.sin(s.t * p.g + p.ph)), 6);
          c.globalAlpha = Math.min(1, (0.32 + 0.45 * bok + 0.5 * blysk) * (1 - 0.35 * Math.abs(p.d)));
          const r = p.r * (1 + 0.4 * bok);
          c.drawImage(window.TLO_DROBINA[p.k], x - r, y - r, r * 2, r * 2);
        }
        c.globalAlpha = 1;
      },
    });
  },
});
