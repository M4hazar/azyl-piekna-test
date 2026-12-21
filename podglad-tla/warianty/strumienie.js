/* Strumienie: pył niesiony łagodnymi prądami powietrza zostawia za sobą krótkie złote smużki, jak nici. */
(window.TLA = window.TLA || []).push({
  id: 'strumienie',
  start(host, opts) {
    const rnd = (a, b) => a + Math.random() * (b - a), DL = 22, KROK = 0.05;   // ślad: 22 punkty co 0,05 s, ok. 1,1 s ruchu
    let P = [];
    const nowa = (s, p) => Object.assign(p || {}, { x: Math.random() * s.W, y: Math.random() * s.H, age: 0, life: rnd(5, 11), sp: rnd(26, 44), slad: [], co: 0, k: Math.random() > 0.5 ? 1 : 0, r: rnd(1.4, 2.8) });
    // kierunek prądu w danym miejscu: dwie wolne fale, więc sąsiednie drobiny płyną razem
    const prad = (s, x, y) => Math.sin(x * 0.0029 + s.t * 0.13) * 1.25 + Math.cos(y * 0.0036 - s.t * 0.1) * 1.05 + 0.35;
    return window.TLO_PLOTNO(host, opts, {
      init(s) {
        const { ekrany, tel } = window.TLO_SKALA(s);
        P = Array.from({ length: Math.round((tel ? 45 : 85) * ekrany) }, () => nowa(s));
        for (const p of P) p.age = Math.random() * p.life;
      },
      step(s, dt) {
        for (const p of P) {
          p.co += dt;
          if (p.co >= KROK) { p.co = 0; p.slad.push(p.x, p.y); if (p.slad.length > DL * 2) p.slad.splice(0, 2); }
          const a = prad(s, p.x, p.y);
          p.x += Math.cos(a) * p.sp * dt; p.y += Math.sin(a) * p.sp * dt * 0.8;
          p.age += dt;
          if (p.age > p.life || p.x < -20 || p.x > s.W + 20 || p.y < -20 || p.y > s.H + 20) nowa(s, p);
        }
      },
      draw(s) {
        const c = s.c;
        c.clearRect(0, 0, s.W, s.H);
        c.globalCompositeOperation = 'lighter';
        c.lineCap = 'round';
        for (const p of P) {
          // za tekstem na środku pył jest przygaszony
          const sr = Math.min(1, Math.hypot((p.x - s.W / 2) / Math.max(s.W * 0.5, 300), ((p.y % innerHeight) / innerHeight - 0.55) * 1.6));
          const zycie = Math.min(1, p.age / 1.2, (p.life - p.age) / 1.2) * (0.35 + 0.65 * sr);
          if (zycie <= 0) continue;
          const n = p.slad.length / 2;
          for (let i = 1; i < n; i++) {
            c.globalAlpha = zycie * 0.5 * (i / n);
            c.strokeStyle = p.k ? 'rgb(218,176,102)' : 'rgb(255,228,168)';
            c.lineWidth = 1 + 0.6 * (i / n);
            c.beginPath(); c.moveTo(p.slad[i * 2 - 2], p.slad[i * 2 - 1]); c.lineTo(i === n - 1 ? p.x : p.slad[i * 2], i === n - 1 ? p.y : p.slad[i * 2 + 1]); c.stroke();
          }
          c.globalAlpha = zycie * 0.9;
          c.drawImage(window.TLO_DROBINA[p.k], p.x - p.r * 2, p.y - p.r * 2, p.r * 4, p.r * 4);
        }
        c.globalAlpha = 1;
      },
    });
  },
});
