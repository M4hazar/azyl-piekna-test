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

  /* Kliknięcie: w tym miejscu rozchodzi się cienki złoty krąg (i drugi, słabszy), jak kropla na wodzie, a kilka drobinek złotego
     pyłu lekko się rozsypuje i opada. Myszą przy wciśnięciu, palcem przy krótkim dotknięciu (przewijanie się nie liczy), więc
     działa też w telefonie; dlatego wygląd jest tutaj, a nie w kursor.css, które telefon pomija. Bez blasku i świecenia.
     Przy ograniczonym ruchu i wysokim kontraście efektu nie ma. */
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !contrast.matches) {
    const st = document.createElement('style');
    st.textContent = '.klik{position:fixed;inset:0;width:auto;height:auto;margin:0;padding:0;border:0;background:transparent;overflow:visible;pointer-events:none;z-index:61}'
      + '.klik div{position:absolute;left:0;top:0}.klik i{position:absolute;left:0;top:0;border-radius:50%}'
      + '.klik .fala{width:60px;height:60px;margin:-30px 0 0 -30px;border:1.5px solid rgb(190 150 84 / 95%);box-shadow:0 0 0 .5px rgb(30 19 11 / 15%);animation:klik-fala .75s cubic-bezier(.2,.7,.3,1) forwards}'
      + '.klik .fala2{width:60px;height:60px;margin:-30px 0 0 -30px;border:1px solid rgb(190 150 84 / 75%);opacity:0;animation:klik-fala2 .95s .12s cubic-bezier(.2,.7,.3,1) forwards}'
      + '.klik .drobina{width:5px;height:5px;margin:-2.5px 0 0 -2.5px;background:radial-gradient(circle,#FFE4A8 0 30%,rgb(218 176 102 / 55%) 55%,rgb(218 176 102 / 0%) 72%);animation:klik-drobina 1s cubic-bezier(.2,.6,.4,1) forwards}'
      + '@keyframes klik-fala{from{transform:scale(.12);opacity:1}to{transform:scale(1);opacity:0}}'
      + '@keyframes klik-fala2{from{transform:scale(.3);opacity:.6}to{transform:scale(1.35);opacity:0}}'
      + '@keyframes klik-drobina{from{transform:translate(0,0);opacity:1}to{transform:translate(var(--x),var(--y)) scale(.5);opacity:0}}';
    document.head.append(st);
    const layer = document.createElement('div');
    layer.className = 'klik';
    layer.setAttribute('aria-hidden', 'true');
    document.body.append(layer);
    // najwyższa warstwa przeglądarki, jak koliber: krąg widać także nad oknem ze zdjęciami
    const top = 'showPopover' in layer;
    if (top) layer.popover = 'manual';
    const klik = (x, y) => {
      if (layer.childElementCount > 5) return;
      if (top) { if (layer.matches(':popover-open')) layer.hidePopover(); layer.showPopover(); }
      const g = document.createElement('div');
      g.style.cssText = `left:${x}px;top:${y}px`;
      let html = '<i class="fala"></i><i class="fala2"></i>';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 6.283 + Math.random() * 0.8, d = 14 + Math.random() * 16;
        html += `<i class="drobina" style="--x:${(Math.cos(a) * d).toFixed(1)}px;--y:${(Math.sin(a) * d + 9).toFixed(1)}px;animation-delay:${(Math.random() * 0.08).toFixed(2)}s"></i>`;
      }
      g.innerHTML = html;
      layer.append(g);
      setTimeout(() => g.remove(), 1200);
    };
    let down = null;
    addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') { if (e.button === 0) klik(e.clientX, e.clientY); return; }
      down = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    }, { passive: true, capture: true });
    addEventListener('pointerup', (e) => {
      if (e.pointerType !== 'mouse' && down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 10 && e.timeStamp - down.t < 500) klik(e.clientX, e.clientY);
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
    if (!seen) { seen = true; bx = x; by = y; vx = vy = 0; state(); }
    if (press && !e.buttons) press = false;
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
