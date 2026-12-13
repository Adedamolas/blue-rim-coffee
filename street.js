// Life on the street. One loop moves everyone, and only while the shop is on screen.
const drawing = $('shop-drawing'), stageAir = document.querySelector('#stage .air'), contactAir = document.querySelector('#contact .air');
// x0 to x1 is what you can see now. e0 to e1 is the widest the street gets at this screen size: everyone comes and goes past there.
const view = { scene: null, x0: -400, x1: 1400, e0: -400, e1: 1400, s: 1, g: 0 };
// the hill under the contact scene is flat by the shop, then falls away. This follows the same curve as the drawing.
function slope(x) {
  if (view.scene !== 'contact') return 0;
  const d = x > 1400 ? x - 1400 : x < -420 ? (-420 - x) * 1.005 : 0; if (!d) return 0;
  let lo = 0, hi = 1; for (let i = 0; i < 14; i++) { const t = (lo + hi) / 2; (3 * (1 - t) ** 2 * t * 600 + 3 * (1 - t) * t * t * 1500 + t ** 3 * 3600) < d ? lo = t : hi = t; }
  return 3 * (1 - lo) ** 2 * lo * 4 + 3 * (1 - lo) * lo * lo * 242 + lo ** 3 * 432;
}
const wet = () => world.weather === 'rain', snowy = () => world.weather === 'snow' || world.season === 'winter';

/* ---------- the barista ---------- */
const bro = new Rig($('in-window')); Object.assign(bro.p, { x: 380, y: 690 }); // the floor behind the counter is a step up
const fitFor = () => wet() ? 'raincoat' : snowy() ? 'coat' : world.season === 'autumn' ? 'jumper' : 'apron';
const dressBro = () => bro.dress({ ...world, outfit: world.outfit === 'auto' ? fitFor() : world.outfit, gloves: snowy() });
const sin = Math.sin;
// Actions are posed like a puppeteer would: each track lists where a joint should be and when.
// 'R' means at rest: on the counter inside, hanging by the side outside. TOP is the counter, measured from the hip.
const TOP = -50, beats = (from, gap, ...pts) => pts.map((p, i) => [from + i * gap, ...p]);
const ACTS = {
  rest:    { len: 3.4, look: [[0, 0], [.4, -.8], [1.5, -.8], [1.9, .7], [3, .7], [3.4, 0]], neck: [[.4, -3], [1.5, -3], [1.9, 4], [3.4, 0]] },
  brew:    { len: 6.6, x: 408, prop: ['mug', .7, 5.9], pour: [2.1, 4.1],
             hR: [[0, 'R'], [.4, 44, -24], [.7, 44, -24], [1.3, 66, -84], [1.9, 102, -66], [4.3, 102, -66], [4.9, 44, -112], [5.4, 42, -110], [5.9, 24, -24], [6.5, 'R']],
             look: [[0, .2], [.4, .2], [1.2, .9], [4.3, .9], [4.8, .2], [6.5, 0]], waist: [[0, 0], [.4, 5], [.8, 0], [1.9, 5], [4.3, 5], [4.9, 0]], neck: [[1.7, 0], [2.1, 8], [4.1, 8], [4.7, 2], [5.4, 4], [6, 0]] },
  wipe:    { len: 4.6, x: 384, prop: ['cloth', .3, 4.3], hR: [[0, 'R'], [.3, 40, -26], [.7, 74, TOP], [1.2, 6, TOP], [1.7, 70, TOP], [2.2, 0, TOP], [2.7, 66, TOP], [3.2, 4, TOP], [3.8, 60, TOP], [4.3, 40, -26], [4.6, 'R']],
             waist: [[0, 0], [.7, 7], [1.2, -2], [1.7, 7], [2.2, -3], [2.7, 6], [3.2, -2], [3.8, 4], [4.6, 0]], neck: [[0, 0], [.6, 7], [3.8, 7], [4.4, 0]], look: [[0, 0], [.7, .7], [1.2, -.1], [1.7, .7], [2.2, -.1], [2.7, .7], [3.2, 0], [4.4, 0]] },
  polish:  { len: 5, prop: ['empty', .4, 4.6, 'cloth'], hR: [[0, 'R'], [.4, 34, -24], [.9, 20, -78], [3.4, 20, -78], [3.9, 46, -132], [4.3, 46, -132], [4.6, 34, -24], [5, 'R']],
             hL: [[0, 'R'], [.9, -10, -84], ...beats(1.1, .2, [2, -96], [10, -88], [0, -78], [-8, -88], [2, -96], [10, -88], [0, -78], [-8, -88], [2, -96], [8, -88], [-8, -82]), [3.6, 'R']], neck: [[.5, 0], [1, 9], [3.4, 9], [3.9, -2]], look: [[.5, 0], [1, .2], [3.4, .2], [3.9, .7], [4.3, .7], [5, 0]] },
  sip:     { len: 4.6, prop: ['mug', .4, 4.3], hR: [[0, 'R'], [.4, 38, -24], [.9, 36, -90], [1.5, 27, -146], [2.5, 27, -149], [3, 38, -92], [3.8, 38, -92], [4.3, 38, -24], [4.6, 'R']], neck: [[1, 2], [1.5, 3], [1.8, -6], [2.4, -6], [3, 0]], look: [[0, 0], [3, 0], [3.4, -.6], [4.4, 0]] },
  wave:    { len: 2.9, hR: [[0, 'R'], [.18, 52, -46], [.55, 92, -176], ...beats(.78, .23, [66, -184], [96, -174], [66, -184], [96, -174], [68, -184], [90, -176]), [2.6, 'R']], fR: [[.3, 0], [.45, 1], [2.1, 1], [2.3, 0]], wR: [[.3, 0], [.6, 12], [2, 12], [2.4, 0]],
             waist: [[0, 0], [.2, 2], [.6, -3], [2, -3], [2.6, 0]], neck: [[0, 0], [.6, -7], [2, -7], [2.6, 0]], open: [[.5, 0], [.6, 1], [1.2, 1], [1.3, 0]], look: [[0, 0], [.4, .3], [2.4, .3]] },
  beckon:  { len: 3.6, hR: [[0, 'R'], [.2, 50, -14], [.6, 98, -118], ...beats(.9, .24, [62, -142], [98, -120], [62, -142], [98, -120], [62, -142]), [2.3, 40, -110], [2.7, 110, -92], [3.2, 110, -92], [3.6, 'R']], fR: [[.2, 0], [.5, 1], [3.2, 1], [3.5, 0]],
             look: [[0, 0], [1.9, -.1], [2.4, .8], [3.2, .8], [3.6, 0]], waist: [[0, 0], [.6, -3], [2, -3], [2.7, 5], [3.2, 5], [3.6, 0]], open: [[.5, 0], [.6, 1], [1, 1], [1.1, 0], [1.3, 0], [1.4, 1], [1.8, 1], [1.9, 0]] },
  warm:    { len: 3.4, hL: [[0, 'R'], [.5, -10, -118], ...beats(.7, .16, [-10, -126], [-10, -112], [-10, -126], [-10, -112], [-10, -126], [-10, -114]), [1.9, -12, -146], [2.7, -12, -146], [3.3, 'R']], hR: [[0, 'R'], [.5, 10, -118], ...beats(.7, .16, [10, -112], [10, -126], [10, -112], [10, -126], [10, -112], [10, -120]), [1.9, 12, -146], [2.7, 12, -146], [3.3, 'R']],
             open: [[1.9, 0], [2, 1], [2.6, 1], [2.7, 0]], neck: [[.4, 0], [.7, 5], [1.7, 5], [2, 9], [2.6, 9], [3.2, 0]], drop: [[.4, 0], [.6, 5], [2.7, 5], [3.2, 0]] },
  stretch: { len: 3.6, hL: [[0, 'R'], [.4, -50, -70], [1.2, -44, -216], [2.2, -52, -214], [3.2, 'R']], hR: [[0, 'R'], [.4, 50, -70], [1.2, 44, -216], [2.2, 52, -214], [3.2, 'R']], fL: [[.8, 0], [1, 1], [2.4, 1], [2.6, 0]], fR: [[.8, 0], [1, 1], [2.4, 1], [2.6, 0]], waist: [[.4, 0], [1.3, -5], [2, 5], [2.8, 0]], open: [[.9, 0], [1.1, 1], [2, 1], [2.2, 0]], neck: [[.4, 4], [1.2, -8], [2.2, 6], [3, 0]] },
  dance:   { len: 4.8, hL: [[0, 'R'], ...beats(.5, .5, [-78, -176], [-60, -96], [-78, -176], [-60, -96], [-78, -176], [-60, -96], [-78, -176]), [4.4, 'R']], hR: [[0, 'R'], ...beats(.5, .5, [60, -96], [78, -176], [60, -96], [78, -176], [60, -96], [78, -176], [60, -96]), [4.4, 'R']],
             waist: [[0, 0], ...beats(.5, .5, [6], [-6], [6], [-6], [6], [-6], [6]), [4.4, 0]], chest: [[0, 0], ...beats(.6, .5, [-7], [7], [-7], [7], [-7], [7], [-7]), [4.4, 0]], head: [[0, 0], ...beats(.7, .5, [8], [-8], [8], [-8], [8], [-8], [8]), [4.6, 0]], drop: [[0, 0], ...beats(.25, .25, [9], [0], [9], [0], [9], [0], [9], [0], [9], [0], [9], [0], [9], [0]), [4.4, 0]], fL: [[.2, 0], [.4, 1], [4, 1], [4.2, 0]], fR: [[.2, 0], [.4, 1], [4, 1], [4.2, 0]] },
};
const POSED = ['waist', 'chest', 'neck', 'head', 'look', 'drop', 'open', 'hL', 'hR', 'wL', 'wR', 'fL', 'fR'];
function poseAt(act, t, inside, flip) {
  const pose = {};
  for (const c of POSED) {
    const hand = c === 'hL' || c === 'hR', tr = act[c] || (hand ? [[0, 'R']] : null); if (!tr) continue;
    const val = k => k[1] === 'R' ? (inside ? [c === 'hL' ? -42 : 42, TOP] : REST[c]) : hand ? [k[1], k[2]] : k[1];
    let i = tr.findIndex(k => k[0] > t), v;
    if (i === 0 || tr.length === 1) v = val(tr[0]); else if (i < 0) v = val(tr.at(-1)); else { const a = val(tr[i - 1]), b = val(tr[i]), u = smooth((t - tr[i - 1][0]) / (tr[i][0] - tr[i - 1][0])); v = hand ? [mix(a[0], b[0], u), mix(a[1], b[1], u)] : mix(a, b, u); }
    pose[c] = v;
  }
  if (!flip) return pose;
  const out = {}, other = { hL: 'hR', hR: 'hL', wL: 'wR', wR: 'wL', fL: 'fR', fR: 'fL' };
  for (const c in pose) out[other[c] || c] = Array.isArray(pose[c]) ? [-pose[c][0], pose[c][1]] : ['open', 'drop', 'fL', 'fR'].includes(c) ? pose[c] : -pose[c];
  return out;
}
// A working day, in order. People outside and the weather interrupt it.
const INSIDE = ['brew', 'rest', 'wipe', 'polish', 'rest', 'brew', 'sip', 'rest', 'stretch', 'wipe'];
const boss = { act: 'rest', t: 0, flip: false, out: false, stay: false, plan: [], rest: 22, i: 0, o: 0 };
const bubble = svg('g', { class: 'bubble' }, null, '<path d="M-72-96h144q16 0 16 16v40q0 16-16 16H18L4 0L-4-24H-72q-16 0-16-16v-40q0-16 16-16z"/><text x="0" y="-50" text-anchor="middle">Come in!</text>');
const door = { open: 0, users: 0 };

function doAct(name, flip = false) { if (!ACTS[name]) return; boss.act = name; boss.t = 0; boss.flip = flip; }
function nextAct() {
  if (boss.out) { const day = snowy() ? ['beckon', 'warm', 'rest', 'wave', 'warm'] : ['beckon', 'rest', 'wave', 'rest', 'beckon', 'stretch']; doAct(day[boss.o++ % day.length]); }
  else doAct(INSIDE[boss.i++ % INSIDE.length]);
}
const walkTo = (x, y, speed = 130) => ({ x, y, speed });
function comeOut(stay) {
  boss.stay = !!stay; if (boss.out || boss.plan.length) return;
  boss.plan = [walkTo(620), () => { door.users++; $('in-door').append(bro.g); bro.p.x = 616; bro.p.y = 760; }, { wait: .35 }, walkTo(735), () => $('front').append(bro.g, bubble), walkTo(728, 768, 60), () => { door.users--; }, walkTo(590, 768), () => { boss.out = true; boss.rest = 15; boss.o = 1; doAct('beckon'); }];
}
function goIn() {
  boss.stay = false; if (!boss.out) return;
  boss.out = false;
  boss.plan = [walkTo(728, 768), () => { door.users++; }, { wait: .35 }, walkTo(735, 760, 60), () => $('in-door').append(bro.g), walkTo(616), () => { door.users--; $('in-window').append(bro.g); bro.p.y = 690; }, walkTo(380), () => doAct('wave')];
}
// Runs one step of a plan for any rig. Returns true while it is still going.
function follow(rig, plan, dt, extra = {}) {
  const s = plan[0]; if (!s) return false;
  if (typeof s === 'function') { plan.shift(); s(); return true; }
  if (s.wait != null) { s.wait -= dt; rig.step(dt, { ...extra }); if (s.wait <= 0) plan.shift(); return true; }
  const y = s.y ?? rig.p.y, dx = (s.exit ? (s.exit > 0 ? view.e1 + 160 : view.e0 - 160) : s.x) - rig.p.x, dy = y - rig.p.y, d = Math.hypot(dx, dy), go = Math.min(d, s.speed * dt);
  if (d < .5) { plan.shift(); return true; }
  rig.p.x += dx / d * go; rig.p.y += dy / d * go; rig.phase += go / rig.p.size * .065;
  rig.step(dt, { walk: 1, look: Math.abs(dx) > 4 ? Math.sign(dx) : 0, ...extra });
  return true;
}
const brolly = { hR: [34, -104] }, farHand = rig => rig.p.walk > .3 && rig.dir < 0 ? 'L' : 'R';
const brollyIn = s => s === 'L' ? { hL: [-30, -104] } : brolly;
function moveBro(dt) {
  const umbrella = wet() && bro.g.parentNode.id === 'front', pour = $('pour');
  bro.p.size = mix(bro.p.size, bro.g.parentNode.id === 'front' ? 1.14 : 1, 1 - Math.exp(-dt * 2.5)); // nearer to you, a little bigger
  if (bro.posed) { pour.style.opacity = 0; bro.step(dt); return; }
  if (boss.plan.length) { pour.style.opacity = 0; const s = farHand(bro); bro.hold(umbrella ? 'umbrella' : null, s); follow(bro, boss.plan, dt, umbrella ? brollyIn(s) : {}); return; }
  const a = ACTS[boss.act]; boss.t += dt;
  const want = boss.out ? 590 : a.x ?? 380, dx = want - bro.p.x, far = Math.abs(dx) > 2, go = clamp(dx, -95 * dt, 95 * dt);
  if (far && !boss.out) boss.t = Math.min(boss.t, .01); // get there first, then start
  bro.p.x += go; bro.phase += Math.abs(go) * .065;
  const pose = poseAt(a, boss.t, !boss.out, boss.flip || umbrella);
  if (far) Object.assign(pose, { walk: 1, look: Math.sign(dx) }), delete pose.hL, delete pose.hR;
  if (umbrella) Object.assign(pose, brolly, { fR: 0, wR: 0 });
  const prop = a.prop && boss.t > a.prop[1] && boss.t < a.prop[2] && !boss.out ? a.prop[0] : null;
  bro.hold(umbrella ? 'umbrella' : prop, 'R', prop && a.prop[3]); bro.step(dt, pose);
  pour.style.opacity = a.pour && !boss.out && boss.t > a.pour[0] && boss.t < a.pour[1] ? 1 : 0;
  if (boss.t > a.len) nextAct();
  if (!boss.stay) { boss.rest -= dt; if (boss.rest < 0 && boss.t > a.len * .95 && !people.some(w => w.rig.g.parentNode.id !== 'front' || Math.abs(w.rig.p.x - 670) < 230)) { boss.rest = 24; boss.out ? goIn() : comeOut(); } }
}

/* ---------- the cat on the bench ---------- */
// A cat's afternoon: sleep, stretch, hop down, look at the plant, look at the board, hop back up.
const cat = new Cat($('front'), 'ginger', { x: 348, y: 664 }); cat.left = 6; cat.i = 0;
const ROUND = [['bow', 1.5], ['stand', .5], ['hop', 452, 774], ['walk', 830], ['sit', 4], ['walk', 560], ['sit', 3], ['walk', 60], ['sit', 4], ['walk', 452], ['stand', .3], ['hop', 348, 664], ['sit', 2.5], ['sleep', 12]];
cat.wake = () => { if (calm.matches) { cat.pose = cat.pose === 'sleep' ? 'sit' : 'sleep'; return; } if (cat.pose === 'sleep' || cat.pose === 'sit') cat.left = 0; };
function moveCat(dt) {
  const [what, a, b] = ROUND[(cat.i + ROUND.length - 1) % ROUND.length]; let walking = false, done = false;
  if (cat.hop) {
    const h = cat.hop; h.t += dt;
    if (h.t < .3) cat.pose = h.y1 < h.y0 ? 'sit' : 'bow'; // gather first, then spring
    else { const u = Math.min(1, (h.t - .3) / .5); cat.pose = u < .8 ? 'leap' : 'stand'; cat.x = mix(h.x0, h.x1, u); cat.y = mix(h.y0, h.y1, u * u) - sin(u * Math.PI) * (h.y1 < h.y0 ? 64 : 22); if (h.y1 < h.y0) cat.y = mix(h.y0, h.y1, u) - sin(u * Math.PI) * 44; if (u === 1) { cat.hop = null; done = true; } }
  } else if (what === 'walk' && cat.i) {
    const goal = clamp(a, view.e0 + 90, view.e1 - 90), dx = goal - cat.x, go = Math.min(Math.abs(dx), 88 * dt);
    if (Math.abs(dx) > 1) { cat.dir = Math.sign(dx); cat.x += cat.dir * go; cat.travel(go); walking = true; } else done = true;
  } else done = (cat.left -= dt) < 0;
  if (done) {
    const [n, x, y] = ROUND[cat.i % ROUND.length]; cat.i++;
    if (n === 'hop') { cat.dir = Math.sign(x - cat.x); cat.hop = { x0: cat.x, y0: cat.y, x1: x, y1: y, t: 0 }; } else if (n === 'walk') cat.pose = 'stand'; else { cat.pose = n; cat.left = x; }
  }
  cat.look = [sin(cat.t * .7) * 6, 0]; cat.step(dt, walking);
}

/* ---------- the cat upstairs: pads along the sill, sits and watches each window in turn ---------- */
const panes = [...document.querySelectorAll('.pane')], at = panes.map(p => +p.dataset.x);
const shadow = new Cat(panes[1], 'soot', { x: at[1], y: -24, size: .74, pose: 'sit' }); Object.assign(shadow, { left: 5, i: 1, way: 1 });
let pointer = null;
addEventListener('pointermove', e => { pointer = [e.clientX, e.clientY]; }, { passive: true });
function moveShadow(dt) {
  const c = shadow, dx = at[c.i] - c.x; let walking = false;
  if (Math.abs(dx) > 1) { const go = Math.min(Math.abs(dx), 62 * dt); c.pose = 'stand'; c.dir = Math.sign(dx); c.x += c.dir * go; c.travel(go); walking = true; }
  else { c.pose = 'sit'; if ((c.left -= dt) < 0) { c.left = 6; if (!at[c.i + c.way]) c.way *= -1; c.i += c.way; } }
  const pane = panes[at.reduce((b, x, i) => Math.abs(x - c.x) < Math.abs(at[b] - c.x) ? i : b, 0)]; if (c.g.parentNode !== pane) pane.append(c.g);
  let to = [sin(c.t * .6) * 6, 1];
  if (pointer && !walking) { const px = pointer[0] - (c.x - view.x0) * view.s, py = pointer[1] - (view.top + (c.y - 80) * view.s), d = Math.hypot(px, py) || 1; to = [px / d * 7, py / d * 5]; }
  const k = 1 - Math.exp(-dt * 8); c.look = c.look.map((v, i) => mix(v, to[i], k)); c.step(dt, walking);
}

/* ---------- passers-by, traffic, birds, clouds ---------- */
const people = [], traffic = [], birds = [];
// The neighbours. The same people pass every day, each with somewhere to be.
const NEIGHBOURS = [
  { visits: true, hair: 'long', skin: '#a86b45', hairColor: '#22201f', glove: '#e0912f', summer: 'dress', autumn: 'coat', top: '#a3173f', coat: '#2f8a68' },
  { hair: 'short', skin: '#d39b72', hairColor: '#4a2a17', glove: '#d8432c', summer: 'tee', autumn: 'jumper', top: '#d8734a', coat: '#3f6fd8' },
  { hair: 'afro', skin: '#7b4a30', hairColor: '#1d1a1c', glove: '#ffcf3f', summer: 'tee', autumn: 'jumper', top: '#ffcf3f', coat: '#8a3f8f', bare: true },
  { visits: true, hair: 'short', skin: '#f1c9a5', hairColor: '#b9b4ae', glove: '#2f8a68', summer: 'jumper', autumn: 'coat', top: '#4b5a7a', coat: '#4b5a7a' },
  { hair: 'bun', skin: '#4b2a1b', hairColor: '#17130f', glove: '#f7b6c8', summer: 'dress', autumn: 'jumper', top: '#2f8a68', coat: '#d8734a', bare: true },
];
let turnOf = 0;
function wear(n) {
  const cold = snowy(), outfit = cold ? 'coat' : wet() ? 'raincoat' : world.season === 'autumn' ? n.autumn : n.summer;
  return { ...n, outfit, hat: n.bare || !cold ? 'none' : 'beanie', gloves: cold, colors: outfit === 'raincoat' ? {} : { top: outfit === 'coat' ? n.coat : n.top } };
}
function sendWalker() {
  if (people.length > 2) return;
  const n = NEIGHBOURS[turnOf % NEIGHBOURS.length], dir = turnOf++ % 2 ? -1 : 1, rig = new Rig($('front'), wear(n)), speed = 118, start = dir > 0 ? view.e0 - 130 : view.e1 + 130;
  Object.assign(rig.p, { x: start, y: dir > 0 ? 788 : 779, size: n.hair === 'afro' ? 1.17 : 1.12, walk: 1 }); rig.dir = dir;
  const w = { rig, plan: [{ exit: dir, speed }] };
  if (n.visits) w.plan = [{ x: 735, speed }, () => { door.users++; }, { wait: .45 }, walkTo(735, 764, 60), () => $('in-door').append(rig.g), walkTo(560, 760, 90), () => { door.users--; if (!boss.out && !boss.plan.length) doAct('brew'); }, { wait: 7 }, () => { w.cup = true; door.users++; }, walkTo(735, 760, 90), () => $('front').append(rig.g), walkTo(735, 784, 60), () => { door.users--; w.hello = false; }, { exit: -dir, speed }];
  w.who = n; people.push(w);
}
function movePeople(dt) {
  for (const w of [...people]) {
    w.rig.lift = w.rig.g.parentNode?.id === 'front' ? slope(w.rig.p.x) : 0;
    const { rig } = w, outside = rig.g.parentNode?.id === 'front', u = wet() && outside, far = farHand(rig), near = far === 'R' ? 'L' : 'R', m = near === 'L' ? -1 : 1;
    rig.hold(u ? 'umbrella' : w.cup ? 'cup' : null, far);
    const gap = bro.p.x - rig.p.x;
    // say hello from a polite distance, before they are in each other's way
    if (outside && !w.hello && Math.abs(gap) < 290 && Math.abs(gap) > 150 && Math.sign(gap) === rig.dir && !boss.plan.length) { w.hello = true; w.wave = 1.7; if (!bro.posed && (boss.out || boss.act === 'rest')) doAct('wave', gap > 0); }
    const extra = u ? brollyIn(far) : w.cup ? { ['h' + far]: [(far === 'R' ? 1 : -1) * 40, -104] } : {};
    if (w.wave > 0) { w.wave -= dt; const t = 1.7 - w.wave, up = smooth(clamp(t / .35)) * smooth(clamp(w.wave / .35)); extra['h' + near] = [m * mix(47, 62 + sin(t * 13) * 15, up), mix(-21, -178, up)]; extra['f' + near] = up; extra.neck = -5 * up; }
    if (!follow(rig, w.plan, dt, extra)) { rig.g.remove(); people.splice(people.indexOf(w), 1); }
  }
}
const wheel = (x, r) => `<path fill="#1a2038" d="M${x - r - 5} ${-r + 2}a${r + 5} ${r + 5} 0 0 1 ${r * 2 + 10} 0z"/><g class="wheel" data-x="${x}" data-r="${r}"><circle class="v-tyre" r="${r}"/><circle class="v-hub" r="${r * .6}"/><circle fill="#9aa6c6" r="${r * .22}"/><g fill="#7d8aad">${[0, 72, 144, 216, 288].map(a => `<circle r="${r * .07}" cx="${(Math.cos(a / DEG) * r * .4).toFixed(1)}" cy="${(Math.sin(a / DEG) * r * .4).toFixed(1)}"/>`).join('')}</g><path fill="none" stroke="#4a5270" stroke-width="1.500" d="M0 ${-r * .82}a${r * .82} ${r * .82} 0 0 1 ${r * .7} ${r * .4}"/></g>`;
const beam = (x, y) => `<path class="v-beam" d="M${x} ${y - 6}l130-16v62z"/><rect fill="#fff3c4" stroke="#22263a" stroke-opacity=".3" x="${x - 9}" y="${y - 9}" width="10" height="18" rx="4"/>`;
const mirror = (x, y) => `<path d="M${x} ${y}h8" stroke="#22263a" stroke-width="3"/><rect fill="#22263a" x="${x + 6}" y="${y - 9}" width="7" height="17" rx="3"/>`;
const rider = (x, y, skin, hair, top) => `<g transform="translate(${x} ${y + 6}) scale(.8)"><path fill="${top}" d="M-20 34Q-20 12 0 12T20 34z"/><path fill="${hair}" d="M-15 2Q-17-18 0-18T15 2z"/><path fill="${skin}" d="M-12-2Q-12-11 0-11T12-2Q12 14 0 14T-12-2z"/></g>`;
const glass = (id, x, y, w, h, inner = '') => `<g><rect class="v-glass" x="${x}" y="${y}" width="${w}" height="${h}" rx="7"/>${inner}<path class="v-shine" d="M${x + w * .55} ${y}h${w * .2}l-${w * .35} ${h}h-${w * .2}z"/></g>`;
const CARS = {
  van: { w: 290, k: 3.4, html: `<path class="s-white" d="M-146-30V-146q0-16 16-16H54q14 0 22 12l36 54l26 12q10 5 10 16v38z"/><path class="s-blue" d="M-146-50H148v20H-146z"/><path class="v-glass" d="M62-146h6q6 0 10 6l26 42H62z"/>${rider(78, -126, '#a86b45', '#22201f', '#d8432c')}<path class="v-line" d="M50-158V-34M112-92V-34M50-34H112M-140-156H48M-124-150V-54"/><path stroke="#22263a" stroke-width="3" stroke-linecap="round" d="M58-84h11M-133-100v12"/>${mirror(104, -104)}<path fill="#22263a" d="M-120-166H30v4H-120z"/><rect fill="#d8432c" x="-148" y="-80" width="6" height="18" rx="2"/><path fill="#22263a" d="M120-30h30v-9h-30z"/><g class="unflip" data-x="-52"><use href="#mini-mug" x="-112" y="-142" width="64" height="52"/><text class="v-name" x="-40" y="-118">Blue</text><text class="v-name" x="-40" y="-92">Rim</text></g>${beam(148, -64)}${wheel(-90, 25)}${wheel(88, 25)}` },
  car: { w: 220, k: 3.1, html: `<path class="v-paint" d="M-108-26V-52q0-14 16-18l30-6l28-32q8-10 22-10h38q14 0 24 10l26 30l30 8q12 4 12 16v28z"/><path class="v-glass" d="M-48-76l20-24q4-5 12-5h8v29zM2-105h24q8 0 14 7l18 22H2z"/><svg x="2" y="-106" width="56" height="30" viewBox="2 -106 56 30">${rider(24, -95, '#7b4a30', '#17130f', '#ffcf3f')}</svg><path class="v-line" d="M-3-104V-34M-54-74Q-50-40-38-34M62-74Q62-44 42-34M-108-50H118"/><path stroke="#22263a" stroke-width="2.500" stroke-linecap="round" d="M6-64h11M-46-64h11"/>${mirror(52, -76)}<rect fill="#d8432c" x="-110" y="-58" width="7" height="14" rx="2"/><path fill="#22263a" d="M-110-30h16v6h-16zM102-30h18v6h-18z"/>${beam(116, -50)}${wheel(-64, 23)}${wheel(66, 23)}` },
  bus: { w: 480, k: 3.4, html: `<path fill="#d8432c" d="M-240-30V-186q0-18 18-18H210q24 0 28 24l8 70v80z"/><path fill="#b23421" d="M-240-52H246v22H-240z"/><path fill="#fff" d="M-222-208H196v8H-222z"/>
    ${glass('a', -224, -186, 62, 58, rider(-193, -162, '#a86b45', '#22201f', '#5a7de0'))}${glass('b', -154, -186, 62, 58)}${glass('c', -84, -186, 62, 58, rider(-53, -162, '#f1c9a5', '#8a4a20', '#2f8a68'))}${glass('d', -14, -186, 62, 58, rider(17, -162, '#4b2a1b', '#17130f', '#ffcf3f'))}${glass('e', 56, -186, 50, 58)}
    <rect class="v-glass" x="118" y="-186" width="26" height="142" rx="5"/><rect class="v-glass" x="148" y="-186" width="26" height="142" rx="5"/><path class="v-glass" d="M186-186h22q10 0 12 10l9 64h-43z"/>${rider(204, -148, '#7b4a30', '#22201f', '#22305e')}
    <rect fill="#fff" x="-216" y="-118" width="318" height="56" rx="8"/><g class="unflip" data-x="-57"><use href="#mini-mug" x="-206" y="-116" width="64" height="52"/><text class="v-name big" x="-134" y="-79">Blue Rim</text></g>
    <path class="v-line" d="M180-196V-34M-240-124H110M-232-40H-186M-114-40H108"/><path stroke="#fff" stroke-width="2.500" stroke-linecap="round" d="M139-110v22M153-110v22"/><path fill="#22263a" d="M-200-212h60v5h-60zM20-212h60v5H20z"/><rect fill="#22263a" x="186" y="-201" width="40" height="13" rx="3"/><path stroke="#ffd67a" stroke-width="4" stroke-linecap="round" d="M193-194.500h26"/>${mirror(240, -126)}<rect fill="#ffcf3f" x="-243" y="-96" width="7" height="20" rx="2"/><path fill="#22263a" d="M214-36h36v10h-36z"/>${beam(246, -60)}${wheel(-150, 27)}${wheel(150, 27)}` },
};
const DRIVES = ['bus', 'car', 'van'], COATS = ['#2f8a68', '#5a7de0', '#e0912f']; let nextCar = 0, heading = 1;
function sendCar(kind = DRIVES[nextCar % 3]) {
  if (view.scene !== 'shop' || traffic.length > 1) return;
  const c = CARS[kind], w = c.w * c.k; if (!traffic.length) heading *= -1; const dir = heading, g = svg('g', { class: 'vehicle' }, $('road'), `<ellipse class="shadow" rx="${c.w / 2}" ry="5"/>` + c.html);
  g.style.setProperty('--paint', COATS[nextCar++ % 3]);
  g.querySelectorAll('.unflip').forEach(e => { if (dir < 0) e.setAttribute('transform', `translate(${2 * e.dataset.x} 0) scale(-1 1)`); });
  traffic.push({ g, dir, k: c.k, x: dir > 0 ? view.e0 - w : view.e1 + w, w, v: kind === 'bus' ? 640 : 700, t: 0, wheels: [...g.querySelectorAll('.wheel')] });
}
function moveTraffic(dt) {
  traffic.forEach((c, i) => {
    const ahead = traffic[i - 1]; let v = c.v; if (ahead && (ahead.x - c.x) * c.dir < (ahead.w + c.w) / 2 + 60 && (ahead.x - c.x) * c.dir > 0) v = ahead.v;
    c.t += dt; c.x += c.dir * v * dt;
    c.g.setAttribute('transform', `translate(${c.x.toFixed(1)} ${(826 + sin(c.t * 13) * .9).toFixed(1)}) scale(${c.dir * c.k} ${c.k})`);
    c.wheels.forEach(w => w.setAttribute('transform', `translate(${w.dataset.x} ${-w.dataset.r}) rotate(${((c.roll = (c.roll || 0) + dt * v / c.k / c.wheels.length) * c.wheels.length / w.dataset.r * DEG % 360).toFixed(0)})`));
  });
  for (const c of [...traffic]) if (c.dir > 0 ? c.x > view.e1 + c.w : c.x < view.e0 - c.w) { c.g.remove(); traffic.splice(traffic.indexOf(c), 1); }
}
let birdWay = -1;
function sendBirds() {
  if (birds.length) return; const dir = (birdWay *= -1), y = rand(-420, -60);
  for (let i = 0; i < 5; i++) birds.push({ g: svg('path', { class: 'bird' }, $('sky-clouds')), dir, x: (dir > 0 ? view.e0 - 60 : view.e1 + 60) - dir * (i ? 46 * Math.ceil(i / 2) : 0), y: y + (i ? (i % 2 ? -1 : 1) * 26 * Math.ceil(i / 2) : 0), t: i * .7 });
}
function moveBirds(dt) {
  for (const b of [...birds]) {
    b.t += dt; b.x += b.dir * 170 * dt; const f = sin(b.t * 9) * 12, y = b.y + sin(b.t * 1.4) * 10;
    b.g.setAttribute('d', `M${(b.x - 17).toFixed(1)} ${(y - f).toFixed(1)}Q${(b.x - 7).toFixed(1)} ${(y - 7).toFixed(1)} ${b.x.toFixed(1)} ${y.toFixed(1)}Q${(b.x + 7).toFixed(1)} ${(y - 7).toFixed(1)} ${(b.x + 17).toFixed(1)} ${(y - f).toFixed(1)}`);
    if (b.dir > 0 ? b.x > view.e1 + 200 : b.x < view.e0 - 200) { b.g.remove(); birds.splice(birds.indexOf(b), 1); }
  }
}
const clouds = [[-300, -430, 1.1, 7], [520, -500, .8, 5], [1250, -380, 1.25, 8], [100, -240, .7, 10], [960, -210, .85, 6], [-760, -300, 1.2, 5], [1750, -470, 1, 7]].map(([x, y, k, v], i) => ({ x, y, k, v, g: svg('g', { class: i % 2 ? 'cloud extra' : 'cloud' }, $('sky-clouds'), '<path d="M-110 30a34 34 0 0 1 6-67a52 52 0 0 1 92-28a44 44 0 0 1 74 22a37 37 0 0 1 48 73z"/><path class="under" d="M-110 30a34 34 0 0 1-32-26q28 14 60 4t70 4t74-6t68-8a37 37 0 0 1-20 32z"/>') }));
function moveClouds(dt) {
  const a = Math.min(view.x0, -700) - 200, b = Math.max(view.x1, 1700) + 200;
  for (const c of clouds) { c.x += c.v * dt; if (c.x > b) c.x = a; c.g.setAttribute('transform', `translate(${c.x.toFixed(1)} ${c.y}) scale(${c.k})`); }
}

/* ---------- rain, snow, leaves, petals ---------- */
let bits = [], air = '';
const LEAF = ['#d8532f', '#e0912f', '#c9a227', '#a9432f'];
function moveAir(dt) {
  const c = view.scene === 'contact' ? contactAir : stageAir, W = c.clientWidth, H = c.clientHeight, x = c.getContext('2d');
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  const kind = wet() ? 'rain' : world.weather === 'snow' ? 'snow' : world.season === 'autumn' ? 'leaf' : world.season === 'spring' ? 'petal' : '', n = { rain: W / 8, snow: W / 9, leaf: 16, petal: 14 }[kind] || 0;
  if (kind !== air) { air = kind; bits = []; }
  while (bits.length < Math.min(n, 190)) bits.push({ x: Math.random() * W, y: Math.random() * H, z: rand(.45, 1), t: rand(0, 9), c: LEAF[bits.length % 4] });
  x.clearRect(0, 0, W, H); if (!kind) return;
  const floor = view.g; x.lineCap = 'round';
  x.strokeStyle = `rgba(${mix(70, 190, shop.night)},${mix(120, 210, shop.night)},${mix(185, 255, shop.night)},.6)`; x.fillStyle = kind === 'petal' ? '#f7b6c8' : '#fff';
  for (const b of bits) {
    b.t += dt;
    if (kind === 'rain') {
      b.y += 980 * b.z * dt; b.x -= 150 * b.z * dt; const end = floor + (b.z - .45) * 40;
      if (b.y > end) { x.lineWidth = 1.5; x.beginPath(); x.ellipse(b.x, end, 7 * b.z, 2.5 * b.z, 0, Math.PI, 0); x.stroke(); b.y = rand(-80, 0); b.x = Math.random() * (W + 160); }
      x.lineWidth = 2.2 * b.z; x.beginPath(); x.moveTo(b.x, b.y); x.lineTo(b.x + 3.5 * b.z, b.y - 24 * b.z); x.stroke();
    } else if (kind === 'snow') {
      b.y += 78 * b.z * dt; b.x += sin(b.t * 1.3) * 22 * dt - 10 * dt;
      x.globalAlpha = .55 + b.z * .45; x.beginPath(); x.arc(b.x, b.y, 4.6 * b.z, 0, 7); x.fill();
    } else {
      b.y += (kind === 'leaf' ? 66 : 48) * b.z * dt; b.x += (sin(b.t * 1.6) * 60 + 22) * dt;
      x.save(); x.translate(b.x, b.y); x.rotate(sin(b.t * 2) * 1.3); x.scale(1, .35 + Math.abs(sin(b.t * 2.6)) * .65); if (kind === 'leaf') x.fillStyle = b.c;
      const q = (kind === 'leaf' ? 10 : 6) * b.z; x.beginPath(); x.moveTo(-q, 0); x.quadraticCurveTo(0, -q, q, 0); x.quadraticCurveTo(0, q, -q, 0); x.fill(); x.restore();
    }
    if (b.y > floor + 14) { b.y = rand(-40, 0); b.x = Math.random() * W; } if (b.x < -20) b.x = W + 10; if (b.x > W + 30) b.x = -10;
  }
  x.globalAlpha = 1;
}

/* ---------- the loop ---------- */
const timers = { walker: 2, car: 5, birds: 8 };
function live(dt) {
  if (!calm.matches) {
    if ((timers.walker -= dt) < 0) { timers.walker = wet() ? 12 : 8; sendWalker(); }
    if (!shop.close && (timers.car -= dt) < 0) { timers.car = 14; sendCar(); } // up close they would hide the window
    if ((timers.birds -= dt) < 0) { timers.birds = 18; if (!wet() && world.weather !== 'snow' && shop.night < .6) sendBirds(); }
  }
  moveBro(dt); moveCat(dt); moveShadow(dt); movePeople(dt); moveTraffic(dt); moveBirds(dt); moveClouds(dt);
  const o = door.users > 0 ? 1 : 0; door.open = mix(door.open, o, 1 - Math.exp(-dt * 8));
  $('leaf').setAttribute('transform', door.open < .004 ? '' : `translate(808 0) skewY(${(-9 * door.open).toFixed(2)}) scale(${(1 - .84 * door.open).toFixed(3)} 1) translate(-808 0)`);
  bubble.setAttribute('transform', `translate(${bro.p.x} ${bro.p.y - 392 * bro.p.size})`);
  bubble.style.opacity = boss.out && boss.act === 'beckon' && !bro.posed && !wet() ? 1 : 0;
  if (typeof showBones === 'function') showBones();
}
let ticking = false, before = 0;
function beat(now) {
  if (!view.scene || calm.matches) { ticking = false; return; }
  const dt = Math.min(.05, (now - before) / 1000); requestAnimationFrame(beat);
  if (slow && now - before < 30) return; // 30 frames a second is plenty on a phone
  before = now; if (view.scene === 'shop') measure(); live(dt); moveAir(dt);
}
const slow = matchMedia('(pointer: coarse)').matches;
// With reduced motion nothing loops: everyone is shown still, and a change is worked out at once.
function settle() {
  if (!calm.matches) return;
  boss.stay = true; cat.left = shadow.left = 1e9;
  for (let i = 0; i < 500 && (i < 30 || boss.plan.length); i++) live(.05);
  if (!bro.posed) { const a = ACTS[boss.act]; boss.t = a.len * .4; bro.step(1, poseAt(a, boss.t, !boss.out)); }
  if (view.scene) moveAir(0);
}
function startStreet() { if (calm.matches) return settle(); if (!ticking && view.scene) { ticking = true; before = performance.now(); requestAnimationFrame(beat); } }

// There is one street. It moves to whichever scene you are looking at.
function enter(scene) {
  if (view.scene === scene) return; view.scene = scene;
  if (!scene) return;
  (scene === 'contact' ? document.querySelector('.far-shop') : drawing).append($('front')); // in front of the grass, or on the pavement
  if (scene === 'contact') { $('far-slot').append(drawing); traffic.splice(0).forEach(c => c.g.remove()); } else art.insertBefore(drawing, $('road'));
  measure(); startStreet();
}
function measure() {
  const W = document.documentElement.clientWidth, was = [view.e0, view.e1];
  if (view.scene === 'contact') {
    const r = document.querySelector('.far-shop').getBoundingClientRect(), s = r.width / 1600, x0 = -300 - r.left / s, x1 = -300 + (W - r.left) / s;
    Object.assign(view, { s, top: r.top + 400 * s, x0, x1, e0: x0, e1: x1, g: r.bottom - contact.getBoundingClientRect().top });
  } else { const { s, x, g, s0 } = shop.view; Object.assign(view, { s, top: shop.view.y, x0: -x / s, x1: (W - x) / s, e0: 500 - W / 2 / s0, e1: 500 + W / 2 / s0, g: g + 10 * s }); }
  // the screen grew: anyone still waiting off the old edge waits off the new one
  if (view.e0 < was[0] || view.e1 > was[1]) for (const o of [...people.map(w => [w.rig.p, 130, 60]), ...traffic.map(c => [c, c.w, c.w / 2])]) {
    const [p, away, half] = o; if (p.x < was[0] - half) p.x = Math.min(p.x, view.e0 - away); else if (p.x > was[1] + half) p.x = Math.max(p.x, view.e1 + away);
  }
}
const seenNow = new Set();
const watch = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? seenNow.add(e.target) : seenNow.delete(e.target)); enter(seenNow.has(contact) ? 'contact' : seenNow.has(arrive) ? 'shop' : null); });
// The panel button steps aside before it can cover the ticket or the footer link.
const showGear = () => $('gear').classList.toggle('on', arrive.dataset.main === 'true' || contact.dataset.main === 'true' && contact.getBoundingClientRect().top > -innerHeight * .3);
addEventListener('scroll', showGear, { passive: true });
const middle = new IntersectionObserver(es => { for (const e of es) { e.target.dataset.main = e.isIntersecting; } showGear(); }, { rootMargin: '-45% 0px -45% 0px' }); middle.observe(arrive); middle.observe(contact);
watch.observe(arrive); watch.observe(contact);
addEventListener('resize', () => requestAnimationFrame(() => { measure(); settle(); }));

// Up close, the people and animals answer a tap.
tap.addEventListener('click', e => {
  if (!shop.close || !e.detail) return;
  const x = (e.clientX - shop.view.x) / shop.view.s, y = (e.clientY - shop.view.y) / shop.view.s;
  if (Math.abs(x - cat.x) < 95 && Math.abs(y - cat.y + 45) < 70) cat.wake();
  else if (x > 655 && x < 815 && y > 250) boss.out ? goIn() : comeOut(true);
  else if (Math.abs(x - bro.p.x) < 70 && y > 340) nextAct();
});
dressBro();
// put everyone in place before the first frame
bro.p.hL = [-42, TOP]; bro.p.hR = [42, TOP]; bro.step(0); cat.step(0); shadow.step(0); moveClouds(0);
