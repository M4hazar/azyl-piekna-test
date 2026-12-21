/* Promienie światła: miękkie smugi ciepłego światła z lewego górnego rogu, jak przez okno,
   a w nich drobinki kurzu, które widać i które połyskują tylko tam, gdzie pada światło. */
(window.TLA = window.TLA || []).push({
  id: 'promienie',
  nazwa: 'Promienie światła',
  opis: 'Miękkie, ciepłe smugi światła wpadają ukośnie z górnego rogu jak przez okno, powoli się kołyszą i oddychają jasnością. W smugach unoszą się drobinki kurzu, które połyskują tylko tam, gdzie pada światło.',
  start(host, opts) {
    // Dwie warstwy: smugi liczone w 1/3 rozdzielczości (są miękkie, CSS je rozciąga), drobinki w pełnej.
    const SKALA = 1 / 3;
    const smugi = document.createElement('canvas'), pyl = document.createElement('canvas');
    const cs = smugi.getContext('2d'), cp = pyl.getContext('2d');
    host.append(smugi, pyl);

    const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
    const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const rnd = (a, b) => a + Math.random() * (b - a);

    // Profil smugi wzdłuż i w poprzek (ten sam liczymy dla drobinek, żeby lśniły dokładnie w świetle).
    const wzdluz = (v) => smooth(0, 0.04, v) * Math.pow(1 - v, 1.5);
    const szerokosc = (v) => 0.4 + 0.6 * v; // smuga lekko się rozszerza, jak prawdziwe światło

    // Gotowy obrazek jednej smugi: x w poprzek, y wzdłuż. Kolor od jasnego złota do cieplejszego.
    const smuga = (() => {
      const BW = 64, BL = 256, s = document.createElement('canvas');
      s.width = BW; s.height = BL;
      const x = s.getContext('2d'), img = x.createImageData(BW, BL), d = img.data;
      const prazki = new Float32Array(BW); // delikatne podłużne prążki w środku smugi
      for (let i = 0; i < BW; i++) prazki[i] = 0.9 + 0.1 * (0.5 + 0.5 * Math.sin(i * 0.83 + 1.3)) * (0.5 + 0.5 * Math.sin(i * 0.31 + 0.4));
      for (let j = 0; j < BL; j++) {
        const v = j / (BL - 1), w = szerokosc(v), al = wzdluz(v);
        const r = 245 - 30 * v, g = 229 - 45 * v, b = 184 - 70 * v; // #F5E5B8 ku #D7B472
        for (let i = 0; i < BW; i++) {
          const u = ((i + 0.5) / BW * 2 - 1) / w;
          const cross = u * u < 1 ? Math.pow(1 - u * u, 1.6) : 0;
          const k = (j * BW + i) * 4;
          d[k] = r; d[k + 1] = g; d[k + 2] = b;
          d[k + 3] = clamp(Math.round(255 * cross * al * prazki[i] + Math.random() - 0.5), 0, 255);
        }
      }
      x.putImageData(img, 0, 0);
      return s;
    })();

    // Miękka kula światła (poświata przy oknie, maska środka) i drobinka.
    const kula = (stops, size = 128) => {
      const s = document.createElement('canvas'); s.width = s.height = size;
      const x = s.getContext('2d'), h = size / 2, g = x.createRadialGradient(h, h, 0, h, h, h);
      stops.forEach(([at, c]) => g.addColorStop(at, c));
      x.fillStyle = g; x.fillRect(0, 0, size, size);
      return s;
    };
    const POSWIATA = kula([[0, 'rgba(240,214,160,0.9)'], [0.35, 'rgba(226,190,128,0.35)'], [0.7, 'rgba(210,174,106,0.08)'], [1, 'rgba(210,174,106,0)']]);
    const MASKA = kula([[0, 'rgba(0,0,0,1)'], [0.45, 'rgba(0,0,0,0.8)'], [1, 'rgba(0,0,0,0)']]);
    const DROBINKI = ['255,240,206', '236,208,150'].map((rgb) => kula([[0, `rgba(${rgb},1)`], [0.16, `rgba(${rgb},0.9)`], [0.34, `rgba(${rgb},0.35)`], [0.62, `rgba(${rgb},0.07)`], [1, `rgba(${rgb},0)`]], 32));
    const BLISKA = kula([[0, 'rgba(250,232,190,0.7)'], [0.3, 'rgba(240,214,160,0.45)'], [0.65, 'rgba(226,190,128,0.12)'], [1, 'rgba(226,190,128,0)']], 32); // drobinka bliżej oka, nieostra

    // Mgiełka: zapętlony miękki szum, który powoli płynie i lekko przyciemnia smugi w różnych miejscach.
    const mgla = (() => {
      const N = 128, s = document.createElement('canvas'); s.width = s.height = N;
      const x = s.getContext('2d'), img = x.createImageData(N, N), d = img.data;
      const siatka = (n) => { const a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = Math.random(); return a; };
      const oktawy = [[4, siatka(4), 0.6], [8, siatka(8), 0.3], [16, siatka(16), 0.1]];
      const f = (t) => t * t * (3 - 2 * t);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        let v = 0;
        for (const [n, a, w] of oktawy) {
          const gx = i / N * n, gy = j / N * n, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = f(gx - x0), fy = f(gy - y0);
          const p = (xx, yy) => a[(yy % n) * n + (xx % n)];
          v += w * ((p(x0, y0) * (1 - fx) + p(x0 + 1, y0) * fx) * (1 - fy) + (p(x0, y0 + 1) * (1 - fx) + p(x0 + 1, y0 + 1) * fx) * fy);
        }
        const k = (j * N + i) * 4;
        d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = Math.round(255 * (0.7 + 0.3 * smooth(0.2, 0.8, v)));
      }
      x.putImageData(img, 0, 0);
      return s;
    })();
    const wzorMgly = cs.createPattern(mgla, 'repeat');

    // Smugi rozchodzą się lekko z okna za lewym górnym rogiem: szersze i węższe, nierówno rozstawione.
    // a: kąt względem osi, o: przesunięcie w oknie, w: szerokość na końcu (w jednostkach S),
    // p: siła (środkowa, za tekstem, najsłabsza), f/ph: tempo i faza oddechu.
    const PASMA = [
      { a: -0.21, o: -0.12, w: 0.17, p: 0.95, f: 0.37, ph: 0.4 },
      { a: -0.135, o: -0.075, w: 0.07, p: 0.6, f: 0.53, ph: 2.1 },
      { a: -0.065, o: -0.035, w: 0.2, p: 0.75, f: 0.31, ph: 4.0 },
      { a: 0.025, o: 0.01, w: 0.09, p: 0.45, f: 0.47, ph: 1.0 },
      { a: 0.1, o: 0.05, w: 0.22, p: 0.85, f: 0.29, ph: 5.2 },
      { a: 0.17, o: 0.085, w: 0.08, p: 0.6, f: 0.43, ph: 3.1 },
      { a: 0.24, o: 0.125, w: 0.16, p: 0.85, f: 0.34, ph: 0.9 },
    ];
    const geo = PASMA.map(() => ({ px: 0, py: 0, dx: 0, dy: 0, nx: 0, ny: 0, hw: 0, len: 0, p: 0 }));

    let W = 0, H = 0, S = 0, dpr = 1, lw = 0, lh = 0, ox = 0, oy = 0, kat = 0, chmura = 1, skalaPylu = 1;
    let drob = [], raf = 0, last = 0, t = opts.calm ? 14 : rnd(0, 40);

    // Geometria smug w danej chwili: kołysanie wokół okna i oddychanie jasnością.
    const ustaw = () => {
      const kat0 = clamp(Math.atan2(H * 0.95, W * 0.85), 0.5, 1.1);
      kat = kat0 + 0.03 * Math.sin(t * 0.21) + 0.012 * Math.sin(t * 0.083 + 1.7);
      ox = -0.13 * S; oy = -0.17 * S; // okno za lewym górnym rogiem
      chmura = 0.8 + 0.2 * Math.sin(t * 0.13 + 0.6) * Math.sin(t * 0.051 + 2.2); // jak przepływająca chmura
      PASMA.forEach((b, i) => {
        const g = geo[i], a = kat + b.a + 0.01 * Math.sin(t * 0.17 + b.ph), dx = Math.cos(a), dy = Math.sin(a);
        g.dx = dx; g.dy = dy; g.nx = -dy; g.ny = dx;
        g.px = ox - Math.sin(kat) * b.o * S; g.py = oy + Math.cos(kat) * b.o * S;
        g.hw = b.w * S * (0.92 + 0.08 * Math.sin(t * 0.23 + b.ph * 2)) / 2;
        g.len = 1.6 * Math.hypot(W, H);
        g.p = b.p * chmura * (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * b.f + b.ph)));
      });
    };

    // Ile światła pada w punkcie (0..~1), z przygaszonym środkiem pod tekstem.
    const srodek = (x, y) => {
      const ex = (x - W / 2) / (W * 0.42), ey = (y - H * 0.5) / (H * 0.24);
      return 1 - 0.6 * Math.exp(-(ex * ex + ey * ey) * 1.2);
    };
    const swiatlo = (x, y) => {
      let s = 0;
      for (const g of geo) {
        const rx = x - g.px, ry = y - g.py, v = (rx * g.dx + ry * g.dy) / g.len;
        if (v <= 0 || v >= 1) continue;
        const u = (rx * g.nx + ry * g.ny) / (g.hw * szerokosc(v));
        if (u <= -1 || u >= 1) continue;
        const c = 1 - u * u;
        s += g.p * c * c * wzdluz(v);
      }
      return s;
    };

    const rysujSmugi = () => {
      cs.setTransform(1, 0, 0, 1, 0, 0);
      cs.globalCompositeOperation = 'source-over'; cs.globalAlpha = 1;
      cs.clearRect(0, 0, lw, lh);
      cs.setTransform(SKALA, 0, 0, SKALA, 0, 0); // dalej rysujemy w pikselach CSS
      cs.globalCompositeOperation = 'lighter';
      const R = 1.1 * S;
      cs.globalAlpha = 0.34 * chmura;
      cs.drawImage(POSWIATA, ox - R, oy - R, R * 2, R * 2);
      // bardzo delikatna ciepła mgiełka wzdłuż światła
      const kx = Math.cos(kat), ky = Math.sin(kat);
      cs.setTransform(SKALA * kx, SKALA * ky, -SKALA * ky, SKALA * kx, ox * SKALA, oy * SKALA);
      cs.globalAlpha = 0.14 * chmura;
      cs.drawImage(POSWIATA, -0.2 * S, -0.55 * S, 2.2 * S, 1.1 * S);
      for (const g of geo) {
        cs.setTransform(SKALA * g.nx, SKALA * g.ny, SKALA * g.dx, SKALA * g.dy, g.px * SKALA, g.py * SKALA);
        cs.globalAlpha = clamp(0.5 * g.p, 0, 1);
        cs.drawImage(smuga, -g.hw, 0, g.hw * 2, g.len);
      }
      // Mgiełka płynie powoli i wycisza smugi w miejscach, jak dym w świetle.
      cs.setTransform(1, 0, 0, 1, 0, 0);
      cs.globalAlpha = 1;
      cs.globalCompositeOperation = 'destination-in';
      const m = Math.max(1.5, S * SKALA / 90);
      if (wzorMgly.setTransform) wzorMgly.setTransform(new DOMMatrix([m * 1.6, 0, 0, m, (t * 4) % (128 * m * 1.6), (-t * 2.2) % (128 * m)]));
      cs.fillStyle = wzorMgly; cs.fillRect(0, 0, lw, lh);
      // Pod tekstem smugi łagodnieją.
      cs.globalCompositeOperation = 'destination-out';
      cs.globalAlpha = 0.55;
      cs.drawImage(MASKA, lw * 0.5 - lw * 0.6, lh * 0.5 - lh * 0.33, lw * 1.2, lh * 0.66);
      cs.globalCompositeOperation = 'source-over'; cs.globalAlpha = 1;
    };

    const nowaDrobinka = (x, y) => {
      const z = Math.pow(Math.random(), 1.4); // większość daleko i drobna
      const blisko = z > 0.86; // nieliczne bliżej, większe i miękkie
      return { x, y, z, blisko, r: blisko ? rnd(2.4, 3.6) : 0.75 + 1.9 * z, k: Math.random() < 0.6 ? 0 : 1, p: rnd(0, 6.28), p2: rnd(0, 6.28),
        f: rnd(0.4, 1.1), g: rnd(0.35, 0.95), jas: rnd(0.6, 1) };
    };

    const rysujPyl = (dt) => {
      cp.setTransform(dpr, 0, 0, dpr, 0, 0);
      cp.globalCompositeOperation = 'source-over'; cp.globalAlpha = 1;
      cp.clearRect(0, 0, W, H);
      cp.globalCompositeOperation = 'lighter';
      for (const d of drob) {
        if (dt) {
          // powolne krążenie powietrza w pokoju
          const sp = 0.45 + d.z * 0.9;
          d.x += (2.2 + 7 * Math.sin(d.y * 0.0042 + t * 0.13 + d.p)) * sp * dt;
          d.y += (1.4 + 6 * Math.cos(d.x * 0.0037 - t * 0.1 + d.p2)) * sp * dt;
          if (d.x > W + 12) d.x -= W + 24; else if (d.x < -12) d.x += W + 24;
          if (d.y > H + 12) d.y -= H + 24; else if (d.y < -12) d.y += H + 24;
        }
        const L = swiatlo(d.x, d.y);
        if (L < 0.015) continue;
        const mig = 0.6 + 0.4 * Math.sin(t * d.f + d.p);
        const blysk = Math.pow(Math.max(0, Math.sin(t * d.g + d.p2)), 18);
        const a = clamp(L * d.jas * (0.45 + 0.45 * mig + 1.2 * blysk) * srodek(d.x, d.y) * 2.1, 0, 1);
        if (a < 0.02) continue;
        const s = d.r * 4.5 * skalaPylu;
        if (d.blisko) { cp.globalAlpha = a * 0.55; cp.drawImage(BLISKA, d.x - s / 2, d.y - s / 2, s, s); continue; }
        cp.globalAlpha = a;
        cp.drawImage(DROBINKI[d.k], d.x - s / 2, d.y - s / 2, s, s);
        if (blysk > 0.25) { // chwilowy połysk drobinki w świetle
          const h = s * 2.4;
          cp.globalAlpha = a * 0.5 * blysk;
          cp.drawImage(DROBINKI[0], d.x - h / 2, d.y - h / 2, h, h);
        }
      }
      cp.globalAlpha = 1;
    };

    const rysuj = (dt) => { if (W && H) { ustaw(); rysujSmugi(); rysujPyl(dt); } };

    const fit = () => {
      W = host.clientWidth; H = host.clientHeight; S = Math.sqrt(W * H); skalaPylu = clamp(S / 760, 1, 1.3);
      if (!W || !H) return; // scena jeszcze niewidoczna
      dpr = Math.min(devicePixelRatio || 1, 1.5);
      pyl.width = Math.round(W * dpr); pyl.height = Math.round(H * dpr);
      lw = Math.max(1, Math.ceil(W * SKALA)); lh = Math.max(1, Math.ceil(H * SKALA));
      smugi.width = lw; smugi.height = lh;
      const n = Math.round(clamp(W * H / 2000, 180, 380));
      while (drob.length > n) drob.pop();
      while (drob.length < n) drob.push(nowaDrobinka(rnd(0, W), rnd(0, H)));
      for (const d of drob) { if (d.x > W) d.x = rnd(0, W); if (d.y > H) d.y = rnd(0, H); }
      rysuj(0);
    };

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden) { last = now; return; }
      if (now - last < 14) return; // na ekranach 120 Hz wystarczy 60 klatek
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now; t += dt;
      rysuj(dt);
    };

    const ro = new ResizeObserver(fit);
    ro.observe(host);
    fit();
    if (!opts.calm) { last = performance.now(); raf = requestAnimationFrame(frame); }
    return () => { cancelAnimationFrame(raf); ro.disconnect(); smugi.remove(); pyl.remove(); };
  },
});
