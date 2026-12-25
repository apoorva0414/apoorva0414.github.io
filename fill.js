/* Puts content.js into the page before the walk begins. You should not need to edit this: edit content.js.
   A mistake in content.js never breaks the site: the walk goes on without those parts, and ?preview says so. */
export const PREVIEW = /[?&]preview\b/.test(location.search);
const EVERYWHERE = ['Japan', 'Spain', 'Seychelles', 'Bali', 'Turkey', 'Thailand', 'South Korea', 'Langkawi'];     // only used if content.js can't be read

const NAMES = {cup: 'Coffee cup', sketchbook: 'Sketchbook', passport: 'Passport', heels: 'Kitten heels', list: 'Scribbled list'};

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const unwritten = s => !s?.trim() || /^your .{1,40} here$/i.test(s.trim());
/* What to show for a text: the words, or in preview the obvious placeholder, or nothing */
const text = (s, stand) => !unwritten(s) ? s.trim() : PREVIEW ? s?.trim() || stand : '';
const file = f => /[/:]/.test(f) ? f : 'photos/' + f;
const shown = o => o?.ready === true || PREVIEW;

export async function fillIn() {
  const $ = id => document.getElementById(id), trouble = []; let c = {};
  try { c = await import('./content.js'); }
  catch (err) { console.warn('content.js could not be read, so its parts are left out.', err); trouble.push('content.js has a typo, so nothing from it is showing. Look for a missing comma or quote mark.'); }

  /* A human detail for each career chapter, just above what went into the backpack */
  for (const [title, d] of Object.entries(c.humanDetails || {})) {
    const s = [...document.querySelectorAll('main .stop')].find(s => s.dataset.title === title), words = shown(d) && text(d.text, 'Your human detail here');
    if (!s) trouble.push(`There is no chapter called "${title}".`); else if (words) s.querySelector('.pack').before(el('p', 'human', words));
  }

  /* The one trip on the way up */
  const cards = [], t = c.detour;
  if (t?.place && shown(t)) {
    const name = t.place.trim(), line = text(t.caption, 'Your line here'), story = text(t.story, 'Your story here'), coffee = text(t.coffee, '');
    const photos = (t.photos || []).filter(Boolean).slice(0, 5).map(f => ({src: file(f), name}));
    if (PREVIEW) while (photos.length < 5) photos.push({src: '', name});
    if (photos.length || line || story) {
      const box = el('section', 'stop soft trip'); box.id = 'detour'; box.dataset.title = name;
      if (!unwritten(t.note)) box.append(el('p', 'note', t.note.trim()));
      box.append(el('h2', '', name)); if (line) box.append(el('p', 'lead', line)); if (story) box.append(el('p', '', story));
      if (coffee) { const p = el('p', 'pack', 'Coffee: '); p.append(el('b', '', coffee)); box.append(p); }
      box.append(pictures(photos, unwritten(t.caption) ? '' : t.caption.trim())); $('base').after(box); cards.push({box, name, photos});
    }
  }

  /* The bag. Fewer than two objects ready: no bag, and no invitation to it. */
  const order = ['cup', 'sketchbook', 'passport', 'heels', 'list'], things = [], drawings = [];
  for (const kind of order) { const o = c.bag?.[kind], words = o && shown(o) && text(o.text, 'Your story here'); if (words) things.push({kind, line: o.line, words}); }
  if (things.length >= 2 || PREVIEW && things.length) {
    let spot = $('contact'); spot.dataset.next = c.invitation || 'Open the bag';
    const put = (id, title, menu, ...inside) => { const box = el('section', 'stop soft thing'); box.id = id; box.dataset.title = title; box.dataset.menu = menu; box.dataset.thing = id; box.append(...inside); spot.after(box); spot = box; return box; };
    for (const o of things) {
      const box = put(o.kind, o.line, NAMES[o.kind], el('h2', '', o.line), el('p', '', o.words));
      { const im = el('img', 'still'); im.alt = ''; im.loading = 'lazy'; im.width = 900; im.height = 675; im.src = `assets/bag/${o.kind}.jpg`; box.append(im); }      // the object itself, for the page without 3D
      if (o.kind === 'sketchbook') {
        drawings.push(...(c.bag.sketchbook.drawings || []).filter(Boolean).map(f => ({src: file(f)}))); if (PREVIEW) while (drawings.length < 4) drawings.push({src: ''});
        if (drawings.length) box.append(pictures(drawings.map((d, i) => ({src: d.src, name: `Attempt ${i + 1}`})), '', 'Drawing'));
      }
      if (o.kind === 'passport') { const post = (c.trips || []).filter(t => t?.place && shown(t)).map(postcard).filter(Boolean); if (post.length) { const ul = el('ul', 'spread'); ul.append(...post); put('trips', 'My trips', 'My trips', el('h2', 'sr', 'My trips'), ul).classList.remove('soft'); } }
    }
  }

  if (c.wishes?.length) $('wishes').replaceChildren(...c.wishes.map(w => el('li', '', w)));
  const hand = text(c.postcard, 'Your postcard line here'); if (hand) $('hand').textContent = hand; else $('hand').remove();
  const been = [...(c.trips || []), c.detour].map(t => t?.place?.trim()).filter(Boolean);
  if (PREVIEW) { const tag = el('p', 'previewing', trouble.join(' ') || 'Preview'); if (trouble.length) tag.classList.add('trouble'); document.body.append(tag); }
  else trouble.forEach(t => console.warn(t));
  return {cards, drawings, been: been.length ? been : EVERYWHERE};
}

/* The photos as ordinary pictures, for the page without 3D */
function pictures(photos, caption, what = 'Photo') {
  const box = el('div', 'pictures');
  for (const p of photos) {
    if (!p.src) { box.append(el('span', 'blank', `${what}: ${p.name}`)); continue; }
    const im = el('img'); im.loading = 'lazy'; im.alt = caption ? `${p.name}. ${caption}` : p.name; im.src = p.src;
    im.onerror = () => PREVIEW ? im.replaceWith(el('span', 'blank', `${what} missing: ${p.src}`)) : im.remove(); box.append(im);
  }
  return box;
}

/* One trip as a postcard: photos, a stamp with the place on it, and a handwritten line. Large ones have room for several photos. */
function postcard(t) {
  const name = t.place.trim(), large = t.size === 'large', card = el('li', 'card ' + (large ? 'large' : 'small')), shots = el('div', 'shots'), line = text(t.caption, `Your ${name} line here`);
  const moments = (t.moments || []).filter(m => m?.name).map(m => ({src: m.photo ? file(m.photo) : '', name: m.name, line: text(m.line, `Your ${m.name} line here`)}));
  const photos = moments.length ? moments : (t.photos || []).filter(Boolean).slice(0, large ? 4 : 1).map(f => ({src: file(f), name}));
  if (PREVIEW && !moments.length) while (photos.length < (large ? 3 : 1)) photos.push({src: '', name});
  const pics = photos.filter(p => p.src || p.line || PREVIEW); if (!pics.length && !line) return null;
  shots.dataset.n = pics.length; if (moments.length) shots.classList.add('cities');
  for (const p of pics) {
    const f = el('figure'); if (p.src) { const im = el('img'); im.alt = p.name; im.decoding = 'async'; im.src = p.src; im.onerror = () => PREVIEW ? im.replaceWith(el('span', 'blank', 'Missing: ' + p.src.replace('photos/', ''))) : im.remove(); f.append(im); } else if (PREVIEW) f.append(el('span', 'blank', 'Photo'));
    if (moments.length) { const cap = el('figcaption', '', ''); cap.append(el('b', '', p.name)); if (p.line) cap.append(' ', el('span', '', p.line)); f.append(cap); }
    shots.append(f);
  }
  if (pics.length) card.append(shots);
  const foot = el('div', 'foot'); foot.append(el('h3', '', name)); if (!unwritten(t.note)) foot.append(el('p', 'on', t.note.trim())); if (line) foot.append(el('p', 'hand', line)); card.append(foot);
  const stamp = el('span', 'stamp'); stamp.append(el('i', '', name)); stamp.setAttribute('aria-hidden', 'true'); stamp.style.setProperty('--fit', Math.min(1, 5.4 / Math.max(...name.split(/\s+/).map(w => w.length))).toFixed(2)); card.append(stamp); return card;
}
