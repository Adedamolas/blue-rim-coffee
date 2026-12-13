// The puppet. Every place a body bends is a joint, and every piece hangs from the joint before it:
// pelvis > waist > chest > neck > head, chest > shoulder > elbow > wrist, pelvis > hip > knee > ankle.
// Turn a joint and everything attached after it follows. Hands and feet are placed, and ik() works out the two joints above them.
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}, parent, html) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (html) e.innerHTML = html; parent?.append(e); return e; };
const DEG = 180 / Math.PI, rand = (a, b) => a + Math.random() * (b - a);
const smooth = t => t * t * (3 - 2 * t), turn = ([x, y], deg) => { const a = deg / DEG, c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };

// name: [parent, x, y] where x, y is the spot on the parent piece it is pinned to
const JOINTS = {
  waist: ['pelvis', 0, -8], chest: ['waist', 0, -50], neck: ['chest', 0, -78], head: ['neck', 0, -14],
  shoulderL: ['chest', -35, -64], elbowL: ['shoulderL', 0, 54], wristL: ['elbowL', 0, 46],
  shoulderR: ['chest', 35, -64], elbowR: ['shoulderR', 0, 54], wristR: ['elbowR', 0, 46],
  hipL: ['pelvis', -17, 0], kneeL: ['hipL', 0, 66], ankleL: ['kneeL', 0, 58],
  hipR: ['pelvis', 17, 0], kneeR: ['hipR', 0, 66], ankleR: ['kneeR', 0, 58],
};
const HIP = 139.6, SOLE = 16;
// Two bones reaching for a point. bend 1 pushes the middle joint left, -1 pushes it right.
function ik(dx, dy, a, b, bend) {
  const d = clamp(Math.hypot(dx, dy), Math.abs(a - b) + 12, a + b - .5), to = Math.atan2(-dx, dy);
  const A = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), B = Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  return [(to + bend * A) * DEG, -bend * (Math.PI - B) * DEG];
}

const OUTFITS = {
  apron:    { top: '#ffffff', legs: '#22305e', shoe: '#8a4a2a', hat: 'none' },
  jumper:   { top: '#e0912f', legs: '#4a3527', shoe: '#d8432c', hat: 'cap' },
  raincoat: { top: '#ffcf3f', legs: '#22305e', shoe: '#d8432c', hat: 'rainhat' },
  coat:     { top: '#c23a2b', legs: '#2c3358', shoe: '#8a5a34', hat: 'beanie' },
  elf:      { top: '#2c8a4f', legs: '#d8432c', shoe: '#2c8a4f', hat: 'elfhat' },
  tee:      { top: '#5a7de0', legs: '#8a6a4a', shoe: '#ffffff', hat: 'none' },
  dress:    { top: '#a3173f', legs: '#22263a', shoe: '#e0912f', hat: 'none' },
};
// Clothes are drawn from the hip joint up, then cut between the piece that bends with each joint.
const from = (y, html) => `<g transform="translate(0 ${y})">${html}</g>`;
const PIECES = {
  seat: '<path class="r-trouser" d="M-31-14H31L33 8Q0 18-33 8z"/>',
  skirt: `<g class="x apron"><path class="s-blue" d="M-36-34H36L41 46Q0 56-41 46z"/><path class="s-deep" d="M-20-16H20V10Q0 16-20 10z"/><path class="r-seam" d="M0-16V12"/></g>
    <g class="x jumper"><path class="r-top" d="M-37-16H37L38 6Q0 14-38 6z"/><path class="r-rib" d="M-38 2Q0 10 38 2"/></g><g class="x tee"><path class="r-top" d="M-37-16H37L38 4Q0 12-38 4z"/></g>
    <g class="x raincoat"><path class="r-top" d="M-37-20L-52 52Q0 64 52 52L37-20z"/><path class="r-seam" d="M0-20V58M-36 2h20v5h-20zM16 2h20v5h-20z"/><circle cx="7" cy="0" r="3.500"/><circle cx="7" cy="30" r="3.500"/></g>
    <g class="x coat"><path class="r-top" d="M-38-20L-46 46Q0 56 46 46L38-20z"/><path class="r-seam" d="M0-20V51M-35 2h20v5h-20zM15 2h20v5h-20z"/><circle cx="9" cy="-4" r="4"/><circle cx="9" cy="24" r="4"/></g>
    <g class="x elf"><path class="r-top" d="M-38-16L-50 26L-34 16L-18 32L0 16L18 32L34 16L50 26L38-16z"/><g fill="#ffd67a"><circle cx="-50" cy="28" r="4"/><circle cx="-18" cy="34" r="4"/><circle cx="18" cy="34" r="4"/><circle cx="50" cy="28" r="4"/></g></g>
    <g class="x dress"><path class="r-top" d="M-36-20L-56 56Q0 68 56 56L36-20z"/><path class="r-seam" d="M-18-10L-26 58M0-12V62M18-10L26 58"/></g>`,
  waist: '<path class="r-top" d="M-37-4Q0 6 37-4L36-70H-36z"/>' + `<g class="x apron">${from(8, '<path class="s-blue" d="M-26-72H26L37-30V-8Q0 0-37-8V-30z"/>')}</g><g class="x jumper">${from(8, '<path class="r-band" d="M-37-50Q0-44 37-50"/>')}</g><g class="x raincoat coat">${from(8, '<path class="r-seam" d="M0-68V-8"/><circle cx="8" cy="-34" r="3.800"/>')}</g><g class="x elf">${from(8, '<path fill="#22263a" d="M-38-32H38V-15Q0-7-38-15z"/><path class="mid" fill="#ffd67a" d="M-12-34H12V-9H-12z"/><path class="mid" fill="#22263a" d="M-6-28H6V-15H-6z"/>')}</g>`,
  chest: from(58, `<path class="r-top" d="M-36-44Q0-36 36-44L39-108Q38-134 12-140H-12Q-38-134-39-108z"/>
    <g class="x apron"><path class="s-blue" d="M-25-98H25L27-46H-27z"/><path class="r-strap" d="M-21-96L-17-138M21-96L17-138"/><path fill="#fff" d="M-13-141L0-124L13-141L19-130L6-116L0-122L-6-116L-19-130z"/><circle class="s-brass" cx="-20" cy="-93" r="3"/><circle class="s-brass" cx="20" cy="-93" r="3"/></g>
    <g class="x jumper"><path class="r-band" d="M-39-88Q0-81 39-88M-39-72Q0-65 39-72"/><path class="r-rib" d="M-14-137Q0-126 14-137"/></g>
    <g class="x tee dress"><path class="r-skin" d="M-13-141Q0-118 13-141z"/></g>
    <g class="x raincoat"><path class="r-seam" d="M0-130V-44M-39-104Q0-92 39-104"/><circle cx="8" cy="-66" r="3.500"/><circle cx="8" cy="-92" r="3.500"/><path class="r-top" d="M-24-136Q0-112 24-136L26-124Q0-104-26-124z"/></g>
    <g class="x coat"><path class="r-seam" d="M0-120V-44"/><circle cx="9" cy="-64" r="4"/><circle cx="9" cy="-92" r="4"/></g>
    <g class="x elf"><path fill="#d8432c" d="M-37-132L-27-108L-14-124L0-102L14-124L27-108L37-132Q0-148-37-132z"/><g fill="#ffd67a"><circle cx="-27" cy="-106" r="4"/><circle cx="0" cy="-100" r="4"/><circle cx="27" cy="-106" r="4"/></g></g>`),
  neck: '<path class="r-skin" d="M-11-18H11V8Q0 16-11 8z"/><path class="r-shade" d="M-11-6Q0 6 11-6V0Q0 10-11 0z"/><g class="x coat"><path class="r-scarf" d="M-27-8Q0 10 27-8L30 8Q0 28-30 8z"/><path class="r-scarf" d="M8 12H27L31 64H11z"/><path class="r-knit" d="M-16 2l-3 9M-5 6l-2 9M6 6l2 9M17 2l3 9M11 34H29M11 46H30M12 64v7M18 64v7M24 64v7M30 64v7"/></g>',
  shoulder: '<path class="r-edge" d="M0 4V54"/><path class="r-fore" d="M0 8V54"/><path class="r-sleeve long" d="M0 2V52"/><path class="r-sleeve short" d="M0 2V18"/>',
  elbow: '<path class="r-edge low" d="M0 0V26"/><path class="r-fore" d="M0 0V44"/><path class="r-sleeve low" d="M0 0V24"/><path class="r-wristline" d="M0 34V44"/><path class="r-cuff" d="M-11 33H11"/>',
  wrist: `<g class="bare"><path class="r-skin" d="M-8-6H8V8H-8z"/><g class="hand-shut"><path class="r-skin" d="M-10 4Q-13 22-6 26Q0 29 6 26Q13 20 10 4z"/><path class="r-finger" d="M9 8Q17 12 13 20"/><path class="r-crease" d="M-4 18v8M2 19v8"/></g>
      <g class="hand-open"><path class="r-skin" d="M-11 2Q-13 16-9 20H9Q13 14 10 2z"/><path class="r-finger" d="M-8 18L-13 31M-2.500 20L-4 36M3.500 20L4 35M8.500 17L12 29M9 7L19 14"/></g></g>
    <g class="glove"><path class="r-glove" d="M-11 4Q-16 30 0 34Q15 31 12 4z"/><path class="r-thumb" d="M10 10Q19 12 18 22"/><path class="r-knit" d="M-7 14l3.500 4l3.500-4l3.500 4l3.500-4M-7 22l3.500 4l3.500-4l3.500 4l3-4"/><path class="r-glove" d="M-13-8H13V6H-13z"/><path class="r-knit" d="M-8-7V5M-3-7V5M3-7V5M8-7V5"/></g>`,
  hip: '<path class="r-trouser" d="M-17 0L-15 66A15 15 0 0 0 15 66L17 0z"/>',
  knee: '<path class="r-trouser" d="M-15 0A15 15 0 0 1 15 0L12.500 48H-12.500z"/><g class="x elf"><path class="r-stripe" d="M-14 8H14M-13 24H13M-12 40H12"/></g><path class="r-hem" d="M-13 46H13"/>',
  ankle: `<path class="r-sock" d="M-8-12H8V4H-8z"/><g class="x raincoat coat"><path class="r-shoe" d="M-13-32H13L12 4H-12z"/><path class="r-hem" d="M-13-27H13"/></g><path class="r-shoe" d="M-12-5Q0-1 11-6Q15 2 25 4Q33 6 33 12H-13Q-15 2-12-5z"/><path class="r-sole" d="M-13 10H33V14Q33 16 30 16H-11Q-13 16-13 14z"/><path class="r-lace" d="M10-3L15-6M14 1L19-2"/><g class="x elf"><path class="r-curl" d="M28 8Q42 4 37-8"/><circle fill="#ffd67a" cx="36" cy="-11" r="5"/></g>`,
};
const HEAD = `<g class="h long"><path class="r-hair" d="M-38-40Q-42 22-30 34H-12V-20H12V34H30Q42 22 38-40z"/></g><g class="h afro"><circle class="r-hair" cx="0" cy="-50" r="50"/></g><g class="h bun"><circle class="r-hair" cx="0" cy="-84" r="17"/></g>
  <g class="x elf"><path class="r-skin" d="M-30-44L-58-58L-34-28zM30-44L58-58L34-28z"/></g><g class="earL"><circle class="r-skin" cx="-34" cy="-36" r="8"/><path class="r-crease" d="M-37-39q4 2 2 7"/></g><g class="earR"><circle class="r-skin" cx="34" cy="-36" r="8"/><path class="r-crease" d="M37-39q-4 2-2 7"/></g>
  <path class="r-skin" d="M-35-44Q-35-76 0-76T35-44Q37-4 0-4T-35-44z"/><path class="r-hair sides" d="M-36-62Q-40-44-33-30L-28-52zM36-62Q40-44 33-30L28-52z"/>
  <path class="r-hair" d="M-36-42C-40-94 40-96 36-44C22-44 6-50-5-60C-11-50-23-42-36-42z"/>
  <g class="face"><ellipse class="r-eye" cx="-12" cy="-38" rx="3.600" ry="4.800"/><ellipse class="r-eye" cx="12" cy="-38" rx="3.600" ry="4.800"/><path class="r-brow" d="M-18-49q6-4 11-1M18-49q-6-4-11-1"/><path class="r-nose" d="M-1-36q6 6 0 8"/><path class="r-cheek ckL" d="M-21-25h.1"/><path class="r-cheek ckR" d="M21-25h.1"/><path class="r-mouth" d="M-9-19q9 8 18 0"/><ellipse class="r-open" cx="0" cy="-16" rx="6" ry="6.500"/></g>
  <g class="hat cap"><path fill="#1f45c4" d="M-38-50Q-38-88 0-88T38-50Q0-62-38-50z"/><path fill="#3f63dd" d="M-3-88Q-12-74-12-59Q0-61 12-59Q12-74 3-88z"/><circle fill="#142f8c" cx="0" cy="-88" r="4"/><path class="brim" fill="#142f8c" d="M-39-52Q0-66 39-52Q50-42 37-42Q0-53-37-42Q-50-42-39-52z"/></g>
  <g class="hat beanie"><path fill="#1f45c4" d="M-39-50Q-41-92 0-92T39-50z"/><path class="r-knit" d="M-24-62v-20M-12-62v-27M0-62v-29M12-62v-27M24-62v-20"/><rect fill="#142f8c" x="-42" y="-62" width="84" height="18" rx="8"/><path class="r-knit" d="M-32-59v12M-22-59v12M-11-59v12M0-59v12M11-59v12M22-59v12M32-59v12"/><circle fill="#fff" cx="0" cy="-96" r="12"/><path stroke="#c9d3ea" stroke-width="2.500" fill="none" d="M-5-99q3 4 1 8M5-101q-2 4 1 8"/></g>
  <g class="hat rainhat"><path fill="#ffcf3f" d="M-36-52Q-34-92 0-92T36-52z"/><path class="r-seam" d="M0-91V-62"/><path fill="#e5ae1d" d="M-36-60Q0-70 36-60Q62-46 54-38Q0-56-54-38Q-62-46-36-60z"/></g>
  <g class="hat elfhat"><path fill="#2c8a4f" d="M-38-50Q-20-96 22-112Q50-118 58-92Q34-92 38-50z"/><path class="r-seam" d="M4-102Q16-92 18-78"/><path fill="#d8432c" d="M-42-61Q0-73 42-61V-45Q0-57-42-45z"/><circle fill="#ffd67a" cx="58" cy="-88" r="8"/></g>`;
const PROPS = `<g class="prop mug"><path d="M12-14c16-4 16 18 0 16" fill="none" stroke="#1f45c4" stroke-width="5"/><path d="M-16-22L-13 10Q0 16 13 10L16-22z" fill="#fff"/><ellipse class="fill" cx="0" cy="-22" rx="16" ry="5" fill="#b87440" stroke="#1f45c4" stroke-width="3.500"/></g>
  <g class="prop cup"><path fill="#fff" d="M-13-24H13L10 14H-10z"/><path fill="#1f45c4" d="M-12-12H12L10.500 4H-10.500z"/><rect fill="#22263a" x="-15" y="-29" width="30" height="7" rx="3"/></g>
  <g class="prop cloth"><path fill="#fff" d="M-22-6Q-6-15 8-7T26-3L22 10Q4 4-8 11T-26 8z"/><path stroke="#d8432c" stroke-width="3" d="M-19 1L22 4" fill="none"/></g>
  <g class="prop umbrella"><path class="r-pole" d="M0 14V-176M0 14q0 12-10 8"/><path fill="#d8432c" d="M-104-128Q-96-196 0-200T104-128Q88-142 69-128Q52-142 35-128Q17-142 0-128Q-17-142-35-128Q-52-142-69-128Q-88-142-104-128z"/><path fill="#fff" d="M-35-128Q-34-180 0-200Q34-180 35-128Q17-142 0-128Q-17-142-35-128z"/><circle fill="#22263a" cx="0" cy="-202" r="4"/></g>`;

const SIDES = ['L', 'R'];
const REST = { waist: 0, chest: 0, neck: 0, head: 0, look: 0, walk: 0, drop: 0, open: 0, breath: 0, hL: [-47, -21], hR: [47, -21], wL: 0, wR: 0, fL: 0, fR: 0 };
class Rig {
  constructor(parent, look = {}) {
    this.g = svg('g', { class: 'rig' }, parent); svg('ellipse', { class: 'shadow', rx: 44, ry: 6 }, this.g);
    const J = this.J = { pelvis: svg('g', {}, this.g) };
    this.legs = svg('g', {}, J.pelvis);
    const piece = (joint, html) => { const e = svg('g', {}, joint, html); (this.flat ||= []).push(e); return e; };
    piece(J.pelvis, PIECES.seat);
    for (const name in JOINTS) {
      const [up] = JOINTS[name], kind = name.replace(/[LR]$/, '');
      if (name === 'hipL') piece(J.pelvis, PIECES.skirt);
      if (kind === 'hip') J[name] = svg('g', {}, this.legs); else J[name] = svg('g', { class: kind === 'wrist' ? 'wrist w' + name.at(-1).toLowerCase() : kind }, J[up]);
      if (kind === 'head') J[name].innerHTML = HEAD;
      else if (kind === 'waist' || kind === 'chest') piece(J[name], PIECES[kind]);
      else if (kind === 'wrist') { const s = name.at(-1); this['grip' + s] = svg('g', {}, J[name], PROPS); svg('g', { class: 'hand', transform: s === 'L' ? '' : 'scale(-1 1)' }, J[name], PIECES.wrist); }
      else if (kind === 'ankle') this['foot' + name.at(-1)] = svg('g', {}, J[name], PIECES.ankle);
      else J[name].innerHTML = PIECES[kind];
    }
    J.pelvis.append(J.waist); // the jacket sits over the top of the legs, the waist over the jacket
    const q = s => J.head.querySelector(s);
    this.face = { g: q('.face'), eyes: [...J.head.querySelectorAll('.r-eye')], mouth: q('.r-mouth'), open: q('.r-open'), earL: q('.earL'), earR: q('.earR'), ckL: q('.ckL'), ckR: q('.ckR') };
    this.p = { ...REST, x: 0, y: 760, size: 1, hL: [...REST.hL], hR: [...REST.hR] };
    this.a = Object.fromEntries(Object.keys(JOINTS).map(k => [k, 0])); this.a.look = 0;
    this.bend = { eL: 1, eR: -1, kL: 1, kR: -1 }; this.foot = { L: -1, R: 1 }; this.lag = { L: 0, R: 0 }; this.was = {}; this.side = 0; this.dir = 1;
    this.phase = 0; this.blink = 2; this.posed = false; this.dress(look);
  }
  dress({ outfit = 'apron', hat = 'auto', hair = 'short', skin = '#7b4a30', hairColor = '#22201f', colors, gloves = false, glove = '#1f45c4' }) {
    const o = { ...OUTFITS[outfit], ...colors }, h = hat === 'auto' ? o.hat : hat;
    this.look = `rig fit-${outfit} hat-${h} ${h === 'none' ? '' : 'hatted'} hair-${hair} ${gloves ? 'gloved' : ''}`; this.cls = null;
    for (const [k, v] of Object.entries({ top: o.top, legs: o.legs, shoe: o.shoe, skin, hair: hairColor, glove })) this.g.style.setProperty('--' + k, v);
  }
  hold(name, side = 'R', other) { const v = name ? `has-${name}` : ''; if (other) { this.held = ''; this.gripL.setAttribute('class', 'has-' + other); this.gripR.setAttribute('class', v); this.heldSide = side; return; } if (this.held !== v + side) { this.held = v + side; this.gripL.setAttribute('class', side === 'L' ? v : ''); this.gripR.setAttribute('class', side === 'R' ? v : ''); this.heldSide = v ? side : ''; } }
  // where a point on a joint's piece is, measured from the pelvis, and the way back
  spot(joint, v = [0, 0]) { for (let j = joint; j !== 'pelvis'; j = JOINTS[j][0]) { const r = turn(v, this.a[j]), o = this.pin(j); v = [r[0] + o[0], r[1] + o[1]]; } return v; }
  into(joint, v) { if (joint === 'pelvis') return v; const u = this.into(JOINTS[joint][0], v), o = this.pin(joint); return turn([u[0] - o[0], u[1] - o[1]], -this.a[joint]); }
  pin(j) { const [, x, y] = JOINTS[j], w = this.p.walk; return [x * (j.startsWith('shoulder') ? 1 - .86 * w : j.startsWith('hip') ? 1 - .8 * w : 1), y]; }
  // which way the elbow points: out when the arm hangs, down when the hand is lifted to the side or overhead
  elbow(s, to, rest) { const m = s === 'L' ? 1 : -1, v = this.into('chest', to), o = this.pin('shoulder' + s), up = Math.atan2(-m * (v[0] - o[0]), v[1] - o[1]) * DEG; return up > 46 || up < -100 ? -m : rest; }
  reach(s, to) { // hand on a point: shoulder and elbow follow
    const v = this.into('chest', to), o = this.pin('shoulder' + s); [this.a['shoulder' + s], this.a['elbow' + s]] = ik(v[0] - o[0], v[1] - o[1], 54, 46, this.bend['e' + s]);
  }
  step(dt, target = {}, speed = 15) {
    const k = 1 - Math.exp(-dt * speed), slow = 1 - Math.exp(-dt * 8), p = this.p, t = { ...REST, ...target }, a = this.a;
    for (const n in REST) { const q = n === 'walk' ? slow : k; if (Array.isArray(REST[n])) for (const i of [0, 1]) p[n][i] = mix(p[n][i], t[n][i], q); else p[n] = mix(p[n], t[n], q); }
    if (t.walk > .5 && Math.abs(t.look) > .1) this.dir = Math.sign(t.look);
    this.blink -= dt; if (this.blink < -.13) this.blink = 2.2 + (this.phase * 7 + p.x) % 2.4;
    const w = p.walk, f = this.phase / 6.2832, going = t.walk > .5;
    if (!this.posed) {
      for (const j of ['waist', 'chest', 'neck', 'head']) a[j] = p[j]; a.look = p.look;
      const swing = Math.sin(this.phase); a.chest += swing * 2.5 * w; a.waist += this.dir * 3 * w;
      for (const s of SIDES) {
        const m = s === 'L' ? 1 : -1; this.bend['e' + s] = mix(this.bend['e' + s], this.elbow(s, p['h' + s], going ? this.dir : m), k); this.bend['k' + s] = mix(this.bend['k' + s], going ? -this.dir : m, slow);
        this.foot[s] = mix(this.foot[s], going ? this.dir : -m, slow);
        // arms swing against the legs
        const free = this.heldSide !== s && !target['h' + s], h = p['h' + s];
        this.reach(s, [h[0] * (free ? 1 - .86 * w : 1) + (free ? -m * this.dir * swing * 34 * w : 0), h[1] + (free ? -Math.abs(swing) * 7 * w : 0)]);
        // a planted foot stays on its spot while the body passes over it, then swings through
        const c = (f + (s === 'L' ? 0 : .5)) % 1, lifting = c >= .6, u = lifting ? smooth((c - .6) / .4) : 0, fx = this.dir * (lifting ? mix(-29, 29, u) : mix(29, -29, c / .6)), up = lifting ? Math.sin(Math.PI * (c - .6) / .4) * 15 : 0;
        const o = this.pin('hip' + s), tip = this.dir * (lifting ? mix(24, -14, u) : c < .08 ? -14 * (1 - c / .08) : c > .5 ? (c - .5) * 240 : 0) * w, lift = up + Math.max(0, tip * this.dir) * .28;
        const drop = p.drop + 5 * w;
        [a['hip' + s], a['knee' + s]] = ik(fx * w + (o[0] + (s === 'L' ? -2 : 2)) * 1 - o[0], HIP - SOLE - drop - lift * w, 66, 58, this.bend['k' + s]);
        a['ankle' + s] = tip - a['hip' + s] - a['knee' + s];
        // the hand trails behind the forearm, then catches up
        const arm = a['shoulder' + s] + a['elbow' + s] + a.waist + a.chest, vel = dt ? clamp((arm - (this.was[s] ?? arm)) / dt, -260, 260) : 0; this.was[s] = arm;
        this.lag[s] = mix(this.lag[s], -vel * .075, 1 - Math.exp(-dt * 14)); a['wrist' + s] = p['w' + s] + this.lag[s];
      }
    }
    this.draw();
  }
  draw() {
    const p = this.p, a = this.a, J = this.J, w = p.walk, n = v => v.toFixed(1), set = (e, v) => e.setAttribute('transform', v);
    const near = w > .5 ? (this.dir > 0 ? 'L' : 'R') : '';
    if (near !== this.side) { // side on, one arm and one leg go behind the body
      this.side = near; const far = near === 'L' ? 'R' : 'L';
      J.chest.append(J.neck, J.shoulderL, J.shoulderR);
      if (near) { J.chest.prepend(J['shoulder' + far]); this.legs.append(J['hip' + near]); }
    }
    const cls = `${this.look} ${near ? 'far-' + (near === 'L' ? 'R' : 'L') : ''} ${SIDES.filter(s => p['f' + s] > .5).map(s => 'open-' + s).join(' ')}`; if (cls !== this.cls) this.g.setAttribute('class', this.cls = cls);
    set(this.g, `translate(${n(p.x)} ${n(p.y + (this.lift || 0))}) scale(${p.size})`);
    set(J.pelvis, `translate(0 ${n(-HIP + (p.drop + 5 * w) * (this.posed ? 0 : 1) - Math.abs(Math.cos(this.phase)) * 2 * w)})`);
    for (const j in JOINTS) { const o = this.pin(j); set(J[j], `translate(${n(o[0])} ${n(o[1])}) rotate(${n(a[j])})`); }
    const thin = (1 - .27 * w).toFixed(3), mid = `${Math.round(this.dir * 15 * w)}px`; if (mid !== this.mid) this.g.style.setProperty('--mid', this.mid = mid); this.flat.forEach(e => set(e, `scale(${thin} 1)`));
    for (const s of SIDES) {
      const v = this.foot[s]; set(this['foot' + s], `scale(${((v < 0 ? -1 : 1) * Math.max(.66, Math.abs(v))).toFixed(2)} 1)`);
      set(this['grip' + s], `translate(0 15) rotate(${n(-(a['shoulder' + s] + a['elbow' + s] + a['wrist' + s] + a.waist + a.chest))})`);
    }
    const F = this.face, look = clamp(a.look, -1, 1); set(F.g, `translate(${n(look * 14)} 0) scale(${(1 - Math.abs(look) * .1).toFixed(2)} 1)`);
    set(F.earL, `translate(${n(Math.max(0, -look) * 12)} 0)`); set(F.earR, `translate(${n(-Math.max(0, look) * 12)} 0)`);
    F.ckL.style.opacity = clamp(1 + look * 2.2); F.ckR.style.opacity = clamp(1 - look * 2.2);
    F.eyes.forEach(e => e.setAttribute('ry', this.blink < 0 ? .9 : 4.8)); F.open.style.opacity = p.open > .4 ? 1 : 0; F.mouth.style.opacity = p.open > .4 ? 0 : 1;
  }
}

/* ---------- the cat: the same idea on four legs ---------- */
// Each pose names where the joints are. The body, legs, neck and tail are all drawn between those joints, so moving one carries the rest.
const CAT = {
  stand: { back: [-56, -70, -36, -73, 2, -68, 36, -72, 54, -56, 34, -40, -4, -35, -36, -34, -58, -50], head: [-78, -84], neck: [-48, -60], shoulder: [-40, -52], paw: [-42, 0], hip: [37, -54], foot: [42, 0], hock: [9, -19], tail: [50, -64], mid: [88, -62], tip: [80, -108], leg: [1], tilt: [0] },
  sit:   { back: [-24, -88, -4, -84, 20, -56, 36, -30, 38, -8, 18, -1, -4, -12, -22, -36, -34, -62], head: [-28, -108], neck: [-16, -78], shoulder: [-16, -54], paw: [-24, 0], hip: [20, -24], foot: [-2, 0], hock: [24, -5], tail: [34, -8], mid: [66, 2], tip: [78, -18], leg: [1], tilt: [0] },
  sleep: { back: [-46, -30, -28, -39, 6, -43, 40, -34, 54, -12, 36, 0, 0, 0, -34, 0, -52, -8], head: [-58, -17], neck: [-42, -18], shoulder: [-34, -16], paw: [-62, -1], hip: [32, -18], foot: [6, -1], hock: [20, -4], tail: [50, -10], mid: [76, 4], tip: [40, -4], leg: [0], tilt: [4] },
  bow:   { back: [-58, -34, -38, -42, 0, -58, 36, -75, 54, -60, 34, -40, 0, -30, -34, -18, -60, -20], head: [-82, -34], neck: [-50, -28], shoulder: [-42, -30], paw: [-86, 0], hip: [38, -56], foot: [42, 0], hock: [9, -19], tail: [50, -66], mid: [82, -80], tip: [64, -118], leg: [1], tilt: [-6] },
  leap:  { back: [-60, -70, -38, -72, 2, -66, 40, -66, 58, -52, 36, -36, -4, -34, -38, -34, -60, -50], head: [-84, -80], neck: [-52, -60], shoulder: [-44, -52], paw: [-78, -22], hip: [40, -50], foot: [76, -14], hock: [2, -18], tail: [54, -60], mid: [92, -58], tip: [112, -84], leg: [1], tilt: [0] },
};
class Cat {
  constructor(parent, cls, o = {}) {
    Object.assign(this, { x: 0, y: 0, dir: -1, size: 1, pose: 'sleep', t: 0, phase: 0, walk: 0, blink: 3, look: [0, 0], ...o });
    const g = this.g = svg('g', { class: 'kit ' + cls }, parent), path = c => svg('path', { class: c }, g);
    this.shadow = svg('ellipse', { class: 'shadow', rx: 60, ry: 6 }, g);
    this.tail = path('k-line k-tail'); this.tipE = path('k-line k-tail k-light');
    this.farF = path('k-line k-far'); this.farB = path('k-line k-far'); this.farH = path('k-line k-far k-thigh');
    this.body = path('k-fur'); this.bib = path('k-bib'); this.marks = path('k-mark');
    this.thigh = path('k-line k-thigh'); this.nearB = path('k-line'); this.arm = path('k-line k-arm'); this.nearF = path('k-line'); this.socks = path('k-line k-light k-sock'); this.neckE = path('k-line k-neck');
    this.profile = svg('g', {}, g, `<path class="k-dark" d="M-12-15L-6-36L7-18z"/><path class="k-fur" d="M-20 2Q-30 2-30 9Q-29 16-16 17Q2 22 14 14Q24 4 20-9Q14-23-2-23Q-14-22-18-9z"/><path class="k-fur" d="M-2-19L9-39L20-10z"/><path class="k-ear" d="M4-20L10-31L15-13z"/><path class="k-muzzle" d="M-19 3Q-30 2-30 9Q-29 16-16 17Q-6 16-9 8Q-12 2-19 3z"/><path class="k-nose" d="M-31 4h7l-4 5z"/><path class="k-face" d="M-27 9q2 5 9 4M-14 8l22-3M-14 11l21 4"/><path class="k-mark" d="M-5-22q-1 5-5 8M14-1q-5 1-8 0M14 5q-5 2-8 1"/><g class="awake"><ellipse class="k-eye" cx="-11" cy="-5" rx="4.200" ry="5.400"/><ellipse class="k-pupil" cx="-12" cy="-5" rx="2" ry="4.400"/></g><path class="k-face shut" d="M-16-4q4 4 9 1"/>`);
    this.front = svg('g', {}, g, `<path class="k-fur" d="M-23-6L-22-34L-7-22H7L22-34L23-6Q24 17 0 18T-23-6z"/><path class="k-ear" d="M-18-26l1 11l8-6zM18-26l-1 11l-8-6z"/><path class="k-mark" d="M-6-21v7M0-22v9M6-21v7M-21 2l7 1M21 2l-7 1"/><path class="k-muzzle" d="M-12 9Q-9 2 0 4Q9 2 12 9Q9 18 0 17T-12 9z"/><path class="k-nose" d="M-3.500 4h7l-3.500 4z"/><path class="k-face" d="M0 8q-4 5-8 2M0 8q4 5 8 2M-13 7l-17-3M-13 11l-16 3M13 7l17-3M13 11l16 3"/><g class="awake"><ellipse class="k-eye" cx="-10" cy="-4" rx="5" ry="5.800"/><ellipse class="k-eye" cx="10" cy="-4" rx="5" ry="5.800"/><g class="pupils"><ellipse class="k-pupil" cx="-10" cy="-4" rx="2.300" ry="4.600"/><ellipse class="k-pupil" cx="10" cy="-4" rx="2.300" ry="4.600"/></g></g><path class="k-face shut" d="M-14-3q4 4 8 0M6-3q4 4 8 0"/>`);
    this.pupils = this.front.querySelector('.pupils');
    this.c = JSON.parse(JSON.stringify(CAT[this.pose]));
  }
  // walk moves the paws by exactly the ground covered, so they never skate
  travel(d) { this.phase += Math.abs(d) / this.size / 80; }
  step(dt, walking) {
    this.t += dt; this.blink -= dt; if (this.blink < -.15) this.blink = 1.6 + (this.t * 3) % 2.6;
    const k = 1 - Math.exp(-dt * (this.pose === 'leap' ? 14 : 7)), to = CAT[this.pose], c = this.c;
    for (const j in to) to[j].forEach((v, i) => { c[j][i] = mix(c[j][i], v, k); });
    this.walk = mix(this.walk, walking ? 1 : 0, k); this.draw();
  }
  draw() {
    const { c, walk: w, t } = this, n = v => v.toFixed(1), asleep = this.pose === 'sleep', P = v => v.map(n).join(' ');
    const roll = Math.sin(this.phase * 12.566) * 1.6 * w, breathe = asleep ? Math.sin(t * 1.9) * 1.1 : 0, by = v => [v[0], v[1] + roll];
    this.g.setAttribute('transform', `translate(${n(this.x)} ${n(this.y)}) scale(${this.dir < 0 ? this.size : -this.size} ${this.size})`);
    this.shadow.style.opacity = this.pose === 'leap' ? 0 : ''; 
    const b = []; for (let i = 0; i < 18; i += 2) b.push([c.back[i], c.back[i + 1] + (c.back[i + 1] < -20 ? roll - breathe : 0)]);
    let d = `M${P(b[0])}`; for (let i = 0; i < 9; i++) { const p0 = b[(i + 8) % 9], p1 = b[i], p2 = b[(i + 1) % 9], p3 = b[(i + 2) % 9]; d += `C${P([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${P([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${P(p2)}`; }
    this.body.setAttribute('d', d + 'z');
    const on = (i, u) => [mix(b[i][0], b[i + 1][0], u), mix(b[i][1], b[i + 1][1], u)], inn = (b[5][1] + b[6][1]) / 2, cx = (b[2][0] + b[6][0]) / 2;
    this.marks.setAttribute('d', [[1, .2], [1, .6], [2, .05], [2, .5], [2, .95]].map(([i, u]) => { const p = on(i, u), q = [mix(p[0], cx, .1), mix(p[1], inn, .46)]; return `M${P([p[0], p[1] + 2])}Q${P([p[0] + 4, (p[1] + q[1]) / 2])} ${P(q)}`; }).join(''));
    this.bib.setAttribute('d', `M${P([b[8][0] + 2, b[8][1] - 8])}Q${P([b[8][0] - 1, b[8][1] + 6])} ${P([b[7][0] + 2, b[7][1] - 2])}Q${P([b[7][0] + 8, b[8][1]])} ${P([b[8][0] + 12, b[8][1] - 8])}z`);
    // paws: four beats, back left, front left, back right, front right
    const paw = (o) => { const u = (this.phase + o) % 1; return u < .62 ? [mix(-25, 25, u / .62), 0] : [mix(25, -25, smooth((u - .62) / .38)), -Math.sin(Math.PI * (u - .62) / .38) * 12]; };
    const socks = [], bent = (h, f, A, B, bend) => { const [a1] = ik(f[0] - h[0], f[1] - h[1], A, B, bend); return [h[0] - Math.sin(a1 / DEG) * A, h[1] + Math.cos(a1 / DEG) * A]; };
    const fore = (line, arm, o, dx) => { const s = by([c.shoulder[0] + dx, c.shoulder[1]]), q = paw(o), f = [c.paw[0] + dx + q[0] * w, c.paw[1] - 4 + q[1] * w], e = bent(s, [f[0] + 3, f[1] - 7], 24, 23, -1), wrist = [f[0] + 3, f[1] - 7]; line.setAttribute('d', `M${P(s)}L${P(e)}L${P(wrist)}L${P([f[0] - 4, f[1]])}`); if (arm) { arm.setAttribute('d', `M${P(s)}L${P(e)}`); socks.push(`M${P(wrist)}L${P([f[0] - 4, f[1]])}`); } };
    const hind = (line, thigh, o, dx, sock) => { const h = by([c.hip[0] + dx, c.hip[1]]), q = paw(o), lift = -q[1] * w, f = [c.foot[0] + dx + q[0] * w, c.foot[1] - 4 + q[1] * w], hock = [f[0] + c.hock[0] + lift * .5, f[1] + c.hock[1] + 3], kn = bent(h, hock, 25, 23, 1); thigh.setAttribute('d', `M${P(h)}L${P(kn)}`); line.setAttribute('d', `M${P(kn)}L${P(hock)}L${P(f)}L${P([f[0] - 6, f[1]])}`); if (sock) socks.push(`M${P([mix(hock[0], f[0], .5), mix(hock[1], f[1], .5)])}L${P(f)}L${P([f[0] - 6, f[1]])}`); };
    hind(this.nearB, this.thigh, 0, 0, true); fore(this.nearF, this.arm, .25, 0); hind(this.farB, this.farH, .5, -9); fore(this.farF, null, .75, 9);
    this.socks.setAttribute('d', socks.join(''));
    // the tail: base is pinned, the middle follows, the tip follows the middle
    const sp = asleep ? 1.3 : w > .4 ? 3.2 : 2.3, amp = asleep ? .25 : 1, s1 = Math.sin(t * sp) * amp, s2 = Math.sin(t * sp - .9) * amp, s3 = Math.sin(t * sp - 1.9) * amp, T = by(c.tail), M = [c.mid[0] + s1 * 7, c.mid[1] + s2 * 4], E = [c.tip[0] + s2 * 15, c.tip[1] + s3 * 7], m = (u) => [0, 1].map(i => (1 - u) ** 2 * T[i] + 2 * u * (1 - u) * M[i] + u * u * E[i]);
    this.tail.setAttribute('d', `M${P(T)}Q${P(M)} ${P(E)}`); this.tipE.setAttribute('d', `M${P(m(.84))}L${P(E)}`);
    const H = [c.head[0], c.head[1] + roll * .5], facing = this.pose === 'sit'; this.neckE.setAttribute('d', `M${P(by(c.neck))}L${P([H[0] + 5, H[1] + 5])}`);
    this.profile.setAttribute('transform', `translate(${P(H)}) rotate(${n(c.tilt[0] + (asleep ? 0 : Math.sin(t * 1.3) * 3))})`); this.front.setAttribute('transform', `translate(${P([H[0] + (this.dir < 0 ? 1 : -1) * this.look[0] * .6, H[1]])}) rotate(${n(Math.sin(t * .9) * 4)})`);
    this.pupils.setAttribute('transform', `translate(${n((this.dir < 0 ? 1 : -1) * this.look[0] * .5)} ${n(this.look[1] * .5)})`);
    this.profile.style.display = facing ? 'none' : ''; this.front.style.display = facing ? '' : 'none';
    this.g.classList.toggle('dozing', asleep || this.blink < 0); this.g.classList.toggle('curled', c.leg[0] < .35);
  }
}
