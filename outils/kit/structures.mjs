// STRUCTURES ENTRE STRATES
// L'ossature verticale de la ville : piliers géants, dalles qui portent chaque strate,
// herse de contrôle, ascenseur des nantis, conduits qui déversent les eaux d'en haut sur les Bas-Fonds.
import { f, U, clair, sombre } from './core.mjs';
import { piece } from './registre.mjs';
import { appareil, poutre, planches, salissure, coulure, mousse } from './materiaux.mjs';
import { arcBrise, fenetreBrisee, lobes, contour, crochets, blason } from './gothique.mjs';
import { PAL_HT } from './hauteurs.mjs';

const S = 'structures';
const PV = { b: '#5d5852', c: '#79736b', s: '#3e3a36', enc: '#141110' };   // vieille pierre noircie
const JV = '#2c2926';
const FER = '#2a2a2e', FERC = '#55555e';
const OR = PAL_HT.or, PH = PAL_HT.pierre;
const def = (id, nom, dims, fn, extra = {}) => piece(id, { strate: S, cat: 'structure', nom, ...extra }, dims, fn);

// ---------- piliers géants (3 u) ----------
function futs(p, y0, h) {
  p.rect(14, y0, 68, h, { fill: sombre(PV.s, 0.2) });
  for (const [x, w] of [[2, 18], [32, 32], [76, 18]]) {
    p.rect(x, y0, w, h, { fill: p.lin(x, 0, x + w, 0, [[0, PV.s], [0.3, PV.c], [0.55, PV.b], [1, sombre(PV.s, 0.35)]]) });
  }
}
def('st_pilier_fut', 'Pilier géant — fût fasciculé (tuile verticale 3×4 u)', { w: 3 * U, h: 4 * U }, (p, R) => {
  const h = 4 * U;
  futs(p, 0, h);
  for (let y = 16; y < h; y += 16) p.rect(0, y, 96, 1, { fill: JV, op: 0.55 });
  for (const yb of [56]) {
    p.rect(0, yb, 96, 8, { fill: PV.c });
    p.rect(0, yb, 96, 2, { fill: clair(PV.c, 0.25) });
    p.rect(0, yb + 6, 96, 2, { fill: PV.s });
  }
  for (const [x, w, o] of [[8, 3, 0.35], [44, 5, 0.3], [70, 2, 0.4], [85, 3, 0.3]]) p.rect(x, 0, w, h, { fill: '#0d0b09', op: o });
  p.rect(0, 0, 1.5, h, { fill: PV.enc }); p.rect(94.5, 0, 1.5, h, { fill: PV.enc });
}, { tags: ['tuile_v'] });

def('st_pilier_chapiteau', 'Pilier géant — chapiteau à crochets', { w: 3 * U, h: 2 * U, ml: 22, mr: 22 }, (p, R) => {
  futs(p, 52, 12);
  p.rect(-2, 48, 100, 6, { fill: PV.c });
  p.rect(-2, 52, 100, 2, { fill: PV.s });
  const cloche = [[2, 48], [94, 48], [114, 18], [-18, 18]];
  contour(p, cloche, PV.enc, 2);
  p.poly(cloche, { fill: PV.b });
  p.poly([[2, 48], [48, 48], [48, 18], [-18, 18]], { fill: PV.c, op: 0.6 });
  for (const [x1, x2] of [[6, -14], [30, 22], [66, 74], [90, 110]]) {
    p.path(`M${x1} 48Q${(x1 + x2) / 2} 30 ${x2} 22`, { fill: 'none', stroke: PV.s, sw: 3 });
    p.cercle(x2, 21, 4.2, { fill: PV.c }); p.cercle(x2 + 1, 22, 2.2, { fill: PV.s });
  }
  p.rect(-22, 6, 140, 12, { fill: PV.c });
  p.rect(-22, 6, 140, 2.5, { fill: clair(PV.c, 0.3) });
  p.rect(-22, 15, 140, 3, { fill: PV.s });
  p.rect(-14, 0, 124, 6, { fill: PV.b });
  salissure(p, -22, 0, 140, 64, '#0c0a08', 0.25, 'haut');
});

def('st_pilier_base', 'Pilier géant — base dans les gravats', { w: 3 * U, h: 2 * U, ml: 26, mr: 26 }, (p, R) => {
  futs(p, 0, 12);
  p.rect(-6, 10, 108, 8, { fill: PV.c });
  p.rect(-6, 10, 108, 2, { fill: clair(PV.c, 0.25) });
  p.rect(-12, 18, 120, 6, { fill: PV.s });
  p.rect(-16, 24, 128, 18, { fill: PV.b });
  p.rect(-16, 24, 128, 2, { fill: PV.c });
  salissure(p, -16, 10, 128, 32, '#0c0a08', 0.5);
  for (let i = 0; i < 26; i++) {
    const x = R.r(-26, 116), y = R.r(40, 60), w = R.r(8, 20), h = R.r(5, 10);
    p.rect(x, y, w, h, { fill: R.pick(['#4a443d', '#3f3a34', '#544c43', '#3a3025']), rx: 2 });
    p.rect(x + 1, y, w - 2, 1.2, { fill: '#6d655b', op: 0.6 });
  }
  p.g({ tf: 'rotate(-12 20 46)' }, () => poutre(p, R, -10, 42, 56, 6, { bois: '#3d2f23' }));
  p.rect(-26, 58, 148, 6, { fill: '#1c1a12' });
  mousse(p, R, -24, 56, 140, ['#4a5530', '#56603a', '#3d4628'], 0.5);
});

// ---------- dalles de strate (tuiles horizontales) ----------
function dalleBasse(p, R, x0, w) {
  p.rect(x0, 0, w, 6, { fill: PV.c });
  p.rect(x0, 0, w, 1.5, { fill: clair(PV.c, 0.3) });
  appareil(p, R, x0, 6, w, 24, { base: PV.b, cl: PV.c, so: PV.s, joint: JV, assise: 12, min: 18, max: 34, liaison: 10 });
  p.rect(x0, 30, w, 12, { fill: '#2e241b' });
  for (let x = x0 + 8; x < x0 + w; x += 32) {
    poutre(p, R, x, 30, 14, 16, { bois: '#3d2f23' });
    p.rect(x + 2, 32, 10, 10, { fill: '#000', op: 0.15 });
  }
  p.rect(x0, 42, w, 4, { fill: '#000', op: 0.4 });
  salissure(p, x0, 0, w, 46, '#0c0a08', 0.4);
}
def('st_dalle_bourg_m', 'Dalle du Bourg — tronçon (tuile horizontale 2×2 u)', { w: 2 * U, h: 2 * U }, (p, R) => {
  dalleBasse(p, R, 0, 2 * U);
  coulure(p, 18, 42, 8, 22, '#3b4a22', 0.7);
  coulure(p, 50, 44, 6, 16, '#2c2418', 0.6);
  p.ellipse(22, 60, 1.6, 2.4, { fill: '#5a6b2a', op: 0.8 });
  p.ligne(36, 44, 36, 62, { stroke: '#8a7550', sw: 1 });
}, { tags: ['tuile_h'] });
for (const [id, cote] of [['st_dalle_bourg_g', 1], ['st_dalle_bourg_d', -1]]) {
  def(id, `Dalle du Bourg — about ${cote > 0 ? 'gauche' : 'droit'} en ruine`, { w: 2 * U, h: 2 * U, ml: cote > 0 ? 10 : 0, mr: cote < 0 ? 10 : 0 }, (p, R) => {
    const W = 2 * U;
    const bord = cote > 0
      ? [[W, 0], [10, 0], [4, 8], [8, 18], [0, 26], [6, 36], [14, 46], [W, 46]]
      : [[0, 0], [W - 10, 0], [W - 4, 8], [W - 8, 18], [W, 26], [W - 6, 36], [W - 14, 46], [0, 46]];
    contour(p, bord, PV.enc, 2);
    const clip = p.decoupe(() => p.poly(bord));
    p.g({ clip }, () => dalleBasse(p, R, 0, W));
    poutre(p, R, cote > 0 ? -10 : W - 20, 32, 30, 7, { bois: '#3d2f23' });
    coulure(p, cote > 0 ? 30 : 26, 44, 8, 18, '#3b4a22', 0.6);
  });
}

function dalleHaute(p, R, x0, w) {
  p.rect(x0, 0, w, 8, { fill: PH.c });
  p.rect(x0, 0, w, 2, { fill: clair(PH.c, 0.4) });
  p.rect(x0, 6, w, 2, { fill: OR.b });
  p.rect(x0, 8, w, 14, { fill: PH.b });
  for (let x = x0 + 2; x < x0 + w; x += 8) p.rect(x, 16, 4, 6, { fill: PH.s });
  p.rect(x0, 22, w, 3, { fill: PH.s });
  p.rect(x0, 25, w, 25, { fill: PH.b });
  for (let x = x0; x < x0 + w; x += 32) {
    p.poly(fenetreBrisee(x + 4, 28, 24, 20, 0.8), { fill: PH.s });
    p.poly(fenetreBrisee(x + 6, 31, 20, 17, 0.8), { fill: sombre(PH.s, 0.2) });
  }
  p.rect(x0, 50, w, 2, { fill: PH.s });
  for (let x = x0 + 16; x < x0 + w; x += 32) {
    p.poly([[x - 7, 52], [x + 7, 52], [x + 4, 62], [x - 4, 62]], { fill: PH.b });
    p.poly([[x - 7, 52], [x, 52], [x, 62], [x - 4, 62]], { fill: PH.c });
    p.rect(x - 2, 52, 4, 5, { fill: OR.b });
  }
}
def('st_dalle_hauteurs_m', 'Dalle des Hauteurs — tronçon (tuile horizontale 2×2 u)', { w: 2 * U, h: 2 * U }, (p, R) => {
  dalleHaute(p, R, 0, 2 * U);
}, { tags: ['tuile_h'] });
for (const [id, cote] of [['st_dalle_hauteurs_g', 1], ['st_dalle_hauteurs_d', -1]]) {
  def(id, `Dalle des Hauteurs — angle ${cote > 0 ? 'gauche' : 'droit'} à cul-de-lampe`, { w: 2 * U, h: 2 * U, ml: cote > 0 ? 8 : 0, mr: cote < 0 ? 8 : 0, mb: 54 }, (p, R) => {
    const W = 2 * U;
    dalleHaute(p, R, 0, W);
    const cx = cote > 0 ? 8 : W - 8;
    // cul-de-lampe : pendentif renversé terminé par un fleuron d'or
    const pend = [[cx - 14, 50], [cx + 14, 50], [cx + 9, 74], [cx, 112], [cx - 9, 74]];
    contour(p, pend, PH.enc, 2);
    p.poly(pend, { fill: PH.b });
    p.poly([[cx - 14, 50], [cx, 50], [cx, 112], [cx - 9, 74]], { fill: PH.c });
    crochets(p, cx - 9, 76, cx - 2, 106, 3, 1.8, PH, -1);
    crochets(p, cx + 9, 76, cx + 2, 106, 3, 1.8, { ...PH, b: PH.s, c: PH.b, s: sombre(PH.s, 0.25) }, 1);
    p.cercle(cx, 114, 3.5, { fill: OR.b });
    p.path(`M${cx} 116l3 6l-3 4l-3 -4Z`, { fill: OR.b });
    p.path(`M${cx} 116l3 6l-3 4Z`, { fill: OR.s });
  });
}

// ---------- circulations verticales ----------
def('st_chaine', 'Chaîne de levage (tuile verticale 1×1 u)', { w: U, h: U }, (p, R) => {
  for (const dy of [-32, 0, 32]) {
    p.ellipse(16, 8 + dy, 6.5, 11, { fill: 'none', stroke: FER, sw: 3.6 });
    p.ellipse(15.4, 7.4 + dy, 6.5, 11, { fill: 'none', stroke: FERC, sw: 1.2 });
    p.rect(14, 18 + dy, 4.4, 16, { fill: FER, rx: 2 });
    p.rect(14.6, 19 + dy, 1.4, 14, { fill: FERC });
  }
}, { tags: ['tuile_v'] });

// Chevalement : enjambe un puits de 4 u, pieds posés à 6 px de part et d'autre.
// Chaîne de la cage en x = 48 (cage de 3 u sous les colonnes 0-2), contrepoids en x = 112 (colonne 3).
def('st_poulie', 'Chevalement à poulie — enjambe un puits de 4 u (cage en x 48, contrepoids en x 112)', { w: 4 * U, h: 2 * U, ml: 12, mr: 12, mt: 10 }, (p, R) => {
  const cx = 80, cy = 30, r = 32;
  p.ligne(5, 50, 129, 50, { stroke: '#2a2018', sw: 6 });
  p.ligne(5, 50, 129, 50, { stroke: '#4a3a2b', sw: 3.5 });
  for (const [x1, x2] of [[-6, 50], [134, 110]]) {
    p.ligne(x1, 64, x2, -6, { stroke: '#2a2018', sw: 9 });
    p.ligne(x1, 64, x2, -6, { stroke: '#4a3a2b', sw: 6 });
  }
  poutre(p, R, 40, -8, 80, 9, { bois: '#3d2f23' });
  p.cercle(cx, cy, r, { fill: 'none', stroke: FER, sw: 6 });
  p.cercle(cx, cy, r, { fill: 'none', stroke: FERC, sw: 1.5 });
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    p.ligne(cx, cy, cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2), { stroke: FER, sw: 2.5 });
  }
  p.cercle(cx, cy, 7, { fill: FER });
  p.cercle(cx - 1.5, cy - 1.5, 2.5, { fill: FERC });
  // manivelle sur la jambe gauche
  p.cercle(20, 34, 5, { fill: FER });
  p.ligne(20, 34, 8, 26, { stroke: FER, sw: 2.5, cap: 'round' });
  for (const x of [cx - r, cx + r]) {
    p.rect(x - 2.2, cy, 4.4, 64 - cy, { fill: FER, rx: 2 });
    p.rect(x - 1.6, cy, 1.4, 64 - cy, { fill: FERC });
  }
});

def('st_ascenseur', 'Cage d\'ascenseur des nantis', { w: 3 * U, h: 4 * U, mt: 12 }, (p, R) => {
  const W = 3 * U, Hh = 4 * U;
  p.ellipse(48, 52, 50, 44, { fill: p.rad(48, 52, 50, [[0, '#ffe09a', 0.4], [1, '#ffe09a', 0]]), emi: 'seul' });
  p.rect(4, 26, W - 8, Hh - 34, { fill: '#1d1922', op: 0.35 });
  for (let x = 6; x <= W - 6; x += 10) p.rect(x - 1, 26, 2, Hh - 34, { fill: OR.s });
  for (const y of [26, 70, Hh - 10]) { p.rect(2, y - 2, W - 4, 4, { fill: OR.b }); p.rect(2, y - 2, W - 4, 1.2, { fill: OR.c }); }
  // couronnement gothique
  const arc = [[2, 26], ...arcBrise(2, 26, W - 4, 0.75), [W - 2, 26]];
  contour(p, arc, PAL_HT.enc, 2);
  p.poly(arc, { fill: OR.b });
  p.poly([[8, 26], ...arcBrise(8, 26, W - 16, 0.75), [W - 8, 26]], { fill: sombre(OR.s, 0.2) });
  p.poly(lobes(48, 14, 9, 4, -Math.PI / 4), { fill: OR.c });
  p.cercle(48, -6, 4, { fill: 'none', stroke: FER, sw: 2.4 });
  p.rect(46.5, -3, 3, 6, { fill: FER });
  // lampe intérieure
  p.ligne(48, 26, 48, 38, { stroke: OR.s, sw: 1 });
  p.rect(43, 38, 10, 12, { fill: PAL_HT.lueurVive, emi: true });
  p.rect(42, 37, 12, 2, { fill: OR.b }); p.rect(42, 49, 12, 2, { fill: OR.b });
  // plancher
  p.rect(0, Hh - 10, W, 10, { fill: OR.s });
  p.rect(0, Hh - 10, W, 2, { fill: OR.c });
  p.rect(0, Hh - 4, W, 4, { fill: '#2b2230' });
});

def('st_contrepoids', 'Contrepoids de l\'ascenseur', { w: U, h: 48 }, (p, R) => {
  p.ligne(16, 0, 16, 8, { stroke: FER, sw: 2.5 });
  p.rect(4, 8, 24, 40, { fill: PV.b });
  p.rect(4, 8, 24, 40, { fill: p.lin(4, 0, 28, 0, [[0, '#fff', 0.15], [1, '#000', 0.35]]) });
  for (const y of [14, 40]) p.rect(2, y, 28, 4, { fill: FER });
});

def('st_conduit', 'Conduit d\'évacuation (tuile verticale 1×1 u)', { w: U, h: U }, (p, R) => {
  p.rect(24, 0, 5, U, { fill: '#000', op: 0.3 });
  p.rect(8, 0, 16, U, { fill: p.lin(8, 0, 24, 0, [[0, '#2f2a22'], [0.3, '#6b6a50'], [0.6, '#4a4a38'], [1, '#1d1a14']]) });
  p.rect(6, 0, 20, 5, { fill: p.lin(6, 0, 26, 0, [[0, '#2a2620'], [0.4, '#77745c'], [1, '#1a1712']]) });
  p.cercle(9, 2.5, 1, { fill: '#1a1712' }); p.cercle(23, 2.5, 1, { fill: '#1a1712' });
  coulure(p, 10, 5, 12, 20, '#3b4a22', 0.45);
}, { tags: ['tuile_v'] });

def('st_conduit_sortie', 'Conduit — déversoir sur les Bas-Fonds', { w: U, h: 2 * U, ml: 6, mr: 10, mb: 20 }, (p, R) => {
  p.rect(8, 0, 16, 30, { fill: p.lin(8, 0, 24, 0, [[0, '#2f2a22'], [0.3, '#6b6a50'], [0.6, '#4a4a38'], [1, '#1d1a14']]) });
  p.ellipse(16, 36, 13, 9, { fill: p.lin(3, 0, 29, 0, [[0, '#2a2620'], [0.4, '#77745c'], [1, '#1a1712']]) });
  p.ellipse(16, 36, 9, 6, { fill: '#0f0d0a' });
  const g = p.lin(0, 36, 0, 84, [[0, '#56682a', 0.95], [1, '#56682a', 0]]);
  p.path('M10 38q6 3 12 0l-2 22q-4 10 -8 0Z', { fill: g });
  for (const [x, y, r] of [[15, 66, 2.2], [18, 74, 1.6], [14, 80, 1.2]]) p.ellipse(x, y, r, r * 1.4, { fill: '#6b7d35', op: 0.85 });
  p.ellipse(16, 39, 6, 2, { fill: '#9ab04a', op: 0.6 });
});

def('st_herse', 'Herse de contrôle entre strates', { w: 6 * U, h: 6 * U, mt: 22 }, (p, R) => {
  const W = 6 * U, Hh = 6 * U, x = 40, w = 112, ys = 98, k = 0.85;
  const ouv = [[x, Hh], ...arcBrise(x, ys, w, k), [x + w, Hh]];
  // mur percé (vrai vide sous l'arc)
  const clipMur = p.decoupe(() => p.path(chemin2([[0, 20], [W, 20], [W, Hh], [0, Hh]]) + chemin2(ouv), { rule: 'evenodd' }));
  p.g({ clip: clipMur }, () => {
    appareil(p, R, 0, 20, W, Hh - 20, { base: PV.b, cl: PV.c, so: PV.s, joint: JV, assise: 16, min: 22, max: 40 });
    salissure(p, 0, Hh - 60, W, 60, '#0c0a08', 0.5);
  });
  p.poly([[x - 8, Hh], ...arcBrise(x - 8, ys, w + 16, (k * w + 8) / (w + 16)), [x + w + 8, Hh], [x + w, Hh], ...arcBrise(x, ys, w, k).reverse(), [x, Hh]], { fill: PV.c });
  // créneaux et mâchicoulis
  p.rect(0, 14, W, 8, { fill: PV.c });
  for (let mx = 0; mx < W; mx += 24) {
    contour(p, [[mx + 2, 14], [mx + 2, -16], [mx + 16, -16], [mx + 16, 14]], PV.enc, 2);
    p.rect(mx + 2, -16, 14, 30, { fill: PV.b });
    p.rect(mx + 2, -16, 14, 2, { fill: PV.c });
    p.poly([[mx + 4, 22], [mx + 14, 22], [mx + 12, 30], [mx + 6, 30]], { fill: PV.s });
  }
  // herse à demi baissée
  const clipH = p.decoupe(() => p.poly(ouv));
  p.g({ clip: clipH }, () => {
    const bas = 150;
    for (let bx = x + 6; bx < x + w; bx += 13) {
      p.rect(bx - 2, 0, 4, bas, { fill: FER });
      p.rect(bx - 2, 0, 1.2, bas, { fill: FERC });
      p.poly([[bx - 2.5, bas], [bx + 2.5, bas], [bx, bas + 9]], { fill: FER });
    }
    for (let by = 40; by < bas; by += 20) { p.rect(x, by, w, 3.5, { fill: FER }); p.rect(x, by, w, 1, { fill: FERC }); }
  });
  // blason de l'Échelle et lanternes de garde
  p.rect(W / 2 - 20, 28, 40, 6, { fill: PV.s });
  blason(p, W / 2, 46, 22, { champ: PAL_HT.pourpre, or: OR.b, orS: OR.s }, { enc: OR.s });
  for (const lx of [18, W - 18]) {
    p.ellipse(lx, 108, 24, 22, { fill: p.rad(lx, 108, 24, [[0, '#ffb24a', 0.55], [1, '#ffb24a', 0]]), emi: 'seul' });
    p.rect(lx - 2, 90, 4, 8, { fill: FER });
    p.rect(lx - 6, 98, 12, 16, { fill: p.lin(0, 98, 0, 114, [[0, '#ffcf70'], [1, '#d98a32']]), emi: true });
    for (const dx of [-6, -0.75, 4.5]) p.rect(lx + dx, 98, 1.5, 16, { fill: FER });
    p.rect(lx - 7, 113, 14, 3, { fill: FER });
    p.poly([[lx - 7, 98], [lx + 7, 98], [lx, 91]], { fill: FER });
  }
});
function chemin2(pts) { return 'M' + pts.map(([a, b]) => f(a) + ' ' + f(b)).join('L') + 'Z'; }

def('st_escalier', 'Escalier de pierre (montée vers la droite, 4×4 u)', { w: 4 * U, h: 4 * U }, (p, R) => {
  const n = 8, s = 16;
  const marches = [[0, 128]];
  for (let i = 0; i < n; i++) { marches.push([i * s, 128 - (i + 1) * s]); marches.push([(i + 1) * s, 128 - (i + 1) * s]); }
  const forme = [...marches, [128, 22], [22, 128]];
  contour(p, forme, PV.enc, 2);
  p.poly(forme, { fill: PV.b });
  for (let i = 0; i < n; i++) {
    const x = i * s, y = 128 - (i + 1) * s;
    p.rect(x, y, s, 3, { fill: PV.c });
    p.rect(x, y + 3, 2, s - 3, { fill: PV.s, op: 0.6 });
  }
  p.poly([[128, 22], [22, 128], [6, 128], [128, 6]], { fill: '#000', op: 0.12 });
  // rampe en fer
  p.ligne(4, 100, 124, -20, { stroke: FER, sw: 2.5 });
  for (let i = 0; i < n; i += 2) p.ligne(i * s + 8, 128 - (i + 1) * s, i * s + 8, 128 - (i + 1) * s - 28, { stroke: FER, sw: 1.5 });
}, { tags: ['plateforme_pente'] });

def('st_soubassement', 'Soubassement de quai (tuile horizontale 4×2 u) — surélève escaliers et plateformes', { w: 4 * U, h: 2 * U }, (p, R) => {
  appareil(p, R, 0, 8, 128, 56, { base: PV.b, cl: PV.c, so: PV.s, joint: JV, assise: 14, min: 20, max: 40, liaison: 10 });
  salissure(p, 0, 24, 128, 40, '#0c0a08', 0.5);
  p.rect(0, 0, 128, 8, { fill: PV.c });
  p.rect(0, 0, 128, 2, { fill: clair(PV.c, 0.3) });
  p.rect(0, 6, 128, 2, { fill: PV.s });
  p.rect(56, 28, 14, 9, { fill: '#0d0b09' });
  p.rect(56, 28, 14, 2, { fill: '#000', op: 0.5 });
  coulure(p, 57, 37, 12, 22, '#3b4a22', 0.65);
  mousse(p, R, 10, 60, 108, ['#4a5530', '#56603a', '#3d4628'], 0.45);
}, { tags: ['tuile_h', 'plateforme'] });

def('st_passerelle_planches', 'Passerelle de planches et cordes (tuile horizontale 2 u)', { w: 2 * U, h: 40 }, (p, R) => {
  p.ligne(0, 6, 64, 6, { stroke: '#8a7550', sw: 2 });
  for (let x = 8; x < 64; x += 16) p.ligne(x, 6, x, 26, { stroke: '#8a7550', sw: 1 });
  for (let x = 0; x < 64; x += 8) {
    const c = R.pick(['#5b4936', '#4f4030', '#654f3a']);
    p.rect(x + 0.5, 26 + R.r(-0.6, 0.6), 7, 6, { fill: c });
    p.rect(x + 0.5, 26, 7, 1.2, { fill: clair(c, 0.2) });
  }
  p.ligne(0, 33, 64, 33, { stroke: '#6b5a40', sw: 2 });
  p.rect(0, 32, 64, 3, { fill: '#000', op: 0.3 });
}, { tags: ['tuile_h', 'plateforme'] });
