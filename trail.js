/* The walk: which stop we are at, the words, and every way of moving. The forest itself is in forest.js. */
import {fillIn, PREVIEW} from './fill.js';
import {scribble, lineAt} from './bag.js';
const $ = i => document.getElementById(i), root = document.documentElement;
const EMAIL = 'apoorva.k@u.nus.edu';
const {cards: trips, been, drawings} = await fillIn();                     // content.js goes into the page before any stop is counted
const stops = [...document.querySelectorAll('main .stop')], LAST = stops.length - 1;
const find = id => stops.findIndex(s => s.id === id), RAIN = find('rain'), VIEW = find('view'), NEXT = find('next'), CONTACT = find('contact'), DONE = find('done'), STILL = find('still');
const THINGS = stops.flatMap((s, j) => s.dataset.thing ? [{j, kind: s.dataset.thing}] : []), PART = THINGS[0]?.j ?? DONE;   // the bag's objects; the first stop after the summit's business is done
const LIST = THINGS.some(o => o.kind === 'list');
const walkMode = () => root.classList.contains('walk');
const ss = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

/* ---------- Where we are: p is 0 at the opening, 1 at the first lantern, 2 at the second... ---------- */
let p = 0, from = 0, to = 0, left = 0, began = 0, lasts = 0, walking = false, jumping = false, world = null;   // left = the stop this glide started from
const at = () => Math.round(p);

trips.forEach(t => t.stop = stops.indexOf(t.box));

/* How long a glide takes, in seconds. Forwards we slow down into the rain and take our time opening the bag.
   Backwards is always the same quick, even glide, so going back feels the same every time. */
const BACK = 3.2;
const forward = dest => dest === RAIN ? 7.6 : dest === RAIN + 1 ? 4.8 : dest === VIEW ? 6.5 : dest === THINGS[0]?.j ? 9 : dest === STILL ? 4.6 : dest > VIEW ? 5.2 : 3.9;
const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const steady = x => x * x * (3 - 2 * x);        // an even pace for opening the bag, where every moment counts
let pacing = ease;

/* ---------- The rain ----------
   Arriving plays the whole scene by itself: the path darkens, it rains, about two seconds with no words, then the words
   come while the rain slowly thins. A tap or scroll during the quiet brings the words at once. Coming back to it, the
   words are simply there. */
const QUIET = 2, THIN = 18;      // seconds
let spoken = false, silence = 0, thin = 0;
function weather(q) {
  const wet = ss(q, RAIN - .9, RAIN - .12) * (1 - ss(q, RAIN + .1, RAIN + .9)), fall = ss(q, RAIN - .34, RAIN - .02) * (1 - ss(q, RAIN + .1, RAIN + .97));
  return {wet: wet * (1 - .25 * thin), fall: fall * (1 - .78 * thin), stars: night};
}
const pause = j => j === RAIN && !spoken;
const hush = () => { if (!silence) silence = setTimeout(speak, QUIET * 1000); };
const unhush = () => { clearTimeout(silence); silence = 0; };
function speak() {
  unhush(); if (spoken) return;
  spoken = true; if (walking) return;                         // still taking the last step: the words come as we stop
  if (at() === RAIN) { words(); controls(); announce(); }
}

/* ---------- The last stars ---------- */
let night = 0;                   // seconds we have been looking at them
const hopes = [...document.querySelectorAll('#wishes li')];

/* ---------- Words ---------- */
const announce = () => { $('say').textContent = stops[at()].innerText + (at() === STILL ? '\n' + $('wishes').innerText : ''); };          // read out to screen readers
stops.forEach((s, j) => { if (s.id === 'trips') s.classList.add('scatter'); else if (j && j < DONE) s.classList.add(s.dataset.thing ? VIEW % 2 ? 'right' : 'left' : j % 2 || j > VIEW ? 'right' : 'left'); });    // lanterns alternate sides, so the words do too; the bag stands by the summit's lantern
been.forEach(n => { const li = document.createElement('li'); li.textContent = n; $('been').append(li); });

/* Words hang in the air by their lantern: they gather as we arrive, and drift past us as we walk on.
   Going back, they are complete by the time we stop. */
function words() {
  document.querySelector('.edge').classList.toggle('shade', p > NEXT - .12 && p < CONTACT + .3);
  stops.forEach((s, j) => {
    const d = p - j, out = j ? .3 : .38;
    if (d <= -.4 || d >= out) { if (!s.hidden) { s.hidden = true; s.classList.remove('in', 'whole'); s.style.opacity = s.style.transform = s.style.filter = ''; } return; }
    const near = d > -.1 && !pause(j);
    if (near && s.hidden) { s.hidden = false; s.classList.toggle('whole', d > .02); s.offsetWidth; }
    if (!s.hidden) s.classList.toggle('in', near);
    const f = Math.max(0, d) / out;
    s.style.opacity = f ? 1 - f : ''; s.style.transform = f ? `scale(${1 + f * .55})` : ''; s.style.filter = f ? `blur(${f * 9}px)` : '';
  });
}
/* On the postcard each place has its name; at the end each wish has its star */
const names = been.map((n, i) => { const e = document.createElement('span'); e.textContent = n; $('behind').append(e); return e; });
function pin(e, show, v, dx = 0, dy = 0) {                       // dx 0 = centred underneath; otherwise beside it
  const s = show > .003 && world?.onScreen(v); e.style.opacity = s ? show : 0; e.style.visibility = s ? 'visible' : 'hidden'; if (!s) return;
  const w = e.offsetWidth, x = dx ? s.x + (dx < 0 ? dx - w : dx) : Math.min(innerWidth - w - 10, Math.max(10, s.x - w / 2));
  e.style.transform = `translate(${x}px,${s.y + dy}px)`;
}
function labels() {
  const back = ss(p, DONE - .36, DONE - .2) * (1 - ss(p, DONE + .02, DONE + .16)), near = ss(p, STILL - .12, STILL - .02);
  names.forEach((e, i) => pin(e, back * (p < DONE ? ss(p, DONE - .34 + i * .02, DONE - .22 + i * .02) : 1), world.backAt[i], i % 2 ? 16 : -16, -e.offsetHeight / 2));
  const first = LIST ? 5 : .8, gap = LIST ? .3 : .75;
  hopes.forEach((e, i) => pin(e, near * ss(night, first + i * gap, first + 1 + i * gap), world.wishAt[i], 0, 11));
  drift(near);
}
/* The scribbled list drifts up out of the dark; its lines let go one by one and rise into the sky as stars */
const sheet = $('sheet'); let lines = [];
function drift(near) {
  if (!LIST) return;
  const on = near > .003 && night < 9; sheet.style.visibility = on ? 'visible' : 'hidden'; if (!on) { world.rise(null); return; }
  if (!sheet.firstChild) { const t = hopes.map(e => e.textContent); sheet.append(scribble([], 600, 861), ...t.map((_, i) => scribble(t, 600, 861, null, i))); }
  const h = innerHeight, w = innerWidth, tall = w < h, H = sheet.offsetHeight, W = sheet.offsetWidth, go = ss(night, 0, 2.4), end = ss(night, 2.4, 7.5), skyMid = tall ? Math.min(h * .36, H * .5 + 64) : h * .34;
  const y = h + H * .1 + (skyMid - H / 2 - h - H * .1) * go - end * h * .10, tilt = -9 * (1 - go) + 2.2 * Math.sin(night * .7) * (1 - go * .4) - 3, x = w / 2 - W / 2 + Math.sin(night * .55) * 14 * (1 - go * .5);
  const fade = 1 - ss(night, 4.1, 5.9); hopes.forEach((_, i) => sheet.children[i + 1].style.opacity = 1 - ss(night, 2.3 + i * .3, 3 + i * .3));
  sheet.style.opacity = near * ss(night, 0, .5) * fade; sheet.style.transform = `translate(${x}px,${y}px) rotate(${tilt}deg)`;
  const rad = tilt * Math.PI / 180, cx = x + W / 2, cy = y + H / 2, n = hopes.length;
  lines = hopes.map((_, i) => { const dx = -W * .30, dy = (lineAt(i, n) - .5) * H - 6; return {x: cx + dx * Math.cos(rad) - dy * Math.sin(rad), y: cy + dx * Math.sin(rad) + dy * Math.cos(rad)}; });
  if (night < 8.4) world.rise(lines, hopes.map((_, i) => ss(night, 2.5 + i * .3, 4.4 + i * .3))); else world.rise(null);
}

/* Fit each text to the screen (smaller type before scrolling), and see how much sky is left above it for the lantern */
const room = stops.map(() => .31), sky = stops.map(() => .5), card = {x0: .1, x1: .9, y0: .1, y1: .7};
function measure() {
  if (!walkMode()) return;
  stops.forEach((s, j) => {
    const was = s.hidden; s.hidden = false; s.classList.remove('scrolls', 'long'); s.style.fontSize = '';
    if (j === DONE) { const b = s.querySelector('.window').getBoundingClientRect(); card.x0 = b.left / innerWidth; card.x1 = b.right / innerWidth; card.y0 = b.top / innerHeight; card.y1 = b.bottom / innerHeight; }
    else if (j) {
      if (s.id !== 'trips' && (s.offsetHeight > innerHeight * .47 || s.classList.contains('wide'))) s.classList.add('long');
      const over = () => { s.style.maxHeight = 'none'; const full = s.offsetHeight; s.style.maxHeight = ''; return full > s.offsetHeight + 2; };
      for (const px of s.id === 'trips' ? [24, 22, 20, 18, 17, 16, 15, 14, 13, 12] : [16, 15, 14]) { if (!over()) break; s.style.fontSize = px + 'px'; }
      if (over()) s.classList.add('scrolls');
      const top = 1 - (s.offsetHeight + 112) / innerHeight;             // portrait: how much sky is left above the words
      sky[j] = top; room[j] = Math.min(.31, Math.max(.13, top - .13));
    }
    s.hidden = was;
  });
}
/* Keyboard users can tab into a text that needs scrolling */
const tabbable = () => stops.forEach(s => s.classList.contains('scrolls') ? s.tabIndex = 0 : s.removeAttribute('tabindex'));

/* ---------- Moving ----------
   One action, one stop. While a glide is under way, more of the same is ignored, and the opposite turns us round. */
const panel = () => document.querySelector('dialog[open]');
let focused = null, want = null;            // the button someone pressed, so keyboard users keep their place; a further stop the browser's buttons asked for
function glide(dest) {
  const turning = walking, dir = Math.sign(dest - p);
  if (!turning) { left = at(); focused = [$('go'), $('back')].find(b => b === document.activeElement) || null; }
  unhush(); from = p; to = dest; began = performance.now(); walking = true; $('bar').classList.add('gliding');
  if (dir < 0 && dest === RAIN && !turning) { spoken = true; thin = .5; }                       // coming back to the rain: words and weather already there
  if (dir > 0 && dest === RAIN && !turning) { spoken = false; thin = 0; }
  lasts = turning ? Math.max(1, BACK * Math.abs(dest - p)) : dir < 0 ? BACK : forward(dest);
  pacing = dir > 0 && !turning && dest === THINGS[0]?.j ? steady : ease;
  if (!world) { p = to; arrive(); }
}
function step(dir) {
  if (!walkMode() || jumping || panel()) return;
  if (walking) {
    const going = Math.sign(to - left);
    if (dir !== going) { const back = left; left = to; want = null; glide(back); }
    else if (dir > 0 && to === RAIN && !spoken && RAIN - p < .03) speak();                    // a tap just as we stop in the rain
    return;
  }
  if (dir > 0 && pause(at())) { speak(); return; }
  const dest = at() + dir; if (dest < 0 || dest > LAST) return;
  want = null; if (dir > 0 && dest === PART && world && !world.ready) jump(dest, true); else glide(dest);
}
/* Jumping further than one stop goes through a breath of mist rather than racing past everything */
function jump(dest, far = false) {
  if (!walkMode()) { stops[dest].scrollIntoView(); return; }
  if (jumping || (!walking && dest === at())) return;
  if (!far && !walking && Math.abs(dest - at()) === 1) { want = null; glide(dest); return; }
  jumping = true; walking = false; want = null; unhush(); $('veil').classList.add('on'); $('bar').classList.add('gliding');
  setTimeout(async () => {
    if (dest >= PART && world && !world.ready) await world.packed.catch(() => {});
    p = to = left = dest; spoken = false; thin = 0; stops.forEach(s => { s.hidden = true; s.classList.remove('in', 'whole'); s.style.opacity = s.style.transform = s.style.filter = ''; });
    world?.settle(p); jumping = false; arrive(); $('veil').classList.remove('on');
  }, 600);
}
let landed = -1e9;                      // when we last stopped
function arrive() {
  walking = false; p = to; landed = performance.now(); if (p !== RAIN) { spoken = false; unhush(); } words();
  stops[p].scrollTop = 0;
  if (want !== null && want !== p) { glide(p + Math.sign(want - p)); return; }
  want = null;
  if (pause(p)) { mark(p); $('back').hidden = false; hush(); } else { controls(); announce(); }
  remember();
}
function controls() {
  const s = stops[at()], end = at() === LAST;
  $('bar').classList.remove('gliding');
  $('go').textContent = at() ? s.dataset.next || 'Walk on' : 'Climb with me';
  $('go').hidden = end; $('back').hidden = !at();
  if (focused) { (focused.hidden ? (end ? $('back') : $('go')) : focused).focus({preventScroll: true}); focused = null; }
  mark(at());
}

/* ---------- The browser's own back and forward buttons ----------
   One press is one stop, the same as every other way of moving; with a panel open, Back closes the panel.
   The history simply holds at least as many entries as we have walked stops, numbered by n. We never press the
   browser's Back ourselves: Chrome skips entries made before someone has clicked, which could throw them off the site. */
const address = j => location.pathname + location.search + (j ? '#' + stops[j].id : '');
let depth = history.state?.n || 0;
function remember() {
  if (!walkMode() || panel()) return;
  while (depth < p) { depth++; history.pushState({n: depth}, '', address(depth)); }
  history.replaceState({n: depth}, '', address(p));
}
addEventListener('popstate', e => {
  const open = panel(), n = e.state?.n;
  if (n === undefined) {                                                                      // someone typed a new #stop in the address bar
    if (!walkMode()) return;
    const j = Math.max(0, stops.findIndex(s => '#' + s.id === location.hash)); depth = 0; history.replaceState({n: 0}, '', location.href); open?.close(); jump(j); return;
  }
  const moved = n - depth; depth = n;
  if (open) { open.close(); return; }
  if (!walkMode() || jumping || !moved) return;
  if (moved < 0 && !p && !walking) { history.go(-(n + 1)); return; }                          // Back at the opening leaves, as it should
  const target = Math.min(LAST, Math.max(0, (want ?? (walking ? to : p)) + moved));           // several quick presses: each stop in turn, none skipped
  if (walking && target === to) return;
  want = target;
  if (!walking) { if (want !== p) glide(p + Math.sign(want - p)); }
  else if (Math.sign(target - p) !== Math.sign(to - p)) { const back = left; left = to; glide(back); }
});

/* ---------- Panels: 10-second version, contact, chapters. Closing one leaves us exactly where we were. ---------- */
function show(id) { const d = $(id); if (panel()) return; d.showModal(); depth++; history.pushState({n: depth}, '', location.href); }
for (const d of document.querySelectorAll('dialog')) {
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  d.addEventListener('close', () => { armed = false; lastWheel = performance.now(); if (!walking && !jumping) remember(); });
}
document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => show(b.dataset.open));
document.querySelector('.closer').onclick = () => $('touch').close();
$('quick').onclick = () => show('cv'); $('shut').onclick = () => $('cv').close();

/* ---------- The progress marker and chapter list ---------- */
const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), TRIP = find('trips'), DETOUR = find('detour');
$('dots').innerHTML = stops.map((s, j) => `<i${j === PART ? ' data-part' : ''}></i>`).join('');
/* Four parts. Each heading goes to the start of its part, and each line under it goes straight there. */
const group = (title, js) => js.length ? `<section><h3><a href="#${stops[js[0]].id}" data-j="${js[0]}">${title}</a></h3>` + (js.length > 1 || title !== 'Contact' ? '<ol>' + js.map(j => `<li><a class="to" href="#${stops[j].id}" data-j="${j}">${esc(stops[j].dataset.menu || stops[j].dataset.title)}</a></li>`).join('') + '</ol>' : '') + '</section>' : '';
$('places').innerHTML = group('Chapters', stops.map((_, j) => j).filter(j => j < CONTACT && j !== DETOUR)) + '<div>' + group('The bag', THINGS.filter(o => o.kind !== 'trips').map(o => o.j)) + group('Travels', [DETOUR, TRIP, DONE, STILL].filter(j => j >= 0)) + group('Contact', [CONTACT]) + '</div>';
function mark(n) {
  [...$('dots').children].forEach((d, j) => { d.className = j === n ? 'here' : j < n ? 'past' : ''; });
  $('where').textContent = `${stops[n].dataset.title}. Stop ${n + 1} of ${stops.length}. Jump to a chapter`;
  $('places').querySelectorAll('a').forEach(a => +a.dataset.j === n && (a.className || n === CONTACT) ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current'));
}
$('marker').onclick = () => { show('map'); $('places').querySelector('[aria-current]')?.focus(); };
$('places').onclick = e => {
  const a = e.target.closest('a'); if (!a) return; e.preventDefault(); $('map').close();
  jump(+a.dataset.j);
};
$('summit').onclick = () => jump(VIEW);

/* ---------- Tap, scroll, swipe, arrow keys ---------- */
$('go').onclick = () => step(1); $('back').onclick = () => step(-1);
$('world').addEventListener('click', e => {
  if (!walking && performance.now() - landed < 700 && !pause(at())) return;                       // a leftover tap from the last glide
  const b = $('bar').getBoundingClientRect(); if (!p && e.clientY > b.top - 12) return;           // at the opening, the empty place where Back was does nothing
  step(1);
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
addEventListener('touchstart', e => { const f = e.touches[0]; touch = e.touches.length === 1 ? {x: f.clientX, y: f.clientY, up: canScroll(e.target, -1), down: canScroll(e.target, 1)} : null; }, {passive: true});
addEventListener('touchend', e => {
  if (!touch || !walkMode()) return;
  const f = e.changedTouches[0], dy = touch.y - f.clientY, dx = touch.x - f.clientX, held = dy > 0 ? touch.down : touch.up; touch = null;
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
/* Until there is a cv.pdf, visitors don't see a button that leads nowhere; in ?preview it says what is missing */
fetch('cv.pdf', {method: 'HEAD'}).then(r => r.ok, () => true).then(ok => { if (!ok) document.querySelectorAll('.cv').forEach(e => { if (!PREVIEW) e.remove(); else (e.querySelector('a') || e).textContent = 'Download my CV (cv.pdf is missing)'; }); });

/* ---------- Without 3D: an ordinary page with all the words ---------- */
function plain() {
  const n = at(), was = walkMode(); root.classList.remove('walk'); $('world').remove(); walking = jumping = false; unhush();
  stops.forEach(s => { s.hidden = false; s.style.cssText = ''; s.classList.remove('scrolls', 'long', 'in', 'whole'); s.removeAttribute('tabindex'); });
  stops[STILL].querySelector('h2').after($('wishes'));
  hopes.forEach(e => e.style.cssText = ''); $('sheet').remove();
  document.querySelectorAll('.step').forEach(b => b.hidden = true); $('veil').remove();
  const seen = () => { let n = 0; stops.forEach((s, j) => { if (s.getBoundingClientRect().top < innerHeight * .5) n = j; }); if (scrollY + innerHeight > document.body.scrollHeight - 4) n = LAST; mark(n); };
  addEventListener('scroll', seen, {passive: true}); seen();
  if (was && n) stops[n].scrollIntoView();
  else if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

/* ---------- Begin ---------- */
if (!walkMode()) plain();
else {
  const start = Math.max(0, stops.findIndex(s => '#' + s.id === location.hash));
  $('behind').after($('wishes'));                       // in the walk, the wishes belong to the sky rather than to the text
  stops.forEach(s => s.hidden = true); p = to = left = start;
  history.replaceState({n: depth}, '', address(start));
  measure(); tabbable(); document.fonts?.ready.then(() => { measure(); tabbable(); world?.arrange(); });
  if (pause(start)) { $('bar').classList.add('gliding'); mark(start); hush(); } else { controls(); setTimeout(() => { if (!walking) words(); }, start ? 0 : 500); }
  addEventListener('resize', () => { measure(); tabbable(); });
  let mx = 0, my = 0, sx = 0, sy = 0;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } });
  try {
    const late = new Promise((_, no) => setTimeout(() => no(new Error('3D took too long to load')), 20000));
    const hopeText = hopes.map(e => e.textContent), {makeForest} = await Promise.race([import('./forest.js'), late]); late.catch(() => {});
    world = await makeForest($('world'), {begin: start, drawings, hopeText, last: LAST, room, sky, card, view: VIEW, done: DONE, still: STILL, things: THINGS, rain: RAIN, wishes: hopes.length, been: been.length, wide: stops.map(s => s.classList.contains('wide')), trips});
    world.settle(p);
    $('world').addEventListener('webglcontextlost', e => { e.preventDefault(); world.hold = true; plain(); });
    let before = 0, clock = 0, odd = false; const phone = matchMedia('(pointer:coarse)').matches;
    const tick = now => {
      if (world.hold) return; requestAnimationFrame(tick);
      if (phone && !walking && (odd = !odd) && now - before < 24) return;                     // standing still, a phone draws half as often, to save battery
      const dt = Math.min(.05, (now - before) / 1000); if (before && (walking || !phone)) world.pace(now - before); before = now; clock += dt;
      sx += (mx - sx) * .04; sy += (my - sy) * .04;
      if (walking) {
        const x = Math.min(1, Math.max(0, (now - began) / 1000 / lasts)); p = from + (to - from) * pacing(x); words();
        if (to === RAIN && pause(RAIN) && to > left && RAIN - p < .012) hush();               // the quiet starts when the walk feels finished, not a second later
        if (x >= 1) arrive();
      }
      if (spoken) thin = Math.min(1, thin + dt / THIN); else if (Math.abs(p - RAIN) >= 1) thin = 0;
      if (p > STILL - .12) night += dt; else night = 0;
      world.frame(clock, p, sx, sy, weather(p)); labels();
    };
    requestAnimationFrame(tick); $('world').classList.add('on');
    /* For checking screenshots: trail.shot(3) draws stop 3; trail.shot(2.5) draws the middle of a glide;
       {quiet: true} is the rain before the words, {thin: 1} is the rain nearly over, {night: 4} is four seconds into the stars */
    window.trail = {world, stops, trips, get p() { return p; }, get walking() { return walking || jumping; },
      shot(q, t = 8, o = {}) { world.hold = true; walking = false; p = q; to = left = Math.round(q); spoken = !o.quiet && to === RAIN; thin = o.thin || 0; night = o.night ?? 30; words(); mark(to); if (!o.quiet) controls(); world.settle(q); world.frame(t, q, 0, 0, weather(q)); labels(); }};
  } catch (err) { console.warn('3D view unavailable, showing the words as a page.', err); plain(); }
}
