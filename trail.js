/* The walk: which stop we are at, the words, and every way of moving. The forest itself is in forest.js. */
import {fillIn} from './fill.js';
import {sheet, onto, SHEET} from './notebook.js';
const $ = i => document.getElementById(i), root = document.documentElement;
const EMAIL = 'apoorva.k@u.nus.edu';
const {hung, wishes, prints, pace} = await fillIn();                     // content.js goes into the page before any stop is counted
const stops = [...document.querySelectorAll('main .stop')], LAST = stops.length - 1;
const find = id => stops.findIndex(s => s.id === id || s.querySelector(`[id="${id}"]`)), RAIN = find('rain'), VIEW = find('summit');      // the summit ends the walk; anything after it is the bag, for those who choose to look
const THINGS = stops.flatMap((s, j) => j > VIEW ? [{j, kinds: [...s.querySelectorAll('.spot')].map(e => e.dataset.kind)}] : []);
hung.forEach(h => h.stop = stops.indexOf(h.box));
const fromAddress = () => location.hash ? find(decodeURIComponent(location.hash.slice(1)).replace(/[^\w-]/g, '')) : -1;          // -1 is the home page
const walkMode = () => root.classList.contains('walk');
const ss = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

/* ---------- Where we are: p is 0 at The spark, 1 at the next lantern, 2 at the one after...
   The home page stands in the same place as The spark, before its lamp is lit, and counts as -1. ---------- */
let p = 0, from = 0, to = 0, left = 0, began = 0, lasts = 0, walking = false, settling = false, jumping = false, world = null, home = false;   // left = the stop this glide started from
const at = () => Math.round(p), here = () => home ? -1 : at();

/* How long a glide takes, in seconds. Forwards we slow down into the rain, up to the summit and for opening the bag.
   Backwards is always the same quick, even glide, so going back feels the same every time. */
const BACK = 3.2;
const forward = dest => dest === RAIN ? 6 : dest === RAIN + 1 ? 4.8 : dest === VIEW ? 7 : dest === VIEW + 1 ? 7 : dest > VIEW ? 5 : 3.9;
const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const steady = x => x * x * (3 - 2 * x);        // an even pace for opening the bag, where every moment counts
let pacing = ease;
const NEAR = .95;                               // the words appear here, as we reach the stop, while the last step is still being taken

/* The rain: it is already dark and raining when we arrive, and it clears as we walk on */
const weather = q => ({wet: ss(q, RAIN - .9, RAIN - .12) * (1 - ss(q, RAIN + .1, RAIN + .9)), fall: .8 * ss(q, RAIN - .5, RAIN - .06) * (1 - ss(q, RAIN + .1, RAIN + .9))});

/* ---------- Words ----------
   Everything at a stop is there as we reach it, and gone as soon as we leave. */
const announce = () => { $('say').textContent = (home ? $('home') : stops[at()]).innerText; };          // read out to screen readers
stops.forEach((s, j) => { if (j <= VIEW && !s.classList.contains('two')) s.classList.add(j % 2 || j === VIEW ? 'right' : 'left'); });    // lanterns alternate sides, so the words do too
function words() { if (at() >= VIEW && !words.near) { words.near = true; album?.fetch(); }      // the trips' photos are fetched at the summit, not before
 
  album?.stay();
  const now = walking || jumping || home ? -1 : at(); stops.forEach((s, j) => s.hidden = j !== now); $('home').hidden = !home;
  root.classList.toggle('bright', now === VIEW); if (world) world.scroll = now > VIEW ? stops[now].scrollTop : 0;
}
stops.forEach((s, j) => { if (j > VIEW) s.addEventListener('scroll', () => { if (world && j === at()) world.scroll = s.scrollTop; }, {passive: true}); });

/* Fit each text to the screen (smaller type before scrolling), and see how much sky is left above it for the lantern.
   In the bag, find out where on the screen each thing goes. */
const room = stops.map(() => .31), sky = stops.map(() => .5), places = {};
function measure() {
  if (!walkMode()) return; const tall = innerWidth < innerHeight;
  stops.forEach((s, j) => {
    const was = s.hidden, h = hung.find(h => h.stop === j); s.hidden = false; s.scrollTop = 0; s.classList.add('measuring');          // the big photo takes whatever room is left, so it doesn't count
    const fit = () => {
      s.classList.remove('scrolls', 'long'); s.style.fontSize = '';
      if (j <= VIEW && (s.offsetHeight > innerHeight * .47 || s.matches('.wide,.two'))) s.classList.add('long');
      const over = () => { s.style.maxHeight = 'none'; const full = s.offsetHeight; s.style.maxHeight = ''; return full > s.offsetHeight + 2 || j > VIEW && s.scrollHeight > s.clientHeight + 2; };
      for (const px of tall && j < VIEW ? [17, 16, 15] : [17, 16, 15, 14]) { if (!over()) break; s.style.fontSize = px + 'px'; }
      if (over()) { s.classList.add('scrolls'); if (tall && j < VIEW) s.style.fontSize = '16px'; }          // it scrolls anyway, so keep the words a good size
      const top = 1 - (s.offsetHeight + 112) / innerHeight;             // portrait: how much sky is left above the words
      sky[j] = top; room[j] = Math.min(.31, Math.max(.13, top - .13));
    };
    const pics = s.querySelector('.pictures'); s.classList.remove('inline'); if (pics && h) s.append(pics); fit();
    if (h && tall && sky[j] < .31) { s.classList.add('inline'); s.querySelector('h2').after(pics); if (!pics.querySelector('.on')) pics.firstElementChild?.classList.add('on'); fit(); }          // no sky left for photos on the post: they go under the heading, one at a time
    if (h) {                                                             // the room the photos may take: left, right and bottom, from 0 to 1
      const col = [...s.querySelectorAll('.col')], R = e => e.getBoundingClientRect(), W = innerWidth, words = R(s);
      h.free = tall ? [.04, .96, words.top / innerHeight - .012] : col.length > 1 ? [R(col[0]).right / W + .012, R(col[1]).left / W - .012, .87] : words.left < W * .3 ? [words.right / W + .03, .975, .87] : [.025, words.left / W - .03, .87];
    }
    if (j > VIEW) s.querySelectorAll('.spot').forEach(e => { const b = e.getBoundingClientRect(); places[e.dataset.kind] = {x: (b.left + b.right) / 2 / innerWidth, y: (b.top + b.bottom) / 2 / innerHeight, w: b.width / innerWidth, h: b.height / innerHeight}; });
    s.classList.remove('measuring'); s.hidden = was;
  });
}
/* Photos under a heading take turns, at the same pace as the prints on the posts: every two seconds, counted from when we arrive */
const EACH = 2000; let turnsAt = 0, turnsFor = -1;
setInterval(() => {
  const j = !walkMode() || walking || jumping || home || document.hidden || panel() || !stops[at()].classList.contains('inline') ? -1 : at(), now = performance.now();
  if (j !== turnsFor) { turnsFor = j; turnsAt = now + EACH; } if (j < 0 || now < turnsAt) return;
  const all = [...stops[j].querySelectorAll('.pictures>*')]; if (all.length < 2) return;
  const n = all.findIndex(e => e.classList.contains('on')), next = all[(n + 1) % all.length]; if (next.tagName === 'IMG' && !next.complete) return;
  all[n]?.classList.remove('on'); next.classList.add('on'); turnsAt = Math.max(turnsAt + EACH, now + EACH / 2);
}, 50);
/* Keyboard users can tab into a text that needs scrolling */
const tabbable = () => stops.forEach(s => s.classList.contains('scrolls') ? s.tabIndex = 0 : s.removeAttribute('tabindex'));

/* My trips: one big photo at a time, each laid on top of the last. They move on by themselves until someone presses pause. */
const album = (() => {
  const box = document.querySelector('.album'); if (!box || !prints.length) { box?.remove(); return null; }
  const stage = box.querySelector('.stage'), hold = box.querySelector('.hold'), say = box.querySelector('[aria-live]'), home = box.closest('.stop'), el = (tag, cls, text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
  const pics = prints.map(p => p.shots.map(q => { const im = new Image(); im.alt = p.city ? `${p.city}, ${p.name}` : p.name; im.style.objectPosition = q.keep; im.decoding = 'sync'; return im; })), ready = new Set();           // photos that can be drawn at once, so a print never arrives blank
  const prepare = i => Promise.allSettled(pics[i].map(im => im.decode())).then(() => ready.add(i));
  let n = 0, auto = true, rest = 0, since = performance.now(), fetched = false;
  const print = i => {
    const p = prints[i], [im] = pics[i], many = pics[i].length > 1, card = el('div', 'print'), shot = el('div', 'shot'), foot = el('div', 'foot'), stamp = el('span', 'stamp'), shape = () => card.style.setProperty('--a', many ? .75 : Math.min(1.34, Math.max(.75, im.naturalWidth / im.naturalHeight || .75)));
    shape(); im.onload = () => { shape(); fit(); };
    if (many) { const set = el('div', 'many'); set.style.setProperty('--n', pics[i].length - 1); set.append(...pics[i]); shot.append(set); } else shot.append(im);
    if (p.city) { const tag = el('p', 'tag'); tag.append(el('b', '', p.city), ' ', p.line); shot.append(tag); }
    foot.append(el('h3', '', p.name)); if (p.note) foot.append(el('p', 'on', p.note)); if (p.caption) foot.append(el('p', 'hand', p.caption));
    stamp.append(el('i', '', p.name)); stamp.setAttribute('aria-hidden', 'true'); stamp.style.setProperty('--fit', Math.min(1, 4.8 / Math.max(...p.name.split(/\s+/).map(w => w.length))).toFixed(2));
    card.append(shot, foot, stamp); card.style.setProperty('--r', [-1.3, 1.1, -.6, 1.6][i % 4] + 'deg'); return card;
  };
  const lay = (i, dir) => {
    n = (i + prints.length) % prints.length; const old = stage.lastElementChild, now = print(n); now.style.setProperty('--from', dir * 70 + 'px'); if (dir) { now.classList.add('dealt'); now.onanimationend = () => now.classList.remove('dealt'); }
    if (old) { old.inert = true; old.classList.add('under'); old.setAttribute('aria-hidden', 'true'); } stage.replaceChildren(...[old, now].filter(Boolean)); fit(); since = performance.now();
  };
  /* The white edge is as deep as its words need; the photo takes all the rest */
  function fit() { const card = stage.lastElementChild, foot = card?.querySelector('.foot'); if (!foot?.offsetWidth) return; for (let em = 4; em < 14; em += .4) { card.style.setProperty('--cap', em + 'em'); if (foot.scrollHeight <= foot.clientHeight) break; } }
  const run = on => { auto = on; box.classList.toggle('held', !on); hold.setAttribute('aria-label', on ? 'Pause the photos' : 'Play the photos'); since = performance.now(); };
  const flip = dir => { lay(n + dir, dir); rest = 4000; const p = prints[n]; say.textContent = `Photo ${n + 1} of ${prints.length}. ${p.name}. ${p.city ? p.city + '. ' + p.line + ' ' : ''}${p.caption}`; };
  box.querySelectorAll('[data-flip]').forEach(b => b.onclick = () => flip(+b.dataset.flip)); hold.onclick = () => run(!auto);
  if (prints.length < 2) box.querySelectorAll('.flip').forEach(b => b.hidden = true);
  lay(0, 0);
  setInterval(() => {
    if (!ready.has(n)) since = performance.now();
    if (home.hidden || !auto || document.hidden || panel() || prints.length < 2 || !walkMode()) { since = performance.now(); return; }
    if (performance.now() - since >= rest + pace * 1000 * (pics[n].length > 1 ? 2 : 1) && ready.has(n) && ready.has((n + 1) % pics.length)) { rest = 0; lay(n + 1, 1); }          // after an arrow, a photo stays 4 seconds longer; wait for a photo that is still loading
  }, 100);
  new ResizeObserver(fit).observe(stage);                // also when the stop first appears
  return {flip, stay() { since = performance.now(); }, fetch() { if (!fetched) { fetched = true; pics.forEach((im, i) => { im.forEach((one, k) => one.src = prints[i].shots[k].src); prepare(i); }); } }};
})();

/* The notebook's handwriting: painted on its pages while they move, real text laid exactly over them while we read */
let pages = null;
function notebook(before) {
  const o = world?.den?.items.find(o => o.kind === 'list'); if (!o) return; const on = !stops[o.j].hidden;
  if (before) { o.book.ink(!on); return; }
  if (!on) return;
  const {now} = o.book, home = stops[o.j].querySelector('#list .spot');
  if (pages?.now !== now) { home.replaceChildren(...now.L.pages.map((_, n) => sheet(now.L, n))); pages = {now, last: []}; }
  const r = home.getBoundingClientRect(); now.leaves.forEach((quad, n) => {
    const t = onto(quad.map(v => { const q = world.seenAt(o.g, v); return {x: q.x - r.left, y: q.y - r.top}; }), SHEET, SHEET * now.L.H / now.L.W);
    if (pages.last[n] !== t) home.children[n].style.transform = pages.last[n] = t;
  });
}

/* ---------- Moving ----------
   One action, one stop. While a glide is under way, more of the same is ignored, and the opposite turns us round. */
const panel = () => document.querySelector('dialog[open]');
let homeFrom = null;                       // the stop where someone pressed the home button: the browser's Back returns there
let focused = null, want = null;            // the button someone pressed, so keyboard users keep their place; a further stop the browser's buttons asked for
function glide(dest) {
  const turning = walking, dir = Math.sign(dest - p);
  if (!turning) { left = at(); focused = [$('go'), $('back')].find(b => b === document.activeElement) || null; }
  from = p; to = dest; began = performance.now(); walking = true; settling = false; $('bar').classList.add('gliding');
  lasts = turning ? Math.max(1, BACK * Math.abs(dest - p)) : dir < 0 ? BACK : forward(dest);
  pacing = dir > 0 && !turning && dest === VIEW + 1 ? steady : ease;
  if (!world) { p = to; arrive(); } else words();
}
const go = dest => home ? light() : dest < 0 ? douse() : glide(dest);
function step(dir) {
  if (!walkMode() || jumping || panel()) return;
  if (walking) {
    const going = Math.sign(to - left);
    if (dir !== going) { const back = left; left = to; want = null; glide(back); }
    return;
  }
  const dest = here() + dir; if (dest < -1 || dest > LAST || dir > 0 && at() === VIEW) return;       // the walk ends at the summit: the bag opens only by its button
  want = null; go(dest);
}
/* Jumping further than one stop goes through a breath of mist rather than racing past everything */
function jump(dest, far = false) {
  if (!walkMode()) { (stops[dest] || $('home')).scrollIntoView(); return; }
  if (jumping || (!walking && dest === here())) return;
  if (dest < 0) { want = null; douse(); return; }
  if (!far && !walking && Math.abs(dest - here()) === 1) { want = null; if (dest === VIEW + 1 && world && !world.ready) jump(dest, true); else go(dest); return; }
  jumping = true; walking = settling = false; want = null; words(); $('veil').classList.add('on'); $('bar').classList.add('gliding');
  setTimeout(async () => {
    if (dest > VIEW && world && !world.ready) await world.packed.catch(() => {});
    p = to = left = dest; home = false;
    if (world) { world.lamp = 1; world.settle(p); } jumping = false; arrive(); $('veil').classList.remove('on');
  }, 600);
}
/* ---------- The lamp ----------
   From the home page the screen goes black, a flame catches, and the light bursts out from the lantern at The spark.
   Going back, the lamp goes out again. */
const play = (ms, draw) => new Promise(done => { const t0 = performance.now(), next = () => { const k = Math.min(1, Math.max(0, (performance.now() - t0) / ms)); draw(k); k < 1 ? requestAnimationFrame(next) : done(); }; next(); });
const dark = $('dark'), glow = dark.querySelector('i'); let loaded; const ready = new Promise(ok => loaded = ok);
const blacken = async () => { jumping = true; walking = settling = false; dark.style.cssText = 'visibility:visible;opacity:0'; await play(380, k => dark.style.opacity = k); };
const FLAME = [[0, 0], [.18, .8], [.34, .25], [.5, .6], [.62, .3], [1, 1]];          // how the flame flickers before it catches
async function light() {
  if (jumping) return;
  focused = document.activeElement === $('light') ? $('go') : null;
  homeFrom = null; await blacken(); home = false; words(); await play(420, () => {}); await ready;
  if (!walkMode()) return;
  $('prints').style.transition = 'none';                  // the photo is there with the first light, never after it
  world.lamp = 1; world.settle(p = to = left = 0); const [x, y] = world.flame(), far = Math.hypot(innerWidth, innerHeight) * 1.6;
  glow.style.left = x + 'px'; glow.style.top = y + 'px';
  await play(700, k => { const n = FLAME.findIndex(f => f[0] >= k) || 1, [a, u] = FLAME[n - 1], [b, v] = FLAME[n], g = u + (v - u) * (k - a) / (b - a); glow.style.opacity = g; glow.style.scale = .4 + .6 * g; });
  if (!walkMode()) return;
  jumping = false; arrive(); dark.style.pointerEvents = 'none';
  await play(950, k => {
    if (jumping) return; const e = 1 - Math.pow(1 - k, 3), r = 10 + far * e; world.lamp = 1 + 1.6 * (1 - k) * (1 - k);
    dark.style.background = `radial-gradient(circle at ${x}px ${y}px,transparent ${r * .45}px,#000 ${r}px)`; glow.style.scale = 1 + 5 * e; glow.style.opacity = Math.max(0, 1 - k * 1.5);
  });
  if (!jumping) dark.style.cssText = glow.style.cssText = '';
}
async function douse() {
  if (jumping) return;
  const byKey = [$('back'), $('start')].includes(document.activeElement); glow.style.cssText = ''; jumping = true; walking = settling = false; words(); await blacken(); if (!walkMode()) return;
  p = to = left = 0; home = true; if (world) { world.lamp = 0; world.settle(0); }
  jumping = false; arrive(); if (byKey) $('light').focus({preventScroll: true}); dark.style.pointerEvents = 'none';
  await play(450, k => { if (!jumping) dark.style.opacity = 1 - k; }); if (!jumping) dark.style.cssText = '';
}
let landed = -1e9;                      // when we last stopped
function arrive() {
  walking = false; landed = performance.now(); words(); stops[at()].scrollTop = 0;
  if (want !== null && want !== here()) { go(here() + Math.sign(want - here())); return; }
  want = null;
  controls(); announce();
  remember();
}
function controls() {
  const end = at() === LAST || at() === VIEW;
  $('bar').classList.remove('gliding');
  $('go').textContent = !at() ? 'Climb with me' : at() > VIEW ? 'Keep rummaging' : 'Walk on';
  $('go').hidden = end; $('back').hidden = $('start').hidden = home; root.classList.toggle('athome', home);
  if (focused) { (focused.hidden ? (end ? $('back') : $('go')) : focused).focus({preventScroll: true}); focused = null; }
  mark(here());
}

/* ---------- The browser's own back and forward buttons ----------
   One press is one stop, the same as every other way of moving; with a panel open, Back closes the panel.
   The history simply holds at least as many entries as we have walked stops, numbered by n. We never press the
   browser's Back ourselves: Chrome skips entries made before someone has clicked, which could throw them off the site. */
const address = j => location.pathname + location.search + (j < 0 ? '' : '#' + stops[j].id);
let depth = history.state?.n || 0;
function remember() {
  if (!walkMode() || panel()) return;
  while (depth <= here()) { depth++; history.pushState({n: depth}, '', address(depth - 1)); }
  history.replaceState({n: depth}, '', address(here()));
}
addEventListener('popstate', e => {
  const open = panel(), n = e.state?.n;
  if (n === undefined) {                                                                      // someone typed a new #stop in the address bar
    if (!walkMode()) return;
    const j = fromAddress(); depth = 0; history.replaceState({n: 0}, '', location.href); open?.close(); jump(j); return;
  }
  const moved = n - depth; depth = n;
  if (open) { open.close(); return; }
  if (!walkMode() || jumping || !moved) return;
  if (moved < 0 && home && homeFrom !== null) { const j = homeFrom; homeFrom = null; jump(j, true); return; }
  if (moved < 0 && home) { history.go(-(n + 1)); return; }                          // Back on the home page leaves, as it should
  const target = Math.min(LAST, Math.max(-1, (want ?? (walking ? to : here())) + moved));           // several quick presses: each stop in turn, none skipped
  if (walking && target === to) return;
  want = target;
  if (!walking) { if (want !== here()) go(here() + Math.sign(want - here())); }
  else if (Math.sign(target - p) !== Math.sign(to - p)) { const back = left; left = to; glide(back); }
});

/* ---------- Panels: 10-second version, contact, chapters, a postcard. Closing one leaves us exactly where we were. ---------- */
function show(id) { const d = $(id); if (panel()) return; d.showModal(); depth++; history.pushState({n: depth}, '', location.href); }
for (const d of document.querySelectorAll('dialog')) {
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  d.addEventListener('close', () => { armed = false; lastWheel = performance.now(); if (!walking && !jumping) remember(); });
}
document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => show(b.dataset.open));
document.querySelectorAll('.closer').forEach(b => b.onclick = () => b.closest('dialog').close());
document.querySelectorAll('.card').forEach(c => { c.querySelector('.enlarge').onclick = () => { const big = c.cloneNode(true); big.querySelector('.enlarge').remove(); $('held').replaceChildren(big); show('bigger'); }; });
$('held').onclick = () => $('bigger').close();
$('quick').onclick = $('brief').onclick = () => show('cv'); $('hello').onclick = () => { $('cv').close(); show('touch'); }; $('shut').onclick = () => $('cv').close();

/* ---------- The progress marker and chapter list ---------- */
const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
$('dots').innerHTML = stops.map((s, j) => `<i${j > VIEW ? ' class="extra"' : ''}></i>`).join('');
/* Four parts. Each heading goes to the start of its part, and each line under it goes straight there. */
const lines = j => { const all = [...stops[j].querySelectorAll('[data-menu]')]; return (all.length ? all : [stops[j]]).map(e => ({j, id: e.id, name: e.dataset.menu || e.dataset.title})); };
const every = stops.flatMap((_, j) => lines(j)), DETOUR = find('detour'), away = o => o.j === DETOUR || o.id === 'trips';
const link = (o, name, cls = '') => `<a${cls} href="#${o.id}" data-j="${o.j}">${esc(name)}</a>`;
const group = (title, list) => list.length ? `<section><h3>${link(list[0], title)}</h3><ol>${list.map(o => `<li>${link(o, o.name, ' class="to"')}</li>`).join('')}</ol></section>` : '';
$('places').innerHTML = group('Chapters', every.filter(o => o.j <= VIEW && !away(o))) + '<div>' + group('The bag', every.filter(o => o.j > VIEW && !away(o))) + group('Travels', every.filter(away)) + '<section><h3><a href="#touch" data-touch>Get in touch</a></h3></section></div>';
function mark(n) {
  $('dots').classList.toggle('inbag', n > VIEW);
  [...$('dots').children].forEach((d, j) => { d.className = (j > VIEW ? 'extra ' : '') + (j === n ? 'here' : j < n ? 'past' : ''); });
  $('where').textContent = n < 0 ? 'Home. Jump to a chapter' : `${stops[n].dataset.title}. ${n > VIEW ? `The bag, ${n - VIEW} of ${LAST - VIEW}` : `Stop ${n + 1} of ${VIEW + 1}`}. Jump to a chapter`;
  $('places').querySelectorAll('a.to').forEach(a => +a.dataset.j === n ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current'));
}
$('marker').onclick = () => { show('map'); $('places').querySelector('[aria-current]')?.focus(); };
$('places').onclick = e => {
  const a = e.target.closest('a'); if (!a) return; e.preventDefault(); $('map').close();
  if ('touch' in a.dataset) show('touch'); else if (walkMode()) jump(+a.dataset.j); else document.getElementById(a.hash.slice(1)).scrollIntoView();
};
if ($('peek')) $('peek').onclick = () => jump(VIEW + 1);
if ($('again')) $('again').onclick = () => jump(VIEW);

/* ---------- Tap, scroll, swipe, arrow keys ---------- */
$('light').onclick = () => walkMode() ? step(1) : stops[0].scrollIntoView(); $('go').onclick = () => step(1); $('back').onclick = () => step(-1);
$('start').onclick = () => { if (!walkMode()) { scrollTo(0, 0); return; } if (jumping) return; homeFrom = walking ? to : at(); jump(-1); };
$('world').addEventListener('click', e => {
  if (!walking && performance.now() - landed < 700) return;                       // a leftover tap from the last glide
  if (!home) step(1);                                                             // on the home page, only the button lights the lamp
});
/* A scroll is one action from its first movement until the wheel has been still for a moment, however long it runs on */
let lastWheel = -1e9, armed = true, still = 260;
addEventListener('wheel', e => {
  if (!walkMode()) return;
  const t = performance.now(), dir = Math.sign(e.deltaY); if (t - lastWheel > still) { armed = true; still = 260; } lastWheel = t;
  if (walking || jumping) still = 700;
  if (!armed || Math.abs(e.deltaY) < 4 || panel()) return;
  if (!walking && canScroll(e.target, dir)) { armed = false; still = 260; return; }
  armed = false; step(dir);
}, {passive: true});
function canScroll(target, dir) {
  const s = target.closest?.('.scrolls'); if (!s) return false;
  return dir > 0 ? s.scrollTop + s.clientHeight < s.scrollHeight - 2 : s.scrollTop > 2;
}
let touch = null;
addEventListener('touchstart', e => { const f = e.touches[0]; touch = e.touches.length === 1 ? {x: f.clientX, y: f.clientY, up: canScroll(e.target, -1), down: canScroll(e.target, 1), album: !!e.target.closest?.('.album')} : null; }, {passive: true});
addEventListener('touchend', e => {
  if (!touch || !walkMode()) return;
  const f = e.changedTouches[0], dy = touch.y - f.clientY, dx = touch.x - f.clientX, held = dy > 0 ? touch.down : touch.up, onAlbum = touch.album; touch = null;
  if (onAlbum && Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) { album?.flip(Math.sign(dx)); return; }              // sideways turns the photos, never the trail
  if (Math.abs(dy) > 40 && Math.abs(dy) > Math.abs(dx) && !held) step(Math.sign(dy));
});
addEventListener('keydown', e => {
  if (!walkMode() || e.altKey || e.ctrlKey || e.metaKey || e.repeat || e.target.matches?.('input,textarea') || panel()) return;
  const dir = ['ArrowDown', 'ArrowRight', 'PageDown'].includes(e.key) ? 1 : ['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key) ? -1 : 0;
  if (!dir) return;
  e.preventDefault();
  const s = stops[at()];
  if (!walking && canScroll(s, dir)) s.scrollBy({top: dir * s.clientHeight * .7, behavior: 'smooth'}); else step(dir);
});

/* ---------- Contact form ----------
   With no `action` on the form, sending opens the visitor's email app with the message filled in.
   To send straight from the page instead, create a form at https://formspree.io and add
   action="https://formspree.io/f/your-form-id" method="POST" to <form id="contactForm">. Nothing else changes. */
const form = $('contactForm'), note = $('formStatus');
const tell = (...parts) => { note.replaceChildren(...parts); note.hidden = false; note.focus(); };
const mailLink = () => Object.assign(document.createElement('a'), {href: 'mailto:' + EMAIL, textContent: EMAIL});
form.addEventListener('submit', async e => {
  e.preventDefault();
  const d = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()])), first = d.name.split(/\s+/)[0];
  const action = form.getAttribute('action');
  if (!action) {
    const subject = `Hello from ${d.name}${d.company ? ` (${d.company})` : ''}`, body = d.message + '\n\n' + [d.name, d.company, d.email].filter(Boolean).join('\n');
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    tell(`Thanks, ${first}. Your email app should open with your message ready to send. If it doesn’t, write to me at `, mailLink(), '.');
    return;
  }
  const send = form.querySelector('[type=submit]'); send.disabled = true;
  try {
    const r = await fetch(action, {method: 'POST', body: new FormData(form), headers: {Accept: 'application/json'}});
    if (!r.ok) throw new Error(r.status);
    form.reset(); tell(`Thanks, ${first}. Your message is on its way. I’ll reply to ${d.email}.`);
  } catch { tell('Sorry, that didn’t send. Please email me directly at ', mailLink(), '.'); }
  send.disabled = false;
});
/* ---------- Without 3D: an ordinary page with all the words ---------- */
function plain() {
  const n = at(), was = walkMode(); root.classList.remove('walk', 'athome'); $('world').remove(); $('home').hidden = false; dark.remove(); loaded(); walking = settling = jumping = false;
  stops.forEach(s => { s.hidden = false; s.style.cssText = ''; s.classList.remove('scrolls', 'long', 'inline'); s.removeAttribute('tabindex'); const pics = hung.some(h => h.box === s) && s.querySelector('.pictures'); if (pics) s.append(pics); });
  document.querySelectorAll('.step').forEach(b => b.hidden = true); $('veil').remove();
  const seen = () => { let n = -1; stops.forEach((s, j) => { if (s.getBoundingClientRect().top < innerHeight * .5) n = j; }); if (scrollY + innerHeight > document.body.scrollHeight - 4) n = LAST; mark(n); $('start').hidden = n < 0; };
  addEventListener('scroll', seen, {passive: true}); seen();
  if (was && n) stops[n].scrollIntoView();
  else if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

/* ---------- Begin ---------- */
if (!walkMode()) plain();
else {
  const begin = fromAddress(), start = Math.max(0, begin); home = begin < 0;
  stops.forEach(s => s.hidden = true); p = to = left = start;
  history.replaceState({n: depth}, '', address(begin));
  measure(); tabbable(); document.fonts?.ready.then(() => { measure(); tabbable(); world?.arrange(); });
  controls(); words(); root.classList.remove('starting', 'away');
  addEventListener('resize', () => { measure(); tabbable(); world?.arrange(); });
  let mx = 0, my = 0, sx = 0, sy = 0;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } });
  try {
    const late = new Promise((_, no) => setTimeout(() => no(new Error('3D took too long to load')), 20000));
    const {makeForest} = await Promise.race([import('./forest.js'), late]); late.catch(() => {});
    world = await makeForest($('world'), {begin: start, wishes, last: LAST, room, sky, view: VIEW, things: THINGS, spots: kind => places[kind], rain: RAIN, pairs: stops.flatMap((s, j) => s.classList.contains('two') ? [j] : []), hung});
    world.lamp = home ? 0 : 1; world.settle(p); loaded();
    $('world').addEventListener('webglcontextlost', e => { e.preventDefault(); world.hold = true; plain(); });
    let before = 0, clock = 0, odd = false; const phone = matchMedia('(pointer:coarse)').matches;
    const tick = now => {
      if (world.hold) return; requestAnimationFrame(tick);
      if (phone && !walking && !settling && (odd = !odd) && now - before < 24) return;                     // standing still, a phone draws half as often, to save battery
      const dt = Math.min(.05, (now - before) / 1000); if (before && (walking || settling || !phone)) world.pace(now - before); before = now; clock += dt;
      sx += (mx - sx) * .04; sy += (my - sy) * .04;
      if (walking || settling) {
        const x = Math.min(1, Math.max(0, (now - began) / 1000 / lasts)); p = from + (to - from) * pacing(x);
        if (walking && pacing(x) >= NEAR) { settling = true; arrive(); }                       // arriving may set off again at once, which clears settling
        if (settling && x >= 1) { p = to; settling = false; }
      }
      notebook(true); world.frame(clock, p, sx, sy, weather(p)); notebook();
    };
    requestAnimationFrame(tick); $('world').classList.add('on');
    /* For checking screenshots: trail.shot(3) draws stop 3; trail.shot(2.5) draws the middle of a glide; trail.shot(-1) the home page */
    window.trail = {world, stops, hung, VIEW, get p() { return p; }, get here() { return here(); }, get walking() { return walking || jumping; },
      shot(q, t = 8) { world.hold = true; home = q < 0; q = Math.max(0, q); world.lamp = home ? 0 : 1; p = q; to = left = Math.round(q); settling = false; walking = q !== to; words(); walking = false; controls(); world.settle(q); notebook(true); world.frame(t, q, 0, 0, weather(q)); notebook(); }};
  } catch (err) { console.warn('3D view unavailable, showing the words as a page.', err); plain(); }
}
