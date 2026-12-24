// The night range behind every page: soft mountains with green light on the ridges, and PonFlash's own source code
// streaming along the slopes. One fragment shader, no libraries. Still when the visitor asks for less motion.
const CODE = [
  'function flash(Leg[] calldata route, address start, uint256 amountIn, uint256 minProfit, address to, uint256 deadline)',
  'poolManager.unlock(abi.encode(route, start, amountIn, quoting));   if (out <= amountIn) revert Unprofitable(amountIn, out);',
  'return token == pons || ponsFactory.approvedPairTokens(token) || _launched(ponsFactory, token) || _launched(ponsFactoryV2, token);',
  'poolManager.take(at, address(this), amount);   if (held) _settle(at, amount);   amount = _swapV4(leg, amount, i);',
  'uint256 share = profit - fee;   if (share < minProfit) revert MinProfit(share, minProfit);   ++cycles;',
  'emit Flash(msg.sender, to, token, start, amountIn, profit, fee, route.length);   profitOf[start] += profit;',
  'if (paid != -int256(amount) || got <= 0) revert PartialFill(i);   poolManager.sync(token);   poolManager.settle();',
  'GET launchapi.ponsfamily.com/v1/quote-assets   { "pair_token", "symbol" }   eth_call quoteMany(routes, starts, amounts)',
];
const TURN = '-\\|/-+=<>{}[]();'; // the first five are one half turn of a line, the rest are sparks
const COLS = 128, ROWS = CODE.length + 1;

const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;
uniform vec2 R;uniform float T,S,G,Q;uniform vec2 M;uniform sampler2D A;
float h(float n){return fract(sin(n)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float ridge(float x,float s){float y=0.,a=.5,f=1.;for(int i=0;i<6;i++){float t=x*f+s*17.3,i0=floor(t),q=fract(t);float v=i==0?(1.-abs(2.*q-1.))*(.55+.45*h(i0)):mix(h(i0),h(i0+1.),q);y+=a*v;f*=2.13;a*=.47;}return y;}
void main(){
  vec2 u=gl_FragCoord.xy/R;float asp=R.x/R.y;vec2 q=vec2(u.x*asp,u.y);
  vec3 sky=mix(vec3(.012,.05,.028),vec3(.004,.012,.008),smoothstep(.3,1.,u.y));
  vec2 sun=vec2(asp*.68+M.x*.02,.52);float d=length((q-sun)*vec2(.8,1.25));
  sky+=vec3(.10,.42,.16)*exp(-d*3.1)+vec3(.45,.6,.05)*exp(-d*8.)*.5;
  sky+=vec3(.02,.13,.06)*n2(vec2(q.x*1.6-T*.02,q.y*4.+T*.01))*smoothstep(.95,.35,u.y);
  float st=h2(floor(gl_FragCoord.xy/2.5));sky+=vec3(.7,1.,.75)*step(.9988,st)*smoothstep(.55,.9,u.y)*(.4+.4*sin(T*1.5+st*9000.));
  vec3 c=sky;float slope=0.;
  for(int i=0;i<4;i++){
    float k=float(i),z=k/3.;
    float x=q.x*(1.7+z*.9)+T*(.004+z*.007)+M.x*(.012+z*.05)+k*7.7+S*z*.12;
    float r=(.40-z*.36)+ridge(x,k+1.)*(.50-z*.10)-S*(.03+z*.10);
    float soft=mix(.004,.05,z*z)+.004;                 // nearer ranges are further out of focus
    float m=smoothstep(r+soft,r-soft,u.y);
    float below=max(0.,r-u.y);
    float dx=ridge(x+.02,k+1.)-ridge(x-.02,k+1.);       // light comes from the glow on the right
    float lit=clamp(.45+dx*5.,0.,1.)*exp(-below*6.);
    vec3 rock=mix(vec3(.018,.095,.05),vec3(.002,.012,.007),z);
    rock+=vec3(.10,.55,.20)*lit*(1.-z*.72)+vec3(.55,.75,.06)*exp(-below*34.)*(1.-z)*.35*clamp(.4+dx*6.,0.,1.);
    rock=mix(rock,vec3(.03,.20,.09),(1.-z)*.38*smoothstep(0.,.3,below));   // mist in the valleys
    c=mix(c,rock,m);slope=mix(slope,1.-z*.35,m);
  }
  // a field of strokes that turn with a slow current, brighter where a wave passes and round the pointer
  vec2 cell=vec2(11.,17.)*Q;vec2 g=gl_FragCoord.xy/cell,id=floor(g),f=vec2(fract(g.x),1.-fract(g.y));
  vec2 e=id*vec2(.040,.062);
  float ang=n2(e+vec2(T*.045,-T*.03))*2.6+n2(e*2.1-vec2(T*.03,T*.05))*1.3+slope*.4;
  vec2 pm=(gl_FragCoord.xy-(M*vec2(1.,-1.)+.5)*R)/R.y;float near=exp(-dot(pm,pm)*26.);
  ang+=near*2.2;
  float pick=mod(floor(ang*8./3.14159*2.),4.);
  float seed=h2(id+floor(T*.7+h2(id)*9.));if(seed>.965)pick=5.+floor(h2(id.yx+floor(T*2.))*11.);
  float ink=texture2D(A,vec2((pick+f.x)/${COLS}.,(${ROWS - 1}.+f.y)/${ROWS}.)).r;
  float wave=smoothstep(.45,.95,n2(e*.9+vec2(-T*.09,T*.05))*.75+n2(e*2.6+vec2(T*.08,0.))*.4);
  float glow=ink*(.05+wave*.26+near*.5+step(.965,seed)*.22);
  // PonFlash's source runs through it, one row in five
  if(mod(id.y,5.)<1.){
    float cw=9.5*Q,col=gl_FragCoord.x/cw+(mod(id.y,2.)*2.-1.)*T*(1.4+2.6*h(id.y*3.1))+h(id.y)*900.;
    float line=floor(h(id.y*1.7)*${ROWS - 1}.);
    float txt=texture2D(A,vec2((mod(floor(col),${COLS}.)+fract(col))/${COLS}.,(line+f.y)/${ROWS}.)).r;
    float on=smoothstep(.50,.74,n2(vec2(floor(col)*.035,id.y*.31+T*.05)));
    glow=mix(glow,txt*(.75+.5*wave),on);
  }
  glow*=G*smoothstep(0.,.16,u.y)*(.45+.55*slope);
  c+=vec3(.55,1.,.22)*glow;
  c*=1.-.42*pow(length((u-.5)*vec2(1.,.9)),2.2);
  c+=(h2(gl_FragCoord.xy+fract(T))-.5)*.018;
  gl_FragColor=vec4(c,1.);}`;

function atlas() {
  const cw = 16, ch = 32, c = document.createElement('canvas');
  c.width = COLS * cw; c.height = ROWS * ch;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#fff'; g.font = "700 25px 'DejaVu Mono', monospace"; g.textBaseline = 'middle'; g.textAlign = 'center';
  [...CODE, TURN].forEach((s, r) => { const t = s.padEnd(COLS).slice(0, COLS); for (let i = 0; i < COLS; i++) if (t[i] !== ' ') g.fillText(t[i], (i + 0.5) * cw, (r + 0.5) * ch); });
  return c;
}

export function mountBackdrop({ code = 1, fps = 30 } = {}) {
  const cv = document.createElement('canvas');
  cv.className = 'backdrop'; cv.setAttribute('aria-hidden', 'true');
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
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['R', 'T', 'S', 'G', 'Q', 'M', 'A'].map((n) => [n, gl.getUniformLocation(pr, n)]));
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  const upload = () => {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas());
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  };
  upload();
  document.fonts?.load("700 25px 'DejaVu Mono'").then(() => { upload(); draw(performance.now()); }).catch(() => {});
  document.body.prepend(cv);

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const m = [0, 0], to = [0, 0];
  let q = 1, raf = 0, last = 0;
  function size() {
    q = Math.min(devicePixelRatio || 1, innerWidth < 800 ? 1.25 : 1);
    cv.width = Math.round(innerWidth * q); cv.height = Math.round(innerHeight * q);
    gl.viewport(0, 0, cv.width, cv.height); draw(performance.now());
  }
  function draw(now) {
    m[0] += (to[0] - m[0]) * 0.06; m[1] += (to[1] - m[1]) * 0.06;
    gl.uniform2f(U.R, cv.width, cv.height); gl.uniform1f(U.T, still ? 40 : now / 1000 + 40);
    gl.uniform1f(U.S, Math.min(2, scrollY / innerHeight)); gl.uniform1f(U.G, code); gl.uniform1f(U.Q, q);
    gl.uniform2f(U.M, m[0], m[1]); gl.uniform1i(U.A, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function frame(now) { raf = 0; if (now - last >= 1000 / fps - 3) { last = now; draw(now); } go(); }
  function go() { if (!raf && !still && !document.hidden) raf = requestAnimationFrame(frame); }
  addEventListener('resize', size); document.addEventListener('visibilitychange', go);
  addEventListener('pointermove', (e) => { to[0] = e.clientX / innerWidth - 0.5; to[1] = e.clientY / innerHeight - 0.5; }, { passive: true });
  if (still) addEventListener('scroll', () => draw(0), { passive: true });
  size(); go();
}
