// The shop's name as a rubber balloon.
// The letters are inflated by solving the membrane equation inside their outline, then lit in a shader.
// A press is a spring: it sinks in, and wobbles back out. Nothing renders when it is at rest.
(async () => {
const button = $('balloon'), canvas = $('rubber');
const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false });
if (!gl) return;
await document.fonts.load('100px Sniglet', 'Blue').catch(() => {});

const VERT = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uShape,uMask;uniform vec2 uRes,uSize;uniform vec4 uDent[4];uniform float uR,uAir,uThick;uniform vec3 uColor;out vec4 o;
void main(){
 vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uRes*uSize;
 vec2 at=p,slope=vec2(0);float sink=0.;
 for(int i=0;i<4;i++){vec2 d=p-uDent[i].xy;float r2=dot(d,d)/(uR*uR),g=exp(-r2)*uDent[i].z;
  at+=d*g*.42;slope+=d*g*(2.2*uThick/(uR*uR));sink+=g;
  float an=atan(d.y,d.x);slope+=.10*g*smoothstep(.1,.7,r2)*sin(an*9.)*vec2(-d.y,d.x)/max(length(d),1.);}
 vec4 s=texture(uShape,at/uSize);float m=texture(uMask,at/uSize).r;
 float w=fwidth(m)+.02;m=smoothstep(.5-w,.5+w,m+(uAir-1.)*.12);
 float h=sqrt(2.*max(s.z,.02));
 vec3 n=normalize(vec3(-s.xy/h*mix(.35,1.,uAir)*(1.-.45*clamp(sink,-.5,1.))+slope,.72));
 vec3 L=normalize(vec3(-.45,-.75,.62)),H=normalize(L+vec3(0,0,1));
 float df=dot(n,L)*.5+.5;
 vec3 c=uColor*mix(.34,1.12,smoothstep(.12,.95,df));
 c+=uColor*.35*pow(1.-n.z,2.)*smoothstep(0.,.8,n.y);
 c=mix(c,vec3(1.),.82*smoothstep(.972,.988,dot(n,H))*smoothstep(.12*uThick,.3*uThick,h));
 c=mix(c,vec3(1.),.26*smoothstep(.93,.96,dot(n,normalize(vec3(.5,.45,.75)))));
 c*=1.-.30*clamp(sink,0.,1.);
 float sh=0.;vec2 off=vec2(.22,.34)*uThick*(1.-.75*clamp(sink,0.,1.));
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)sh+=texture(uMask,(at-off-vec2(x,y)*uThick*.07)/uSize).r/9.;
 o=vec4(c*m,m);o+=vec4(.03,.06,.16,1.)*.30*sh*(1.-m);
}`;
const prog = gl.createProgram();
for (const [t, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
  const sh = gl.createShader(t); gl.shaderSource(sh, src); gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return console.error(gl.getShaderInfoLog(sh));
  gl.attachShader(prog, sh);
}
gl.linkProgram(prog); gl.useProgram(prog);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
const loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
const u = n => gl.getUniformLocation(prog, n);
const U = Object.fromEntries(['uShape', 'uMask', 'uRes', 'uSize', 'uDent', 'uR', 'uAir', 'uThick', 'uColor'].map(n => [n, u(n)]));
const texture = unit => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
texture(0); texture(1); gl.uniform1i(U.uShape, 0); gl.uniform1i(U.uMask, 1);

let W, H, thick, narrow;
function lettering(scale, lines, size, ys) {
  const c = document.createElement('canvas'); c.width = W * scale; c.height = H * scale;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.scale(scale, scale); x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.textAlign = 'center';
  x.font = `${size}px Sniglet`; if ('letterSpacing' in x) x.letterSpacing = `${-size * .012}px`; if ('wordSpacing' in x) x.wordSpacing = `${-size * .2}px`;
  lines.forEach((l, i) => x.fillText(l, W / 2, ys[i]));
  return c;
}
function inflate() {
  narrow = button.clientWidth < 700;
  const lines = narrow ? ['Blue Rim', 'Coffee'] : ['Blue Rim Coffee'];
  W = narrow ? 460 : 1000;
  const x = document.createElement('canvas').getContext('2d'); x.font = '100px Sniglet'; if ('wordSpacing' in x) x.wordSpacing = '-20px';
  const size = W * .93 / Math.max(...lines.map(l => x.measureText(l).width)) * 100;
  const ys = lines.map((_, i) => size * (.98 + i * .86)); H = Math.ceil(ys.at(-1) + size * .28); thick = size * .16;
  const img = lettering(1, lines, size, ys).getContext('2d').getImageData(0, 0, W, H).data;
  const inside = new Uint8Array(W * H), h = new Float32Array(W * H);
  for (let i = 0; i < inside.length; i++) inside[i] = img[i * 4] > 110 ? 1 : 0;
  // membrane: laplacian(h) = -1 inside, 0 at the edge (successive over-relaxation)
  for (let k = 0; k < 90; k++) for (let y = 1; y < H - 1; y++) for (let i = y * W + 1, e = i + W - 2; i < e; i++)
    if (inside[i]) h[i] += 1.82 * ((h[i - 1] + h[i + 1] + h[i - W] + h[i + W] + 1) / 4 - h[i]);
  const data = new Float32Array(W * H * 4);
  for (let y = 1; y < H - 1; y++) for (let X = 1; X < W - 1; X++) { const i = y * W + X; data[i * 4] = (h[i + 1] - h[i - 1]) / 2; data[i * 4 + 1] = (h[i + W] - h[i - W]) / 2; data[i * 4 + 2] = h[i]; }
  gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, W, H, 0, gl.RGBA, gl.FLOAT, data);
  gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, lettering(2, lines, size, ys));
  canvas.style.aspectRatio = `${W}/${H}`; button.classList.add('live');
}

const dents = Array.from({ length: 4 }, () => ({ x: 0, y: 0, v: 0, s: 0, to: 0 }));
let held = null, next = 0, air = { v: calm.matches ? 1 : .1, s: 0, to: calm.matches ? 1 : .1 }, color = rgb('#1f45c4'), goal = color, running = false, last = 0, seen = false;
const spring = (o, dt, k, c) => { o.s += ((o.to - o.v) * k - o.s * c) * dt; o.v += o.s * dt; };
function draw() {
  const k = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * k), h = Math.round(canvas.clientHeight * k);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  gl.viewport(0, 0, w, h); gl.uniform2f(U.uRes, w, h); gl.uniform2f(U.uSize, W, H);
  gl.uniform4fv(U.uDent, dents.flatMap(d => [d.x, d.y, d.v, 0]));
  gl.uniform1f(U.uR, thick * 2.6); gl.uniform1f(U.uAir, air.v); gl.uniform1f(U.uThick, thick); gl.uniform3f(U.uColor, ...color);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
function tick(now) {
  const dt = Math.min(.032, (now - last) / 1000 || .016) / 2; last = now;
  for (let i = 0; i < 2; i++) { dents.forEach(d => d.to ? spring(d, dt, 320, 26) : spring(d, dt, 260, 9)); spring(air, dt, 60, 8); }
  color = color.map((v, i) => mix(v, goal[i], 1 - Math.exp(-dt * 10)));
  draw();
  const busy = [...dents, air].some(o => Math.abs(o.to - o.v) > .002 || Math.abs(o.s) > .01) || color.some((v, i) => Math.abs(v - goal[i]) > .004);
  if (busy) requestAnimationFrame(tick); else running = false;
}
const run = () => { if (!seen) return; if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); } };
const spot = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
function press(x, y, depth) { held = dents[next++ % 4]; Object.assign(held, { x, y, v: 0, s: 0, to: depth }); run(); }
const release = () => { if (held) { held.to = 0; held = null; run(); } };
function poke(x, y) { press(x, y, 1); setTimeout(release, 170); }
button.addEventListener('pointerdown', e => { release(); press(...spot(e), 1); });
button.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' && !held) return;
  const [x, y] = spot(e);
  if (held && Math.hypot(x - held.x, y - held.y) < thick * 1.5) { held.x = mix(held.x, x, .35); held.y = mix(held.y, y, .35); run(); }
  else { release(); press(x, y, e.buttons ? 1 : .45); }
});
button.addEventListener('pointerup', e => { if (e.pointerType === 'mouse' && held) { held.to = .45; run(); } else release(); });
for (const ev of ['pointerleave', 'pointercancel']) button.addEventListener(ev, release);
button.addEventListener('click', e => { if (!e.detail) poke(W * (.1 + Math.random() * .8), H * .6); }); // keyboard

onChange(what => { if (what === 'order') { if (shop.last) goal = rgb(getComputedStyle(document.documentElement).getPropertyValue('--' + shop.last).trim()); if (seen) run(); } });

inflate(); draw();
new IntersectionObserver(([e], io) => {
  if (!e.isIntersecting) return;
  io.disconnect(); seen = true; air.to = 1; run();
  if (!calm.matches) setTimeout(() => poke(W * (narrow ? .3 : .42), H * .6), 900);
}, { threshold: .35 }).observe(button);
let width = innerWidth;
addEventListener('resize', () => { if (innerWidth === width) return; width = innerWidth; if ((button.clientWidth < 700) !== narrow) inflate(); draw(); });
})();
