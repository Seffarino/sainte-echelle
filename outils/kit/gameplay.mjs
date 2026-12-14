// Données de jeu d'une cité : ce qu'un moteur a besoin de savoir en plus des images.
// Toutes les cotes sont en px @1x, origine en haut à gauche, y vers le bas.
import { U } from './core.mjs';
import { def } from './assemblage.mjs';

const PORTES = { bf_travee_porte: 'porte', bo_rdc_porte: 'porte', bo_rdc_echoppe: 'echoppe', bo_rdc_forge: 'forge', ht_rdc_portail: 'portail' };

export function donneesJeu(sc) {
  const { largeur: W, hauteur: H, yHauteurs: YH, yBourg: YB, ySol: YS, ossature: o } = sc;
  const E = 2 * U; // épaisseur des dalles

  const solides = [
    { nom: 'sol', x: 0, y: YS, l: W, h: H - YS },
    { nom: 'dalle_bourg', x: o.bxs, y: YB, l: o.bxe - o.bxs, h: E },
    ...o.segH.map(([s, e], i) => ({ nom: `dalle_hauteurs_${i + 1}`, x: s, y: YH, l: e - s, h: E })),
    ...o.escaliers.map((es, i) => ({ nom: `soubassement_${i + 1}`, x: es.x, y: YS - E, l: 4 * U, h: E })),
  ];
  const pentes = o.volees.map((v, i) => ({ nom: `volee_${i + 1}`, ...v, traversable: 'par_dessous' }));
  const plateformes = o.passerelles.map((p, i) => ({ nom: `passerelle_${i + 1}`, x0: p.x0, x1: p.x1, y: p.y, traversable: 'par_dessous' }));
  const ascenseurs = o.ascenseurs.map(({ g, yCage, yCw }, i) => ({
    nom: `ascenseur_${i + 1}`, puits: { x: g, l: 4 * U, y: YH, h: YB - YH },
    arrets: { haut: YH, bas: YB }, cabine: { x: g, y: yCage, l: def('st_ascenseur').dims.w, h: def('st_ascenseur').dims.h },
    contrepoids: { x: g + 96, y: yCw }, note: 'la cabine monte du Bourg (arrêt bas) aux Hauteurs (arrêt haut) ; seul passage entre ces deux strates',
  }));
  const herses = o.herses.map((x, i) => ({ nom: `herse_${i + 1}`, x, y: YB - 6 * U, l: 6 * U, h: 6 * U, note: 'contrôle entre les Bas-Fonds (escalier) et le Bourg' }));

  const batiments = sc.batiments.map(b => ({ nom: b.nom, strate: b.strate, x: b.x, x1: b.x1, sol: b.sol, haut: b.haut, travees: b.travees, etages: b.etages }));
  const portes = [];
  for (const p of sc.placements) {
    const type = PORTES[p.id];
    if (!type) continue;
    const d = def(p.id).dims, x = p.x + d.w / 2, y = p.y + d.h;
    const b = batiments.find(b => x >= b.x && x <= b.x1 && y <= b.sol && y > b.haut);
    const S = { bas_fonds: [96, 128], bourg: [32, 160], hauteurs: [64, 256] }[def(p.id).strate];
    const etage = b && S ? Math.round((b.sol - S[0] - y) / S[1]) : null;
    portes.push({ type, piece: p.id, x, y, strate: def(p.id).strate, batiment: b ? b.nom : null, etage });
  }

  const zones = [
    { nom: 'hauteurs', x: 0, y: 0, l: W, h: YH + E },
    { nom: 'bourg', x: 0, y: YH + E, l: W, h: YB - YH },
    { nom: 'bas_fonds', x: 0, y: YB + E, l: W, h: H - YB - E },
  ];
  const portail = portes.filter(p => p.type === 'portail').sort((a, b) => Math.abs(a.x - o.cathedrale.portail) - Math.abs(b.x - o.cathedrale.portail))[0];
  return {
    unites: 'px @1x, origine en haut à gauche, y vers le bas',
    taille: { l: W, h: H }, niveaux: { dalleHauteurs: YH, dalleBourg: YB, solBasFonds: YS },
    depart: { x: 360, y: YS, note: 'Bas-Fonds, à gauche' },
    arrivee: portail ? { x: portail.x, y: portail.y, note: 'portail de la cathédrale' } : null,
    solides, pentes, plateformes, ascenseurs, herses, portes, zones, batiments,
  };
}

// ---------- lumières, à partir des cartes émissives (navigateur) ----------
// Une pièce peut porter plusieurs sources (la herse a deux lanternes) : composantes connexes
// du masque émissif sur une grille de 4 px.
const CASE = 4;
export function sourcesPiece(canvasEmissif) {
  const l = canvasEmissif.width, h = canvasEmissif.height;
  const d = canvasEmissif.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, l, h).data;
  const gl = Math.ceil(l / CASE), gh = Math.ceil(h / CASE), grille = new Int32Array(gl * gh).fill(-1);
  const lum = i => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
  for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) if (lum((y * l + x) * 4) > 40) grille[Math.floor(y / CASE) * gl + Math.floor(x / CASE)] = 0;
  const sources = [];
  let n = 0;
  for (let k = 0; k < grille.length; k++) {
    if (grille[k] !== 0) continue;
    n++;
    const pile = [k]; grille[k] = n;
    const cases = [];
    while (pile.length) {
      const c = pile.pop(); cases.push(c);
      const cx = c % gl, cy = (c - cx) / gl;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = cx + dx, y = cy + dy;
        if (x < 0 || y < 0 || x >= gl || y >= gh) continue;
        const v = y * gl + x;
        if (grille[v] === 0) { grille[v] = n; pile.push(v); }
      }
    }
    let s = 0, sx = 0, sy = 0, r = 0, g = 0, b = 0, aire = 0;
    for (const c of cases) {
      const cx = c % gl, cy = (c - cx) / gl;
      for (let y = cy * CASE; y < Math.min(h, cy * CASE + CASE); y++) for (let x = cx * CASE; x < Math.min(l, cx * CASE + CASE); x++) {
        const i = (y * l + x) * 4, v = lum(i);
        if (v <= 40) continue;
        s += v; sx += x * v; sy += y * v; r += d[i] * v; g += d[i + 1] * v; b += d[i + 2] * v; aire++;
      }
    }
    if (aire < 24) continue;
    const hex = v => Math.round(v / s).toString(16).padStart(2, '0');
    sources.push({ x: sx / s, y: sy / s, couleur: `#${hex(r)}${hex(g)}${hex(b)}`, aire, eclat: s / aire / 255 });
  }
  return sources;
}

// sourcesParPiece : Map id → sources (coordonnées dans l'image de la pièce, marges comprises)
export function lumieres(sc, sourcesParPiece) {
  const out = [];
  for (const p of sc.placements) {
    const src = sourcesParPiece.get(p.id);
    if (!src) continue;
    const { w, ml = 0, mr = 0, mt = 0 } = def(p.id).dims, iw = ml + w + mr;
    for (const s of src) {
      const xi = p.flip ? iw - s.x : s.x;                   // image retournée autour de l'emprise
      const x0 = p.flip ? p.x - mr : p.x - ml;
      out.push({
        x: Math.round(x0 + xi), y: Math.round(p.y - mt + s.y), couleur: s.couleur,
        rayon: Math.round(Math.min(360, Math.max(48, Math.sqrt(s.aire) * 7))), intensite: +Math.min(1, s.eclat * 1.2).toFixed(2),
        piece: p.id, strate: def(p.id).strate,
      });
    }
  }
  return out;
}
