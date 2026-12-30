/* Puts content.js into the page before the walk begins. You should not need to edit this: edit content.js.
   A mistake in content.js never breaks the site: the walk goes on without those parts, and ?preview says so. */
export const PREVIEW = /[?&]preview\b/.test(location.search);
const NAMES = {tumbler: 'Tumbler', ghungroo: 'Ghungroo', passport: 'Passport', list: 'Scribbled list'};
const POSTS = {'The spark': 'spark', 'The steep bit and The side path': 'early', 'First camp': 'camp', 'The long ridge': 'ridge', 'The teahouse and Base camp': 'table', 'The last climb': 'last'};

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const unwritten = s => !s?.trim() || /^your .{1,40} here$/i.test(s.trim());
/* What to show for a text: the words, or in preview the obvious placeholder, or nothing */
const text = (s, stand) => !unwritten(s) ? s.trim() : PREVIEW ? s?.trim() || stand : '';
const file = f => /[/:]/.test(f) ? f : 'photos/' + f;
const shown = o => o?.ready === true || PREVIEW;

let keep = {};
export async function fillIn() {
  const $ = id => document.getElementById(id), trouble = []; let c = {};
  try { c = await import('./content.js'); }
  catch (err) { console.warn('content.js could not be read, so its parts are left out.', err); trouble.push('content.js has a typo, so nothing from it is showing. Look for a missing comma or quote mark.'); }

  keep = c.keep || {};
  /* Photos for the lantern posts: up to four at each stop, on one or two prints */
  const hung = [], hang = (box, name, list, about, trip) => {
    const photos = (list || []).filter(Boolean).slice(0, 4).map(f => ({src: file(f), name}));
    if (PREVIEW) while (photos.length < 2) photos.push({src: '', name});
    if (!photos.length) return; const pics = pictures(photos, about?.trim()), act = box.querySelector('.act'); act ? act.before(pics) : box.append(pics); if (about?.trim()) box.dataset.about = about.trim(); hung.push({box, name, photos, trip});
  };
  for (const [name, d] of Object.entries(c.climbPhotos || {})) {
    if (!POSTS[name]) trouble.push(`There is no stop called "${name}".`); else if (shown(d)) hang($(POSTS[name]), name, d.photos, d.about);
  }

  /* The one trip on the way up */
  const t = c.detour;
  if (t?.place && shown(t)) {
    const name = t.place.trim(), line = text(t.caption, 'Your line here'), story = text(t.story, 'Your story here');
    if (PREVIEW || line || story || t.photos?.some(Boolean)) {
      const box = el('section', 'stop trip'); box.id = 'detour'; box.dataset.title = name;
      if (!unwritten(t.note)) box.append(el('p', 'note', t.note.trim()));
      box.append(el('h2', '', name)); if (line) box.append(el('p', 'lead', line)); if (story) box.append(el('p', '', story));
      $('table').after(box); hang(box, name, t.photos, unwritten(t.caption) ? '' : t.caption.trim(), true);
    }
  }

  /* The bag: three stops, two things on each. Fewer than two things ready: no bag, no way in to it, and no backpack at the start. */
  const bag = c.bag || {}, wishes = [...(c.done || []).filter(Boolean).map(t => ({t, done: true})), ...(c.wishes || []).filter(Boolean).map(t => ({t}))], posts = (c.trips || []).filter(t => t?.place && shown(t)).map(postcard).filter(Boolean);
  const paras = (t, stand) => [t ?? ''].flat().map((q, i) => text(q, i ? '' : stand)).filter(Boolean), words = {tumbler: paras(bag.tumbler?.text, 'Your tumbler story here'), ghungroo: paras(bag.ghungroo?.text, 'Your ghungroo story here'), passport: paras(bag.passport?.text, '')};
  const out = kind => bag[kind] && (kind === 'passport' ? posts.length > 0 : shown(bag[kind]) && (kind === 'list' ? wishes.length > 0 : words[kind].length > 0));
  const open = Object.keys(NAMES).filter(out).length >= 2; let spot = $('summit');
  if (open) [['tumbler', 'ghungroo'], ['passport'], ['list']].forEach((pair, i) => {
    const kinds = pair.filter(out); if (!kinds.length) return;
    const box = el('section', 'stop pair'); box.id = 'bag' + (i + 1); box.dataset.title = kinds.map(k => bag[k].line).join(', and '); spot.after(box); spot = box;
    for (const kind of kinds) {
      const half = el('div', 'half'), say = el('div', 'words'), im = el('img', 'still'), where = el('div', 'spot'); half.id = kind; half.dataset.menu = NAMES[kind]; where.dataset.kind = kind;
      im.alt = ''; im.loading = 'lazy'; im.width = 900; im.height = 675; im.src = `assets/bag/${kind}.jpg`;      // the thing itself, for the page without 3D
      say.append(el('h2', '', bag[kind].line)); say.append(...(words[kind] || []).map(w => el('p', '', w)));
      if (kind === 'list') { const ul = el('ul', 'wishes'); ul.append(...wishes.map(w => { const li = el('li'); if (w.done) li.append(el('span', 'unseen', 'Done: '), el('s', '', w.t)); else li.append(w.t); return li; })); say.append(ul); }      // the same words as in the notebook, for screen readers and the page without 3D
      half.append(where, im, say); box.append(half);
      if (kind === 'passport') { const side = el('div', 'half trips'), ul = el('ul', 'spread'); side.id = 'trips'; side.dataset.menu = 'My trips'; ul.setAttribute('aria-label', 'My trips'); ul.append(...posts); side.append($('album').content.cloneNode(true), ul); box.append(side); }
    }
    box.classList.toggle('solo', box.children.length === 1);
  });
  if (open) spot.append($('ending').content.cloneNode(true)); else $('peek').remove();

  if (PREVIEW) { const tag = el('p', 'previewing', trouble.join(' ') || 'Preview'); if (trouble.length) tag.classList.add('trouble'); document.body.append(tag); }
  else trouble.forEach(t => console.warn(t));
  const prints = (c.trips || []).filter(t => t?.place && shown(t)).flatMap(t => {
    const name = t.place.trim(), many = (t.moments || []).filter(m => m?.name && m.photo), all = many.length ? many.map(m => ({src: file(m.photo), city: m.name, line: text(m.line, `Your ${m.name} line here`)})) : [{all: (t.photos || []).filter(Boolean).slice(0, 4).map(file)}].filter(p => p.all.length);
    const part = src => ({src, keep: keep[src.replace('photos/', '')] || '50% 50%'});
    return all.map(p => ({...p, shots: (p.all || [p.src]).map(part), name, note: unwritten(t.note) ? '' : t.note.trim(), caption: text(t.caption, `Your ${name} line here`)}));
  });
  return {hung, wishes, open, prints, pace: Number(c.secondsPerPhoto) || 2};
}

/* The photos as ordinary pictures, for the page without 3D */
function pictures(photos, about) {
  const box = el('div', 'pictures');
  for (const p of photos) {
    if (!p.src) { box.append(el('span', 'blank', 'Your photo here')); continue; }
    const im = el('img'); im.loading = 'lazy'; im.alt = about || p.name; im.src = p.src;
    im.onerror = () => PREVIEW ? im.replaceWith(el('span', 'blank', `Photo missing: ${p.src}`)) : im.remove(); box.append(im);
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
    const f = el('figure'); if (p.src) { const im = el('img'); im.alt = p.name; im.decoding = 'async'; im.loading = 'lazy'; if (keep[p.src.replace('photos/', '')]) im.style.objectPosition = keep[p.src.replace('photos/', '')]; im.src = p.src; im.onerror = () => PREVIEW ? im.replaceWith(el('span', 'blank', 'Missing: ' + p.src.replace('photos/', ''))) : im.remove(); f.append(im); } else if (PREVIEW) f.append(el('span', 'blank', 'Photo'));
    if (moments.length) { const cap = el('figcaption', '', ''); cap.append(el('b', '', p.name)); if (p.line) cap.append(' ', el('span', '', p.line)); f.append(cap); }
    shots.append(f);
  }
  if (pics.length) card.append(shots);
  const foot = el('div', 'foot'); foot.append(el('h3', '', name)); if (!unwritten(t.note)) foot.append(el('p', 'on', t.note.trim())); if (line) foot.append(el('p', 'hand', line)); card.append(foot);
  const stamp = el('span', 'stamp'); stamp.append(el('i', '', name)); stamp.setAttribute('aria-hidden', 'true'); stamp.style.setProperty('--fit', Math.min(1, 5.4 / Math.max(...name.split(/\s+/).map(w => w.length))).toFixed(2)); card.append(stamp);
  const more = el('button', 'enlarge'); more.setAttribute('aria-label', `${name}: make this postcard bigger`); more.setAttribute('aria-haspopup', 'dialog'); card.append(more); return card;
}
