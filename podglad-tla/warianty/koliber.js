/* Koliber z pyłu: zwykły złoty pył, ale co ok. 14 s część drobin zlatuje się i na chwilę układa w kolibra z logo
   (z boku widocznej części sekcji), a potem łagodnie się rozsypuje i wraca do pyłu. */
const KOLIBER_SRC = new URL('../../assets/img/kursor-koliber.webp', document.currentScript.src).href;
(window.TLA = window.TLA || []).push({
  id: 'koliber',
  start(host, opts) {
    const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
    const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
    let P = [], pts = [], cel = null, start = -1, next = -1;
    const CYKL = 13, ZLOT = 2.4, STOI = 2.2, ROZSYP = 3;
    // punkty kolibra: z pierwszej klatki obrazka kursora (poza z logo), losowo wybrane z całej sylwetki
    const img = new Image();
    img.src = KOLIBER_SRC;
    img.decode().then(() => {
      const fh = img.naturalHeight, fw = Math.round(fh * 72 / 92), o = document.createElement('canvas');
      o.width = fw; o.height = fh;
      const g = o.getContext('2d'); g.drawImage(img, 0, 0, fw, fh, 0, 0, fw, fh);
      const d = g.getImageData(0, 0, fw, fh).data, all = [];
      for (let y = 0; y < fh; y += 2) for (let x = 0; x < fw; x += 2) if (d[(y * fw + x) * 4 + 3] > 140) all.push([x / fh - 0.39, y / fh - 0.5]);
      for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
      pts = all.slice(0, 190);
    }, () => {});
    return window.TLO_PLOTNO(host, opts, {
      init(s) {
        const { ekrany, tel } = window.TLO_SKALA(s);
        P = Array.from({ length: Math.round(Math.max(210, (tel ? 60 : 120) * ekrany)) }, (_, i) => {
          const ang = rnd(0, 6.283), sp = rnd(3, 7);
          return { x: Math.random(), y: Math.random(), dx: Math.cos(ang) * sp, dy: Math.sin(ang) * sp + 0.8, p: rnd(0, 6.283), w: rnd(0.12, 0.3), g: rnd(0.15, 0.45), r: rnd(2.2, 4.8), k: i % 2, i };
        });
      },
      step(s) {
        // nowy koliber: w widocznej części sekcji, z boku (na telefonie wyżej, nad treścią)
        if (!pts.length) return;
        // w czasie ekranu wejścia i lotu tła nie widać: pierwszy koliber 2,5 s po wejściu na stronę albo sekcji na ekran
        if (next < 0 || document.documentElement.classList.contains('intro')) next = s.t + 2.5;
        if (s.t >= next) {
          next = s.t + CYKL;
          const r = s.host.getBoundingClientRect(), top = Math.max(0, -r.top), bot = Math.min(s.H, innerHeight - r.top);
          if (bot - top < 200) return;
          const tel = s.W < 700, size = tel ? 190 : 250;
          cel = { x: tel ? s.W * 0.5 : s.W * (Math.random() > 0.5 ? 0.82 : 0.18), y: top + (bot - top) * (tel ? 0.45 : 0.4), size };
          start = s.t;
        }
      },
      draw(s) {
        const c = s.c;
        c.clearRect(0, 0, s.W, s.H);
        c.globalCompositeOperation = 'lighter';
        const tt = start < 0 ? 1e9 : s.t - start;
        let f = 0, rozsyp = 0;
        if (cel && tt < ZLOT) f = ease(tt / ZLOT);
        else if (cel && tt < ZLOT + STOI) f = 1;
        else if (cel && tt < ZLOT + STOI + ROZSYP) { const u = (tt - ZLOT - STOI) / ROZSYP; f = 1 - (1 - Math.pow(1 - u, 3)); rozsyp = Math.sin(u * Math.PI); }
        for (const p of P) {
          const x0 = p.x * s.W + s.t * p.dx + 7 * Math.sin(s.t * p.w + p.p), y0 = p.y * s.H + s.t * p.dy + 6 * Math.cos(s.t * p.w * 0.8 + p.p);
          let X = ((x0 % s.W) + s.W) % s.W, Y = ((y0 % s.H) + s.H) % s.H, jas = 0.5 + 0.5 * Math.pow(Math.max(0, Math.sin(s.t * p.g + p.p)), 6), r = p.r;
          const pt = p.i < pts.length ? pts[p.i] : null;
          if (pt && cel && f > 0) {
            const tx = cel.x + pt[0] * cel.size + 1.5 * Math.sin(s.t * 3 + p.p), ty = cel.y + pt[1] * cel.size + 1.5 * Math.cos(s.t * 2.6 + p.p);
            X += (tx - X) * f; Y += (ty - Y) * f;
            if (rozsyp) { const vx = X - cel.x, vy = Y - cel.y, d = Math.hypot(vx, vy) || 1; X += vx / d * 40 * rozsyp; Y += vy / d * 40 * rozsyp; }
            jas = Math.max(jas, 0.55 + 0.4 * f); r = r * (1 - 0.35 * f) + 1.6 * f;
          }
          c.globalAlpha = clamp(jas, 0, 1);
          c.drawImage(window.TLO_DROBINA[p.k], X - r, Y - r, r * 2, r * 2);
        }
        c.globalAlpha = 1;
      },
    });
  },
});
