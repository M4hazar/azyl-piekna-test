/*!
 * Azyl Piękna
 * kursor.js: kursor strony, czyli koliber z logo lecący za myszą
 * Autor: Paweł Hejna, https://github.com/m4hazar
 */

/*
 * Punkt wskazuje złota perła: to prawdziwy kursor systemowy z własnym obrazkiem (kursor.css), więc nigdy się nie spóźnia.
 * Koliber jest ozdobą: leci tuż za perłą, dziobem przy niej, macha szybciej, gdy mysz się rusza, odwraca się w stronę lotu,
 * a po chwili bezruchu przysiada w pozie z logo
 * i znika, żeby nie zasłaniać tekstu. Nad linkami i przyciskami odsuwa się i przygasa, a wokół perły pojawia się złoty krąg.
 * Tylko dla myszy. Bez tego skryptu i przy wysokim kontraście zostaje zwykły kursor systemowy.
 */
(() => {
  'use strict';

  const fine = matchMedia('(hover: hover) and (pointer: fine)'), contrast = matchMedia('(forced-colors: active), (prefers-contrast: more)');
  if (!fine.matches || contrast.matches) return;

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const doc = document.documentElement;
  const FRAMES = 12, CW = 72, CH = 92, AX = 9, AY = 34;      // klatki kolibra i miejsce dzioba w klatce (tools/kursor.html)
  const make = (cls) => { const el = document.createElement('div'); el.className = cls; el.setAttribute('aria-hidden', 'true'); document.body.append(el); return el; };
  const ring = make('kursor-krag'), bird = make('kursor-koliber');
  bird.style.backgroundImage = `url("${new URL('../img/kursor-koliber.webp', document.currentScript.src)}")`;

  let x = 0, y = 0, bx = 0, by = 0, rx = 0, ry = 0, vx = 0, vy = 0, tilt = 0, give = 0, side = 1, face = 1, phase = 0, rate = 0;
  let seen = false, link = false, press = false, moved = -1e9, last = 0, running = false, lastFrame = -1;

  const LINK = 'a[href],button:not(:disabled),summary,.mark.replay';
  const state = () => {
    doc.classList.toggle('kursor-widac', seen);
    ring.classList.toggle('link', link);
    ring.classList.toggle('klik', press);
    bird.classList.toggle('link', link);
  };

  function frame(now) {
    // znacznik klatki bywa wcześniejszy niż chwila obudzenia pętli, stąd dolna granica
    const dt = Math.max(0.001, Math.min(0.05, (now - last) / 1000));
    last = now;
    const idle = (now - moved) / 1000;
    const chase = calm ? 1 : 1 - Math.exp(-dt * 20), lag = calm ? 1 : 1 - Math.exp(-dt * 15);
    rx += (x - rx) * lag;
    ry += (y - ry) * lag;
    ring.style.transform = `translate3d(${rx.toFixed(1)}px,${ry.toFixed(1)}px,0)`;
    const ox = bx, oy = by;
    bx += (x - bx) * chase;
    by += (y - by) * chase;
    const ease = 1 - Math.exp(-dt * 9);
    vx += ((bx - ox) / dt - vx) * ease;
    vy += ((by - oy) / dt - vy) * ease;
    const speed = Math.hypot(vx, vy);
    // odwraca się dopiero przy wyraźnym locie w drugą stronę, żeby nie migał przy drobnych ruchach
    if (!calm && Math.abs(vx) > 170 && Math.abs(vx) > Math.abs(vy) * 0.7) side = vx > 0 ? -1 : 1;
    face += (side - face) * (1 - Math.exp(-dt * 13));
    const lean = calm ? 0 : Math.max(-16, Math.min(16, -vy * 0.012)) - Math.min(9, Math.abs(vx) * 0.006);
    tilt += (lean - tilt) * ease;
    const want = calm || idle > 2.6 ? 0 : 3.4 + Math.min(5.6, speed / 130);
    rate += (want - rate) * (1 - Math.exp(-dt * 4));
    let shot = 0;
    if (want > 0 || rate > 1.2) { phase = (phase + dt * rate) % 1; shot = 1 + Math.floor(phase * FRAMES); } else if (lastFrame > 1) {
      // przysiada: domyka rozpoczęte machnięcie, dopiero potem przechodzi w pozę z logo
      phase += dt * 2.2;
      shot = phase >= 1 ? 0 : 1 + Math.floor(phase * FRAMES);
      if (phase >= 1) phase = 0;
    }
    if (shot !== lastFrame) { bird.style.backgroundPositionX = `${-shot * CW}px`; lastFrame = shot; }
    const asleep = shot === 0 && idle > 3.4;
    bird.classList.toggle('spi', asleep);
    give += ((link ? 1 : 0) - give) * (1 - Math.exp(-dt * 10));
    const hover = calm || !rate ? 0 : Math.sin(now / 260) * Math.min(1.6, rate * 0.4);
    const f = Math.abs(face) < 0.12 ? 0.12 * Math.sign(side) : face;
    bird.style.transform = `translate3d(${(bx - AX + (6 + 12 * give) * f).toFixed(1)}px,${(by - AY + 5 + 12 * give + hover).toFixed(1)}px,0) scaleX(${f.toFixed(3)}) rotate(${tilt.toFixed(1)}deg)`;
    const still = Math.abs(x - rx) + Math.abs(y - ry) < 0.2 && (Math.abs(x - bx) + Math.abs(y - by) < 0.2 && lastFrame === 0 && Math.abs(side - face) < 0.01 && Math.abs(tilt) < 0.1 && Math.abs(give - (link ? 1 : 0)) < 0.02 && idle > 3.4);
    if (seen && !still) requestAnimationFrame(frame); else running = false;
  }
  const wake = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };

  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    // nad ramką innej strony (wirtualny spacer) mysz należy do niej
    if (e.target.tagName === 'IFRAME') { hide(); return; }
    x = e.clientX;
    y = e.clientY;
    moved = performance.now();
    if (!seen) { seen = true; bx = rx = x; by = ry = y; vx = vy = 0; state(); }
    if (press && !e.buttons) { press = false; state(); }
    wake();
  }, { passive: true });
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; press = true; state(); }, { passive: true });
  for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => { press = false; state(); }, { passive: true });
  const hide = () => { if (seen) { seen = false; state(); } };
  doc.addEventListener('pointerleave', hide);
  // pointerover przychodzi też, gdy strona przewija się pod nieruchomą myszą, więc krąg zawsze pasuje do tego, co pod nią jest
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch') return;
    if (e.target.tagName === 'IFRAME') { hide(); return; }
    const over = Boolean(e.target.closest && e.target.closest(LINK));
    if (over !== link) { link = over; state(); if (seen) wake(); }
  }, { passive: true });
  // po powrocie przyciskiem „wstecz” nic nie wisi w starym miejscu
  addEventListener('pagehide', () => { seen = link = press = false; state(); });
  // otwarte okno galerii leży w najwyższej warstwie przeglądarki, więc koliber i krąg przechodzą do niego
  document.addEventListener('ap:okno', (e) => { (e.detail || document.body).append(ring, bird); });
  doc.classList.add('kursor-js');
})();
