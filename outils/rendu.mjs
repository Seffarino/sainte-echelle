// Rendu navigateur : rastérisation des pièces (SVG → canvas), scène de démonstration
// (jour / nuit, carte émissive composée en additif) et planches contact.
import { PIECES, STRATES, U } from './kit/index.mjs';
import { def } from './kit/assemblage.mjs';
import { rng } from './kit/core.mjs';

export function toile(l, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(l));
  c.height = Math.max(1, Math.round(h));
  return c;
}

export function chargerSVG(svg) {
  return new Promise((ok, ko) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => ko(new Error('SVG illisible'));
    img.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  });
}

// Rastérise une pièce construite (Pic) à l'échelle e, en couleur ou en émissif.
export async function rasteriser(pic, mode, e) {
  const img = await chargerSVG(pic.toSVG(mode, e));
  const c = toile(pic.W * e, pic.H * e);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

const cache = new Map();
export async function rasterPiece(id, mode, e) {
  const cle = `${id}|${mode}|${e}`;
  if (!cache.has(cle)) cache.set(cle, (async () => rasteriser(def(id).construire(), mode, e))());
  return cache.get(cle);
}

// Dessine un placement (coin haut-gauche d'emprise en x, y) ; flip = miroir autour de l'emprise.
function dessiner(ctx, img, d, pl, e) {
  const { w, ml = 0, mt = 0 } = d.dims;
  const x = pl.x * e, y = pl.y * e;
  if (!pl.flip) { ctx.drawImage(img, x - ml * e, y - mt * e); return; }
  ctx.save();
  ctx.translate(2 * x + w * e, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(img, x - ml * e, y - mt * e);
  ctx.restore();
}

// ---------- décor procédural ----------
// densité du décor proportionnelle à la largeur (1 pour les scènes de 2 560 px : rendu inchangé)
const fl = sc => sc.largeur / 2560;
function degradeV(ctx, H, arrets) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  for (const [t, c] of arrets) g.addColorStop(Math.min(1, Math.max(0, t)), c);
  return g;
}

function silhouettes(ctx, sc, e, R, o) {
  const { couleur, n, hMin, hMax, wMin, wMax, nuit, fenetres = 0 } = o;
  ctx.fillStyle = couleur;
  const tours = [];
  for (let i = 0; i < n; i++) {
    const w = R.r(wMin, wMax), x = R.r(-60, sc.largeur + 20), top = R.r(hMin, hMax);
    tours.push({ x, w, top });
    ctx.fillRect(x * e, top * e, w * e, (sc.hauteur - top) * e);
    // retrait et flèche
    const rw = w * R.r(0.45, 0.7), rx = x + (w - rw) / 2, rh = R.r(30, 120);
    ctx.fillRect(rx * e, (top - rh) * e, rw * e, rh * e);
    const fh = R.r(40, 220), fx = rx + rw / 2;
    ctx.beginPath();
    ctx.moveTo((rx - 2) * e, (top - rh) * e);
    ctx.lineTo(fx * e, (top - rh - fh) * e);
    ctx.lineTo((rx + rw + 2) * e, (top - rh) * e);
    ctx.fill();
    ctx.fillRect((fx - 0.8) * e, (top - rh - fh - 26) * e, 1.6 * e, 26 * e);
    // clochetons
    for (const cx of [x + 3, x + w - 3]) {
      ctx.beginPath();
      ctx.moveTo((cx - 4) * e, top * e); ctx.lineTo(cx * e, (top - R.r(18, 40)) * e); ctx.lineTo((cx + 4) * e, top * e);
      ctx.fill();
    }
  }
  // dalles lointaines entre les tours (la ville est verticale partout)
  for (const yd of [R.r(1380, 1480), R.r(2180, 2300)]) {
    for (let k = 0; k < Math.round(3 * fl(sc)); k++) {
      const x0 = R.r(-100, sc.largeur), l = R.r(200, 520), ep = R.r(10, 18);
      ctx.fillRect(x0 * e, (yd + R.r(-60, 60)) * e, l * e, ep * e);
    }
  }
  if (nuit && fenetres) {
    for (const t of tours) {
      const nb = Math.round((sc.hauteur - t.top) * t.w * fenetres / 1000);
      for (let k = 0; k < nb; k++) {
        const fy = R.r(t.top + 10, sc.hauteur - 40), fx = R.r(t.x + 3, t.x + t.w - 5);
        const haut = 1 - fy / sc.hauteur; // plus on monte, plus c'est éclairé (et doré)
        if (R.next() > 0.35 + haut * 0.5) continue;
        ctx.fillStyle = haut > 0.55 ? 'rgba(255,214,140,0.85)' : 'rgba(255,160,70,0.7)';
        ctx.fillRect(fx * e, fy * e, 2 * e, 3 * e);
      }
    }
  }
}

function decorFond(ctx, sc, mode, e) {
  const W = sc.largeur * e, H = sc.hauteur * e, nuit = mode === 'nuit';
  const R = rng(sc.graine ? `decor_${sc.graine}` : 'decor_sainte_echelle');
  const yh = sc.yHauteurs / sc.hauteur, yb = sc.yBourg / sc.hauteur, ys = sc.ySol / sc.hauteur;
  ctx.fillStyle = nuit
    ? degradeV(ctx, H, [[0, '#060816'], [0.25, '#10142c'], [yb, '#1e1a2c'], [ys, '#2e2218'], [1, '#1a130d']])
    : degradeV(ctx, H, [[0, '#7f9bbd'], [0.22, '#b9c3c8'], [yh + 0.05, '#cfc8b8'], [yb + 0.04, '#9b917c'], [ys, '#5d5444'], [1, '#2f2a22']]);
  ctx.fillRect(0, 0, W, H);
  if (nuit) {
    for (let i = 0; i < Math.round(260 * fl(sc)); i++) {
      const x = R.r(0, sc.largeur), y = R.r(0, sc.hauteur * 0.42), a = R.r(0.25, 0.9) * (1 - y / (sc.hauteur * 0.42));
      ctx.fillStyle = `rgba(230,230,255,${a.toFixed(2)})`;
      ctx.fillRect(x * e, y * e, R.r(1, 2.2) * e, R.r(1, 2.2) * e);
    }
    const lx = (sc.largeur - 380) * e, ly = 300 * e;
    const halo = ctx.createRadialGradient(lx, ly, 0, lx, ly, 420 * e);
    halo.addColorStop(0, 'rgba(200,210,255,0.35)'); halo.addColorStop(1, 'rgba(200,210,255,0)');
    ctx.fillStyle = halo; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#e8e6da'; ctx.beginPath(); ctx.arc(lx, ly, 54 * e, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(160,160,170,0.35)';
    for (const [dx, dy, r] of [[-14, -10, 12], [16, 8, 9], [-6, 22, 7]]) { ctx.beginPath(); ctx.arc(lx + dx * e, ly + dy * e, r * e, 0, Math.PI * 2); ctx.fill(); }
  } else {
    const sx = 260 * e, sy = 120 * e;
    const soleil = ctx.createRadialGradient(sx, sy, 0, sx, sy, 900 * e);
    soleil.addColorStop(0, 'rgba(255,244,214,0.95)'); soleil.addColorStop(0.08, 'rgba(255,236,190,0.55)'); soleil.addColorStop(1, 'rgba(255,236,190,0)');
    ctx.fillStyle = soleil; ctx.fillRect(0, 0, W, H);
  }
  silhouettes(ctx, sc, e, R, { couleur: nuit ? '#141629' : '#aeb0aa', n: Math.round(26 * fl(sc)), hMin: 380, hMax: 1500, wMin: 50, wMax: 130, nuit, fenetres: 0.5 });
  ctx.fillStyle = nuit ? 'rgba(10,10,24,0.35)' : 'rgba(205,200,186,0.35)';
  ctx.fillRect(0, 0, W, H);
  silhouettes(ctx, sc, e, R, { couleur: nuit ? '#0d0e1c' : '#858479', n: Math.round(14 * fl(sc)), hMin: 700, hMax: 1900, wMin: 90, wMax: 190, nuit, fenetres: 0.9 });
  // brume entre strates
  ctx.fillStyle = nuit
    ? degradeV(ctx, H, [[yb - 0.08, 'rgba(40,30,30,0)'], [yb + 0.02, 'rgba(60,40,28,0.35)'], [ys, 'rgba(70,45,25,0.55)'], [1, 'rgba(30,20,12,0.7)']])
    : degradeV(ctx, H, [[yb - 0.08, 'rgba(120,112,95,0)'], [yb + 0.02, 'rgba(120,112,95,0.35)'], [ys, 'rgba(78,72,58,0.6)'], [1, 'rgba(40,36,28,0.8)']]);
  ctx.fillRect(0, 0, W, H);
  // sol : boue, flaques
  const ys0 = sc.ySol * e;
  ctx.fillStyle = degradeV(ctx, H, [[ys - 0.001, nuit ? '#17120e' : '#2c251d'], [1, nuit ? '#0b0907' : '#1a1611']]);
  ctx.fillRect(0, ys0, W, H - ys0);
  ctx.fillStyle = nuit ? '#221a13' : '#3a3126';
  ctx.fillRect(0, ys0, W, 3 * e);
  for (let i = 0; i < Math.round(18 * fl(sc)); i++) {
    const x = R.r(0, sc.largeur), y = R.r(sc.ySol + 20, sc.hauteur - 20), rx = R.r(30, 110), ry = R.r(4, 9);
    ctx.fillStyle = nuit ? 'rgba(70,60,90,0.35)' : 'rgba(150,150,140,0.28)';
    ctx.beginPath(); ctx.ellipse(x * e, y * e, rx * e, ry * e, 0, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < Math.round(70 * fl(sc)); i++) {
    const x = R.r(0, sc.largeur), y = R.r(sc.ySol + 6, sc.hauteur - 6);
    ctx.fillStyle = R.pick(['#3b3127', '#2a221a', '#4a3e30', '#1e1913']);
    ctx.fillRect(x * e, y * e, R.r(6, 22) * e, R.r(3, 7) * e);
  }
}

// Fumées des poêles : elles montent et s'écrasent sous la dalle du Bourg.
function fumees(ctx, sc, placements, mode, e) {
  const nuit = mode === 'nuit';
  const R = rng('fumees');
  ctx.save();
  ctx.filter = `blur(${5 * e}px)`;
  for (const pl of placements.filter(p => p.id === 'bf_toit_poele')) {
    const x0 = pl.x + 84, y0 = pl.y - 24, plafond = sc.yBourg + 2 * U + 30;
    for (let k = 0; k < 22; k++) {
      const t = k / 21;
      const y = y0 - (y0 - plafond) * Math.min(1, t * 1.25);
      const etal = Math.max(0, t * 1.25 - 1) * 260;
      const x = x0 + t * 40 + Math.sin(t * 7 + R.r(0, 1)) * 10 + etal * (k % 2 ? 1 : -1);
      const r = 8 + t * 34;
      ctx.fillStyle = nuit ? `rgba(40,36,34,${(0.32 - t * 0.2).toFixed(3)})` : `rgba(88,82,74,${(0.34 - t * 0.22).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x * e, y * e, r * e, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
  // nappe de fumée accumulée sous la dalle
  const y1 = (sc.yBourg + U) * e, y2 = y1 + 360 * e;
  const g = ctx.createLinearGradient(0, y1, 0, y2);
  const fum = nuit ? '18,14,12' : '46,40,32', fa = nuit ? 0.55 : 0.42;
  g.addColorStop(0, `rgba(${fum},0)`);
  g.addColorStop(0.18, `rgba(${fum},${fa})`);
  g.addColorStop(1, `rgba(${fum},0)`);
  ctx.fillStyle = g; ctx.fillRect(0, y1, sc.largeur * e, y2 - y1);
}

function rayons(ctx, sc, e) {
  const R = rng(sc.graine ? `rayons_${sc.graine}` : 'rayons');
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < Math.round(7 * fl(sc)); i++) {
    const x = R.r(-200, 1500 * fl(sc)), w = R.r(40, 140), long = R.r(900, 1700), dx = long * 0.55;
    const g = ctx.createLinearGradient(x * e, 0, (x + dx) * e, long * e);
    g.addColorStop(0, 'rgba(255,240,200,0.16)'); g.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x * e, 0); ctx.lineTo((x + w) * e, 0); ctx.lineTo((x + w + dx) * e, long * e); ctx.lineTo((x + dx) * e, long * e);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Rend la scène. mode : 'jour' | 'nuit'. Renvoie un canvas de (largeur·e) × (hauteur·e).
 * Nuit = couleur assombrie (multiply) + carte émissive en additif + halo (flou) en additif.
 */
export async function rendreScene(sc, { mode = 'jour', echelle: e = 1 } = {}) {
  const W = sc.largeur * e, H = sc.hauteur * e, nuit = mode === 'nuit';
  const ids = [...new Set(sc.placements.map(p => p.id))];
  const imgs = new Map();
  await Promise.all(ids.map(async id => imgs.set(id, { c: await rasterPiece(id, 'couleur', e), m: await rasterPiece(id, 'emissif', e), d: def(id) })));

  const C = toile(W, H), ctx = C.getContext('2d');
  decorFond(ctx, sc, mode, e);
  for (const pl of sc.placements) { const r = imgs.get(pl.id); dessiner(ctx, r.c, r.d, pl, e); }
  fumees(ctx, sc, sc.placements, mode, e);

  // carte émissive de la scène : silhouettes noires (occlusion) + parties lumineuses
  const E = toile(W, H), ex = E.getContext('2d');
  ex.fillStyle = '#000'; ex.fillRect(0, 0, W, H);
  for (const pl of sc.placements) { const r = imgs.get(pl.id); dessiner(ex, r.m, r.d, pl, e); }
  // lumière colorée : albédo × émissif (un vitrail rouge reste rouge au lieu de virer au blanc)
  const L = toile(W, H), lx = L.getContext('2d');
  lx.drawImage(C, 0, 0);
  lx.globalCompositeOperation = 'multiply';
  lx.drawImage(E, 0, 0);

  // lumière par strate : en haut le soleil, en bas l'ombre des dalles
  const yh = sc.yHauteurs / sc.hauteur, yb = sc.yBourg / sc.hauteur, ys = sc.ySol / sc.hauteur, ep = 2 * U / sc.hauteur;
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = nuit
    ? degradeV(ctx, H, [[0, '#626a98'], [yh + ep, '#5a618e'], [yh + ep + 0.02, '#4a5078'], [yb, '#424566'], [yb + ep + 0.02, '#32324a'], [ys, '#2e2b3c'], [1, '#221f2a']])
    : degradeV(ctx, H, [[0, '#ffffff'], [yh + ep, '#fbf6ec'], [yh + ep + 0.02, '#ddd4c2'], [yb, '#cfc5b1'], [yb + ep + 0.02, '#9d9482'], [ys, '#777062'], [1, '#55504a']]);
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  if (!nuit) rayons(ctx, sc, e);

  if (!nuit) {
    // de jour, les lumières ne se remarquent que dans la pénombre d'en bas
    for (const [cv, c2] of [[E, ex], [L, lx]]) {
      c2.globalCompositeOperation = 'multiply';
      c2.fillStyle = degradeV(c2, H, [[0, '#2e2e2e'], [yb, '#555555'], [yb + 0.03, '#b3b3b3'], [1, '#cccccc']]);
      c2.fillRect(0, 0, W, H);
    }
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(L, 0, 0);
  ctx.globalAlpha = nuit ? 0.75 : 0.4;
  ctx.drawImage(L, 0, 0);
  ctx.filter = `blur(${5 * e}px)`;
  ctx.globalAlpha = nuit ? 0.45 : 0.25;
  ctx.drawImage(E, 0, 0);
  ctx.filter = `blur(${18 * e}px)`;
  ctx.globalAlpha = nuit ? 0.5 : 0.25;
  ctx.drawImage(E, 0, 0);
  ctx.restore();
  return C;
}

export function reduire(c, f) {
  const r = toile(c.width * f, c.height * f), ctx = r.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(c, 0, 0, r.width, r.height);
  return r;
}

// ---------- planche contact d'une strate ----------
export async function planche(strate, e = 1) {
  const defs = PIECES.filter(d => d.strate === strate);
  const items = await Promise.all(defs.map(async d => ({ d, img: await rasterPiece(d.id, 'couleur', e) })));
  const marge = 28 * e, legende = 30 * e, largeurMax = 1800 * e;
  let x = marge, y = marge + 50 * e, ligneH = 0;
  const pos = [];
  for (const it of items) {
    const w = Math.max(it.img.width, 120 * e), h = it.img.height + legende;
    if (x + w > largeurMax - marge && x > marge) { x = marge; y += ligneH + marge; ligneH = 0; }
    pos.push({ ...it, x, y });
    x += w + marge;
    ligneH = Math.max(ligneH, h);
  }
  const C = toile(largeurMax, y + ligneH + marge), ctx = C.getContext('2d');
  ctx.fillStyle = '#16141b'; ctx.fillRect(0, 0, C.width, C.height);
  ctx.fillStyle = '#e8d9a8';
  ctx.font = `600 ${22 * e}px system-ui, sans-serif`;
  ctx.fillText(`Sainte-Échelle — ${STRATES[strate].nom} · ${defs.length} pièces · grille u = ${U} px`, marge, marge + 22 * e);
  for (const { d, img, x, y } of pos) {
    // damier de transparence
    for (let yy = 0; yy < img.height; yy += 8 * e) for (let xx = 0; xx < img.width; xx += 8 * e) {
      ctx.fillStyle = ((xx + yy) / (8 * e)) % 2 ? '#24212b' : '#1d1a23';
      ctx.fillRect(x + xx, y + yy, Math.min(8 * e, img.width - xx), Math.min(8 * e, img.height - yy));
    }
    ctx.drawImage(img, x, y);
    const { w, h, ml = 0, mt = 0 } = d.dims;
    ctx.save();
    ctx.strokeStyle = 'rgba(232,190,90,0.75)'; ctx.lineWidth = e; ctx.setLineDash([4 * e, 3 * e]);
    ctx.strokeRect(x + ml * e + 0.5, y + mt * e + 0.5, w * e - 1, h * e - 1);
    ctx.restore();
    ctx.fillStyle = '#e8d9a8'; ctx.font = `600 ${12 * e}px system-ui, sans-serif`;
    ctx.fillText(d.id, x, y + img.height + 14 * e);
    ctx.fillStyle = '#9b93a8'; ctx.font = `${11 * e}px system-ui, sans-serif`;
    ctx.fillText(`${w / U}×${h / U} u · ${d.cat}`, x, y + img.height + 27 * e);
  }
  return C;
}
