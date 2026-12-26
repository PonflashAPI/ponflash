// The glacier behind every page. CSS paints the still picture at once (base.css, body::before); this shader then lays
// the same picture over it, pixel for pixel, and brings it to life: the lake moves, a bolt runs along the ridges,
// a few stars and some snow. No libraries. Without WebGL, or with less motion asked for, the still picture stays.
const WIDE = { src: '/img/bg/range.webp', x: 0.5, y: 1, lake: 0.71 }; // lake: where the shore is, from the top of the picture
const PHONE = { src: '/img/bg/range-phone.webp', x: 0.85, y: 1, lake: 0.58 }; // same x and y as background-position in base.css

const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;
uniform vec2 R,I,P,M;uniform float T,S,D,F,H;uniform sampler2D A;
float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 s=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);
  float k=max(R.x/I.x,R.y/I.y);                          // background-size: cover
  vec2 uv=(s-(R-I*k)*P)/(I*k);
  float deep=max(0.,uv.y-H)/(1.-H);
  // the lake: long flat ripples, wider towards the viewer
  float a=n2(vec2(uv.x*14.+T*.10,uv.y*(170.-90.*deep)-T*.55))-.5,b=n2(vec2(uv.x*30.-T*.16,uv.y*320.+T*.8))-.5;
  float wet=smoothstep(.0,.10,deep);
  vec2 w=uv+vec2(a*.0085+b*.003,a*.0035)*wet*(.35+deep);
  w.x+=M.x*.004*(.3+deep);
  vec3 c=texture2D(A,clamp(w,.001,.999)).rgb;
  c+=vec3(.20,.42,.55)*smoothstep(.30,.5,a+b*.5)*wet*.16*(1.-deep*.7);
  // the bolt: a short bright stretch that runs along whatever is neon in the picture
  float lime=smoothstep(.16,.42,min(c.r,c.g)-c.b);
  float t=fract(T*.075),head=t*1.7-.2,run=exp(-pow((uv.x-head)*13.,2.))+.5*exp(-max(0.,head-uv.x)*9.)*step(uv.x,head);
  c+=vec3(.75,1.,.35)*lime*run*F*.75;
  c+=vec3(.10,.17,.03)*run*F*.35*exp(-abs(uv.y-H+.11)*13.)*step(uv.y,H);
  // stars high up, snow in front
  float cell=max(2.,R.y/420.);vec2 g=floor(s/cell);float st=h2(g);
  c+=vec3(.7,.85,1.)*step(.9986,st)*smoothstep(H-.3,H-.56,uv.y)*(.35+.35*sin(T*1.4+st*9000.));
  for(int i=0;i<2;i++){float z=float(i),q=R.y/(9.-z*3.);vec2 f=s/q;f.y-=T*(.16+z*.10);f.x+=sin(T*.25+floor(f.y)*2.1+z)*.18;
    vec2 id=floor(f)+z*31.;vec2 o=vec2(h2(id),h2(id+7.3))*.7+.15;float r=.007+.008*h2(id+3.1);
    c+=vec3(.75,.88,1.)*smoothstep(r,r*.3,length(fract(f)-o))*.34*step(.35,h2(id+1.7));}
  // further down the page, and on the tools, the picture steps back so that text leads
  c=mix(c,vec3(.012,.045,.115),clamp(D+smoothstep(.35,1.25,S)*(.70-D),0.,.86));
  gl_FragColor=vec4(c,1.);}`;

export function mountBackdrop({ dim = 0, fps = 30 } = {}) {
  const cv = document.createElement('canvas');
  cv.className = 'backdrop'; cv.setAttribute('aria-hidden', 'true');
  document.body.style.setProperty('--dim', dim);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  let pr;
  try {
    pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  } catch (e) { console.warn('backdrop:', e.message); return; }
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['R', 'I', 'P', 'M', 'T', 'S', 'D', 'F', 'H', 'A'].map((n) => [n, gl.getUniformLocation(pr, n)]));
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

  const phone = matchMedia('(max-width: 860px) and (orientation: portrait)');
  const m = [0, 0], to = [0, 0], size = [1, 1];
  let raf = 0, last = 0, art = null, ready = false, dead = false;
  function load() {
    const want = phone.matches ? PHONE : WIDE;
    const im = new Image();
    im.onload = () => {
      if (dead) return;
      art = want; size[0] = im.naturalWidth; size[1] = im.naturalHeight;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      if (!ready) { ready = true; document.body.prepend(cv); resize(); requestAnimationFrame(() => cv.classList.add('is-on')); go(); } else draw(performance.now());
    };
    im.src = want.src;
  }
  function resize() {
    if (!ready) return;
    const w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight;
    const q = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / (w * h))); // sharp, but never more than 2.6 megapixels
    cv.width = Math.round(w * q); cv.height = Math.round(h * q);
    gl.viewport(0, 0, cv.width, cv.height); draw(performance.now());
  }
  function draw(now) {
    if (!art) return;
    m[0] += (to[0] - m[0]) * 0.06; m[1] += (to[1] - m[1]) * 0.06;
    gl.uniform2f(U.R, cv.width, cv.height); gl.uniform2f(U.I, size[0], size[1]); gl.uniform2f(U.P, art.x, art.y); gl.uniform2f(U.M, m[0], m[1]);
    gl.uniform1f(U.T, (now / 1000) % 4000); gl.uniform1f(U.S, Math.min(3, scrollY / innerHeight)); gl.uniform1f(U.D, dim); gl.uniform1f(U.F, dim > 0.3 ? 0.4 : 1); gl.uniform1f(U.H, art.lake); gl.uniform1i(U.A, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function frame(now) { raf = 0; if (now - last >= 1000 / fps - 3) { last = now; draw(now); } go(); }
  function go() { if (!raf && ready && !dead && !document.hidden) raf = requestAnimationFrame(frame); }
  addEventListener('resize', resize); document.addEventListener('visibilitychange', go); phone.addEventListener('change', load);
  addEventListener('pointermove', (e) => { to[0] = e.clientX / innerWidth - 0.5; to[1] = e.clientY / innerHeight - 0.5; }, { passive: true });
  cv.addEventListener('webglcontextlost', () => { dead = true; cv.remove(); }); // the still picture is underneath
  load();
}
