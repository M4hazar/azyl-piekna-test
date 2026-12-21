/*!
 * Podgląd teł, tylko na linku testowym (dokłada go tools/build_test_site.py, paczka na azylpieknajw.pl go nie ma).
 * Adres z dopiskiem ?tlo=kino, kreska, ogrod, zylki albo brak pokazuje stronę z innym tłem w ciemnych sekcjach
 * zamiast obecnego złotego pyłu. Bez dopisku strona wygląda jak zwykle.
 */
(() => {
  'use strict';
  const id = new URLSearchParams(location.search).get('tlo');
  const PLIK = { kreska: 'botanika', ogrod: 'botanika', zylki: 'zylki', kino: 'kino' };
  if (!PLIK[id] && id !== 'brak') return;
  const st = document.createElement('style');
  st.textContent = 'html.tlo-podglad .pyl{display:none!important}'
    + '.tlo-warstwa{position:absolute;inset:0;z-index:-1;overflow:hidden;pointer-events:none;transition:opacity 1.2s ease}'
    + '.tlo-warstwa canvas{position:absolute;inset:0;width:100%;height:100%;display:block}'
    + 'html.intro:not(.wejscie) .tlo-warstwa{opacity:0;transition-duration:.5s}';
  document.head.append(st);
  document.documentElement.classList.add('tlo-podglad');
  if (id === 'brak') return;
  const base = document.currentScript.src;
  const load = (name) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL(`warianty/${name}.js`, base).href; s.onload = ok; s.onerror = no; document.head.append(s); });
  load('wspolne').then(() => load(PLIK[id])).then(() => {
    const w = (window.TLA || []).find((x) => x.id === id);
    if (!w) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hosts = [...document.querySelectorAll('.hero,.dark,.site-footer')];
    const layers = hosts.map((host) => {
      const el = document.createElement('div');
      el.className = 'tlo-warstwa';
      el.setAttribute('aria-hidden', 'true');
      host.prepend(el);
      return { host, el, stop: null };
    });
    // tło działa tylko w sekcjach, które są na ekranie
    const widok = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const l = layers.find((x) => x.host === e.target);
        if (e.isIntersecting && !l.stop) l.stop = w.start(l.el, { calm }) || (() => {});
        else if (!e.isIntersecting && l.stop) { l.stop(); l.stop = null; }
      }
    }, { rootMargin: '200px 0px' });
    hosts.forEach((h) => widok.observe(h));
  }, () => {});
})();
