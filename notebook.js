/* What is written in the notebook, and where on its pages. The same layout is used twice: painted on the 3D pages while the
   notebook moves, and laid over them as real text once it lies still, so the handwriting is always sharp. */
const W = 1000, INK = '#0b1434', FONT = '"Caveat",cursive', LEFT = 120, WIDE = 850, svgNS = 'http://www.w3.org/2000/svg';
const pen = document.createElement('canvas').getContext('2d');
const wrap = (items, px) => { pen.font = `500 ${px}px ${FONT}`; return items.map(o => { const out = []; let line = ''; for (const w of o.t.split(' ')) { const next = line ? line + ' ' + w : w; if (line && pen.measureText(next).width > WIDE) { out.push(line); line = w; } else line = next; } out.push(line); return out.map((t, i) => ({t, first: !i, done: o.done, w: pen.measureText(t).width})); }); };
/* The largest handwriting that fits, with a few empty lines left at the end: this list is never finished */
export function layout(items, tall) {
  const H = tall ? 1430 : 1250, top = tall ? 125 : 70, spare = tall ? 1.6 : 2.6;
  for (let px = 110; px > 20; px -= 1) {
    const step = px * 1.08, rows = Math.floor((H - top - 30) / step), all = wrap(items, px), n = a => a.flat().length;
    let cut = tall ? 0 : -1; if (!tall) for (let i = 1; i < all.length; i++) if (n(all.slice(0, i)) <= rows - .5 && n(all.slice(i)) <= rows - spare) { cut = i; break; }
    if (cut < 0 || tall && n(all) > rows - spare) continue;
    const pages = (tall ? [all] : [all.slice(0, cut), all.slice(cut)]).map((p, n) => p.flat().map((l, i) => ({...l, x: LEFT - (tall || n ? 0 : 38) + (i * 37 % 9) - 4, y: top + (i + 1) * step - px * .16})));
    return {W, H, px, step, top, rows, pages, tall};
  }
}
const dash = (l, px) => `M${l.x - px * .62} ${l.y - px * .24}L${l.x - px * .27} ${l.y - px * .27}`;
const strike = (l, px) => { const y = l.y - px * .23; return `M${l.x - px * .12} ${y + px * .06}C${l.x + l.w * .3} ${y - px * .09} ${l.x + l.w * .62} ${y + px * .1} ${l.x + l.w + px * .14} ${y - px * .06}`; };
/* On the 3D page */
export function paint(L, n, k, paper, inked) {
  const c = document.createElement('canvas'); c.width = L.W * k; c.height = L.H * k; const g = c.getContext('2d'); g.drawImage(paper, 0, 0, c.width, c.height); g.scale(k, k);
  g.strokeStyle = 'rgba(52,84,140,.46)'; g.lineWidth = 2.2; for (let i = 1; i <= L.rows; i++) { const y = L.top + i * L.step; g.beginPath(); g.moveTo(0, y); g.lineTo(L.W, y); g.stroke(); }
  g.fillStyle = 'rgba(28,18,10,.85)'; for (let i = 0; i < 17; i++) { const f = (i + .5) / 17; g.beginPath(); if (L.tall) g.arc(f * L.W, 38, 13, 0, 7); else g.arc(n ? 30 : L.W - 30, f * L.H, 13, 0, 7); g.fill(); }
  if (inked) { g.fillStyle = g.strokeStyle = INK; g.lineCap = 'round'; g.font = `500 ${L.px}px ${FONT}`; g.lineWidth = L.px * .06;
    for (const l of L.pages[n]) { g.globalAlpha = l.done ? .72 : 1; g.fillText(l.t, l.x, l.y); if (l.first) g.stroke(new Path2D(dash(l, L.px))); g.globalAlpha = 1; if (l.done) g.stroke(new Path2D(strike(l, L.px))); } }
  return c;
}
/* Over it, as real text */
export function sheet(L, n) {
  const s = document.createElementNS(svgNS, 'svg'), add = (tag, at, text) => { const e = document.createElementNS(svgNS, tag); for (const k in at) e.setAttribute(k, at[k]); if (text) e.textContent = text; s.append(e); };
  s.setAttribute('viewBox', `0 0 ${L.W} ${L.H}`); s.setAttribute('aria-hidden', 'true'); s.classList.add('sheet'); s.style.width = SHEET + 'px'; s.style.height = SHEET * L.H / L.W + 'px';
  for (const l of L.pages[n]) {
    add('text', {x: l.x, y: l.y, 'font-size': L.px, fill: INK, 'font-weight': 500, opacity: l.done ? .72 : 1}, l.t);
    const line = {fill: 'none', stroke: INK, 'stroke-width': L.px * .06, 'stroke-linecap': 'round'};
    if (l.first) add('path', {...line, d: dash(l, L.px), opacity: l.done ? .72 : 1}); if (l.done) add('path', {...line, d: strike(l, L.px)});
  }
  return s;
}
export const SHEET = 400;
/* The CSS transform that lays a flat w by h box onto four points: top left, top right, bottom right, bottom left */
export function onto([a, b, c, d], w, h) {
  const dx1 = b.x - c.x, dx2 = d.x - c.x, sx = a.x - b.x + c.x - d.x, dy1 = b.y - c.y, dy2 = d.y - c.y, sy = a.y - b.y + c.y - d.y, det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det, i = (dx1 * sy - sx * dy1) / det, f = v => +v.toFixed(8);
  return `matrix3d(${[(b.x - a.x + g * b.x) / w, (b.y - a.y + g * b.y) / w, 0, g / w, (d.x - a.x + i * d.x) / h, (d.y - a.y + i * d.y) / h, 0, i / h, 0, 0, 1, 0, a.x, a.y, 0, 1].map(f).join()})`;
}
