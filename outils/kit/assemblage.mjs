// Assemblage : transforme la description d'un bâtiment modulaire en placements de pièces,
// rangés dans l'ordre de dessin (le premier est au fond).
// Coordonnées de scène en px @1x, y vers le bas.
// Un placement vaut { id, x, y, flip? } : (x, y) est le coin HAUT-GAUCHE de l'emprise de la pièce,
// son pivot (coin bas-gauche de l'emprise) est donc en (x, y + h).
import { U, TRAVEE, PILIER, STRATES, rng } from './core.mjs';
import { PIECES } from './index.mjs'; // garantit que toutes les strates sont enregistrées

export const PAS = TRAVEE + PILIER;                 // 160 px : un pilier + une travée
export const largeurBatiment = n => n * PAS + PILIER; // n travées → n·5u + 1u

const parId = new Map(PIECES.map(d => [d.id, d]));
export function def(id) {
  const d = parId.get(id);
  if (!d) throw new Error(`pièce inconnue : ${id}`);
  return d;
}
export const poser = (id, x, y, o = {}) => (def(id), { id, x, y, ...o });
// pose une pièce dont le BAS de l'emprise est à la cote ySol
export const poserSur = (id, x, ySol, o = {}) => poser(id, x, ySol - def(id).dims.h, o);

// Choix par défaut de chaque strate. R est seedé par le nom du bâtiment : un même
// bâtiment se ré-assemble toujours à l'identique.
const DEFAUTS = {
  bas_fonds: {
    socle: ['bf_socle_travee', 'bf_socle_pilier'],
    pilier: (f, i, R) => R.pick(['bf_pilier_poteau', 'bf_pilier_poteau', 'bf_pilier_tuyau']),
    toit: (i, R) => R.pick(['bf_toit_tole_a', 'bf_toit_tole_b', 'bf_toit_tole_a', 'bf_toit_poele']),
    toitPilier: () => 'bf_toit_pilier',
    ordreToit: ['travees', 'piliers'],          // les poteaux passent devant les appentis
  },
  bourg: {
    socle: ['bo_socle_travee', 'bo_socle_pilier'],
    pilier: f => (f === 0 ? 'bo_pilier_rdc' : 'bo_pilier_etage'),
    toit: (i, R) => (R.chance(0.3) ? 'bo_pignon_poulie' : 'bo_pignon'),
    toitPilier: (i, R, n) => (i === 0 || i === n ? 'bo_toit_cheneau' : R.pick(['bo_toit_cheminee', 'bo_toit_cheminee', 'bo_toit_cheneau'])),
    ordreToit: ['piliers', 'travees'],          // les pignons recouvrent les noues
  },
  hauteurs: {
    socle: ['ht_socle_travee', 'ht_socle_pilier'],
    pilier: f => (f === 0 ? 'ht_contrefort_rdc' : 'ht_contrefort_etage'),
    toit: () => 'ht_gable',
    toitPilier: () => 'ht_pinacle',
    toitFond: true,
    ordreToit: ['fond', 'travees', 'piliers'],  // versant, puis gâbles, puis pinacles
  },
};

/**
 * Bâtiment modulaire.
 * b = {
 *   nom, strate,                 // nom : graine des choix par défaut
 *   x, sol,                      // x : bord gauche du pilier 0 ; sol : cote du bas du socle
 *   etages: [[...travées du RDC], [...étage 1], ...]   // n travées par rang (null = vide)
 *   piliers?: [[...par pilier], ...]                   // par étage ; défaut selon la strate
 *   socle?: false,                                     // pas de socle
 *   toits?: [...par travée], toitsPiliers?: [...par pilier], toitFond?: false,
 *   sommet?: 'id' | { id, travee },                    // tour : sommet de 6 u posé sur P-T-P
 *   accessoires?: [{ id, col: 'p1' | 't0', etage: 0 | 'toit' | 'socle', dx, dy, flip }],
 * }
 * Une pièce plus large qu'une travée (rosace : 9 u) couvre les travées suivantes et masque
 * les piliers intermédiaires de son rang.
 */
export function batiment(b) {
  const S = STRATES[b.strate], D = DEFAUTS[b.strate];
  if (!D) throw new Error(`strate sans bâtiments : ${b.strate}`);
  const R = rng(b.nom || `${b.strate}_${b.x}_${b.sol}`);
  const n = b.etages[0].length, nbE = b.etages.length;
  const x0 = b.x, sol = b.sol;
  const hs = b.socle === false ? 0 : S.socle;
  const px = i => x0 + i * PAS;
  const tx = i => x0 + i * PAS + PILIER;
  const yEtage = f => sol - hs - (f + 1) * S.etage;
  const haut = sol - hs - nbE * S.etage;
  const out = [];

  if (hs) {
    for (let i = 0; i < n; i++) out.push(poser(D.socle[0], tx(i), sol - hs));
    for (let i = 0; i <= n; i++) out.push(poser(D.socle[1], px(i), sol - hs));
  }

  for (let f = 0; f < nbE; f++) {
    const rang = b.etages[f], y = yEtage(f);
    if (rang.length !== n) throw new Error(`${b.nom} : l'étage ${f} n'a pas ${n} travées`);
    const masques = new Set();
    for (let i = 0; i < n; i++) {
      const id = rang[i];
      if (!id) continue;
      const d = def(id);
      if (d.dims.h !== S.etage) throw new Error(`${id} : hauteur ${d.dims.h} ≠ étage ${S.etage}`);
      const extra = Math.round((d.dims.w - TRAVEE) / PAS);
      for (let k = 1; k <= extra; k++) masques.add(i + k);
      out.push(poser(id, tx(i), y));
    }
    for (let i = 0; i <= n; i++) {
      if (masques.has(i)) continue;
      const id = b.piliers?.[f]?.[i] ?? D.pilier(f, i, R, n);
      if (id) out.push(poser(id, px(i), y));
    }
  }

  const sommet = typeof b.sommet === 'string' ? { id: b.sommet, travee: 0 } : b.sommet;
  const yRang = haut; // bas du rang de toiture
  const groupes = { fond: [], travees: [], piliers: [] };
  if (D.toitFond && b.toitFond !== false && !(sommet && n === 1)) {
    const W = largeurBatiment(n);
    groupes.fond.push(poserSur('ht_toit_fond_g', x0, yRang));
    for (let x = x0 + 2 * U; x < x0 + W - 2 * U; x += U) groupes.fond.push(poserSur('ht_toit_fond', x, yRang));
    groupes.fond.push(poserSur('ht_toit_fond_d', x0 + W - 2 * U, yRang));
  }
  for (let i = 0; i < n; i++) {
    if (sommet && sommet.travee === i) continue;
    const id = b.toits ? b.toits[i] : D.toit(i, R, n);
    if (id) groupes.travees.push(poserSur(id, tx(i), yRang));
  }
  for (let i = 0; i <= n; i++) {
    if (sommet && (i === sommet.travee || i === sommet.travee + 1)) continue;
    const id = b.toitsPiliers ? b.toitsPiliers[i] : D.toitPilier(i, R, n);
    if (id) groupes.piliers.push(poserSur(id, px(i), yRang));
  }
  for (const g of D.ordreToit) out.push(...groupes[g]);
  if (sommet) out.push(poserSur(sommet.id, px(sommet.travee), yRang));

  for (const a of b.accessoires || []) {
    const i = Number(a.col.slice(1));
    const cx = a.col[0] === 'p' ? px(i) : tx(i);
    const y = a.etage === 'toit' ? haut - S.toit : a.etage === 'socle' ? sol - hs : yEtage(a.etage ?? 0);
    out.push(poser(a.id, cx + (a.dx || 0), y + (a.dy || 0), a.flip ? { flip: true } : {}));
  }

  return { nom: b.nom, strate: b.strate, placements: out, x: x0, x1: x0 + largeurBatiment(n), sol, haut, travees: n, etages: nbE };
}

// ---------- structures ----------

// Pilier géant : base, fûts de 4 u empilés, chapiteau sous la dalle.
// sol : bas de la base ; sousDalle : dessous de la dalle portée. Hauteur = 4 u + k·4 u.
export function pilierGeant(x, sol, sousDalle) {
  const H = sol - sousDalle, k = (H - 4 * U) / (4 * U);
  if (!Number.isInteger(k) || k < 0) throw new Error(`hauteur de pilier géant invalide : ${H} px`);
  const out = [poser('st_pilier_base', x, sol - 2 * U)];
  for (let j = 0; j < k; j++) out.push(poser('st_pilier_fut', x, sol - 2 * U - (j + 1) * 4 * U));
  out.push(poser('st_pilier_chapiteau', x, sousDalle));
  return out;
}

// Dalle de strate : about gauche, tronçons, about droit. y = dessus de la dalle.
export function dalle(type, x, y, largeur, { g = true, d = true } = {}) {
  const n = largeur / (2 * U);
  if (!Number.isInteger(n) || n < 2) throw new Error(`largeur de dalle invalide : ${largeur}`);
  const out = [];
  for (let j = 0; j < n; j++) {
    const s = j === 0 && g ? 'g' : j === n - 1 && d ? 'd' : 'm';
    out.push(poser(`st_dalle_${type}_${s}`, x + j * 2 * U, y));
  }
  return out;
}

// Colonne de tuiles verticales (chaîne, conduit) centrée sur xc, de y0 jusqu'à couvrir y1.
export function colonne(id, xc, y0, y1) {
  const out = [];
  for (let y = y0; y < y1; y += def(id).dims.h) out.push(poser(id, xc - def(id).dims.w / 2, y));
  return out;
}

// Escalier en lacets dans une colonne de 4 u : une volée sur deux est retournée.
export function escalierLacets(x, sol, volees) {
  const out = [];
  for (let k = 0; k < volees; k++) out.push(poser('st_escalier', x, sol - (k + 1) * 4 * U, k % 2 ? { flip: true } : {}));
  return out;
}

// Rangée de tuiles horizontales (passerelle, soubassement) de x0 à x1.
export function rangee(id, x0, x1, y) {
  const out = [];
  for (let x = x0; x < x1; x += def(id).dims.w) out.push(poser(id, x, y));
  return out;
}
