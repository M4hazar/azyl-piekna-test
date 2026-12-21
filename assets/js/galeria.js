/*!
 * Azyl Piękna
 * galeria.js: okno ze zdjęciami albo dyplomami, otwierane przyciskiem na zdjęciu w sekcji
 * Autor: Paweł Hejna, https://github.com/m4hazar
 */

/*
 * Przycisk .foto-btn ma w data-galeria nazwę szablonu <template id="galeria-...">. W szablonie jest tytuł (h2) i kolejne
 * <figure>: żeby dodać zdjęcie, wystarczy dopisać <figure> w index.html. Zdjęcia wczytują się dopiero po otwarciu okna.
 * Okno to zwykły <dialog>: Escape, powrót fokusu i blokadę reszty strony daje przeglądarka. Zdjęcia przesuwa się palcem,
 * przyciskami albo strzałkami na klawiaturze.
 */
(() => {
  'use strict';

  const dialog = document.querySelector('.galeria');
  if (!dialog || !dialog.showModal) {           // bardzo stara przeglądarka: zostaje samo zdjęcie
    document.querySelectorAll('.foto-btn').forEach((b) => b.remove());
    return;
  }
  document.documentElement.classList.add('galeria-ok');      // dopiero teraz widać przyciski na zdjęciach
  const doc = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const title = dialog.querySelector('.galeria-tytul');
  const prev = dialog.querySelector('.galeria-prev'), next = dialog.querySelector('.galeria-next'), count = dialog.querySelector('.galeria-licznik');
  let track = dialog.querySelector('.galeria-tor'), at = 0, total = 0, opener = null, goal = -1;

  const update = () => {
    at = Math.min(total - 1, Math.max(0, Math.round(track.scrollLeft / (track.clientWidth || 1))));
    const label = `${at + 1} / ${total}`;
    if (count.textContent !== label) count.textContent = label;      // czytnik ekranu czyta tylko prawdziwą zmianę
    // na końcu listy fokus przechodzi na drugi przycisk, bo wyłączony by go zgubił
    const held = document.activeElement;
    prev.disabled = at === 0;
    next.disabled = at === total - 1;
    if (held === next && next.disabled) prev.focus(); else if (held === prev && prev.disabled) next.focus();
    // niewidoczne slajdy są poza kolejnością klawisza Tab i czytnika ekranu
    [...track.children].forEach((f, i) => { f.inert = i !== at; });
  };
  // Przyciskami i strzałkami przewija GSAP, a przyciąganie slajdów jest na ten czas wyłączone, bo razem gubiły szybkie kliknięcia.
  // goal to slajd, do którego jedzie przewijanie: kolejne kliknięcie liczy się od niego, a nie od tego, co akurat widać.
  const settle = () => { goal = -1; track.style.scrollSnapType = ''; };
  const step = (d) => {
    goal = Math.min(total - 1, Math.max(0, (goal < 0 ? at : goal) + d));
    const left = goal * track.clientWidth;
    track.style.scrollSnapType = 'none';
    if (calm.matches || !window.gsap) { track.scrollLeft = left; settle(); update(); return; }
    gsap.to(track, { scrollLeft: left, duration: 0.6, ease: 'power3.out', overwrite: true, onComplete: settle });
  };
  // palec, kółko albo zamknięcie okna przerywa przewijanie przyciskiem
  const release = () => { if (goal < 0) return; gsap.killTweensOf(track); settle(); };

  const open = (name, from) => {
    const box = document.getElementById('galeria-' + name);
    if (!box || dialog.open) return;
    release();
    const parts = box.content.cloneNode(true), head = parts.querySelector('h2');
    title.replaceChildren(...(head ? head.childNodes : []));
    // tor za każdym razem jest nowy: przeglądarka pamięta przewinięcie starego i pokazałaby zły slajd
    const fresh = track.cloneNode(false);
    fresh.append(...parts.querySelectorAll('figure'));
    fresh.addEventListener('scroll', update, { passive: true });
    ['touchstart', 'wheel'].forEach((e) => fresh.addEventListener(e, release, { passive: true }));
    track.replaceWith(fresh);
    track = fresh;
    total = track.children.length;
    opener = from;
    dialog.classList.toggle('jedno', total < 2);
    update();                       // przed pokazaniem, żeby przyciski nie przechodziły ze stanu poprzedniej galerii
    dialog.showModal();
    doc.classList.add('lock');
    document.dispatchEvent(new CustomEvent('ap:okno', { detail: dialog }));
  };
  // łagodne znikanie robi CSS (przejście display i overlay), więc okno zamyka się od razu, a zdjęcie dogasa samo
  const close = () => dialog.close();

  document.querySelectorAll('.foto-btn').forEach((b) => b.addEventListener('click', () => open(b.dataset.galeria, b)));
  dialog.querySelector('.galeria-zamknij').addEventListener('click', close);
  prev.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  addEventListener('resize', () => { if (!dialog.open) return; const i = goal < 0 ? at : goal; release(); track.scrollLeft = i * track.clientWidth; update(); }, { passive: true });
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  });
  // kliknięcie obok zdjęcia zamyka okno
  dialog.addEventListener('click', (e) => { if (!e.target.closest('img,button,figcaption,.pusta,.galeria-gora,.galeria-dol')) close(); });
  dialog.addEventListener('close', () => {
    release();
    doc.classList.remove('lock');
    document.dispatchEvent(new CustomEvent('ap:okno', { detail: null }));
    if (opener) opener.focus({ preventScroll: true });
  });
})();
