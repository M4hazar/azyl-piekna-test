/* Płynny jedwab: całe tło to powoli przelewające się fałdy czekoladowo-karmelowej satyny. Bez drobin, smug i świecenia.
   WebGL (jeden trójkąt na cały ekran, liczony w połowie rozdzielczości i wygładzany przez przeglądarkę); bez WebGL zostaje
   zwykłe tło strony. */
(window.TLA = window.TLA || []).push({
  id: 'satyna',
  nazwa: 'Płynny jedwab',
  opis: 'Całe tło to powoli przelewające się fałdy czekoladowej i karmelowej satyny, jak jedwab albo roztopiona czekolada. Bez iskier i świecenia, środek z tekstem jest spokojniejszy.',
  start(host, opts) {
    const canvas = document.createElement('canvas');
    host.append(canvas);
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false });
    if (!gl) { canvas.remove(); return () => {}; }
    const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
    const FS = `precision mediump float;
uniform vec2 r;uniform float t;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<3;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
void main(){
  vec2 uv=gl_FragCoord.xy/max(r.x,r.y)*1.4;
  float T=t*.05;
  /* płynne odkształcenie: dwa poziomy przesunięć szumem */
  vec2 q=vec2(fbm(uv+vec2(0.,T)),fbm(uv+vec2(5.2,1.3)-T*.8));
  float f=fbm(uv+2.2*q+vec2(1.7,9.2)+T*.4);
  /* długie fałdy biegnące ukośnie, wygięte przez odkształcenie: tak układa się położony jedwab */
  float v=sin((uv.x*1.1+uv.y*.75)*5.5+f*7.+T*1.2);
  float s=.5+.5*v;
  vec3 noc=vec3(.118,.075,.043),cze=vec3(.25,.15,.08),kar=vec3(.50,.32,.17),zlo=vec3(.72,.55,.31);
  vec3 c=mix(noc,cze,smoothstep(.0,1.,s));
  c=mix(c,kar,pow(s,3.)*.85);
  c=mix(c,zlo,pow(s,9.)*.35);
  /* cień w dolinach fałd daje głębię */
  c*=.7+.3*smoothstep(.0,.6,s)+.15*f;
  /* środek z tekstem spokojniejszy, krawędzie żywsze */
  vec2 m=gl_FragCoord.xy/r-vec2(.5,.52);
  float e=smoothstep(.05,.62,length(m*vec2(1.,1.25)));
  c=mix(mix(noc,cze,.6),c,.45+.55*e);
  gl_FragColor=vec4(c,1.);
}`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
    const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS), pr = gl.createProgram();
    if (!vs || !fs) { canvas.remove(); return () => {}; }
    gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { canvas.remove(); return () => {}; }
    gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const uR = gl.getUniformLocation(pr, 'r'), uT = gl.getUniformLocation(pr, 't');
    // obraz jest miękki, więc wystarczy połowa rozdzielczości ekranu
    const SKALA = 0.5;
    let raf = 0, last = 0, clock = 40;
    const draw = () => { gl.uniform2f(uR, canvas.width, canvas.height); gl.uniform1f(uT, clock); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const fit = () => {
      canvas.width = Math.max(1, Math.round(host.clientWidth * SKALA)); canvas.height = Math.max(1, Math.round(host.clientHeight * SKALA));
      gl.viewport(0, 0, canvas.width, canvas.height); draw();
    };
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden || now - last < 33) return;    // ok. 30 klatek na sekundę wystarcza przy tak wolnym ruchu
      clock += Math.min(0.1, (now - last) / 1000); last = now; draw();
    };
    const ro = new ResizeObserver(fit); ro.observe(host); fit();
    if (!opts.calm) { last = performance.now(); raf = requestAnimationFrame(frame); }
    return () => { cancelAnimationFrame(raf); ro.disconnect(); canvas.remove(); };
  },
});
