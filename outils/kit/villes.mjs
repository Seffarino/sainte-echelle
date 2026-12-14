// Générateur de villes : les mêmes 80 pièces, d'autres agencements.
// Même cadre que la scène démo (dalles en y = 1280 et 2112, sol en 2944), mais les dalles,
// les piliers, l'ascenseur, les conduits et tous les bâtiments sont tirés d'une graine.
import { U, rng } from './core.mjs';
import { batiment, pilierGeant, dalle, colonne, escalierLacets, rangee, poser, poserSur, largeurBatiment, def } from './assemblage.mjs';

export const CADRE = { largeur: 2560, hauteur: 3136, yHauteurs: 1280, yBourg: 2112, ySol: 2944 };
const { largeur: LW, yHauteurs: YH, yBourg: YB, ySol: YS } = CADRE;

export const BF_T = ['bf_travee_porte', 'bf_travee_fenetre', 'bf_travee_condamnee', 'bf_travee_tole', 'bf_travee_ruine', 'bf_travee_linge'];
export const BO_RDC = ['bo_rdc_porte', 'bo_rdc_echoppe', 'bo_rdc_fenetre', 'bo_rdc_forge'];
export const BO_ET = ['bo_etage_fenetre', 'bo_etage_double', 'bo_etage_croix', 'bo_etage_oriel'];
export const HT_RDC = ['ht_rdc_portail', 'ht_rdc_arcade', 'ht_rdc_fenetre', 'ht_rdc_mur'];
export const HT_ET = ['ht_etage_vitrail', 'ht_etage_lancette', 'ht_etage_balcon', 'ht_etage_niche'];

export const tirer = (R, choix) => {
  const tot = choix.reduce((s, [, p]) => s + p, 0);
  let v = R.next() * tot;
  for (const [x, p] of choix) if ((v -= p) < 0) return x;
  return choix[choix.length - 1][0];
};
export const rang = (R, n, liste) => Array.from({ length: n }, () => R.pick(liste));
export const avecUn = (R, row, id, p = 0.75) => { if (!row.includes(id) && R.chance(p)) row[R.i(0, row.length - 1)] = id; return row; };

// Intervalles libres de [a, b] une fois retirées les réserves [x0, x1].
export function libres(a, b, reserves) {
  const r = reserves.filter(([x0, x1]) => x1 > a && x0 < b).sort((p, q) => p[0] - q[0]);
  const out = [];
  let x = a;
  for (const [x0, x1] of r) { if (x0 > x) out.push([x, x0]); x = Math.max(x, x1); }
  if (x < b) out.push([x, b]);
  return out;
}

// Remplit [a, b] de gauche à droite. faire(x, n, reste) → { pl, x1 } ou null.
export function remplir(R, a, b, poids, ecarts, faire) {
  const out = [];
  let x = a + R.pick([0, 16, 32]);
  for (let k = 0; k < 30; k++) {
    const reste = b - x;
    const choix = poids.filter(([n]) => largeurBatiment(n) <= reste);
    if (!choix.length) break;
    const r = faire(x, tirer(R, choix), reste);
    if (!r) break;
    out.push(r);
    x = r.x1 + R.pick(ecarts);
  }
  return out;
}

export function genererVille(graine, { nom = graine, miroir = false } = {}) {
  const R = rng(`ville_${graine}`);
  const couches = [], batiments = [];
  const couche = (n, pl) => couches.push({ nom: n, placements: pl });
  const bat = b => { const r = batiment({ ...b, nom: `${graine}_${b.nom}` }); batiments.push(r); return r; };

  // ---------- ossature ----------
  const bxs = R.pick([64, 128, 192]), bxe = R.pick([2368, 2432]);           // dalle du Bourg ; escalier en bxe
  const hxs = bxs + R.pick([192, 256, 320, 384]), hxe = bxe - R.pick([384, 448, 512, 576]);
  const g = R.chance(0.5) ? hxs + 128 : hxs + 64 * R.i(7, 10);               // puits de l'ascenseur (128 px)
  const segH = [[hxs, g], [g + 128, hxe]];

  const pilBas = [];
  for (let x = bxs + R.pick([32, 64, 96]); x + 96 < bxe - 64; x += R.pick([480, 544, 608, 672, 736])) pilBas.push(x);
  if (bxe - 160 - pilBas[pilBas.length - 1] > 320) pilBas.push(bxe - 160);
  const pilHaut = [];
  for (const [s, e] of segH) {
    if (e - s < 256) { pilHaut.push(s + 16); continue; }
    for (let x = s + 16; x + 96 <= e - 16; x += R.pick([512, 576, 640, 704])) pilHaut.push(x);
    if (e - 112 - pilHaut[pilHaut.length - 1] > 320) pilHaut.push(e - 112);
  }
  // conduit : entre deux piliers du segment droit
  const candidats = [];
  for (let x = segH[1][0] + 64; x < segH[1][1] - 64; x += 32) if (pilHaut.every(p => x < p - 40 || x > p + 136)) candidats.push(x);
  const xc = candidats.length ? R.pick(candidats) : segH[1][0] + 64;

  couche('piliers_bas_fonds', pilBas.flatMap(x => pilierGeant(x, YS, YB + 2 * U)));
  couche('conduits', colonne('st_conduit', xc, YH + 2 * U, YB + 2 * U));
  couche('dalle_bourg', dalle('bourg', bxs, YB, bxe - bxs));
  couche('piliers_bourg', pilHaut.flatMap(x => pilierGeant(x, YB, YH + 2 * U)));
  couche('dalle_hauteurs', segH.flatMap(([s, e]) => dalle('hauteurs', s, YH, e - s)));

  // ---------- les Bas-Fonds ----------
  const resBF = [...pilBas.map(x => [x - 12, x + 108]), [bxe - 12, LW + 200]];
  const bfs = [];
  for (const [a, b] of libres(-64, bxe - 12, resBF)) {
    bfs.push(...remplir(R, a, b, [[1, 3], [2, 4], [3, 2]], [16, 32, 48, 64], (x, n) => {
      const f = tirer(R, [[1, 1], [2, 4], [3, 4], [4, 2]]);
      const etages = Array.from({ length: f }, () => rang(R, n, BF_T));
      avecUn(R, etages[0], 'bf_travee_porte');
      const vigie = n === 1 && f <= 3 && R.chance(0.3);
      const acc = [];
      if (R.chance(0.3)) acc.push({ id: 'bf_enseigne', col: 'p1', etage: 0, dy: 14 });
      if (R.chance(0.65)) acc.push({ id: 'bf_lanterne', col: 'p1', etage: acc.length && f > 1 ? 1 : 0, dy: R.pick([24, 30, 34]) });
      const r = bat({ nom: `bf_${x}`, strate: 'bas_fonds', x, sol: YS, etages, sommet: vigie ? 'bf_sommet_vigie' : undefined, accessoires: acc });
      return { pl: r.placements, x1: r.x1, x, f };
    }));
  }
  const passerelles = [];
  for (let k = 0; k + 1 < bfs.length; k++) {
    const A = bfs[k], B = bfs[k + 1], e = B.x - A.x1;
    if (e >= 32 && e <= 240 && A.f >= 3 && B.f >= 3 && R.chance(0.7)) passerelles.push(...rangee('st_passerelle_planches', A.x1 - 16, B.x + 16, YS - 3 * U - 2 * 4 * U - U));
  }
  couche('bas_fonds', [...passerelles, ...bfs.flatMap(b => b.pl)]);
  const sorties = [xc - 16];
  const autre = libres(bxs + 64, bxe - 96, pilBas.map(x => [x - 48, x + 144]).concat([[xc - 200, xc + 200]]));
  if (autre.length) { const [a, b] = R.pick(autre); sorties.push(Math.round((a + (b - a) * R.r(0.2, 0.8)) / 16) * 16); }
  couche('deversoirs', sorties.map(x => poser('st_conduit_sortie', x, YB + 2 * U)));
  couche('escalier', [poserSur('st_soubassement', bxe, YS), ...escalierLacets(bxe, YS - 2 * U, 6)]);

  // ---------- le Bourg ----------
  const resBO = [[-999, bxs + 16], [bxe - 204, LW + 200], ...pilHaut.map(x => [x - 12, x + 108]), [g - 20, g + 148], [xc - 24, xc + 24]];
  const sousDalle = (x, x1) => x1 > hxs - 48 && x < hxe + 48;
  const bos = [];
  for (const [a, b] of libres(bxs + 16, bxe - 204, resBO)) {
    bos.push(...remplir(R, a, b, [[1, 3], [2, 4], [3, 1]], [0, 0, 16], (x, n) => {
      const w = largeurBatiment(n), sd = sousDalle(x, x + w);
      // sous un about de dalle (culs-de-lampe), les cheminées de 3 étages toucheraient : 2 étages max
      const about = sd && [hxs, g, g + 128, hxe].some(e => x - 80 < e && e < x + w + 80);
      const f = Math.min(about ? 2 : 3, tirer(R, [[1, 1], [2, 4], [3, 4]]));
      const etages = [avecUn(R, rang(R, n, BO_RDC), 'bo_rdc_porte'), ...Array.from({ length: f - 1 }, () => rang(R, n, BO_ET))];
      const tourelle = !sd && n === 1 && f >= 2 && R.chance(0.7);
      const acc = [];
      if (R.chance(0.45)) acc.push({ id: R.pick(['bo_enseigne_botte', 'bo_enseigne_cle']), col: 'p1', etage: 0, dy: R.pick([22, 26]) });
      if (R.chance(0.6)) acc.push(R.chance(0.5)
        ? { id: 'bo_lanterne_murale', col: 'p0', etage: 0, dx: -32, dy: 44, flip: true }
        : { id: 'bo_lanterne_murale', col: `p${n}`, etage: f > 1 ? 1 : 0, dy: 50 });
      const r = bat({ nom: `bo_${x}`, strate: 'bourg', x, sol: YB, etages, sommet: tourelle ? 'bo_sommet_tourelle' : undefined, accessoires: acc });
      return { pl: r.placements, x1: r.x1 };
    }));
  }
  couche('bourg', [...bos.flatMap(b => b.pl), poserSur('st_herse', bxe - 192, YB)]);

  // ---------- l'ascenseur des nantis ----------
  const yCage = YH + 2 * U + 64 * R.i(1, 6), yCw = YB - 64 * R.i(3, 8);
  couche('ascenseur', [
    ...colonne('st_chaine', g + 48, YH, yCage - 8),
    ...colonne('st_chaine', g + 112, YH, yCw),
    poser('st_ascenseur', g, yCage),
    poser('st_contrepoids', g + 96, yCw),
  ]);

  // ---------- les Hauteurs ----------
  const hts = [];
  for (const [s, e] of segH) {
    if (e - s < 224) { for (let x = s; x + 128 <= e; x += 128) hts.push({ pl: [poserSur('ht_balustrade', x, YH)] }); continue; }
    hts.push(...remplir(R, s + 16, e - 16, [[1, 3], [2, 3]], [32, 48, 64, 96], (x, n, reste) => {
      const lanternes = [{ id: 'ht_lanterne', col: 'p0', etage: 0, dx: -32, dy: 96, flip: true }, { id: 'ht_lanterne', col: `p${n}`, etage: 0, dy: 96 }];
      const garg = R.chance(0.5) ? [{ id: 'ht_gargouille', col: `p${n}`, etage: 'toit', dx: 32, dy: 118 }] : [];
      if (n === 2) {
        if (R.chance(0.45)) {
          const arc = reste >= largeurBatiment(2) + 224 && R.chance(0.6);
          const xb = arc ? x + 192 : x;
          const pl = arc ? [poserSur('ht_socle_pilier', x, YH), poserSur('ht_contrefort_rdc', x, YH - 2 * U), poserSur('ht_arc_boutant', x, YH - 2 * U - 8 * U)] : [];
          const r = bat({ nom: `ht_cath_${x}`, strate: 'hauteurs', x: xb, sol: YH, etages: [[R.pick(['ht_rdc_arcade', 'ht_rdc_fenetre']), 'ht_rdc_portail'], ['ht_rosace', null]], accessoires: R.chance(0.5) ? garg : [] });
          return { pl: [...pl, ...r.placements], x1: r.x1 };
        }
        const r = bat({ nom: `ht_pal_${x}`, strate: 'hauteurs', x, sol: YH,
          etages: [avecUn(R, rang(R, 2, HT_RDC), 'ht_rdc_portail', 0.9), avecUn(R, rang(R, 2, HT_ET), 'ht_etage_balcon', 0.5)],
          toits: R.chance(0.5) ? ['ht_balustrade', 'ht_balustrade'] : undefined,
          accessoires: [...(R.chance(0.7) ? lanternes : []), ...(R.chance(0.7) ? [{ id: 'ht_banniere', col: 'p1', etage: 1, dy: 40 }] : []), ...garg] });
        return { pl: r.placements, x1: r.x1 };
      }
      const type = tirer(R, [['tour', 5], ['hotel', 3], ['beffroi', 2]]);
      const f = type === 'beffroi' ? 3 : 2;
      const r = bat({ nom: `ht_${type}_${x}`, strate: 'hauteurs', x, sol: YH,
        etages: [rang(R, 1, HT_RDC), ...Array.from({ length: f - 1 }, () => rang(R, 1, HT_ET))],
        sommet: type === 'tour' ? 'ht_sommet_fleche' : undefined,
        accessoires: [...(type !== 'tour' ? garg : []), ...(R.chance(0.4) ? [lanternes[1]] : [])] });
      return { pl: r.placements, x1: r.x1 };
    }));
  }
  couche('hauteurs', [...hts.flatMap(b => b.pl), poserSur('st_poulie', g, YH)]);

  let placements = couches.flatMap(c => c.placements.map(p => ({ ...p, couche: c.nom })));
  if (miroir) placements = placements.map(p => ({ ...p, x: LW - p.x - def(p.id).dims.w, flip: !p.flip }));
  return { ...CADRE, graine, nom, couches, batiments, placements };
}
