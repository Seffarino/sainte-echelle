// Noyau du kit : grille, aléatoire déterministe, couleurs et constructeur SVG.
// Toutes les coordonnées sont en pixels @1x. L'origine (0,0) est le coin haut-gauche
// de l'EMPRISE de la pièce (sa case sur la grille). Les débords (corniches, flèches,
// ombres portées) vont dans les marges ml/mt/mr/mb, hors emprise.

export const U = 32;             // unité de grille (px @1x)
export const TRAVEE = 4 * U;     // largeur d'une travée : 128 px
export const PILIER = U;         // largeur d'un pilier : 32 px

// Plus on monte, plus les plafonds sont hauts.
export const STRATES = {
  bas_fonds: { nom: 'Les Bas-Fonds', prefixe: 'bf', etage: 4 * U, socle: 3 * U, toit: 2 * U },
  bourg: { nom: 'Le Bourg', prefixe: 'bo', etage: 5 * U, socle: U, toit: 5 * U },
  hauteurs: { nom: 'Les Hauteurs', prefixe: 'ht', etage: 8 * U, socle: 2 * U, toit: 5 * U },
  structures: { nom: 'Structures entre strates', prefixe: 'st' },
};

export const f = v => String(Math.round(v * 100) / 100);

// ---------- Aléatoire déterministe (mulberry32) ----------
export function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function rng(seed) {
  let a = typeof seed === 'number' ? seed >>> 0 : hash(String(seed));
  const next = () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    r: (lo = 0, hi = 1) => lo + (hi - lo) * next(),
    i: (lo, hi) => lo + Math.floor((hi - lo + 1) * next()),
    pick: arr => arr[Math.floor(next() * arr.length)],
    chance: p => next() < p,
    j: (v, amt) => v + (next() * 2 - 1) * amt,
  };
}

// ---------- Couleurs ----------
export function hexRgb(h) {
  h = h.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgbHex([r, g, b]) {
  return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
export function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return rgbHex(A.map((v, i) => v + (B[i] - v) * t));
}
export const clair = (c, t) => mix(c, '#ffffff', t);
export const sombre = (c, t) => mix(c, '#000000', t);
export function varie(c, R, amt) {
  const t = R.r(-amt, amt);
  return t >= 0 ? clair(c, t) : sombre(c, -t);
}

// ---------- Géométrie de base ----------
export const tr = (pts, dx, dy) => pts.map(([x, y]) => [x + dx, y + dy]);
export const rot = (pts, cx, cy, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return pts.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]);
};
export const ech = (pts, cx, cy, sx, sy = sx) => pts.map(([x, y]) => [cx + (x - cx) * sx, cy + (y - cy) * sy]);
export const miroir = (pts, cx) => pts.map(([x, y]) => [2 * cx - x, y]);
export function arc(cx, cy, r, a0, a1, n = 12) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * i / n;
    out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return out;
}
export const chemin = (pts, ferme = true) =>
  'M' + pts.map(([x, y]) => f(x) + ' ' + f(y)).join('L') + (ferme ? 'Z' : '');

// ---------- Constructeur SVG ----------
// o (options de tracé) : fill, stroke, sw, op, tf (transform), clip, filter, rule,
//   cap, join, dash, emi (true | 'seul' | false), ef/es (couleur émissive remplissage/trait).
// emi:true  -> l'élément brille dans la carte émissive (fenêtres éclairées, flammes, vitraux).
// emi:'seul' -> l'élément n'existe que dans la carte émissive (halos).
function attrs(a) {
  let s = '';
  for (const k in a) {
    const v = a[k];
    if (v === undefined || v === null || v === false) continue;
    s += ` ${k}="${typeof v === 'number' ? f(v) : v}"`;
  }
  return s;
}

export class Pic {
  constructor(id, { w, h, ml = 0, mt = 0, mr = 0, mb = 0 }) {
    Object.assign(this, { id, w, h, ml, mt, mr, mb });
    this.defs = [];
    this.racine = [];
    this.pile = [this.racine];
    this.n = 0;
    this.emissif = false;
    this.flous = new Map();
  }
  get W() { return this.w + this.ml + this.mr; }
  get H() { return this.h + this.mt + this.mb; }

  add(tag, a, o = {}) {
    const el = { tag, a, o };
    if (o.emi) this.emissif = true;
    this.pile[this.pile.length - 1].push(el);
    return el;
  }
  rect(x, y, w, h, o = {}) { return this.add('rect', { x, y, width: Math.max(0, w), height: Math.max(0, h), rx: o.rx }, o); }
  poly(pts, o = {}) { return this.add('path', { d: chemin(pts) }, o); }
  pline(pts, o = {}) { return this.add('path', { d: chemin(pts, false) }, { fill: 'none', ...o }); }
  ligne(x1, y1, x2, y2, o = {}) { return this.add('line', { x1, y1, x2, y2 }, { fill: 'none', ...o }); }
  path(d, o = {}) { return this.add('path', { d }, o); }
  cercle(cx, cy, r, o = {}) { return this.add('circle', { cx, cy, r }, o); }
  ellipse(cx, cy, rx, ry, o = {}) { return this.add('ellipse', { cx, cy, rx, ry }, o); }
  g(o, fn) {
    const el = { tag: 'g', a: {}, o, kids: [] };
    if (o.emi) this.emissif = true;
    this.pile[this.pile.length - 1].push(el);
    this.pile.push(el.kids);
    fn();
    this.pile.pop();
    return el;
  }
  uid(p) { return `${this.id}_${p}${this.n++}`; }
  lin(x1, y1, x2, y2, stops) {
    const id = this.uid('l');
    this.defs.push({ k: 'lin', id, x1, y1, x2, y2, stops });
    return `url(#${id})`;
  }
  rad(cx, cy, r, stops) {
    const id = this.uid('r');
    this.defs.push({ k: 'rad', id, cx, cy, r, stops });
    return `url(#${id})`;
  }
  flou(sd) {
    const cle = f(sd);
    if (!this.flous.has(cle)) {
      const id = this.uid('f');
      this.defs.push({ k: 'flou', id, sd });
      this.flous.set(cle, `url(#${id})`);
    }
    return this.flous.get(cle);
  }
  decoupe(fn) {
    const id = this.uid('c');
    const kids = [];
    this.pile.push(kids);
    fn();
    this.pile.pop();
    this.defs.push({ k: 'clip', id, kids });
    return `url(#${id})`;
  }

  // mode : 'couleur' | 'emissif'
  toSVG(mode = 'couleur', echelle = 1) {
    const emiMode = mode === 'emissif';
    const rendu = (el, herite) => {
      const o = el.o || {};
      const emi = o.emi === false ? false : (!!o.emi || herite);
      if (!emiMode && o.emi === 'seul') return '';
      const col = (c, alt) => {
        if (c === undefined || c === null || c === 'none') return c;
        if (!emiMode) return c;
        return emi ? (alt ?? c) : '#000';
      };
      const a = { ...el.a };
      if (el.tag !== 'g') {
        a.fill = col(o.fill ?? (el.tag === 'line' ? 'none' : '#000'), o.ef);
        if (o.stroke) {
          a.stroke = col(o.stroke, o.es);
          a['stroke-width'] = o.sw ?? 1;
          if (o.cap) a['stroke-linecap'] = o.cap;
          if (o.join) a['stroke-linejoin'] = o.join;
          if (o.dash) a['stroke-dasharray'] = o.dash;
        }
        if (o.rule) { a['fill-rule'] = o.rule; a['clip-rule'] = o.rule; }
      }
      if (o.op !== undefined && o.op !== 1) a.opacity = o.op;
      if (o.tf) a.transform = o.tf;
      if (o.filter) a.filter = o.filter;
      if (o.clip) a['clip-path'] = o.clip;
      if (el.tag === 'g') return `<g${attrs(a)}>${el.kids.map(k => rendu(k, emi)).join('')}</g>`;
      return `<${el.tag}${attrs(a)}/>`;
    };
    const arrets = s => s.map(([o, c, a = 1]) =>
      `<stop offset="${f(o)}" stop-color="${c}"${a !== 1 ? ` stop-opacity="${f(a)}"` : ''}/>`).join('');
    const defs = this.defs.map(d => {
      if (d.k === 'lin') return `<linearGradient id="${d.id}" gradientUnits="userSpaceOnUse" x1="${f(d.x1)}" y1="${f(d.y1)}" x2="${f(d.x2)}" y2="${f(d.y2)}">${arrets(d.stops)}</linearGradient>`;
      if (d.k === 'rad') return `<radialGradient id="${d.id}" gradientUnits="userSpaceOnUse" cx="${f(d.cx)}" cy="${f(d.cy)}" r="${f(d.r)}">${arrets(d.stops)}</radialGradient>`;
      if (d.k === 'flou') return `<filter id="${d.id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${f(d.sd)}"/></filter>`;
      if (d.k === 'clip') return `<clipPath id="${d.id}">${d.kids.map(k => rendu(k, false)).join('')}</clipPath>`;
      return '';
    }).join('');
    const W = this.W, H = this.H;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${f(W * echelle)}" height="${f(H * echelle)}" viewBox="${f(-this.ml)} ${f(-this.mt)} ${f(W)} ${f(H)}">`
      + (defs ? `<defs>${defs}</defs>` : '')
      + this.racine.map(el => rendu(el, false)).join('')
      + '</svg>';
  }
}
