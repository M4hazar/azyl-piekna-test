/* Złote żyłki: przez ciemne tło biegną cienkie żyłki płynnego złota, jak w czekoladowym marmurze albo w kintsugi.
   Powoli płyną i zmieniają kształt, a wzdłuż nich wędruje delikatny połysk. WebGL na przezroczystym płótnie (tło sekcji
   zostaje), bez WebGL nic się nie rysuje. */
(window.TLA = window.TLA || []).push({
  id: 'zylki',
  start(host, opts) {
    const cv = document.createElement('canvas');
    host.append(cv);
    const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) { cv.remove(); return () => {}; }
    const FS = `precision mediump float;
uniform vec2 r;uniform float t;uniform float top;uniform float vh;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
void main(){
  vec2 px=vec2(gl_FragCoord.x,r.y-gl_FragCoord.y);
  vec2 uv=px/700.;
  float T=t*.035;
  vec2 q=vec2(fbm(uv*.9+vec2(0.,T)),fbm(uv*.9+vec2(4.1,1.7)-T));
  float f=fbm(uv*1.1+1.8*q+vec2(T*.6,-T*.4));
  /* żyłki: grzbiety szumu podniesione do wysokiej potęgi dają cienkie, nieregularne linie */
  float v1=pow(1.-abs(2.*f-1.),48.);
  float f2=fbm(uv*2.4+2.4*q-vec2(T,T*.7));
  float v2=pow(1.-abs(2.*f2-1.),60.)*.45;
  float sh=.6+.4*sin(f*16.-t*.7);
  vec3 c=mix(vec3(.66,.5,.27),vec3(1.,.88,.64),sh*min(1.,v1*1.3));
  /* środek ekranu (tekst) spokojniejszy */
  float yv=(px.y-top)/vh;
  float e=smoothstep(.06,.62,length(vec2(px.x/r.x-.5,(yv-.52)*.8)*vec2(1.,1.25)));
  float a=clamp((v1+v2)*(.25+.75*e)*.7,0.,1.);
  gl_FragColor=vec4(c*a,a);
}`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
    const vs = sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'), fs = sh(gl.FRAGMENT_SHADER, FS), pr = gl.createProgram();
    if (!vs || !fs) { cv.remove(); return () => {}; }
    gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); return () => {}; }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const U = (n) => gl.getUniformLocation(pr, n), uR = U('r'), uT = U('t'), uTop = U('top'), uVh = U('vh');
    let raf = 0, last = 0, t = Math.random() * 100, k = 1;
    const draw = () => {
      const rect = host.getBoundingClientRect();
      gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uT, t);
      // współrzędne w pikselach płótna: gdzie jest górna krawędź okna i jak wysokie jest okno (do przygaszenia środka)
      gl.uniform1f(uTop, Math.max(0, -rect.top) * k); gl.uniform1f(uVh, innerHeight * k);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const fit = () => {
      k = Math.min(devicePixelRatio || 1, 1.5) * 0.8;
      cv.width = Math.max(1, Math.round(host.clientWidth * k)); cv.height = Math.max(1, Math.round(host.clientHeight * k));
      gl.viewport(0, 0, cv.width, cv.height); draw();
    };
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden || now - last < 33) return;
      t += Math.min(0.1, (now - last) / 1000); last = now; draw();
    };
    const ro = new ResizeObserver(fit); ro.observe(host); fit();
    if (!opts.calm) { last = performance.now(); raf = requestAnimationFrame(loop); }
    return () => { cancelAnimationFrame(raf); ro.disconnect(); cv.remove(); };
  },
});
