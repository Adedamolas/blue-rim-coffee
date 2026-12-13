// The panel: change the world, dress the barista, or take hold of the rig.
(() => {
const gear = $('gear'), panel = $('panel'), tabs = ['t1', 't2', 't3'].map($);
const show = open => { panel.hidden = !open; gear.setAttribute('aria-expanded', open); document.body.classList.toggle('panel-open', open); };
// on a phone the panel takes the lower half, so bring the shop up into the half you can still see
const lift = () => { if (innerWidth < 600) scrollTo({ top: view.scene === 'contact' ? contact.offsetTop + innerHeight * .24 : travel() + 2, behavior: calm.matches ? 'auto' : 'smooth' }); };
gear.addEventListener('click', () => { show(panel.hidden); lift(); if (!panel.hidden) tabs.find(t => t.getAttribute('aria-selected') === 'true').focus({ preventScroll: true }); });
$('shut').addEventListener('click', () => { show(false); gear.focus(); });
panel.addEventListener('keydown', e => {
  if (e.key === 'Escape') { show(false); gear.focus(); }
  const i = tabs.indexOf(e.target); if (i < 0 || !/Arrow(Left|Right)/.test(e.key)) return;
  const t = tabs[(i + (e.key === 'ArrowRight' ? 1 : 2)) % 3]; t.focus(); t.click();
});
tabs.forEach(t => t.addEventListener('click', () => tabs.forEach(o => { const on = o === t; o.setAttribute('aria-selected', on); o.tabIndex = on ? 0 : -1; $(o.getAttribute('aria-controls')).hidden = !on; })));

const LOOKS = { summer: { hour: 13, season: 'summer', weather: 'clear' }, autumn: { hour: 17.5, season: 'autumn', weather: 'clear' }, rain: { hour: 9, season: 'spring', weather: 'rain' }, snow: { hour: 21, season: 'winter', weather: 'snow' } };
function sync() {
  panel.querySelectorAll('[data-set]').forEach(b => b.setAttribute('aria-pressed', world[b.dataset.set] === b.dataset.v));
  $('w-time').value = shop.now; $('w-hour').textContent = clock(shop.now);
  panel.querySelectorAll('[data-look]').forEach(b => { const l = LOOKS[b.dataset.look]; b.setAttribute('aria-pressed', Object.keys(l).every(k => world[k] === l[k])); });
}
// coffee jobs happen behind the counter, so walk back in first. Anything asked for mid-walk waits its turn.
function ask(act) {
  if (boss.plan.length) boss.plan.push(() => ask(act));
  else if (boss.out && ['brew', 'wipe', 'polish', 'sip'].includes(act)) { goIn(); boss.plan.push(() => doAct(act)); }
  else doAct(act);
}
function change(o) { setWorld(o); dressBro(); people.forEach(w => w.rig.dress(wear(w.who))); settle(); }
onChange(what => { if (what === 'world') sync(); });
$('w-time').addEventListener('input', e => change({ hour: +e.target.value }));
panel.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.set) change({ [d.set]: d.v });
  if (d.look) change(LOOKS[d.look]);
  if (d.do) { freePose(); d.do === 'out' ? comeOut(true) : d.do === 'in' ? goIn() : ask(d.do); settle(); }
  if (d.send === 'walker') sendWalker(); else if (d.send === 'cat') (cat.wake(), settle()); else if (d.send === 'birds') sendBirds(); else if (d.send) sendCar(d.send);
});

/* rig: every joint you can see, hands you can drag */
const joints = [...panel.querySelectorAll('[data-joint]')], bones = $('bones');
const over = svg('g', { class: 'bones' }), line = svg('path', {}, over), dots = svg('g', {}, over);
const grab = { L: svg('circle', { r: 17, class: 'grab', 'data-side': 'L' }, over), R: svg('circle', { r: 17, class: 'grab', 'data-side': 'R' }, over) };
const readJoints = () => joints.forEach(i => { i.value = bro.a[i.dataset.joint]; });
function freePose() { bro.posed = false; bones.checked = false; over.remove(); document.body.classList.remove('posing'); }
bones.addEventListener('change', () => {
  if (!bones.checked) return freePose();
  bro.p.walk = 0; bro.posed = true; bro.J.pelvis.append(over); document.body.classList.add('posing'); readJoints(); settle();
});
joints.forEach(i => i.addEventListener('input', () => { if (!bones.checked) { bones.checked = true; bones.dispatchEvent(new Event('change')); } bro.a[i.dataset.joint] = +i.value; settle(); }));
const CHAINS = [['waist', 'chest', 'neck', 'head'], ['chest', 'shoulderL', 'elbowL', 'wristL'], ['chest', 'shoulderR', 'elbowR', 'wristR'], ['waist', 'hipL', 'kneeL', 'ankleL'], ['waist', 'hipR', 'kneeR', 'ankleR']];
window.showBones = () => {
  if (!bro.posed) return;
  const f = v => v.map(n => n.toFixed(1)), pts = CHAINS.map(c => c.map(j => f(bro.spot(j))));
  line.setAttribute('d', pts.map(c => 'M' + c.join('L')).join(''));
  dots.innerHTML = pts.flat().map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="6"/>`).join('');
  for (const s of SIDES) { const h = bro.spot('wrist' + s, [0, 15]); grab[s].setAttribute('cx', h[0]); grab[s].setAttribute('cy', h[1]); }
};
let side = null;
over.addEventListener('pointerdown', e => { side = e.target.dataset.side; if (side) { over.setPointerCapture(e.pointerId); e.preventDefault(); } });
over.addEventListener('pointermove', e => {
  if (!side) return;
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(bro.J.pelvis.getScreenCTM().inverse());
  bro.bend['e' + side] = side === 'L' ? 1 : -1; bro.reach(side, [p.x, p.y]); readJoints(); settle();
});
for (const ev of ['pointerup', 'pointercancel']) over.addEventListener(ev, () => { side = null; });

$('copy').addEventListener('click', () => {
  const out = { world, ...(bro.posed ? { pose: Object.fromEntries(Object.entries(bro.a).map(([k, v]) => [k, Math.round(v * 100) / 100])) } : {}) }, box = $('json');
  box.hidden = false; box.value = JSON.stringify(out, null, 2); box.select();
  const done = () => { $('copy').textContent = 'Copied'; setTimeout(() => { $('copy').textContent = 'Copy settings'; }, 1500); };
  navigator.clipboard ? navigator.clipboard.writeText(box.value).then(done, () => {}) : document.execCommand('copy') && done();
});
$('reset').addEventListener('click', () => { freePose(); goIn(); $('json').hidden = true; change({ ...WORLD }); });
sync();
})();
