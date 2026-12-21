/*!
 * Azyl Piękna
 * kursor.js: kursor strony, czyli koliber z logo lecący za myszą
 * Autor: Paweł Hejna, https://github.com/m4hazar
 */

/*
 * Kursorem jest sam koliber: miejsce kliknięcia to środek głowy ptaka, zawsze dokładnie tam, gdzie mysz, a zwykły kursor jest
 * schowany (kursor.css). Ptak macha szybciej, gdy mysz się rusza, i odwraca się w stronę lotu. Nad linkami i przyciskami maleje,
 * a po chwili bezruchu przysiada mały w pozie z logo i przygasa, żeby nie zasłaniać tekstu.
 * Tylko dla myszy. Na ekranie wejścia jest złota strzałka (kursor.css), a nad ramką innej strony, nad paskiem przewijania, bez tego
 * skryptu i przy wysokim kontraście zwykły kursor systemowy.
 */
(() => {
  'use strict';

  const fine = matchMedia('(hover: hover) and (pointer: fine)'), contrast = matchMedia('(forced-colors: active), (prefers-contrast: more)');

  /* Złote drobinki: delikatny pyłek za kolibrem (mysz) i mała garść pyłu po kliknięciu w puste miejsce (myszą albo krótkim
     dotknięciem; przewijanie się nie liczy). Kliknięcie w przycisk, link, pole, zdjęcie czy mapę nie robi nic, żeby nie przeszkadzać.
     Same drobinki, bez kręgów i świecenia. Przy ograniczonym ruchu i wysokim kontraście ich nie ma. Wygląd jest tutaj, a nie
     w kursor.css, bo telefon kursor.css pomija. */
  let pylek = null;
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !contrast.matches) {
    const st = document.createElement('style');
    st.textContent = '.kursor-pyl{position:fixed;left:0;top:0;z-index:59;width:var(--s);height:var(--s);margin:calc(var(--s) / -2) 0 0 calc(var(--s) / -2);border-radius:50%;pointer-events:none;'
      + 'background:radial-gradient(circle,#F2CF86 0 30%,rgb(190 150 84 / 65%) 55%,rgb(190 150 84 / 0%) 72%);opacity:0;animation:kursor-pyl var(--t) var(--d) cubic-bezier(.3,.6,.5,1) forwards}'
      + '@keyframes kursor-pyl{from{opacity:.95;transform:translate(var(--x0),var(--y0))}to{opacity:0;transform:translate(var(--x1),var(--y1)) scale(.45)}}';
    document.head.append(st);
    let zywych = 0;
    // jedna drobinka: skąd, dokąd opada, wielkość, czas i opóźnienie (s)
    pylek = (x0, y0, x1, y1, s, t, d) => {
      if (zywych > 24) return;
      const i = document.createElement('i');
      i.className = 'kursor-pyl';
      i.setAttribute('aria-hidden', 'true');
      i.style.cssText = `--x0:${x0.toFixed(1)}px;--y0:${y0.toFixed(1)}px;--x1:${x1.toFixed(1)}px;--y1:${y1.toFixed(1)}px;--s:${s.toFixed(1)}px;--t:${t.toFixed(2)}s;--d:${d.toFixed(2)}s`;
      document.body.append(i);
      zywych++;
      setTimeout(() => { i.remove(); zywych--; }, (t + d) * 1000 + 120);
    };
    const NIE = 'a[href],button,input,select,textarea,label,summary,[role=button],[tabindex]:not([tabindex="-1"]),iframe,img,video,.mark,.foto-btn,.map,.tour,.galeria[open]';
    const garsc = (x, y, cel) => {
      if (cel && cel.closest && cel.closest(NIE)) return;
      for (let k = 0; k < 7; k++) {
        const a = Math.random() * 6.283, r = 8 + Math.random() * 18;
        pylek(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7 + 10 + Math.random() * 10, 3 + Math.random() * 3, 0.9 + Math.random() * 0.4, Math.random() * 0.08);
      }
    };
    let down = null;
    addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') { if (e.button === 0) garsc(e.clientX, e.clientY, e.target); return; }
      down = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    }, { passive: true, capture: true });
    addEventListener('pointerup', (e) => {
      if (e.pointerType !== 'mouse' && down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 10 && e.timeStamp - down.t < 500) garsc(e.clientX, e.clientY, e.target);
      down = null;
    }, { passive: true, capture: true });
    addEventListener('pointercancel', () => { down = null; }, { passive: true, capture: true });
  }

  if (!fine.matches || contrast.matches) return;

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const doc = document.documentElement;
  const FRAMES = 12, CW = 72, AX = 18, AY = 39;     // klatki kolibra i środek głowy (oko) w klatce: tu jest miejsce kliknięcia (tools/kursor.html)
  const bird = document.createElement('div');
  bird.className = 'kursor-koliber';
  bird.setAttribute('aria-hidden', 'true');
  document.body.append(bird);
  // najwyższa warstwa przeglądarki: ptak jest nad wszystkim, także nad oknem ze zdjęciami
  const onTop = 'showPopover' in bird;
  if (onTop) { bird.popover = 'manual'; bird.showPopover(); }
  // zwykły kursor chowa się dopiero, gdy obrazek ptaka jest gotowy; jeśli się nie wczyta, zostaje zwykły
  let ready = false;
  const sheet = new Image();
  sheet.src = new URL('../img/kursor-koliber.webp', document.currentScript.src);
  sheet.decode().then(() => { bird.style.backgroundImage = `url("${sheet.src}")`; ready = true; }, () => {});

  const SMALL = 0.62;                                        // ptak nad linkiem i w spoczynku
  // x, y: mysz i środek głowy; bx, by: wygładzony ślad myszy, z niego liczy się kierunek, przechył i tempo skrzydeł
  let x = 0, y = 0, bx = 0, by = 0, vx = 0, vy = 0, tilt = 0, size = 1, side = 1, face = 1, phase = 0, rate = 0;
  let seen = false, link = false, press = false, moved = -1e9, last = 0, running = false, lastFrame = -1;
  let trail = 0, tx = 0, ty = 0;

  const LINK = 'a[href],button:not(:disabled),summary,.mark.replay';
  const state = () => { doc.classList.toggle('kursor-widac', seen); };

  function frame(now) {
    // znacznik klatki bywa wcześniejszy niż chwila obudzenia pętli, stąd dolna granica
    const dt = Math.max(0.001, Math.min(0.05, (now - last) / 1000));
    last = now;
    const idle = (now - moved) / 1000;
    const chase = calm ? 1 : 1 - Math.exp(-dt * 20);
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
    // machanie: 2,6 uderzenia na sekundę, przy szybkim ruchu myszy najwyżej 4,4. Jedno uderzenie to 12 klatek, więc
    // wolniej (poniżej ok. 30 klatek na sekundę) skrzydła wyglądają, jakby się zacinały, a szybciej jest nerwowo
    const want = calm || idle > 2.6 ? 0 : 2.6 + Math.min(1.8, speed / 350);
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
    const goal = (link || idle > 1.6 ? SMALL : 1) * (press ? 0.88 : 1);
    size += (goal - size) * (calm ? 1 : 1 - Math.exp(-dt * 11));
    const f = Math.abs(face) < 0.12 ? 0.12 * Math.sign(side) : face;
    // obrót i skala są liczone od środka głowy (transform-origin), więc miejsce kliknięcia nie rusza się z miejsca
    bird.style.transform = `translate3d(${x - AX}px,${y - AY}px,0) scale(${(f * size).toFixed(3)},${size.toFixed(3)}) rotate(${tilt.toFixed(1)}deg)`;
    const still = Math.abs(x - bx) + Math.abs(y - by) < 0.2 && lastFrame === 0 && Math.abs(side - face) < 0.01 && Math.abs(tilt) < 0.1 && Math.abs(goal - size) < 0.005 && idle > 3.4;
    if (seen && !still) requestAnimationFrame(frame); else running = false;
  }
  const wake = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };

  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || !ready) return;
    // nad ramką innej strony (wirtualny spacer), nad paskiem przewijania i przy zaznaczaniu tekstu (mysz może wyjść poza okno)
    // jest zwykły kursor
    if (e.target.tagName === 'IFRAME' || (innerWidth - e.clientX < 24 && e.clientX >= doc.clientWidth) || (e.buttons & 1 && getSelection().type === 'Range')) { hide(); return; }
    x = e.clientX;
    y = e.clientY;
    moved = performance.now();
    if (!seen) { seen = true; bx = x; by = y; vx = vy = 0; tx = x; ty = y; state(); }
    if (press && !e.buttons) press = false;
    // pyłek: co ok. 44 px ruchu jedna drobinka spada spod ogona kolibra (ogon jest po przeciwnej stronie niż dziób)
    if (pylek && !doc.classList.contains('intro')) {
      trail += Math.hypot(x - tx, y - ty);
      tx = x;
      ty = y;
      if (trail > 44) {
        trail = 0;
        const sx = x + side * 10 + Math.random() * 6 - 3, sy = y + 16 + Math.random() * 4;
        pylek(sx, sy, sx + Math.random() * 10 - 5, sy + 14 + Math.random() * 12, 2.5 + Math.random() * 2.5, 1 + Math.random() * 0.4, 0);
      }
    }
    wake();
  }, { passive: true });
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; press = true; if (seen) wake(); }, { passive: true });
  for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => { press = false; if (seen) wake(); }, { passive: true });
  const hide = () => { if (seen) { seen = false; state(); } };
  doc.addEventListener('pointerleave', hide);
  // po powiększeniu strony mysz jest gdzie indziej, niż pamięta ptak: do następnego ruchu zwykły kursor
  addEventListener('resize', hide);
  if (window.visualViewport) visualViewport.addEventListener('scroll', hide);
  // pointerover przychodzi też, gdy strona przewija się pod nieruchomą myszą, więc rozmiar zawsze pasuje do tego, co pod nią jest
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch') return;
    if (e.target.tagName === 'IFRAME') { hide(); return; }
    const over = Boolean(e.target.closest && e.target.closest(LINK));
    if (over !== link) { link = over; if (seen) wake(); }
  }, { passive: true });
  // po powrocie przyciskiem „wstecz” nic nie wisi w starym miejscu
  addEventListener('pagehide', () => { seen = link = press = false; state(); });
  // okno ze zdjęciami otwiera się nad ptakiem, więc ptak wchodzi na wierzch jeszcze raz (w starszych przeglądarkach do środka okna)
  document.addEventListener('ap:okno', (e) => {
    if (!onTop) (e.detail || document.body).append(bird); else if (e.detail) { bird.hidePopover(); bird.showPopover(); }
  });
})();
