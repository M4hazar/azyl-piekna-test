/* Piórka: kilka złotych piórek koliberka opada powoli, kołysze się jak w nieruchomym powietrzu i obraca,
   a światło co jakiś czas przesuwa się po ich chorągiewkach. Każde pióro jest rysowane raz na osobne
   płótna (zwykłe i dwa błyski, lewej i prawej strony); w klatce zostaje tylko kilka drawImage. */
(window.TLA = window.TLA || []).push({
  id: 'piorka',
  nazwa: 'Piórka',
  opis: 'Kilka delikatnych złotych piórek, jak z koliberka z logo, opada powoli, kołysze się na boki i obraca. Co jakiś czas światło prześlizguje się po ich brzegu.',
  start(host, opts) {
    const canvas = document.createElement('canvas'), c = canvas.getContext('2d');
    host.append(canvas);
    const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
    const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
    const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const S0 = 0.16; // do tego miejsca goła dutka z puchem, dalej chorągiewka
    // barwy od dalekich do bliskich: promienie, stosina
    const TONES = [['178,138,77', '210,174,106'], ['210,174,106', '233,211,163'], ['233,211,163', '245,229,184']];
    const GLINT = '245,229,184';

    // Kształt pióra w jednostkach długości (L = 1, nasada w 0,0, czubek w górę).
    function shape() {
      const wl = rnd(0.11, 0.14), wr = rnd(0.14, 0.18), bend = rnd(0.05, 0.11) * (Math.random() < 0.5 ? -1 : 1);
      const P = (s) => [bend * s * s, -s];
      const T = (s) => { const dx = 2 * bend * s, n = Math.hypot(dx, 1); return [dx / n, -1 / n]; };
      const width = (s, w) => { const u = (s - S0) / (1 - S0); return u <= 0 || u >= 1 ? 0 : w * Math.pow(u, 0.45) * Math.pow(1 - u, 0.4) / 0.556; };
      const barbs = [];
      const add = (s, side, th, len, bendK, wob, a, lw, down) => {
        const [px, py] = P(s), [tx, ty] = T(s), nx = -ty * side, ny = tx * side;
        const cs = Math.cos(th), sn = Math.sin(th), dx = tx * cs + nx * sn, dy = ty * cs + ny * sn;
        // promień wychodzi szerzej i zagina się ku czubkowi
        const ox = nx * cs - tx * sn, oy = ny * cs - ty * sn;
        barbs.push({ side, a, lw, down, x0: px, y0: py, ex: px + dx * len, ey: py + dy * len,
          qx: px + dx * len * 0.5 + ox * len * bendK + wob * rnd(-1, 1) * len, qy: py + dy * len * 0.5 + oy * len * bendK + wob * rnd(-1, 1) * len });
      };
      for (const side of [-1, 1]) {
        const w = side < 0 ? wl : wr, N = 140;
        const splits = [rnd(0.3, 0.45), rnd(0.52, 0.66), rnd(0.72, 0.86)].filter(() => Math.random() < 0.5);
        for (let i = 0; i < N; i++) {
          const s = S0 + (1 - S0) * (i + rnd(-0.35, 0.35)) / N;
          const fluff = 1 - smooth(S0, S0 + 0.15, s); // 1 = puszysty dół chorągiewki
          let th = 0.98 - 0.42 * s + fluff * rnd(-0.2, 0.35);
          for (const sp of splits) { const d = s - sp; if (d > 0 && d < 0.05) th -= 0.2 * (1 - d / 0.05); } // rozszczepienia
          const cs = Math.cos(th), sn = Math.sin(th);
          let lo = 0, hi = 0.6; // długość: koniec promienia dotyka obrysu (bisekcja)
          for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (m * sn > width(s + m * cs, w)) hi = m; else lo = m; }
          const len = lo * (1 + fluff * rnd(0, 0.45)) * rnd(0.95, 1.03);
          if (len > 0.004) add(s, side, th, len, 0.13, fluff * 0.18, 0.5 + 0.2 * (i % 3) / 2 - 0.25 * fluff, 1 - 0.3 * fluff, false);
        }
      }
      for (let i = 0; i < 34; i++) { // puch przy nasadzie
        add(rnd(0.03, S0 + 0.02), i % 2 ? 1 : -1, rnd(0.45, 1.25), rnd(0.06, 0.14), rnd(-0.1, 0.35), 0.25, rnd(0.2, 0.36), 0.7, true);
      }
      let x0 = 0, x1 = 0, y0 = -1, y1 = 0;
      for (const b of barbs) for (const [x, y] of [[b.ex, b.ey], [b.qx, b.qy]]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      return { barbs, P, width, wl, wr, box: [x0 - 0.06, y0 - 0.06, x1 + 0.06, y1 + 0.06] };
    }

    // Rysuje kształt na płótnie o długości L px. mode: 0 zwykłe pióro, -1 / 1 błysk lewej / prawej strony.
    function sprite(f, L, tone, mode) {
      const [bx0, by0, bx1, by1] = f.box, cv = document.createElement('canvas');
      cv.width = Math.ceil((bx1 - bx0) * L); cv.height = Math.ceil((by1 - by0) * L);
      const x = cv.getContext('2d');
      x.setTransform(L, 0, 0, L, -bx0 * L, -by0 * L);
      x.lineCap = 'round';
      const lw = Math.max(0.6, L / 320) / L;
      if (mode === 0) {
        // delikatne wypełnienie chorągiewki, żeby pióro miało ciało
        x.beginPath();
        for (let s = S0; s <= 1.0001; s += 0.02) { const [px, py] = f.P(s); x.lineTo(px - f.width(s, f.wl) * 0.92, py); }
        for (let s = 1; s >= S0; s -= 0.02) { const [px, py] = f.P(s); x.lineTo(px + f.width(s, f.wr) * 0.92, py); }
        x.fillStyle = `rgba(${tone[0]},0.08)`; x.fill();
        // promienie w kilku przeplatanych grupach, żeby gęstość narastała przy stosinie
        const groups = new Map();
        for (const b of f.barbs) { const k = Math.round(b.a * 20) + (b.down ? 100 : 0); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(b); }
        x.strokeStyle = `rgb(${tone[0]})`;
        for (const list of groups.values()) {
          x.globalAlpha = list[0].a; x.lineWidth = lw * list[0].lw;
          for (let i = 0; i < 3; i++) { // trzy przebiegi przeplotu, nakładające się promienie się sumują
            x.beginPath();
            for (let j = i; j < list.length; j += 3) { const b = list[j]; x.moveTo(b.x0, b.y0); x.quadraticCurveTo(b.qx, b.qy, b.ex, b.ey); }
            x.stroke();
          }
        }
      } else {
        // błysk: zewnętrzne części promieni jednej strony, jaśniejsze ku brzegowi
        x.strokeStyle = `rgb(${GLINT})`; x.lineWidth = lw * 1.1;
        for (const [t0, a] of [[0.3, 0.4], [0.65, 0.55]]) {
          x.globalAlpha = a; x.beginPath();
          for (const b of f.barbs) {
            if (b.side !== mode || b.down) continue;
            const ax = b.x0 + (b.qx - b.x0) * t0, ay = b.y0 + (b.qy - b.y0) * t0, cx = b.qx + (b.ex - b.qx) * t0, cy = b.qy + (b.ey - b.qy) * t0;
            x.moveTo(ax + (cx - ax) * t0, ay + (cy - ay) * t0); x.quadraticCurveTo(cx, cy, b.ex, b.ey);
          }
          x.stroke();
        }
      }
      // stosina: zwężający się pasek od nasady do czubka
      x.globalAlpha = mode === 0 ? 0.9 : 0.3; x.fillStyle = `rgb(${mode === 0 ? tone[1] : GLINT})`;
      x.beginPath();
      const hw = (s) => Math.max(0.003, 0.009 * (1 - 0.85 * s));
      for (let s = 0; s <= 0.97; s += 0.03) { const [px, py] = f.P(s); x.lineTo(px - hw(s), py); }
      for (let s = 0.97; s >= 0; s -= 0.03) { const [px, py] = f.P(s); x.lineTo(px + hw(s), py); }
      x.fill();
      return cv;
    }
    // miękka poświata: to samo pióro kilka razy zmniejszone o połowę (rozmycie bez filtrów)
    function glow(src, k) {
      let cur = src;
      for (let i = Math.round(Math.log2(5 * k)); i > 0; i--) { // promień rozmycia ok. 5 px ekranu
        const n = document.createElement('canvas');
        n.width = Math.max(2, cur.width >> 1); n.height = Math.max(2, cur.height >> 1);
        n.getContext('2d').drawImage(cur, 0, 0, n.width, n.height); cur = n;
      }
      return cur;
    }

    // Miejsca startowe, żeby od pierwszej chwili kompozycja była ładna: x, y, głębia (1 = blisko), obrót.
    // Pierwsze sześć (telefon) jest rozłożone równo w pionie.
    const SLOTS = [[0.14, 0.14, 1, 0.5], [0.84, 0.3, 0.6, 2.2], [0.1, 0.48, 0.3, -2], [0.86, 0.64, 0.95, -0.4], [0.28, 0.8, 0.55, 1.4],
      [0.6, 0.02, 0.22, 0.9], [0.95, 0.9, 0.4, 2.8], [0.48, 0.96, 0.18, -1], [0.7, 0.18, 0.16, 0.2]];
    let W = 0, H = 0, dpr = 1, Lnear = 0, feathers = [], clock = 0, raf = 0, last = 0;

    const build = (f) => {
      const k = dpr * (f.z < 0.4 ? 0.5 : f.z < 0.7 ? 0.8 : 1); // dalekie rysowane rzadziej: miękną jak poza ostrością
      f.L = Lnear * (0.42 + 0.58 * f.z) * f.size;
      const tone = TONES[f.z < 0.4 ? 0 : f.z < 0.7 ? 1 : 2], Lp = f.L * k;
      f.spr = [sprite(f.shape, Lp, tone, 0), sprite(f.shape, Lp, tone, -1), sprite(f.shape, Lp, tone, 1)];
      f.spr.push(glow(f.spr[0], k));
      const [mx, my] = f.shape.P(0.5); // obrót wokół środka stosiny
      f.ax = (mx - f.shape.box[0]) * f.L; f.ay = (my - f.shape.box[1]) * f.L;
      f.sw = f.spr[0].width / k; f.sh = f.spr[0].height / k;
    };
    // nowy lot: wahadło, opadanie, powolne obracanie się wokół stosiny
    // (pióro nie staje bokiem do widza, bo wtedy wygląda jak patyk)
    const launch = (f, x, y, ph) => {
      Object.assign(f, { x0: x, y, psi: rnd(0, TAU), wS: TAU / rnd(4.8, 7.5), A: Math.min(f.L * rnd(0.35, 0.6), W * 0.11), v: H * (0.012 + 0.02 * f.z) * rnd(0.85, 1.15),
        base: rnd(0.35, 1.1) * (Math.random() < 0.5 ? -1 : 1), B: rnd(0.2, 0.34), rp: rnd(-0.6, 0.9), we: TAU / rnd(16, 26), phiC: rnd(-0.2, 0.2), phiA: rnd(0.6, 1), wPhi: TAU / rnd(9, 15),
        ph, flip: Math.random() < 0.5 ? -1 : 1, drift: rnd(-4, 4), t0: clock, p: rnd(0, TAU) });
    };
    const pickX = (f) => { // bliskie pióra trzymają się brzegów, dalekie mogą przelecieć środkiem
      const [e0, e1] = W < 700 ? (f.z > 0.45 ? [0.12, 0.36] : [0.15, 0.5]) : f.z > 0.7 ? [0.03, 0.2] : f.z > 0.45 ? [0.02, 0.3] : [0.06, 0.48];
      let best = W / 2, bestD = -1;
      for (let k = 0; k < 6; k++) {
        const u = rnd(e0, e1), x = (Math.random() < 0.5 ? u : 1 - u) * W;
        let d = 1e9; for (const o of feathers) if (o !== f && o.y < H * 0.4) d = Math.min(d, Math.abs(o.x0 - x));
        if (d > bestD) { bestD = d; best = x; }
      }
      return best;
    };

    const fit = () => {
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      const nd = Math.min(devicePixelRatio || 1, 1.5), nL = clamp(Math.min(w, h) * 0.32, 115, 235);
      if (feathers.length) for (const f of feathers) { f.x0 *= w / W; f.y *= h / H; }
      const rebuild = !feathers.length || nd !== dpr || Math.abs(nL / Lnear - 1) > 0.12;
      W = w; H = h; dpr = nd; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      if (rebuild) Lnear = nL;
      const n = Math.round(clamp(5 + W * H / 320000, 6, 9));
      feathers.sort((a, b) => a.i - b.i); // przy zmianie liczby ubywa ostatnio dodanych
      while (feathers.length > n) feathers.pop();
      while (feathers.length < n) {
        const s = SLOTS[feathers.length], f = { i: feathers.length, z: s[2], size: rnd(0.9, 1.1), shape: shape() };
        build(f); launch(f, (0.5 + (s[0] - 0.5) * (W < 700 ? 0.7 : 1)) * W, s[1] * H, s[3]); feathers.push(f);
      }
      if (rebuild) for (const f of feathers) build(f);
      feathers.sort((a, b) => a.z - b.z);
      paint(0);
    };

    const lobe = (d, w) => { d = ((d + Math.PI) % TAU + TAU) % TAU - Math.PI; const t = d / w; return t * t >= 1 ? 0 : (1 - t * t) * (1 - t * t); };
    function paint(dt) {
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height);
      for (const f of feathers) {
        f.psi += f.wS * dt;
        const sp = Math.sin(f.psi), cp = Math.cos(f.psi);
        f.y += f.v * (0.25 + 1.5 * cp * cp) * dt; // najszybciej w dole łuku, na końcach prawie przystaje
        f.x0 += f.drift * dt;
        if (f.y - f.L * 0.7 > H) { // wraca nad ekran, w równym odstępie nad najwyższym piórem
          let top = H; for (const o of feathers) if (o !== f) top = Math.min(top, o.y);
          launch(f, 0, Math.min(-f.L * 0.7, top - (H + 1.4 * Lnear) / feathers.length * rnd(0.8, 1.15)), rnd(0, TAU)); f.x0 = pickX(f);
        }
        const t = clock - f.t0, x = f.x0 + f.A * sp, y = f.y;
        const rot = f.base + f.B * cp + 0.035 * Math.sin(f.psi * 2.6 + f.p);
        const phi = f.phiC + f.phiA * Math.sin(f.wPhi * t + f.ph), sx = Math.cos(phi) * f.flip;
        // czytelność: przy napisie pióra przygasają
        const d = Math.hypot((x - W / 2) / Math.max(W * 0.36, 170), (y - H * 0.45) / (H * 0.18));
        const a = (0.4 + 0.52 * f.z) * (0.2 + 0.8 * smooth(0.6, 1.25, d));
        const cs = Math.cos(rot), sn = Math.sin(rot);
        c.setTransform(dpr * cs * sx, dpr * sn * sx, -dpr * sn, dpr * cs, dpr * x, dpr * y);
        c.globalCompositeOperation = 'source-over'; c.globalAlpha = a;
        c.drawImage(f.spr[0], -f.ax, -f.ay, f.sw, f.sh);
        // błysk: światło łapie jedną, potem drugą stronę, ale tylko przy właściwym przechyle i co jakiś czas
        const on = lobe(rot - f.base - f.rp * f.B, 0.32) * smooth(0.35, 0.9, Math.sin(clock * f.we + f.p));
        const gl = lobe(phi + 0.5, 0.4) * on, gr = lobe(phi - 0.5, 0.4) * on, g = Math.max(gl, gr);
        c.globalCompositeOperation = 'lighter';
        if (g > 0.01) { c.globalAlpha = a * g * 0.5; c.drawImage(f.spr[3], -f.ax, -f.ay, f.sw, f.sh); }
        if (gl > 0.01) { c.globalAlpha = a * gl; c.drawImage(f.spr[1], -f.ax, -f.ay, f.sw, f.sh); }
        if (gr > 0.01) { c.globalAlpha = a * gr; c.drawImage(f.spr[2], -f.ax, -f.ay, f.sw, f.sh); }
      }
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    }

    const stat = (window.__piorka = { frames: 0, ms: 0, max: 0 }); // licznik do pomiarów
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden) { last = now; return; }
      const t0 = performance.now(), dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now; clock += dt; paint(dt);
      const ms = performance.now() - t0; stat.frames++; stat.ms += ms; if (ms > stat.max) stat.max = ms;
    };
    const ro = new ResizeObserver(fit); ro.observe(host); fit();
    if (!opts.calm) { last = performance.now(); raf = requestAnimationFrame(frame); }
    return () => { cancelAnimationFrame(raf); ro.disconnect(); canvas.remove(); };
  },
});
