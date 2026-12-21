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
 * Ma to być drobny złoty pył w powietrzu, nie bąbelki: same małe punkty (bez dużych, rozmytych kół z obwódką) na trzech planach
 * głębi, bez wspólnego kierunku (nic nie płynie w górę jak w szampanie). Pył niosą łagodne, duże zawirowania powietrza,
 * a co jakiś czas pojedyncza drobina na kilka sekund rozbłyska. Smug światła i blasków nie ma (właścicielka ich nie chce).
 * Wejście: gdy koliber kończy lot i siada w logo, pył wysypuje się z niego i w kilka sekund rozpływa wirem po sekcji powitalnej.
 * Mysz: bliższe drobiny lekko przesuwają się za kursorem (głębia), a przed nim pył delikatnie się rozstępuje.
 * Śladu za kursorem, wybuchów przy kliknięciu i iskier wokół przycisków nie ma: przy kolibrze-kursorze było za dużo ruchu.
 *
 * Oszczędnie: rysowane są tylko widoczne sekcje, w spoczynku ok. 25 klatek na sekundę, w ukrytej karcie i w czasie lotu kolibra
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

  /* --- drobiny jako gotowe obrazki ------------------------------------------------------------------------------------ */

  const sprite = (rgb, stops) => {
    const s = document.createElement('canvas');
    s.width = s.height = 96;
    const x = s.getContext('2d'), g = x.createRadialGradient(48, 48, 0, 48, 48, 48);
    stops.forEach(([at, a]) => g.addColorStop(at, `rgba(${rgb},${a})`));
    x.fillStyle = g;
    x.fillRect(0, 0, 96, 96);
    return s;
  };
  // jeden kształt: jasny środek i krótka złota poświata, bez płaskiego środka z obwódką (to on robił z drobin bąbelki);
  // kolory ciepło złote, bo kremowobiały środek wygląda jak gwiazdy
  const GLINT = [[0, 1], [0.2, 0.75], [0.45, 0.22], [0.75, 0.04], [1, 0]];
  const KINDS = [sprite('255,228,168', GLINT), sprite('218,176,102', GLINT)];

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
  // plany głębi: 0 daleki (drobny, ciemniejszy, wolny), 1 środkowy, 2 bliski (nieco większy, szybszy, mocniej idzie za myszą)
  const PLAN = [
    { r: [2.2, 3.8], a: 0.85, v: 0.6, par: 0 },
    { r: [3, 5.6], a: 1, v: 1, par: 0.5 },
    { r: [5.5, 8.5], a: 0.75, v: 1.4, par: 1 },
  ];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const fill = (l) => {
    // ok. 84 drobiny na wysokość okna komputera i ok. 36 w telefonie
    const n = Math.round(clamp(W * H / 14000, 36, 84) * share * l.h / H), bits = l.bits;
    while (bits.length > n) bits.pop();
    while (bits.length < n) {
      const i = bits.length, plan = i % 10 === 0 ? 2 : i % 10 < 4 ? 1 : 0, P = PLAN[plan];
      const ang = rnd(0, 6.283), sp = rnd(3, 7) * P.v;
      bits.push({
        plan, x: Math.random(), y: Math.random(), p: rnd(0, 6.283), p2: rnd(0, 6.283), w: rnd(0.12, 0.3), w2: rnd(0.07, 0.19),
        // dryf w losową stronę z lekkim opadaniem (y rośnie w dół), w pikselach na sekundę; rozbłysk co 14-42 s (g)
        dx: Math.cos(ang) * sp, dy: Math.sin(ang) * sp + 0.8 * P.v, g: rnd(0.15, 0.45),
        r: rnd(P.r[0], P.r[1]), a: P.a, k: Math.random() > 0.5 ? 0 : 1,
        // wejście: ile trwa i z jakim opóźnieniem drobina wylatuje z kolibra, w którą stronę zakręca
        ed: rnd(2.6, 4.4), el: rnd(0, 0.5), es: Math.random() < 0.8 ? 1 : -1, ej: rnd(0, 6.283),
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

  /* --- rysowanie --------------------------------------------------------------------------------------------------------- */

  let clock = Math.random() * 60, entry = null;
  const par = { x: 0, y: 0, tx: 0, ty: 0 };
  const ease = (u) => 1 - (1 - u) ** 3;
  function paint() {
    for (const l of layers) {
      if (!l.seen || !l.canvas.width) continue;
      place(l);
      const c = l.ctx, y0 = l.off, y1 = l.off + l.tall;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, W, l.tall);
      c.globalCompositeOperation = 'lighter';
      for (const b of l.bits) {
        // miejsce w sekcji: powolny dryf i nieregularne błądzenie z dwóch niezależnych fal (bez zygzaka jak u bąbelka);
        // drobina, która wyjdzie za krawędź sekcji, wraca z przeciwnej strony
        const x = b.x * W + clock * b.dx + 7 * Math.sin(clock * b.w + b.p) + 4 * Math.sin(clock * b.w2 + b.p2);
        const y = b.y * l.h + clock * b.dy + 6 * Math.cos(clock * b.w * 0.8 + b.p2);
        let X = ((x % W) + W) % W, Y = ((y % l.h) + l.h) % l.h;
        // zawirowania powietrza: przesunięcie zależne od miejsca, więc sąsiednie drobiny płyną razem jak w prądzie
        const f = PLAN[b.plan].v;
        X += f * (34 * Math.sin(Y * 0.0042 + clock * 0.155) + 14 * Math.sin(Y * 0.011 + X * 0.002 - clock * 0.1));
        Y += f * 20 * Math.cos(X * 0.0037 - clock * 0.125);
        // głębia: bliższe drobiny lekko przesuwają się za myszą
        X -= par.x * 22 * PLAN[b.plan].par;
        Y -= par.y * 14 * PLAN[b.plan].par;
        let boost = 0;
        if (entry && l.hero) {
          // wejście: drobina wylatuje z kolibra w logo i łukiem (wir) dolatuje na swoje miejsce
          const u = clamp((clock - entry.t - b.el) / b.ed, 0, 1), e = ease(u);
          const sx = entry.x + 14 * Math.cos(b.ej), sy = entry.y + 10 * Math.sin(b.ej), vx = X - sx, vy = Y - sy, d = Math.hypot(vx, vy) || 1;
          const bend = Math.sin(e * Math.PI) * d * 0.28 * b.es;
          X = sx + vx * e - vy / d * bend;
          Y = sy + vy * e + vx / d * bend;
          boost = u < 1 ? (1 - e) * Math.min(1, u * 8) : 0;
          if (u <= 0) continue;
        }
        b.X = X + b.ox;
        b.Y = Y + b.oy;
        if (b.Y + b.r < y0 || b.Y - b.r > y1) continue;
        // W hero środek jest przygaszony, żeby napisy zostały czytelne. W pozostałych sekcjach liczy się tekst: za kolumną treści
        // pył prawie znika, a zostaje na bocznych marginesach i przy górnej i dolnej krawędzi (na telefonie tylko tam).
        const side = Math.abs(b.X - W / 2), edge = Math.min(b.Y, l.h - b.Y);
        let mid = 0.3 + 0.7 * Math.min(1, Math.hypot(side / Math.max(W * 0.53, 340), (b.Y / l.h - 0.55) * 1.5));
        if (!l.hero) {
          // stopka jest niska: pył gaśnie w niej zaraz pod górną krawędzią, przed pierwszą linią tekstu
          const rim = l.foot ? 46 + 2.7 * b.Y : edge;
          const free = Math.max(clamp((side - 590) / 90, 0, 1), 0.85 - Math.min(0.85, Math.max(0, rim - 46) / 60));
          mid = [0.1, 0.18, 0.22][b.plan] + (1 - [0.1, 0.18, 0.22][b.plan]) * Math.max(0, free);
        }
        // przy samej krawędzi sekcji drobina gaśnie, żeby jasna sekcja obok jej nie ucinała
        // światło: w spoczynku drobina świeci na ok. 50%, a co jakiś czas na kilka sekund rozbłyska do pełna
        const light = Math.pow(Math.max(0, Math.sin(clock * b.g + b.p)), 6);
        // w czasie wejścia lecący pył jest jaśniejszy i widać go także nad napisami, a gdy siada, wraca do zwykłego
        c.globalAlpha = clamp(b.a * (0.5 + 0.5 * light + 0.9 * boost) * l.level * (mid + (1 - mid) * boost) * clamp(edge / (b.r + 8), 0, 1), 0, 1);
        c.drawImage(KINDS[b.k], b.X - b.r, b.Y - y0 - b.r, b.r * 2, b.r * 2);
      }
      c.globalAlpha = 1;
    }
  }

  /* --- ruch --------------------------------------------------------------------------------------------------------------- */

  const pointer = { x: 0, y: 0, vx: 0, vy: 0, at: -1e9 };
  let running = false, last = 0, lively = -1e9, slow = 0, flying = false;
  // koniec lotu: pył zaczyna się wysypywać z kolibra w logo (prawy górny róg znaku)
  const enter = () => {
    const hero = layers.find((l) => l.hero), mark = document.querySelector('.hero .mark');
    if (!hero || !mark) return;
    const r = mark.getBoundingClientRect();
    if (!r.width) return;
    entry = { t: clock, x: r.left + r.width * 0.78, y: r.top + scrollY - hero.top + r.height * 0.24 };
  };

  function step(dt, now) {
    clock += dt;
    if (entry && clock - entry.t > 5.2) entry = null;
    const k = 1 - Math.exp(-dt * 3);
    par.x += (par.tx - par.x) * k;
    par.y += (par.ty - par.y) * k;
    const speed = now - pointer.at < 120 ? Math.min(1, Math.hypot(pointer.vx, pointer.vy) / 900) : 0;
    const damp = Math.exp(-1.7 * dt);
    for (const l of layers) {
      if (!l.seen) continue;
      const py = pointer.y + scrollY - l.top;
      for (const b of l.bits) {
        if (speed > 0.02) {
          const dx = b.X - pointer.x, dy = b.Y - py, d = Math.hypot(dx, dy);
          if (d < 150) { const f = (1 - d / 150) ** 2 * speed * 300 * dt / (d + 1) / (1 + (2 - b.plan) * 0.5); b.vx += dx * f; b.vy += dy * f; }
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
  }

  function frame(now) {
    if (!layers.some((l) => l.seen)) { running = false; return; }
    requestAnimationFrame(frame);
    // w czasie lotu i pod otwartym oknem ze zdjęciami pyłu i tak nie widać
    if (doc.classList.contains('intro') && !doc.classList.contains('wejscie')) { flying = true; last = now; return; }
    if (flying) { flying = false; enter(); }
    if (document.querySelector('.galeria[open]')) { last = now; return; }
    // płynnie przy wejściu i gdy rusza się mysz; w spoczynku ok. 25 klatek, bo nic nie jedzie szybciej niż kilka pikseli na sekundę
    const busy = entry || now - lively < 900, gap = now - last;
    if (gap < (busy ? 12 : 40)) return;
    last = now;
    // kilkadziesiąt wolnych klatek z rzędu: sprzęt nie nadąża, więc mniej drobin i mniejsze płótno
    slow = gap > (busy ? 34 : 75) && gap < 500 ? slow + 1 : Math.max(0, slow - 2);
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

  // pył delikatnie rozstępuje się przed kursorem myszy, jak przed ruchem powietrza
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const now = performance.now(), dt = Math.max(8, now - pointer.at) / 1000, fresh = now - pointer.at > 200;
    const dx = fresh ? 0 : e.clientX - pointer.x, dy = fresh ? 0 : e.clientY - pointer.y;
    Object.assign(pointer, { x: e.clientX, y: e.clientY, vx: dx / dt, vy: dy / dt, at: now });
    par.tx = e.clientX / W - 0.5;
    par.ty = e.clientY / H - 0.5;
    lively = now;
  }, { passive: true });
})();
