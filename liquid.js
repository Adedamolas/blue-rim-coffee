// The drink being made: a small WebGL shader draws the streams and the surface inside the mug.
// It only renders while something is moving.
(() => {
const maker = $('maker'), canvas = $('liquid'), go = $('go'), plain = $('plain');
const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FRAG = `precision highp float;
uniform vec2 uRes,uCof,uMlk;uniform float uT,uLevel,uTurb,uSpin,uMilk,uSettle,uArt,uArtSize,uIce;uniform vec3 uBase,uBody;
const vec3 MILK=vec3(.965,.906,.827);
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .55*noise(p)+.28*noise(p*2.1+3.)+.17*noise(p*4.3+7.);}
float wave(vec2 q){float r=length(q);return uTurb*(.05*sin(24.*r-uT*11.)*exp(-2.*r)+.07*(noise(q*4.+uT*.9)-.5));}
float heart(vec2 p){p.x=abs(p.x);if(p.y+p.x>1.){vec2 d=p-vec2(.25,.75);return length(d)-.35355;}
 vec2 d=p-vec2(0,1);float m=.5*max(p.x+p.y,0.);vec2 e=p-m;return sqrt(min(dot(d,d),dot(e,e)))*sign(p.x-p.y);}
float box(vec2 p,float a){float c=cos(a),s=sin(a);p=mat2(c,s,-s,c)*p;vec2 d=abs(p)-.15;return length(max(d,0.))+min(max(d.x,d.y),0.)-.05;}
void over(inout vec4 o,vec3 c,float a){o=vec4(mix(o.rgb,c,a),o.a+(1.-o.a)*a);}
void main(){
 vec2 uv=gl_FragCoord.xy/uRes,p=vec2(190.+uv.x*320.,615.-uv.y*236.);float px=320./uRes.x;
 float ys=mix(617.,522.,uLevel);vec2 q=(p-vec2(350.,ys))/vec2(122.,55.),a=(p-vec2(350.,505.))/vec2(124.,56.);
 float r=length(q),e=px/56.;
 float inside=smoothstep(0.,e*1.5,1.-length(a))*smoothstep(0.,e*1.5,1.-r)*step(.005,uLevel);
 vec4 o=vec4(0);
 if(inside>0.){
  float t=uSpin*(1.25-r);vec2 w=mat2(cos(t),sin(t),-sin(t),cos(t))*q;
  float f=fbm(w*2.3+fbm(w*3.1+uT*.12)*1.5);
  vec3 c=mix(uBase,uBase*1.7+.05,smoothstep(.45,.62,f)*.6*(1.-uSettle));
  float m=smoothstep(0.,.07,f+(1.-r)*.22-1.02+uMilk*.95)*step(.01,uMilk);
  c=mix(c,MILK,m);c=mix(c,uBody,uSettle);
  vec2 hp=vec2(q.x,-q.y)+(vec2(noise(q*3.+uT*.3),noise(q*3.+9.))-.5)*(1.-uArt)*.9;
  float d=heart(hp/max(uArtSize*1.25,.01)+vec2(0.,.52)),aa=e*1.2/max(uArtSize,.1);
  float h=smoothstep(aa,-aa,d)-smoothstep(aa,-aa,d+.13)+smoothstep(aa,-aa,d+.24);
  c=mix(c,MILK,h*uArt*step(.01,uArtSize));
  c=mix(c,uBody*1.18+.05,smoothstep(.93,.965,r)*.6);
  float ep=.02;vec2 g=vec2(wave(q+vec2(ep,0.))-wave(q-vec2(ep,0.)),wave(q+vec2(0.,ep))-wave(q-vec2(0.,ep)))/(2.*ep);
  vec3 n=normalize(vec3(-g*1.6,1.));float s=dot(n,normalize(vec3(-.5,-.75,.95)));
  c+=.30*smoothstep(.80,.84,s)*smoothstep(0.,.15,uTurb);c*=1.-.22*smoothstep(.62,.5,s);
  float an=atan(-q.y,q.x);c=mix(c,vec3(1.),.4*smoothstep(.022,.012,abs(r-.84))*(step(1.95,an)*step(an,2.85)+step(1.66,an)*step(an,1.8)));
  if(uIce>0.)for(int i=0;i<4;i++){float k=float(i);
   vec2 ct=vec2(i==0?-.42:i==1?.18:i==2?-.1:.5,i==0?-.1:i==1?-.36:i==2?.42:.16);ct.y+=.03*sin(uT*2.+k*2.)*uTurb-(1.-uIce)*2.6;
   float an2=k*1.1+.4;float sd=min(box(q-ct,an2),box(q-ct+vec2(0.,.09),an2)),tp=box(q-ct+vec2(0.,.19),an2);
   c=mix(c,vec3(.82,.40,.50),smoothstep(e,-e,sd));c=mix(c,vec3(.96,.74,.79),smoothstep(e,-e,tp));}
  c*=mix(.74,1.,smoothstep(-.02,.0,1.-length(a-vec2(.1,.17))));
  over(o,c,inside);
 }
 float land=min(ys+6.,558.);
 for(int i=0;i<2;i++){float x=350.+(i==0?-15.:15.)*mix(1.,.55,clamp((p.y-390.)/130.,0.,1.))+.9*sin(p.y*.1-uT*22.);
  float s=smoothstep(px,-px,abs(p.x-x)-4.2-sin(p.y*.16-uT*26.)*.8)*step(uCof.y,p.y)*step(p.y,min(uCof.x,land));
  over(o,mix(uBase*1.15,uBase*2.+.12,step(p.x,x-1.2)),s);}
 float x=350.+1.1*sin(p.y*.07-uT*16.),s=smoothstep(px,-px,abs(p.x-x)-7.5)*step(uMlk.y,p.y)*step(p.y,min(uMlk.x,land));
 over(o,mix(MILK*.9,vec3(1.,.97,.93),step(p.x,x+2.)),s);
 gl_FragColor=vec4(o.rgb*o.a,o.a);
}`;
const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false });
const U = {};
if (gl) {
  const prog = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const sh = gl.createShader(t); gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
  for (let i = 0, n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i < n; i++) { const u = gl.getActiveUniform(prog, i); U[u.name] = gl.getUniformLocation(prog, u.name); }
}
const none = [0, 0];
const mug = { level: 0, turb: 0, spin: 0, milk: 0, settle: 0, art: 0, ice: 0, cof: none, mlk: none, d: DRINKS.tin };
function draw(t) {
  if (!gl) { plain.setAttribute('cy', mix(617, 522, mug.level)); plain.style.fill = mug.level ? mug.d.body : 'none'; return; }
  plain.style.fill = 'none';
  const k = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * k), h = Math.round(canvas.clientHeight * k);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  gl.viewport(0, 0, w, h);
  gl.uniform2f(U.uRes, w, h); gl.uniform2f(U.uCof, ...mug.cof); gl.uniform2f(U.uMlk, ...mug.mlk);
  const f = { uT: t, uLevel: mug.level, uTurb: mug.turb, uSpin: mug.spin, uMilk: mug.milk, uSettle: mug.settle, uArt: mug.art, uArtSize: mug.d.art || 0, uIce: mug.ice };
  for (const n in f) gl.uniform1f(U[n], f[n]);
  gl.uniform3f(U.uBase, ...rgb(mug.d.base)); gl.uniform3f(U.uBody, ...rgb(mug.d.body));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

let phase = 'idle', start = 0, last = 0, running = false;
const TOP = 392, FALL = 260; // where the spouts are, and how long a stream takes to reach the mug (ms)
// A stream that starts at t0 and stops at t1: [head, tail]
const stream = (t, t0, t1) => t < t0 || t > t1 + FALL ? none : [TOP + 180 * ((t - t0) / FALL) ** 2, t > t1 ? TOP + 180 * ((t - t1) / FALL) ** 2 : TOP];
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const smooth = t => t * t * (3 - 2 * t);

function tick(now) {
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
  if (phase === 'making') {
    const t = now - start, d = mug.d, c0 = 900, c1 = d.level < .5 ? 2100 : 2700, m0 = c1 + 250, m1 = d.milk ? m0 + 500 + d.milk * 1000 : c1, i1 = d.ice ? c1 + 700 : m1, end = i1 + 1100;
    const share = d.milk ? 1 - d.milk * .5 : 1;
    maker.classList.toggle('grind', t < c0);
    light(t < c0 ? 1 : t < m1 ? 2 : 3);
    maker.style.setProperty('--needle', t < 200 ? '-105deg' : t < c1 ? '62deg' : t < m1 ? '10deg' : '-105deg');
    mug.cof = stream(t, c0, c1); mug.mlk = d.milk ? stream(t, m0, m1) : none;
    mug.level = d.level * (share * ramp(t, c0 + FALL, c1 + FALL) + (1 - share) * ramp(t, m0 + FALL, m1 + FALL));
    mug.milk = d.milk ? ramp(t, m0 + FALL, m1 + FALL) * (.35 + d.milk * .5) : 0;
    mug.ice = d.ice ? ramp(t, c1 + 200, i1) ** 2 : 0;
    const pouring = (t > c0 + FALL && t < c1 + FALL) || (d.milk && t > m0 + FALL && t < m1 + FALL) || (d.ice && t > i1 - 40 && t < i1 + 80);
    mug.turb = mix(mug.turb, pouring ? 1 : 0, 1 - Math.exp(-dt * (pouring ? 9 : 2.6)));
    mug.settle = smooth(ramp(t, i1 + 150, end)); mug.art = d.art ? smooth(ramp(t, i1 + 250, end)) : 0;
    if (t >= end) ready();
  } else mug.turb *= Math.exp(-dt * 2.6);
  mug.spin += mug.turb * dt * 2.4;
  draw(now / 1000);
  if (phase === 'making' || mug.turb > .015) requestAnimationFrame(tick);
  else { mug.turb = 0; draw(now / 1000); running = false; }
}
const run = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); } };
const light = n => [1, 2, 3].forEach(i => $('l' + i).classList.toggle('on', i <= n));
const say = text => { $('scr-line').textContent = text; };
const label = (text, done) => { go.firstElementChild.textContent = text; go.classList.toggle('done', !!done); };

function make() {
  mug.d = DRINKS[shop.drink];
  if (calm.matches) { Object.assign(mug, { level: mug.d.level, settle: 1, art: mug.d.art ? 1 : 0, ice: mug.d.ice ? 1 : 0 }); light(3); ready(); draw(0); return; }
  Object.assign(mug, { level: 0, milk: 0, settle: 0, art: 0, ice: 0, spin: 0, turb: 0 });
  phase = 'making'; start = performance.now();
  go.setAttribute('aria-disabled', 'true'); label('Making it'); say('Grinding, then pouring.');
  maker.classList.remove('hot'); run();
}
function ready() {
  phase = 'ready'; mug.cof = mug.mlk = none; mug.settle = 1;
  go.removeAttribute('aria-disabled'); label('Take it', true); say('Ready. Take it, or add sugar.');
  if (!mug.d.ice) maker.classList.add('hot');
}
function emptyMug() { Object.assign(mug, { level: 0, milk: 0, settle: 0, art: 0, ice: 0, turb: 0 }); light(0); draw(0); }
function take() {
  shop.order.push({ drink: shop.made, sugar: shop.sugar }); shop.last = shop.made; shop.justAdded = true;
  phase = 'swap'; maker.classList.remove('hot'); maker.classList.add('gone'); label('Make it');
  setTimeout(() => changed('order'), calm.matches ? 0 : 300);
  setTimeout(() => {
    emptyMug(); maker.classList.add('fresh'); maker.classList.remove('gone'); void maker.offsetWidth; maker.classList.remove('fresh');
    phase = 'idle'; setSugar(0); say('On the tray. Make another?');
  }, calm.matches ? 0 : 450);
}
// A sugar cube falls into the mug: it lands on the drink, floats for a moment, then sinks.
// With no drink in yet it drops out of sight behind the rim.
const CUBE = '<path d="M0-26L27-13V15L0 28L-27 15V-13z" fill="#fff"/><path d="M0 0L27-13V15L0 28z" fill="#c9d3ea"/><path d="M0 0L-27-13V15L0 28z" fill="#e6ecf8"/><path d="M0-26L27-13L0 0L-27-13z" fill="#fff"/>';
function plop() {
  if (calm.matches) return;
  const wet = mug.level > .1, surface = mix(617, 522, mug.level), x = 350 + (Math.random() - .5) * 90, tilt = (Math.random() - .5) * 50;
  $('waterline').setAttribute('height', wet ? 400 + surface + 14 : 1000);
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = CUBE; $('cubes').append(g);
  const at = (y, r) => ({ transform: `translate(${x}px,${y}px) rotate(${r}deg)` });
  const fall = g.animate([at(300, tilt - 70), at(wet ? surface - 4 : 640, tilt)], { duration: 420, easing: 'cubic-bezier(.5,0,.95,.7)', fill: 'forwards' });
  fall.onfinish = () => {
    if (!wet) return g.remove();
    mug.turb = Math.max(mug.turb, .85); run();
    g.animate([at(surface - 4, tilt), at(surface + 12, tilt * .6), at(surface + 2, tilt * .3), at(surface + 8, 0), at(surface + 52, 0)], { duration: 1300, easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => g.remove();
  };
}
function setSugar(n) { shop.sugar = clamp(n, 0, 4); $('sugar').textContent = shop.sugar; }
$('more').addEventListener('click', () => { if (shop.sugar < 4) { setSugar(shop.sugar + 1); plop(); } });
$('less').addEventListener('click', () => setSugar(shop.sugar - 1));
$('toy').addEventListener('submit', e => {
  e.preventDefault();
  if (phase === 'idle') { shop.made = shop.drink; make(); } else if (phase === 'ready') take();
});
$('toy').addEventListener('change', e => {
  if (e.target.name !== 'drink') return;
  shop.drink = e.target.value; const d = DRINKS[shop.drink];
  $('scr-name').textContent = d.name; $('scr-price').textContent = d.price.toFixed(2); say(d.line);
  if (phase === 'ready') { phase = 'idle'; maker.classList.remove('hot'); emptyMug(); label('Make it'); setSugar(0); }
  changed('drink');
});
addEventListener('resize', () => { if (!running) draw(0); });
draw(0);
})();
