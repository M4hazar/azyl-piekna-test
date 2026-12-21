/* Refleksy wody: złota sieć światła odbitego od wody, jak na ścianie przy misie w spa.
   WebGL liczy wzór w shaderze; bez WebGL ten sam wzór liczony jest w JS na małej siatce
   i rozciągany przez przeglądarkę z wygładzaniem. */
(window.TLA = window.TLA || []).push({
  id: 'woda',
  nazwa: 'Refleksy wody',
  opis: 'Ciepłe złote refleksy, jakie woda w misie rzuca na ścianę: miękka siatka jasnych linii powoli faluje i przelewa się. Najjaśniej u góry i przy brzegach, za tekstem ledwie widoczna.',
  start(host, opts) {
    let canvas = document.createElement('canvas');
    host.append(canvas);
    const SPEED = 0.3;     // tempo falowania: spokojne, ale widoczne od razu
    const SX = 0.78;       // oczka rozciągnięte w poziomie, jak odbicie wody na ścianie
    let W = 0, H = 0, cell = 150, raf = 0, last = 0, clock = 20 + Math.random() * 60, mode = null;
    let quality = 1, slow = 0;   // na słabym sprzęcie rozdzielczość shadera sama się obniża
    const dbg = (window.__woda = { tryb: '', n: 0, suma: 0, max: 0 });

    // --- WebGL -------------------------------------------------------------
    const VS = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }';
    const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes, uCss;
uniform float uT, uCell;

vec2 hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}
// odległość od krawędzi oczka (F2 - F1), w węzłach linie lekko się rozlewają jak w prawdziwych refleksach;
// punkty oczek krążą powoli
float net(vec2 p, float t) {
  vec2 i = floor(p), f = fract(p);
  float a = 9.0, b = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 w = abs(fract(t + hash(i + g)) * 2.0 - 1.0);   // gładka fala trójkątna: tańsza niż sin, wygląda tak samo
    vec2 r = g + 0.12 + 0.76 * w * w * (3.0 - 2.0 * w) - f;
    float d = dot(r, r);
    if (d < a) { b = a; a = d; } else if (d < b) { b = d; }
  }
  return sqrt(b) - sqrt(a);
}
void main() {
  vec2 uv = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uRes;   // 0..1, y w dół
  vec2 q = uv * uCss / uCell * vec2(${SX}, 1.0);
  float t = uT;
  // fale wyginają sieć: przesunięcie w poziomie zależy od wysokości i odwrotnie
  vec2 p = q + vec2(
    0.25 * (sin(q.y * 1.3 + t * 0.43) + sin(q.y * 0.5 - t * 0.27)) + 0.13 * sin(q.y * 2.6 + t * 0.7) + t * 0.04,
    0.25 * (cos(q.x * 1.2 - t * 0.37) + cos(q.x * 0.6 + t * 0.23)) + 0.13 * sin(q.x * 2.4 - t * 0.6) - t * 0.03);
  float e = net(p, t * 0.127);
  // trzy łagodne fale w różnych kierunkach rozjaśniają linie miejscami, więc blask płynie wzdłuż sieci
  float s = sin(p.x * 1.6 + p.y * 0.6 + t * 0.45) + sin(p.y * 1.5 - p.x * 0.7 - t * 0.38) + sin(p.x * 0.9 - p.y * 1.2 + t * 0.31 + 2.0);
  float f = smoothstep(-0.3, 2.5, s);
  // cienka jasna linia (grubsza tam, gdzie jaśniej) z miękką poświatą
  float b = (exp(-e * mix(18.0, 12.0, f)) + 0.22 * exp(-e * 4.5)) * (0.15 + 1.4 * f) + 0.07 * f;
  // jaśniejsze płaty światła powoli wędrują po ścianie
  float patch = 0.5 + 0.5 * sin(p.x * 0.55 + p.y * 0.35 + t * 0.19) * sin(p.y * 0.45 - p.x * 0.2 - t * 0.13 + 1.3);
  b = b * (0.45 + 0.75 * patch) + 0.06 * patch;
  // najmocniej u góry, przy bokach i na dole, za tekstem cicho
  float m = max(0.12, max(1.0 - smoothstep(0.12, 0.46, uv.y), max(0.75 * smoothstep(0.72, 1.0, uv.y), 0.8 * smoothstep(0.3, 0.5, abs(uv.x - 0.5)))));
  float v = b * m;
  v = v * 1.25 / (1.0 + 0.45 * v);   // najjaśniejsze miejsca łagodnie przygaszone, bez prześwietleń
  vec3 col = mix(vec3(0.588, 0.384, 0.180), vec3(0.824, 0.682, 0.416), smoothstep(0.05, 0.4, v));
  col = mix(col, vec3(0.961, 0.898, 0.722), smoothstep(0.4, 0.9, v));
  float al = clamp(v * 0.75, 0.0, 0.82);
  gl_FragColor = vec4(col * al, al);
}`;
    function glMode(gl) {
      const prog = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
      }
      gl.bindAttribLocation(prog, 0, 'a');
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const uRes = gl.getUniformLocation(prog, 'uRes'), uCss = gl.getUniformLocation(prog, 'uCss'), uT = gl.getUniformLocation(prog, 'uT'), uCell = gl.getUniformLocation(prog, 'uCell');
      return {
        name: 'webgl',
        fit() {
          // wzór jest miękki, więc liczymy go w mniejszej rozdzielczości, a przeglądarka wygładza
          const k = Math.min(devicePixelRatio || 1, 1.5) * 0.7 * quality;
          canvas.width = Math.max(1, Math.round(W * k)); canvas.height = Math.max(1, Math.round(H * k));
          gl.viewport(0, 0, canvas.width, canvas.height);
          gl.uniform2f(uRes, canvas.width, canvas.height); gl.uniform2f(uCss, W, H); gl.uniform1f(uCell, cell);
        },
        draw(t) {
          if (gl.isContextLost()) return;
          gl.uniform1f(uT, t); gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
      };
    }

    // --- 2D: ten sam wzór liczony w JS na małej siatce -------------------------
    function flatMode(c) {
      const mix = (a, b, k) => a + (b - a) * k;
      const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
      const lut = new Uint8ClampedArray(256 * 4);   // jasność -> kolor i krycie, jak w shaderze
      for (let i = 0; i < 256; i++) {
        const v = i / 200, k1 = sm(0.05, 0.4, v), k2 = sm(0.4, 0.9, v);
        lut.set([mix(mix(150, 210, k1), 245, k2), mix(mix(98, 174, k1), 229, k2), mix(mix(46, 106, k1), 184, k2), Math.min(0.82, v * 0.75) * 255], i * 4);
      }
      const SIN = new Float32Array(1024).map((_, i) => Math.sin(i * Math.PI / 512));
      const sin = (x) => SIN[(x * 162.975) & 1023];   // szybki sinus z tablicy
      // jasność linii zależnie od odległości od krawędzi oczka
      const LINE = new Float32Array(512).map((_, i) => Math.exp(-i / 256 * 7) + 0.22 * Math.exp(-i / 256 * 4.5));
      const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
      let gw = 0, gh = 0, img = null, row = null, col = null, side = null, P = null, x0 = 0, y0 = 0, nx = 0;
      // odległość od krawędzi oczka (F2 - F1) dla punktów policzonych w tej klatce
      const net = (x, y) => {
        const ix = Math.floor(x) - x0, iy = Math.floor(y) - y0;
        let a = 9, b = 9;
        for (let j = iy - 1; j <= iy + 1; j++) for (let i = ix - 1; i <= ix + 1; i++) {
          const o = (j * nx + i) * 2, dx = P[o] - x, dy = P[o + 1] - y, d = dx * dx + dy * dy;
          if (d < a) { b = a; a = d; } else if (d < b) b = d;
        }
        return Math.sqrt(b) - Math.sqrt(a);
      };
      return {
        name: '2d',
        fit() {
          const step = Math.max(4, Math.sqrt(W * H / 20000));
          gw = Math.max(2, Math.round(W / step)); gh = Math.max(2, Math.round(H / step));
          canvas.width = gw; canvas.height = gh;
          img = c.createImageData(gw, gh); row = new Float32Array(gh); col = new Float32Array(gw); side = new Float32Array(gw);
          for (let i = 0; i < gw; i++) side[i] = 0.8 * sm(0.3, 0.5, Math.abs((i + 0.5) / gw - 0.5));
        },
        draw(t) {
          const sx = W / gw / cell * SX, sy = H / gh / cell;
          // fale są rozdzielne: przesunięcie x zależy tylko od wiersza, y tylko od kolumny
          for (let j = 0; j < gh; j++) { const y = (j + 0.5) * sy; row[j] = 0.25 * (Math.sin(y * 1.3 + t * 0.43) + Math.sin(y * 0.5 - t * 0.27)) + 0.13 * Math.sin(y * 2.6 + t * 0.7) + t * 0.04; }
          for (let i = 0; i < gw; i++) { const x = (i + 0.5) * sx; col[i] = 0.25 * (Math.cos(x * 1.2 - t * 0.37) + Math.cos(x * 0.6 + t * 0.23)) + 0.13 * Math.sin(x * 2.4 - t * 0.6) - t * 0.03; }
          // punkty oczek w widocznym zakresie, z zapasem na falowanie
          x0 = Math.floor(t * 0.04) - 3; y0 = Math.floor(-t * 0.03) - 3; nx = Math.ceil(gw * sx) + 7;
          const ny = Math.ceil(gh * sy) + 7;
          if (!P || P.length < nx * ny * 2) P = new Float32Array(nx * ny * 2);
          for (let j = 0, o = 0; j < ny; j++) for (let i = 0; i < nx; i++, o += 2) {
            const X = x0 + i, Y = y0 + j;
            P[o] = X + 0.5 + 0.38 * Math.sin(t * 0.8 + 6.2831 * hash(X, Y));
            P[o + 1] = Y + 0.5 + 0.38 * Math.sin(t * 0.8 + 6.2831 * hash(Y + 17.3, X - 4.1));
          }
          const d = img.data, t1 = t * 0.19, t2 = t * 0.13 - 1.3, t3 = t * 0.45, t4 = t * 0.38, t5 = t * 0.31 + 2;
          for (let j = 0, o = 0; j < gh; j++) {
            const v0 = (j + 0.5) / gh, yy = (j + 0.5) * sy, wx = row[j];
            const mv = Math.max(0.12, 1 - sm(0.12, 0.46, v0), 0.75 * sm(0.72, 1, v0));
            for (let i = 0; i < gw; i++, o += 4) {
              const x = (i + 0.5) * sx + wx, y = yy + col[i];
              const line = LINE[Math.min(511, (net(x, y) * 256) | 0)];
              const patch = 0.5 + 0.5 * sin(x * 0.55 + y * 0.35 + t1) * sin(y * 0.45 - x * 0.2 - t2);
              const f = sm(-0.3, 2.5, sin(x * 1.6 + y * 0.6 + t3) + sin(y * 1.5 - x * 0.7 - t4) + sin(x * 0.9 - y * 1.2 + t5));
              const v = ((line * (0.15 + 1.4 * f) + 0.07 * f) * (0.45 + 0.75 * patch) + 0.06 * patch) * Math.max(mv, side[i]);
              const k = Math.min(255, (v * 250 / (1 + 0.45 * v)) | 0) * 4;
              d[o] = lut[k]; d[o + 1] = lut[k + 1]; d[o + 2] = lut[k + 2]; d[o + 3] = lut[k + 3];
            }
          }
          c.putImageData(img, 0, 0);
        },
      };
    }

    // --- start ----------------------------------------------------------------
    // window.__wodaBez3D wymusza wersję 2D (tylko do testów)
    const gl = !window.__wodaBez3D && canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
    mode = gl && glMode(gl);
    if (!mode) {
      // płótno z nieudanym WebGL nie da kontekstu 2D, więc bierzemy nowe
      const fresh = document.createElement('canvas');
      canvas.replaceWith(fresh); canvas = fresh;
      mode = flatMode(canvas.getContext('2d'));
    }
    dbg.tryb = mode.name;
    const paint = () => {
      const t0 = performance.now();
      mode.draw(clock * SPEED);
      const dt = performance.now() - t0;
      dbg.n++; dbg.suma += dt; dbg.max = Math.max(dbg.max, dt);
    };
    const fit = () => {
      W = host.clientWidth; H = host.clientHeight;
      cell = Math.min(150, Math.max(100, Math.sqrt(W * H) / 7.5));   // na telefonie drobniejsze oczka
      if (W && H) { mode.fit(); paint(); }
    };
    if (mode.name === 'webgl') {
      canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
      canvas.addEventListener('webglcontextrestored', () => { mode = glMode(gl) || mode; fit(); });
    }
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      // WebGL do ~60 kl/s, wersja 2D do ~30 kl/s
      if (document.hidden || now - last < (mode.name === '2d' ? 28 : 12)) return;
      const dt = now - last;
      // gdy przez dłuższą chwilę wychodzi mniej niż ~28 kl/s, liczymy wzór w mniejszej rozdzielczości
      slow = dt > 36 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 30 && quality > 0.5 && mode.name === 'webgl') { quality = Math.max(0.5, quality * 0.8); slow = 0; mode.fit(); }
      clock += Math.min(0.05, dt / 1000); last = now; paint();
    };
    const ro = new ResizeObserver(fit); ro.observe(host); fit();
    if (!opts.calm) { last = performance.now(); raf = requestAnimationFrame(frame); }
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); canvas.remove();
      if (mode.name === 'webgl') { const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); }   // zwalnia GPU od razu
    };
  },
});
