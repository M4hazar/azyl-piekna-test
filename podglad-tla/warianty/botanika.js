/* Złota kreska i Ogród kolibra.
   Niewidzialne pióro rysuje cienką złotą linią gałązki z listkami i kwiatem na marginesach widocznej części sekcji:
   łodyga rośnie, listki rozwijają się po kolei, na końcu rozkwita kwiat. Rysunek trwa chwilę, potem gaśnie, a gdzie
   indziej powstaje następny. W Ogrodzie kolibra do rozkwitłego kwiatu przylatuje koliber z logo, unosi się przy nim
   i odlatuje. */
const BOTANIKA_PTAK = new URL('../../assets/img/kursor-koliber.webp', document.currentScript.src).href;
(() => {
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ease = (u) => 1 - Math.pow(1 - u, 3);
  const inOut = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

  // gałązka: lista kresek {pts, t0, dur, w}; x0, y0 to nasada, ang kierunek wzrostu
  const galazka = (x0, y0, ang, sk) => {
    const L = rnd(170, 240) * sk, bend = rnd(0.25, 0.55) * (Math.random() > 0.5 ? 1 : -1);
    const d = [Math.cos(ang), Math.sin(ang)], n = [-d[1], d[0]];
    const P = [[x0, y0], [x0 + d[0] * L * 0.35 + n[0] * L * bend * 0.5, y0 + d[1] * L * 0.35 + n[1] * L * bend * 0.5],
      [x0 + d[0] * L * 0.72 - n[0] * L * bend * 0.25, y0 + d[1] * L * 0.72 - n[1] * L * bend * 0.25], [x0 + d[0] * L, y0 + d[1] * L]];
    const bez = (t) => { const m = 1 - t; return [0, 1].map((k) => m * m * m * P[0][k] + 3 * m * m * t * P[1][k] + 3 * m * t * t * P[2][k] + t * t * t * P[3][k]); };
    const kat = (t) => { const a = bez(Math.max(0, t - 0.01)), b = bez(Math.min(1, t + 0.01)); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
    const S = [], STEM = 2.4;
    S.push({ pts: Array.from({ length: 70 }, (_, i) => bez(i / 69)), t0: 0, dur: STEM, w: 1.5 });
    // listki: na przemian po obu stronach, coraz mniejsze ku końcowi
    [0.2, 0.33, 0.46, 0.59, 0.72, 0.84].forEach((t, i) => {
      const s = i % 2 ? 1 : -1, b = bez(t), a = kat(t) + s * rnd(0.65, 0.95), len = rnd(30, 44) * sk * (1 - t * 0.35), wid = len * rnd(0.32, 0.42);
      const ld = [Math.cos(a), Math.sin(a)], ln = [-ld[1], ld[0]], tip = [b[0] + ld[0] * len, b[1] + ld[1] * len];
      const q = (c, u) => { const m = 1 - u; return [m * m * b[0] + 2 * m * u * c[0] + u * u * tip[0], m * m * b[1] + 2 * m * u * c[1] + u * u * tip[1]]; };
      const cL = [b[0] + ld[0] * len * 0.5 + ln[0] * wid, b[1] + ld[1] * len * 0.5 + ln[1] * wid], cR = [b[0] + ld[0] * len * 0.5 - ln[0] * wid, b[1] + ld[1] * len * 0.5 - ln[1] * wid];
      const outline = [...Array.from({ length: 14 }, (_, k) => q(cL, k / 13)), ...Array.from({ length: 14 }, (_, k) => q(cR, 1 - k / 13))];
      S.push({ pts: outline, t0: STEM * t, dur: 0.9, w: 1.2 });
      S.push({ pts: Array.from({ length: 8 }, (_, k) => [b[0] + ld[0] * len * 0.82 * k / 7, b[1] + ld[1] * len * 0.82 * k / 7]), t0: STEM * t + 0.55, dur: 0.45, w: 0.8 });
    });
    // kwiat na końcu: płatki jako pętle wokół środka
    const c = bez(1), base = kat(1), np = 5 + (Math.random() > 0.5 ? 1 : 0), pl = rnd(22, 30) * sk;
    for (let i = 0; i < np; i++) {
      const a = base + (i / np) * 6.283, pd = [Math.cos(a), Math.sin(a)], pn = [-pd[1], pd[0]], tip = [c[0] + pd[0] * pl, c[1] + pd[1] * pl];
      const q = (cc, u) => { const m = 1 - u; return [m * m * c[0] + 2 * m * u * cc[0] + u * u * tip[0], m * m * c[1] + 2 * m * u * cc[1] + u * u * tip[1]]; };
      const w = pl * 0.55, cL = [c[0] + pd[0] * pl * 0.6 + pn[0] * w, c[1] + pd[1] * pl * 0.6 + pn[1] * w], cR = [c[0] + pd[0] * pl * 0.6 - pn[0] * w, c[1] + pd[1] * pl * 0.6 - pn[1] * w];
      S.push({ pts: [...Array.from({ length: 12 }, (_, k) => q(cL, k / 11)), ...Array.from({ length: 12 }, (_, k) => q(cR, 1 - k / 11))], t0: STEM + i * 0.22, dur: 0.75, w: 1.3 });
    }
    S.push({ pts: Array.from({ length: 16 }, (_, k) => [c[0] + 4 * sk * Math.cos(k / 15 * 6.283), c[1] + 4 * sk * Math.sin(k / 15 * 6.283)]), t0: STEM + np * 0.22 + 0.4, dur: 0.5, w: 1.3 });
    return { S, kwiat: c, koniec: Math.max(...S.map((s) => s.t0 + s.dur)) };
  };

  const rysuj = (c, g, tau, alfa) => {
    c.globalAlpha = alfa;
    for (const s of g.S) {
      const u = Math.max(0, Math.min(1, (tau - s.t0) / s.dur));
      if (u <= 0) continue;
      const m = ease(u) * (s.pts.length - 1), k = Math.floor(m), f = m - k;
      c.lineWidth = s.w;
      c.beginPath(); c.moveTo(s.pts[0][0], s.pts[0][1]);
      for (let i = 1; i <= k; i++) c.lineTo(s.pts[i][0], s.pts[i][1]);
      if (k + 1 < s.pts.length) c.lineTo(s.pts[k][0] + (s.pts[k + 1][0] - s.pts[k][0]) * f, s.pts[k][1] + (s.pts[k + 1][1] - s.pts[k][1]) * f);
      c.stroke();
    }
  };

  const zrob = (id, zPtakiem) => ({
    id,
    start(host, opts) {
      const TRZYMA = 7, GASNIE = 2.2;
      let R = [], nastepny = 0, strona = Math.random() > 0.5 ? 1 : -1, ptak = null, img = null;
      if (zPtakiem) { const im = new Image(); im.src = BOTANIKA_PTAK; im.decode().then(() => { img = im; }, () => {}); }
      const wolneMiejsce = (s) => {
        const r = s.host.getBoundingClientRect(), top = Math.max(0, -r.top), bot = Math.min(s.H, innerHeight - r.top);
        if (bot - top < 260) return null;
        const tel = s.W < 700, sk = tel ? 0.7 : 1;
        strona = -strona;
        // na komputerze boczne marginesy, na telefonie przy brzegu; gałązka rośnie w górę i lekko do środka
        const x = strona > 0 ? s.W * (tel ? 0.04 : rnd(0.05, 0.16)) : s.W * (tel ? 0.96 : rnd(0.84, 0.95));
        const y = top + (bot - top) * rnd(0.78, 0.92);
        return galazka(x, y, -Math.PI / 2 + strona * rnd(0.12, 0.42), sk);
      };
      return window.TLO_PLOTNO(host, opts, {
        init(s) { R = []; nastepny = s.t + (opts.calm ? 0 : 0.6); if (opts.calm) { const g = wolneMiejsce(s); if (g) R.push({ g, t: s.t - g.koniec }); } },
        step(s, dt) {
          if (document.documentElement.classList.contains('intro')) { nastepny = s.t + 0.6; return; }
          R = R.filter((r) => s.t - r.t < r.g.koniec + TRZYMA + GASNIE);
          const ile = s.W < 700 ? 1 : 2;
          if (R.length < ile && s.t >= nastepny) { const g = wolneMiejsce(s); if (g) R.push({ g, t: s.t }); nastepny = s.t + rnd(3.5, 5.5); }
          if (!zPtakiem || !img) return;
          // koliber: leci do świeżo rozkwitłego kwiatu, unosi się przy nim i odlatuje
          if (!ptak) {
            const r = R.find((x) => !x.odwiedzony && s.t - x.t > x.g.koniec + 0.3 && s.t - x.t < x.g.koniec + 2);
            if (r) {
              r.odwiedzony = true;
              const k = r.g.kwiat, sk = s.W < 700 ? 0.7 : 0.95;
              // ptak od strony środka ekranu, przodem do kwiatu; dziób (w klatce 8, 35, czyli -28, -11 od środka klatki)
              // tuż przy środku kwiatu. face 1: dziób w lewo (jak na obrazku), -1: odbity, dziób w prawo
              const face = k[0] > s.W / 2 ? -1 : 1, gap = 6 * sk, hx = k[0] + face * (gap + 28 * sk), hy = k[1] + 11 * sk;
              ptak = { t: s.t, face, sk, from: [hx + face * 260, hy - 170], at: [hx, hy], to: [hx + face * 420, hy - 320] };
            }
          } else if (s.t - ptak.t > 7.2) ptak = null;
        },
        draw(s) {
          const c = s.c;
          c.clearRect(0, 0, s.W, s.H);
          c.lineCap = 'round'; c.lineJoin = 'round';
          c.strokeStyle = 'rgb(214,178,110)';
          for (const r of R) {
            const tau = s.t - r.t, po = tau - r.g.koniec - TRZYMA;
            rysuj(c, r.g, tau, po > 0 ? Math.max(0, 1 - po / GASNIE) * 0.85 : 0.85);
          }
          c.globalAlpha = 1;
          if (ptak && img) {
            const tt = s.t - ptak.t, S = img.naturalHeight / 92;
            let x, y, lot = true;
            if (tt < 2.2) { const u = inOut(tt / 2.2); x = ptak.from[0] + (ptak.at[0] - ptak.from[0]) * u; y = ptak.from[1] + (ptak.at[1] - ptak.from[1]) * u - Math.sin(u * Math.PI) * 40; }
            else if (tt < 5.2) { x = ptak.at[0] + 2 * Math.sin(tt * 2.1); y = ptak.at[1] + 4 * Math.sin(tt * 3.3); lot = false; }
            else { const u = Math.min(1, (tt - 5.2) / 2); const e = u * u; x = ptak.at[0] + (ptak.to[0] - ptak.at[0]) * e; y = ptak.at[1] + (ptak.to[1] - ptak.at[1]) * e; }
            // przy kwiecie skrzydła szybko, w locie trochę wolniej
            const fr = 1 + (Math.floor(tt * (lot ? 30 : 42)) % 12), face = tt > 5.2 ? -ptak.face : ptak.face;
            c.save(); c.translate(x, y); c.scale(face * ptak.sk, ptak.sk);
            c.drawImage(img, fr * 72 * S, 0, 72 * S, 92 * S, -36, -46, 72, 92);
            c.restore();
          }
        },
      });
    },
  });
  (window.TLA = window.TLA || []).push(zrob('kreska', false), zrob('ogrod', true));
})();
