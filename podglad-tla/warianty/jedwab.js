/* Złoty jedwab: wstęgi z wielu cienkich złotych nici falują i skręcają się jak jedwabna tkanina, a po niciach wędruje miękki połysk. */
(window.TLA = window.TLA || []).push({
  id: 'jedwab',
  nazwa: 'Złoty jedwab',
  opis: 'Przy górnej i dolnej krawędzi powoli płyną wstęgi utkane z cienkich złotych nici, które falują i skręcają się jak jedwabna tkanina. Na zagięciach nici jaśnieją, wzdłuż nich wędruje miękki połysk, a środek z tekstem zostaje spokojny.',
  start(host, opts) {
    const canvas = document.createElement('canvas'), c = canvas.getContext('2d');
    host.append(canvas);
    const TAU = Math.PI * 2;
    // stałe ziarno: za każdym razem ten sam, dopracowany układ nici
    let seed = 20261221;
    const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
    const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

    // kolory (rgb): brąz, głębokie złoto, złoto, blade złoto
    const BRONZE = [150, 98, 46], DEEP = [178, 138, 77], GOLD = [210, 174, 106], PALE = [245, 229, 184];

    // wstęgi: końce osi w ułamkach ekranu (za krawędzią) osobno dla ekranu pionowego (p) i poziomego (l),
    // w to połowa szerokości, amp wysokość fali, n liczba nici
    const RIBBONS = [
      { pa: [-0.2, 0.84], pb: [1.2, 0.6], la: [-0.16, 0.9], lb: [1.16, 0.58], w: 0.11, amp: 0.1, n: 80, alpha: 0.6, waves: [0.55, 1.3], twist: 1.15, dir: 1 },
      { pa: [1.2, 0.03], pb: [-0.2, 0.3], la: [1.16, 0.02], lb: [-0.16, 0.22], w: 0.085, amp: 0.1, n: 62, alpha: 0.52, waves: [0.7, 1.45], twist: 0.95, dir: -0.85 },
      { pa: [0.15, 1.02], pb: [1.2, 0.72], la: [0.3, 1.12], lb: [1.18, 0.68], w: 0.05, amp: 0.04, n: 32, alpha: 0.42, waves: [0.9, 1.9], twist: 1.5, dir: 1.25 },
    ].map((r) => ({
      ...r,
      p: Array.from({ length: 7 }, () => rnd(0, TAU)),
      threads: Array.from({ length: r.n }, (_, i) => {
        const s = -1 + (2 * (i + rnd(0.15, 0.85))) / r.n; // miejsce nici w poprzek wstęgi
        const loose = rnd() < 0.1; // pojedyncze luźne włosy odstające od wiązki
        const d = s * 0.32 + rnd(-0.08, 0.08); // nici skręcają się z lekkim przesunięciem, fałda ma grubość
        return {
          s, cd: Math.cos(d), sd: Math.sin(d),
          wob: loose ? rnd(0.22, 0.45) : rnd(0.015, 0.05), f: rnd(0.6, 1.6), ws: rnd(0.15, 0.35) * (rnd() < 0.5 ? -1 : 1), wp: rnd(0, TAU),
          a: (0.4 + 0.6 * rnd()) * (1 - 0.3 * s * s) * (loose ? 0.55 : 1), lw: rnd() < 0.15 ? rnd(1.1, 1.5) : rnd(0.5, 0.95),
          rank: rnd(), // na mniejszym ekranie rysujemy tylko część nici, żeby wstęga nie była zbyt gęsta
        };
      }),
    }));

    // miękka zasłona pod tekstem: wygasza nici, które przechodzą przez środek
    const veil = document.createElement('canvas');
    veil.width = veil.height = 128;
    {
      const x = veil.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(0,0,0,0.8)'); g.addColorStop(0.55, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    }

    // clock 55: od tej chwili wstęgi mają ładne wygięcia, to też nieruchoma klatka przy ograniczonym ruchu
    let W = 0, H = 0, S = 0, dpr = 1, N = 48, clock = 55, raf = 0, last = 0;
    let cx, cy, nx, ny, wd, cp, sp, keep = 1;
    const fit = () => {
      W = host.clientWidth; H = host.clientHeight; dpr = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      S = Math.sqrt(W * H);
      keep = Math.min(1, Math.max(0.55, S / 1100));
      N = Math.round(Math.min(80, Math.max(44, Math.hypot(W, H) / 22)));
      [cx, cy, nx, ny, wd, cp, sp] = Array.from({ length: 7 }, () => new Float32Array(N + 1));
      paint();
    };

    // kolor nici wzdłuż wstęgi: zagięcia (wstęga widziana z boku) jaśnieją, a dwa pasma połysku wędrują po niciach
    const mix = (A, B, k) => [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k];
    function sheen(R, ax, ay, bx, by, t) {
      const g = c.createLinearGradient(ax, ay, bx, by);
      const run = (k) => { const m = (t * 0.04 * Math.abs(R.dir) + R.p[0] / TAU + k) % 1; return -0.25 + 1.5 * (R.dir < 0 ? 1 - m : m); };
      const m1 = run(0), m2 = run(0.5);
      // próbki co 1/14 długości plus gęściej wokół pasm połysku
      const at = Array.from({ length: 15 }, (_, k) => k / 14);
      for (const m of [m1, m2]) for (const k of [-0.12, -0.06, 0, 0.06, 0.12]) if (m + k > 0 && m + k < 1) at.push(m + k);
      at.sort((x, y) => x - y);
      for (const o of at) {
        const e = smooth(0, 0.14, o) * smooth(1, 0.86, o);
        const fold = 1 - Math.abs(cp[Math.round(o * N)]); // 1 gdy wstęga ustawiona bokiem
        const h = Math.min(1, Math.exp(-(((o - m1) / 0.085) ** 2)) + Math.exp(-(((o - m2) / 0.085) ** 2)));
        const base = mix(mix(BRONZE, GOLD, 0.35 + 0.65 * fold), DEEP, 0.15 + 0.15 * Math.sin(o * 6 + R.p[6]));
        const [r, gg, b] = mix(base, PALE, Math.min(1, h * 0.8 + fold * fold * 0.15));
        const a = e * (0.36 + 0.3 * fold + 0.45 * h);
        g.addColorStop(o, `rgba(${r | 0},${gg | 0},${b | 0},${Math.min(1, a).toFixed(3)})`);
      }
      return g;
    }

    function paint() {
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
      c.clearRect(0, 0, W, H);
      if (!W || !H) return;
      c.globalCompositeOperation = 'lighter';
      c.lineCap = 'round'; c.lineJoin = 'round';
      const t = clock, land = smooth(0.6, 1.4, W / H);
      for (const R of RIBBONS) {
        const ax = (R.pa[0] + (R.la[0] - R.pa[0]) * land) * W, ay = (R.pa[1] + (R.la[1] - R.pa[1]) * land) * H;
        const bx = (R.pb[0] + (R.lb[0] - R.pb[0]) * land) * W, by = (R.pb[1] + (R.lb[1] - R.pb[1]) * land) * H;
        const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
        const breath = Math.sin(t * 0.19 + R.p[0]);
        const amp = R.amp * S * (0.85 + 0.15 * breath), w0 = R.w * S * (0.9 + 0.1 * breath), p = R.p, v = R.dir;
        // oś wstęgi, jej szerokość i kąt skrętu w każdym punkcie
        for (let j = 0; j <= N; j++) {
          const u = j / N;
          const d = amp * (0.55 * Math.sin(TAU * R.waves[0] * u - t * 0.25 * v + p[1]) + 0.45 * Math.sin(TAU * R.waves[1] * u + t * 0.19 * v + p[2]));
          cx[j] = ax + dx * u - uy * d; cy[j] = ay + dy * u + ux * d;
          wd[j] = w0 * (0.7 + 0.3 * Math.sin(TAU * 0.6 * u + t * 0.14 + p[3]));
          const phi = TAU * R.twist * u - t * 0.36 * v + p[4] + 0.9 * Math.sin(TAU * 0.4 * u + t * 0.12 + p[5]);
          cp[j] = Math.cos(phi); sp[j] = Math.sin(phi);
        }
        // normalne liczone z sąsiednich punktów osi
        for (let j = 0; j <= N; j++) {
          const j0 = j > 0 ? j - 1 : 0, j1 = j < N ? j + 1 : N;
          const tx = cx[j1] - cx[j0], ty = cy[j1] - cy[j0], l = Math.hypot(tx, ty) || 1;
          nx[j] = -ty / l; ny[j] = tx / l;
        }
        c.strokeStyle = sheen(R, ax, ay, bx, by, t);
        for (const th of R.threads) {
          if (th.rank > keep) continue;
          c.globalAlpha = th.a * R.alpha;
          c.lineWidth = th.lw;
          c.beginPath();
          for (let j = 0; j <= N; j++) {
            // cos(phi + d) rozpisany, żeby w pętli nie liczyć kąta
            const off = wd[j] * (th.s * (cp[j] * th.cd - sp[j] * th.sd) + th.wob * Math.sin(TAU * th.f * (j / N) + t * th.ws + th.wp));
            const x = cx[j] + nx[j] * off, y = cy[j] + ny[j] * off;
            if (j) c.lineTo(x, y); else c.moveTo(x, y);
          }
          c.stroke();
        }
      }
      c.globalCompositeOperation = 'destination-out';
      c.globalAlpha = 1;
      c.drawImage(veil, W * 0.02, H * 0.28, W * 0.96, H * 0.4);
      c.globalCompositeOperation = 'source-over';
    }

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden) { last = now; return; }
      clock += Math.min(0.05, (now - last) / 1000); last = now;
      paint();
    };
    const ro = new ResizeObserver(fit);
    ro.observe(host);
    fit();
    if (!opts.calm) { last = performance.now(); raf = requestAnimationFrame(frame); }
    return () => { cancelAnimationFrame(raf); ro.disconnect(); canvas.remove(); };
  },
});
