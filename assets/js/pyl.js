/*!
 * Azyl Piękna
 * pyl.js: złoty pył w tle ciemnych sekcji
 * Autor: Paweł Hejna, https://github.com/m4hazar
 */

/*
 * Pył jest tylko w ciemnych sekcjach (na jasnych zlewał się z tłem) i należy do strony: drobiny mają miejsce w swojej sekcji
 * i przewijają się razem z nią, jak zdjęcie. Płótno leży pod treścią sekcji (warstwa .pyl). W wysokiej sekcji jest niższe od niej
 * i przesuwa się za oknem dopiero wtedy, gdy przestaje je zakrywać; drobiny zostają przy tym na swoich miejscach.
 *
 * Drobiny rozstępują się przed kursorem, kursor zostawia za sobą ślad pyłu, kliknięcie albo dotknięcie go wzbija,
 * a przy przyciskach pod kursorem pył unosi się wokół brzegu.
 *
 * Oszczędnie: rysowane są tylko widoczne sekcje, w spoczynku ok. 30 klatek na sekundę, w ukrytej karcie i w czasie lotu kolibra
 * nic, a na słabszym sprzęcie drobin ubywa. Przy ograniczonym ruchu pył stoi w miejscu.
 */
(() => {
  'use strict';

  const doc = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hosts = [...document.querySelectorAll('.hero,.dark,.site-footer')];
  if (!hosts.length || !('IntersectionObserver' in window)) return;
  // wysoki kontrast: czyste tło bez ozdób
  if (matchMedia('(forced-colors: active), (prefers-contrast: more)').matches) return;

  /* --- drobiny jako gotowe obrazki: ostre i rozmyte --------------------------------------------------------------------- */

  const sprite = (rgb, stops) => {
    const s = document.createElement('canvas');
    s.width = s.height = 96;
    const x = s.getContext('2d'), g = x.createRadialGradient(48, 48, 0, 48, 48, 48);
    stops.forEach(([at, a]) => g.addColorStop(at, `rgba(${rgb},${a})`));
    x.fillStyle = g;
    x.fillRect(0, 0, 96, 96);
    return s;
  };
  const SHARP = [[0, 1], [0.25, 0.55], [1, 0]], SOFT = [[0, 0.5], [0.72, 0.36], [0.86, 0.12], [1, 0]];
  const KINDS = [sprite('245,229,184', SHARP), sprite('210,174,106', SHARP), sprite('210,174,106', SOFT), sprite('150,98,46', SOFT)];

  const layers = hosts.map((host) => {
    const el = document.createElement('div'), canvas = document.createElement('canvas');
    el.className = 'pyl';
    el.setAttribute('aria-hidden', 'true');
    el.append(canvas);
    host.prepend(el);
    return { host, el, canvas, ctx: canvas.getContext('2d'), hero: host.matches('.hero'), foot: host.matches('.site-footer'), level: host.matches('.hero') ? 1 : 0.72, seen: false, top: 0, h: 0, off: 0, tall: 0, bits: [] };
  });

  /* --- drobiny sekcji i wymiary ----------------------------------------------------------------------------------------- */

  // wysokość okna bez chowającego się paska adresu w telefonie, więc pasek niczego nie przelicza
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;width:0;height:100vh;height:100lvh;visibility:hidden';
  layers[0].el.append(probe);

  let W = 0, H = 0, dpr = 1, maxDpr = 1.5, share = 1;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const fill = (l) => {
    const n = Math.round(Math.min(120, 34 + W * H / 15000) * share * l.h / H), bits = l.bits;
    while (bits.length > n) bits.pop();
    while (bits.length < n) {
      const i = bits.length, far = i % 6 === 0 ? 2 : i % 3 === 0 ? 1 : 0;   // 2: duże, rozmyte; 1: średnie; 0: drobinki
      bits.push({
        far, x: Math.random(), y: Math.random(), p: rnd(0, 6.283), w: rnd(0.2, 0.7), v: rnd(4, 15) + far * 3,
        r: far === 2 ? rnd(22, 68) : far === 1 ? rnd(8.5, 20) : rnd(2.7, 7.1),
        a: far === 2 ? 0.16 : far === 1 ? 0.34 : 0.95,
        k: far === 2 ? (Math.random() > 0.5 ? 3 : 2) : Math.random() > 0.45 ? 0 : 1,
        ox: 0, oy: 0, vx: 0, vy: 0,
      });
    }
  };
  // płótno tylko dla sekcji w oknie (reszta zwalnia pamięć), najwyżej na 1,6 wysokości okna
  const fit = (l) => {
    l.tall = Math.min(l.h, Math.ceil(H * 1.6));
    const w = l.seen ? Math.round(W * dpr) : 0, h = l.seen ? Math.round(l.tall * dpr) : 0;
    if (l.canvas.width !== w || l.canvas.height !== h) { l.canvas.width = w; l.canvas.height = h; l.canvas.style.height = `${l.tall}px`; }
  };
  // ustawia płótno w sekcji tak, żeby zakrywało to, co widać; true, gdy trzeba było je przesunąć
  const place = (l) => {
    const from = clamp(scrollY - l.top, 0, l.h), to = clamp(scrollY + H - l.top, 0, l.h);
    const off = from >= l.off && to <= l.off + l.tall ? Math.min(l.off, l.h - l.tall) : Math.round(clamp(from - (l.tall - H) / 2, 0, l.h - l.tall));
    if (off === l.off) return false;
    l.off = off;
    l.canvas.style.transform = `translateY(${off}px)`;
    return true;
  };
  const measure = () => {
    W = layers[0].el.clientWidth || innerWidth;
    H = probe.clientHeight || innerHeight;
    dpr = Math.min(devicePixelRatio || 1, maxDpr);
    const sy = scrollY;
    layers.forEach((l) => { const r = l.host.getBoundingClientRect(); l.top = r.top + sy; l.h = l.el.clientHeight; fit(l); fill(l); });
    // zmiana rozmiaru czyści płótno, więc rysujemy od razu: inaczej pył mrugałby przy rozciąganiu okna
    paint();
    wake();
  };

  /* --- pył wzbity przez kursor, kliknięcie i przyciski (we współrzędnych strony, żeby jechał razem z nią) ------------- */

  const puffs = [];
  const puff = (x, y, vx, vy, life, r) => { if (puffs.length < 110) puffs.push({ x, y, vx, vy, life, r, age: 0, k: Math.random() > 0.4 ? 0 : 1 }); };
  const burst = (x, y) => { for (let i = 0; i < 14; i++) { const a = rnd(0, 6.283), s = rnd(24, 120); puff(x, y, Math.cos(a) * s, Math.sin(a) * s - 14, rnd(0.8, 1.7), rnd(2.2, 5)); } };

  /* --- rysowanie --------------------------------------------------------------------------------------------------------- */

  let clock = Math.random() * 60;
  function paint() {
    for (const l of layers) {
      if (!l.seen || !l.canvas.width) continue;
      place(l);
      const c = l.ctx, y0 = l.off, y1 = l.off + l.tall;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, W, l.tall);
      c.globalCompositeOperation = 'lighter';
      for (const b of l.bits) {
        // miejsce w sekcji: drobina powoli się unosi, a po dojściu do górnej krawędzi zaczyna od dolnej
        b.X = b.x * W + 0.018 * W * Math.sin(clock * b.w * 0.5 + b.p) + b.ox;
        const y = b.y * l.h - clock * b.v;
        b.Y = ((y % l.h) + l.h) % l.h + b.oy;
        if (b.Y + b.r < y0 || b.Y - b.r > y1) continue;
        // W hero środek jest przygaszony, żeby napisy zostały czytelne. W pozostałych sekcjach liczy się tekst: za kolumną treści
        // pył prawie znika, a zostaje na bocznych marginesach i przy górnej i dolnej krawędzi (na telefonie tylko tam).
        const side = Math.abs(b.X - W / 2), edge = Math.min(b.Y, l.h - b.Y);
        let mid = 0.3 + 0.7 * Math.min(1, Math.hypot(side / Math.max(W * 0.53, 340), (b.Y / l.h - 0.55) * 1.5));
        if (!l.hero) {
          // stopka jest niska: pył gaśnie w niej zaraz pod górną krawędzią, przed pierwszą linią tekstu
          const rim = l.foot ? 46 + 2.7 * b.Y : edge;
          const free = Math.max(clamp((side - 590) / 90, 0, 1), 0.85 - Math.min(0.85, Math.max(0, rim - 46) / 60));
          mid = [0.1, 0.22, 0.6][b.far] + (1 - [0.1, 0.22, 0.6][b.far]) * Math.max(0, free);
        }
        // przy samej krawędzi sekcji drobina gaśnie, żeby jasna sekcja obok jej nie ucinała
        c.globalAlpha = clamp(b.a * (0.55 + 0.45 * Math.sin(clock * b.w + b.p)) * l.level * mid * clamp(edge / (b.r + 8), 0, 1), 0, 1);
        c.drawImage(KINDS[b.k], b.X - b.r, b.Y - y0 - b.r, b.r * 2, b.r * 2);
      }
      for (const p of puffs) {
        const Y = p.y - l.top, q = p.age / p.life;
        if (Y + p.r < y0 || Y - p.r > y1) continue;
        c.globalAlpha = Math.min(1, p.age / 0.1) * Math.pow(1 - q, 1.4) * 0.9;
        const r = p.r * (1 - 0.35 * q);
        c.drawImage(KINDS[p.k], p.x - r, Y - y0 - r, r * 2, r * 2);
      }
      c.globalAlpha = 1;
    }
  }

  /* --- ruch --------------------------------------------------------------------------------------------------------------- */

  const pointer = { x: 0, y: 0, vx: 0, vy: 0, at: -1e9 };
  let hover = null, glow = 0, running = false, last = 0, lively = -1e9, slow = 0;

  function step(dt, now) {
    clock += dt;
    const speed = now - pointer.at < 120 ? Math.min(1, Math.hypot(pointer.vx, pointer.vy) / 900) : 0;
    const damp = Math.exp(-1.7 * dt);
    for (const l of layers) {
      if (!l.seen) continue;
      const py = pointer.y + scrollY - l.top;
      for (const b of l.bits) {
        if (speed > 0.02) {
          const dx = b.X - pointer.x, dy = b.Y - py, d = Math.hypot(dx, dy);
          if (d < 150) { const f = (1 - d / 150) ** 2 * speed * 900 * dt / (d + 1) / (1 + b.far); b.vx += dx * f; b.vy += dy * f; }
        }
        if (b.ox || b.oy || b.vx || b.vy) {
          b.vx = (b.vx - b.ox * 1.5 * dt) * damp;
          b.vy = (b.vy - b.oy * 1.5 * dt) * damp;
          b.ox += b.vx * dt;
          b.oy += b.vy * dt;
          if (Math.abs(b.ox) + Math.abs(b.oy) + Math.abs(b.vx) + Math.abs(b.vy) < 0.05) b.ox = b.oy = b.vx = b.vy = 0;
        }
      }
    }
    if (hover) {
      // pył unosi się z losowego miejsca na brzegu przycisku
      for (glow += dt * 16; glow > 1; glow--) {
        const b = hover.getBoundingClientRect(), side = Math.random() * (b.width + b.height), along = side < b.width, far = Math.random() > 0.5;
        if (!b.width) break;
        const x = along ? b.left + side : far ? b.right : b.left, y = scrollY + (along ? (far ? b.bottom : b.top) : b.top + side - b.width);
        const out = rnd(10, 26) * (far ? 1 : -1);
        puff(x, y, along ? rnd(-8, 8) : out, along ? out : rnd(-12, 4), rnd(0.9, 1.8), rnd(2, 4.4));
      }
    }
    const drag = Math.exp(-2.3 * dt);
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      p.age += dt;
      if (p.age >= p.life) { puffs[i] = puffs[puffs.length - 1]; puffs.pop(); continue; }
      p.vx *= drag;
      p.vy = p.vy * drag - 7 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  function frame(now) {
    if (!layers.some((l) => l.seen)) { running = false; return; }
    requestAnimationFrame(frame);
    // w czasie lotu i pod otwartym oknem ze zdjęciami pyłu i tak nie widać
    if ((doc.classList.contains('intro') && !doc.classList.contains('wejscie')) || document.querySelector('.galeria[open]')) { puffs.length = 0; last = now; return; }
    const busy = puffs.length > 0 || hover || now - lively < 400, gap = now - last;
    if (gap < (busy ? 12 : 30)) return;
    last = now;
    // kilkadziesiąt wolnych klatek z rzędu: sprzęt nie nadąża, więc mniej drobin i mniejsze płótno
    slow = gap > (busy ? 34 : 60) && gap < 500 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 40 && share > 0.4) { slow = 0; share *= 0.65; maxDpr = 1; measure(); }
    step(Math.min(0.05, gap / 1000), now);
    paint();
  }
  function wake() {
    if (running || calm) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }

  const eye = new IntersectionObserver((entries) => {
    // sekcja wjeżdża w okno: płótno od razu dostaje rozmiar i miejsce i jest narysowane, bez pustej klatki
    for (const e of entries) { const l = layers.find((o) => o.host === e.target); l.seen = e.isIntersecting; fit(l); if (l.seen) place(l); }
    paint();
    wake();
  }, { rootMargin: '120px 0px' });
  hosts.forEach((h) => eye.observe(h));

  measure();
  addEventListener('resize', measure, { passive: true });
  // otwarte pytanie w FAQ albo wczytany font zmienia wysokość strony, więc sekcje leżą już gdzie indziej
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(document.body);
  // pył przewija przeglądarka razem ze stroną; tu tylko długie przewinięcie, po którym płótno trzeba przesunąć
  addEventListener('scroll', () => { if (layers.some((l) => l.seen && place(l))) paint(); }, { passive: true });
  if (calm) return;

  let trail = 0, down = null;
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const now = performance.now(), dt = Math.max(8, now - pointer.at) / 1000, fresh = now - pointer.at > 200;
    const dx = fresh ? 0 : e.clientX - pointer.x, dy = fresh ? 0 : e.clientY - pointer.y;
    Object.assign(pointer, { x: e.clientX, y: e.clientY, vx: dx / dt, vy: dy / dt, at: now });
    lively = now;
    trail += Math.hypot(dx, dy);
    if (trail > 24) {
      trail = 0;
      puff(e.clientX + rnd(-5, 5) + 8, e.clientY + scrollY + rnd(-5, 5) + 12, pointer.vx * 0.05 + rnd(-14, 14), pointer.vy * 0.05 + rnd(-14, 14), rnd(0.7, 1.5), rnd(1.8, 4.2));
    }
  }, { passive: true });

  // krótkie kliknięcie albo dotknięcie wzbija pył; przewijanie palcem kończy się zdarzeniem pointercancel i się nie liczy
  addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; }, { passive: true });
  addEventListener('pointerup', (e) => {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 10) burst(e.clientX, e.clientY + scrollY);
    down = null;
  }, { passive: true });

  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('main .btn,.wejscie-tak').forEach((btn) => {
      btn.addEventListener('pointerenter', () => { hover = btn; glow = 0; });
      btn.addEventListener('pointerleave', () => { hover = null; });
    });
  }
})();
