// Shared state: one order, one hour. Every section reads from here and tells the others.
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const dark = matchMedia('(prefers-color-scheme: dark)');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);

const DRINKS = {
  tin:      { name: 'Tin milk coffee', price: 2.8, line: 'Strong filter coffee and evaporated milk.', base: '#3a1c10', body: '#b87440', level: .95, milk: .8 },
  black:    { name: 'Black coffee', price: 2, line: 'Filter, brewed by the pot all day.', base: '#2a1610', body: '#2a1610', level: .95 },
  espresso: { name: 'Espresso', price: 1.8, line: 'A double. It barely covers the bottom.', base: '#5a2c12', body: '#8a4d1f', level: .42 },
  flat:     { name: 'Flat white', price: 3.2, line: 'A double with a little steamed milk.', base: '#5a2c12', body: '#a9683a', level: .95, milk: .7, art: .62 },
  latte:    { name: 'Latte', price: 3.5, line: 'The same double, a lot more milk.', base: '#6a3819', body: '#cf9d6e', level: 1, milk: 1, art: .95 },
  hibiscus: { name: 'Iced hibiscus', price: 3.4, line: 'Cold hibiscus, ginger and one shot over ice.', base: '#7d1230', body: '#7d1230', level: .95, ice: true },
};
const shop = { drink: 'tin', sugar: 0, order: [], last: null, now: 12, night: 0 };
const listeners = [];
const onChange = fn => listeners.push(fn);
const changed = what => listeners.forEach(fn => fn(what));
const miniMug = (d, cls = '') => `<svg class="${cls}" style="--liquid:${DRINKS[d].body}" viewBox="0 0 60 50" aria-hidden="true"><use href="#mini-mug"/></svg>`;
const clock = h => { const m = Math.round(h % 1 * 60), H = Math.floor(h); return `${H % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''}${H < 12 ? 'am' : 'pm'}`; };

/* ---------- sky ---------- */
const SKY = [[0, '#0d1535'], [5, '#24337a'], [6.5, '#f9bfa9'], [8.5, '#c5e6f3'], [13, '#a3d9f6'], [16, '#bfe3ee'], [18, '#ffb67f'], [19.2, '#5a5fbe'], [20.5, '#172766'], [24, '#0d1535']];
// The world: one time, season and weather for the whole page. Change the defaults here, or use the panel.
const WORLD = { hour: null, season: 'summer', weather: 'clear', outfit: 'auto', hat: 'auto', hair: 'short', skin: '#7b4a30' }; // hour null = the visitor's clock
const world = { ...WORLD };
try { Object.assign(world, JSON.parse(localStorage.getItem('blue-rim-world') || '{}')); } catch {}
const HILL = { spring: '#93cfa0', summer: '#86c3ac', autumn: '#cdb067', winter: '#e3ecf6' };
const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t)), css = c => `rgb(${c.map(v => Math.round(v * 255))})`;
function paintWorld() {
  const hour = shop.now = world.hour ?? (dark.matches ? 21 : nowHour()), root = document.documentElement, s = root.style;
  const i = Math.max(1, SKY.findIndex(([h]) => h >= hour)), [h0, a] = SKY[i - 1], [h1, b] = SKY[i];
  const night = shop.night = clamp(hour > 12 ? hour - 18.2 : 6 - hour), snow = world.weather === 'snow' || world.season === 'winter', NIGHT = rgb('#14264f');
  let sky = blend(rgb(a), rgb(b), (hour - h0) / (h1 - h0));
  sky = blend(sky, blend(rgb('#a9b7c6'), rgb('#1a2342'), night), { clear: 0, cloudy: .34, rain: .75, snow: .5 }[world.weather]);
  const hill = rgb(HILL[snow ? 'winter' : world.season]), set = (k, v) => s.setProperty(k, v);
  set('--sky', css(sky)); set('--night', night.toFixed(2)); set('--on-sky', night > .5 ? '#ffffff' : '#152a7a');
  set('--sun', night > .5 ? '#eef2fb' : hour > 17 || hour < 7.5 ? '#ff8a4c' : '#fff0b0');
  set('--hill', css(blend(hill, NIGHT, night * .7))); set('--hill-dark', css(blend(blend(hill, NIGHT, .16), NIGHT, night * .7)));
  set('--hill-ink', night > .5 ? '#ffffff' : '#152a7a'); set('--stone', css(blend(rgb('#f2f4f8'), NIGHT, night * .5 + (snow ? .12 : 0))));
  root.dataset.season = world.season; root.dataset.weather = world.weather; root.classList.toggle('snowy', snow);
}
function setWorld(o) {
  Object.assign(world, o); paintWorld();
  try { localStorage.setItem('blue-rim-world', JSON.stringify(world)); } catch {}
  if (o.hour != null) time.value = clamp(o.hour, +time.min, +time.max);
  showTime(); changed('world');
}

/* ---------- 1. the shop zooms in ---------- */
const arrive = $('shop'), art = $('shop-art'), tap = $('shop-tap'), banner = $('banner'), ground = $('ground');
const travel = () => (arrive.offsetHeight - innerHeight) * .82;
let queued = false;
function frameShop() {
  queued = false;
  const p = clamp(scrollY / travel()), e = p * p * (3 - 2 * p);
  if (scrollY > arrive.offsetHeight) return;
  const W = document.documentElement.clientWidth, H = innerHeight;
  // start: the whole house, standing at the bottom. end: up close at the window, with room for the banner.
  // The banner's own height decides where the street ends up, so the space above and below its text is equal.
  const free = H - banner.offsetHeight, s0 = Math.min((H * .88 - 16) / 1150, W / 800), s1 = Math.min(free / 530, W / 650), s = mix(s0, s1, e);
  const g = mix(H * .88, free - 24 * s1, e), x = W / 2 - 500 * s, y = g - 760 * s;
  art.style.transform = `translate(${x}px,${y}px) scale(${s})`;
  ground.style.transform = `translateY(${g}px)`;
  Object.assign(tap.style, { width: 784 * s + 'px', height: 1110 * s + 'px', transform: `translate(${W / 2 - 392 * s}px,${y - 350 * s}px)` });
  // centred between the pavement and the bottom of the screen (6px of the button is its side)
  const b0 = tap.firstElementChild, kerb = g + 24 * s;
  b0.style.top = `${kerb - y + 350 * s + (H - kerb - b0.offsetHeight - 6) / 2}px`;
  b0.style.opacity = clamp(1 - p * 4);
  shop.view = { s, x, y, g, s0 }; shop.close = p > .97;
  const b = clamp((p - .45) / .5);
  banner.style.opacity = b;
  banner.style.visibility = b ? 'visible' : 'hidden';
  banner.style.transform = `translateY(${g + 24 * s + (1 - b) * 60}px)`;
}
const queueShop = () => { if (!queued) { queued = true; requestAnimationFrame(frameShop); } };
addEventListener('scroll', queueShop, { passive: true });
addEventListener('resize', () => { queueShop(); showTime(); });
function wave() { art.classList.remove('wave'); void art.getBoundingClientRect(); art.classList.add('wave'); if (typeof doAct === 'function' && !boss.out && !boss.plan.length) doAct('wave'); }
tap.addEventListener('click', () => {
  if (shop.close) return; // street.js takes over up close
  wave();
  if (scrollY < travel() - 4) scrollTo({ top: travel() + 2, behavior: calm.matches ? 'auto' : 'smooth' });
});
tap.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !shop.close) wave(); });

/* ---------- opening hours ---------- */
const rows = [...document.querySelectorAll('#hours span')];
const hoursOn = d => { const r = rows.find(r => r.dataset.days.includes(d)); return { row: r, open: +r.dataset.open, close: +r.dataset.close }; };
const nowHour = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
function showStatus() {
  const day = new Date().getDay(), h = nowHour(), t = hoursOn(day), isOpen = h >= t.open && h < t.close;
  rows.forEach(r => r.classList.toggle('now', r === t.row));
  $('status').textContent = isOpen ? `Open now, until ${clock(t.close)}` : h < t.open ? `Closed, opens at ${clock(t.open)}` : `Closed, opens at ${clock(hoursOn((day + 1) % 7).open)} tomorrow`;
  $('status').classList.toggle('is-open', isOpen);
  $('hang-text').textContent = isOpen ? 'Open' : 'Closed';
}
showStatus(); setInterval(showStatus, 60e3);

/* ---------- 3. contact: the sun is the clock ---------- */
const time = $('time'), contact = $('contact');
let pickDay = 'today';
(() => {
  const day = new Date().getDay(), from = Math.max(hoursOn(day).open, Math.ceil(nowHour() * 4 + 1) / 4);
  let { open, close } = hoursOn(day);
  if (close - from < 1) { pickDay = 'tomorrow'; ({ open, close } = hoursOn((day + 1) % 7)); } else open = from;
  time.min = open; time.max = close - .25;
  time.value = clamp(Math.max(open, 10), open, close - .25);
})();
function showTime() {
  const h = +time.value, text = `${clock(h)} ${pickDay}`;
  // here the sun sits under the finger: it crosses the part of the sky you can drag
  const wide = innerWidth >= 900, f = (h - time.min) / (time.max - time.min || 1), arc = Math.sin(f * Math.PI);
  contact.style.setProperty('--sun-x', wide ? 5 + f * 54 : 10 + f * 80);
  contact.style.setProperty('--sun-y', wide ? 46 - arc * 22 : 43 - arc * 9);
  const shut = shop.now < +time.min - .3 || shop.now > +time.max + .3;
  $('slide').firstChild.textContent = shut ? `That’s ${shop.now > +time.max ? 'after we close' : 'too early'}. Slide the ${shop.night > .5 ? 'moon' : 'sun'} to pick a time. ` : shop.night > .5 ? 'Slide the moon. ' : 'Slide the sun. ';
  $('when').textContent = text; $('ready').textContent = text;
  time.setAttribute('aria-valuetext', text);
}
time.addEventListener('input', () => setWorld({ hour: +time.value }));
dark.addEventListener('change', () => { paintWorld(); showTime(); changed('world'); });
paintWorld(); if (world.hour != null || dark.matches) time.value = clamp(shop.now, +time.min, +time.max); showTime();

function grouped() {
  const m = new Map();
  shop.order.forEach(o => { const k = o.drink + o.sugar; m.has(k) ? m.get(k).n++ : m.set(k, { ...o, n: 1 }); });
  return [...m.values()];
}
const drinkText = g => DRINKS[g.drink].name + (g.sugar ? `, ${g.sugar} sugar${g.sugar > 1 ? 's' : ''}${g.n > 1 ? ' each' : ''}` : '');
$('ticket').addEventListener('submit', e => {
  e.preventDefault();
  const lines = grouped().map(g => `${g.n} x ${drinkText(g)}`).join('\n') || 'No drinks yet, just saying hello.';
  const body = `Hello Blue Rim,\n\n${lines}\n\nReady at ${$('ready').textContent}.\n${$('note').value ? '\n' + $('note').value + '\n' : ''}\n${$('who').value}`;
  location.href = `mailto:hello@bluerim.example?subject=${encodeURIComponent('Order for ' + ($('who').value || 'pick-up'))}&body=${encodeURIComponent(body)}`;
});

/* ---------- the order shows up everywhere ---------- */
function showOrder() {
  const o = shop.order;
  $('empty').hidden = o.length > 0; $('sum').hidden = !o.length;
  $('tray').innerHTML = grouped().map(({ drink, sugar, n }) => {
    const d = DRINKS[drink], id = `data-drink="${drink}" data-sugar="${sugar}"`;
    const fresh = shop.justAdded && drink === o.at(-1).drink && sugar === o.at(-1).sugar;
    return `<li>${miniMug(drink, fresh ? 'drop' : '')}<div class="what"><b>${d.name}</b><span>${sugar ? `${sugar} sugar${sugar > 1 ? 's' : ''}` : 'No sugar'}</span><span>${d.price.toFixed(2)} each</span></div>
      <div class="qty"><button type="button" ${id} data-by="-1" aria-label="One less ${d.name}">&minus;</button><b>${n}</b><button type="button" ${id} data-by="1" aria-label="One more ${d.name}">+</button></div><b class="cost">${(d.price * n).toFixed(2)}</b></li>`;
  }).join('');
  $('sill').innerHTML = o.slice(-6).map((m, i) => `<use href="#mini-mug" style="--liquid:${DRINKS[m.drink].body}" x="${204 + i * 62}" y="528" width="60" height="50"/>`).join('');
  const total = o.reduce((t, m) => t + DRINKS[m.drink].price, 0).toFixed(2);
  $('count').textContent = `${o.length} drink${o.length > 1 ? 's' : ''}`; $('total').textContent = total;
  $('lines').innerHTML = grouped().map(g => `<li><span>${g.n} x ${drinkText(g)}</span><span>${(DRINKS[g.drink].price * g.n).toFixed(2)}</span></li>`).join('') + (o.length ? `<li><b>Total</b><b>${total}</b></li>` : '<li>No drinks yet. <a href="#order">Make one</a></li>');
  shop.justAdded = false;
}
$('tray').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const { drink, by } = b.dataset, sugar = +b.dataset.sugar, pick = `[data-drink="${drink}"][data-sugar="${sugar}"][data-by="${by}"]`;
  if (by > 0) shop.order.push({ drink, sugar });
  else shop.order.splice(shop.order.findLastIndex(m => m.drink === drink && m.sugar === sugar), 1);
  changed('order');
  ($('tray').querySelector(pick) || $('tray').querySelector('button') || $('go')).focus({ preventScroll: true });
});
onChange(what => { if (what === 'order') showOrder(); });
onChange(() => document.documentElement.style.setProperty('--drink', DRINKS[shop.drink].body));
showOrder(); frameShop(); changed('drink');
