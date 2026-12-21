/* Kino: w tle ciemnej sekcji powoli przenikają się zdjęcia z salonu, każde delikatnie się przybliża i przesuwa
   (jak w filmie), pod ciepłą czekoladową warstwą, żeby napisy zostały czytelne. Tak robią to luksusowe spa: obraz
   w ruchu zamiast ozdobników. Docelowo zamiast zdjęć może tu być krótki film nagrany w salonie. */
(window.TLA = window.TLA || []).push({
  id: 'kino',
  start(host, opts) {
    const src = [...new Set([...document.querySelectorAll('.frame.photo img')].map((i) => i.currentSrc || i.src))];
    if (!src.length) return () => {};
    const box = document.createElement('div');
    box.style.cssText = 'position:absolute;inset:0;overflow:hidden';
    const warstwy = [0, 1].map(() => {
      const im = document.createElement('img');
      im.alt = ''; im.decoding = 'async';
      im.style.cssText = 'position:absolute;inset:-4%;width:108%;height:108%;object-fit:cover;opacity:0;transition:opacity 2.4s ease;will-change:transform,opacity';
      box.append(im); return im;
    });
    // czekoladowa warstwa: ciemniej w środku (tekst), lekko jaśniej przy brzegach, żeby zdjęcie było widać
    const zaslona = document.createElement('div');
    zaslona.style.cssText = 'position:absolute;inset:0;background:radial-gradient(70% 60% at 50% 50%,rgb(30 19 11 / 86%),rgb(30 19 11 / 70%) 70%,rgb(30 19 11 / 62%)),linear-gradient(180deg,rgb(30 19 11 / 35%),rgb(30 19 11 / 0%) 30%,rgb(30 19 11 / 0%) 70%,rgb(30 19 11 / 45%))';
    box.append(zaslona);
    host.append(box);
    let i = Math.floor(Math.random() * src.length), cur = 0, timer = 0, raf = 0, t0 = performance.now();
    const ruchy = [[1.06, 1.16, -2, 1], [1.16, 1.06, 2, -1.5], [1.08, 1.18, 1.5, 2], [1.14, 1.05, -1.5, -1]];
    const pokaz = () => {
      const im = warstwy[cur], m = ruchy[i % ruchy.length];
      im.src = src[i % src.length];
      im.dataset.m = JSON.stringify(m); im.dataset.t = String(performance.now());
      im.style.opacity = '1';
      warstwy[1 - cur].style.opacity = '0';
      cur = 1 - cur; i++;
    };
    // powolne przybliżenie i przesunięcie (Ken Burns): 12 s na zdjęcie
    const ruch = (now) => {
      raf = requestAnimationFrame(ruch);
      if (document.hidden) return;
      for (const im of warstwy) {
        if (!im.dataset.m) continue;
        const [s0, s1, x, y] = JSON.parse(im.dataset.m), u = Math.min(1, (now - Number(im.dataset.t)) / 12000);
        im.style.transform = `translate(${(x * u).toFixed(2)}%,${(y * u).toFixed(2)}%) scale(${(s0 + (s1 - s0) * u).toFixed(4)})`;
      }
    };
    pokaz();
    if (!opts.calm) { timer = setInterval(pokaz, 9000); raf = requestAnimationFrame(ruch); }
    else warstwy[1 - cur].style.transform = 'scale(1.08)';
    return () => { clearInterval(timer); cancelAnimationFrame(raf); box.remove(); };
  },
});
