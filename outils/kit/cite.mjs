// La Cité : une ville deux fois plus large que les scènes de démonstration (5 120 px),
// pensée comme un niveau de jeu. Deux escaliers (un à chaque bout), deux herses,
// deux ascenseurs, trois plateaux des Hauteurs et une cathédrale au centre.
// Tout le reste est tiré d'une graine avec les règles du générateur de villes.
import { U, rng } from './core.mjs';
import { batiment, pilierGeant, dalle, colonne, rangee, poser, poserSur, largeurBatiment } from './assemblage.mjs';
import { BF_T, BO_RDC, BO_ET, HT_RDC, HT_ET, tirer, rang, avecUn, libres, remplir } from './villes.mjs';

export const CADRE_CITE = { largeur: 5120, hauteur: 3136, yHauteurs: 1280, yBourg: 2112, ySol: 2944 };
const { largeur: LW, yHauteurs: YH, yBourg: YB, ySol: YS } = CADRE_CITE;

// Escalier en lacets ; arrivee = 'gauche' si la dernière volée doit déboucher à gauche de la colonne.
function escalier(x, arrivee) {
  const out = [poserSur('st_soubassement', x, YS)], vol = [];
  for (let k = 0; k < 6; k++) {
    const versDroite = arrivee === 'gauche' ? k % 2 === 0 : k % 2 === 1;  // k = 5 : dernière volée
    const yb = YS - 2 * U - k * 4 * U;
    out.push(poser('st_escalier', x, yb - 4 * U, versDroite ? {} : { flip: true }));
    vol.push(versDroite ? { x0: x, y0: yb, x1: x + 4 * U, y1: yb - 4 * U } : { x0: x + 4 * U, y0: yb, x1: x, y1: yb - 4 * U });
  }
  return { placements: out, volees: vol };
}

export function genererCite(graine = 'cite', { nom = 'La Cité' } = {}) {
  const R = rng(`cite_${graine}`);
  const couches = [], batiments = [];
  const couche = (n, pl) => couches.push({ nom: n, placements: pl });
  const bat = b => { const r = batiment({ ...b, nom: `${graine}_${b.nom}` }); batiments.push(r); return r; };

  // ---------- ossature ----------
  const bxs = 192, bxe = 4928;                       // dalle du Bourg ; escaliers en [64, 192] et [4928, 5056]
  const lifts = [1024, 3648];                        // puits d'ascenseur (128 px)
  const segH = [[640, lifts[0]], [lifts[0] + 128, lifts[1]], [lifts[1] + 128, 4480]];
  const CATH = { tourG: 1840, cath: 2224, tourD: 2768 }; // ensemble central

  const pilBas = [];
  for (let x = bxs + 64; x + 96 < bxe - 64; x += R.pick([544, 608, 672, 736])) pilBas.push(x);
  if (bxe - 160 - pilBas[pilBas.length - 1] > 320) pilBas.push(bxe - 160);
  const pilHaut = [];
  for (const [s, e] of segH) {
    if (e - s < 256) { pilHaut.push(s + 16); continue; }
    for (let x = s + 16; x + 96 <= e - 16; x += R.pick([512, 672, 704])) pilHaut.push(x); // écarts où tiennent 2, 2+1 ou 3 travées
    if (e - 112 - pilHaut[pilHaut.length - 1] > 320) pilHaut.push(e - 112);
  }
  // conduits : un sous le grand plateau (à gauche de la cathédrale), un sous le plateau de droite
  // (collés contre un pilier pour ne pas couper la rue du Bourg)
  const conduits = [];
  for (const [s, e] of [[segH[1][0] + 200, CATH.tourG], [segH[2][0] + 200, segH[2][1] - 64]]) {
    const c = pilHaut.filter(p => p > s && p < e);
    if (c.length) conduits.push(R.pick(c) - 28);
  }

  couche('piliers_bas_fonds', pilBas.flatMap(x => pilierGeant(x, YS, YB + 2 * U)));
  couche('conduits', conduits.flatMap(xc => colonne('st_conduit', xc, YH + 2 * U, YB + 2 * U)));
  couche('dalle_bourg', dalle('bourg', bxs, YB, bxe - bxs));
  couche('piliers_bourg', pilHaut.flatMap(x => pilierGeant(x, YB, YH + 2 * U)));
  couche('dalle_hauteurs', segH.flatMap(([s, e]) => dalle('hauteurs', s, YH, e - s)));

  // ---------- les Bas-Fonds ----------
  const escG = escalier(bxs - 128, 'droite'), escD = escalier(bxe, 'gauche');
  const resBF = [...pilBas.map(x => [x - 12, x + 108]), [-999, bxs + 12], [bxe - 12, LW + 200]];
  const bfs = [];
  for (const [a, b] of libres(-64, LW + 64, resBF)) {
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
  const passerelles = [], plPass = [];
  const yPass = YS - 3 * U - 2 * 4 * U - U;
  for (let k = 0; k + 1 < bfs.length; k++) {
    const A = bfs[k], B = bfs[k + 1], e = B.x - A.x1;
    if (e >= 32 && e <= 240 && A.f >= 3 && B.f >= 3 && R.chance(0.8)) {
      const pl = rangee('st_passerelle_planches', A.x1 - 16, B.x + 16, yPass);
      plPass.push(...pl);
      passerelles.push({ x0: A.x1 - 16, x1: pl[pl.length - 1].x + 64, y: yPass + 26 });
    }
  }
  couche('bas_fonds', [...plPass, ...bfs.flatMap(b => b.pl)]);
  const sorties = conduits.map(xc => xc - 16);
  const autre = libres(bxs + 64, bxe - 96, pilBas.map(x => [x - 48, x + 144]).concat(conduits.map(xc => [xc - 240, xc + 240])));
  for (let k = 0; k < 2 && autre.length; k++) { const [a, b] = R.pick(autre); sorties.push(Math.round((a + (b - a) * R.r(0.2, 0.8)) / 16) * 16); }
  couche('deversoirs', sorties.map(x => poser('st_conduit_sortie', x, YB + 2 * U)));
  couche('escaliers', [...escG.placements, ...escD.placements]);

  // ---------- le Bourg ----------
  const herses = [bxs, bxe - 192];
  const resBO = [[-999, bxs + 204], [bxe - 204, LW + 200], ...pilHaut.map(x => [x - 12, x + 108]),
    ...lifts.map(g => [g - 20, g + 148]), ...conduits.map(xc => [xc - 24, xc + 24])];
  const bouts = segH.flat();
  const sousDalle = (x, x1) => segH.some(([s, e]) => x1 > s - 48 && x < e + 48);
  const bos = [];
  for (const [a, b] of libres(bxs + 204, bxe - 204, resBO)) {
    bos.push(...remplir(R, a, b, [[1, 3], [2, 4], [3, 1]], [0, 0, 16], (x, n) => {
      const w = largeurBatiment(n), sd = sousDalle(x, x + w);
      const about = sd && bouts.some(e => x - 80 < e && e < x + w + 80);
      const f = Math.min(about ? 2 : 3, tirer(R, [[1, 1], [2, 4], [3, 4]]));
      const etages = [avecUn(R, rang(R, n, BO_RDC), 'bo_rdc_porte'), ...Array.from({ length: f - 1 }, () => rang(R, n, BO_ET))];
      const tourelle = !sd && n === 1 && f >= 2 && R.chance(0.8);
      const acc = [];
      if (R.chance(0.45)) acc.push({ id: R.pick(['bo_enseigne_botte', 'bo_enseigne_cle']), col: 'p1', etage: 0, dy: R.pick([22, 26]) });
      if (R.chance(0.6)) acc.push(R.chance(0.5)
        ? { id: 'bo_lanterne_murale', col: 'p0', etage: 0, dx: -32, dy: 44, flip: true }
        : { id: 'bo_lanterne_murale', col: `p${n}`, etage: f > 1 ? 1 : 0, dy: 50 });
      const r = bat({ nom: `bo_${x}`, strate: 'bourg', x, sol: YB, etages, sommet: tourelle ? 'bo_sommet_tourelle' : undefined, accessoires: acc });
      return { pl: r.placements, x1: r.x1 };
    }));
  }
  couche('bourg', [...bos.flatMap(b => b.pl), poserSur('st_herse', herses[0], YB, { flip: true }), poserSur('st_herse', herses[1], YB)]);

  // ---------- les ascenseurs des nantis ----------
  const ascenseurs = lifts.map(g => ({ g, yCage: YH + 2 * U + 64 * R.i(1, 6), yCw: YB - 64 * R.i(3, 8) }));
  couche('ascenseurs', ascenseurs.flatMap(({ g, yCage, yCw }) => [
    ...colonne('st_chaine', g + 48, YH, yCage - 8),
    ...colonne('st_chaine', g + 112, YH, yCw),
    poser('st_ascenseur', g, yCage),
    poser('st_contrepoids', g + 96, yCw),
  ]));

  // ---------- les Hauteurs ----------
  const hts = [];
  const lanternes = n => [{ id: 'ht_lanterne', col: 'p0', etage: 0, dx: -32, dy: 96, flip: true }, { id: 'ht_lanterne', col: `p${n}`, etage: 0, dy: 96 }];
  const garg = n => (R.chance(0.5) ? [{ id: 'ht_gargouille', col: `p${n}`, etage: 'toit', dx: 32, dy: 118 }] : []);
  const remplirHt = (s, e) => remplir(R, s, e, [[1, 3], [2, 3]], [32, 48, 64, 96], (x, n) => {
    if (n === 2) {
      const r = bat({ nom: `ht_pal_${x}`, strate: 'hauteurs', x, sol: YH,
        etages: [avecUn(R, rang(R, 2, HT_RDC), 'ht_rdc_portail', 0.9), avecUn(R, rang(R, 2, HT_ET), 'ht_etage_balcon', 0.5)],
        toits: R.chance(0.5) ? ['ht_balustrade', 'ht_balustrade'] : undefined,
        accessoires: [...(R.chance(0.7) ? lanternes(2) : []), ...(R.chance(0.7) ? [{ id: 'ht_banniere', col: 'p1', etage: 1, dy: 40 }] : []), ...garg(2)] });
      return { pl: r.placements, x1: r.x1 };
    }
    const type = tirer(R, [['tour', 4], ['hotel', 3], ['beffroi', 3]]);
    const f = type === 'beffroi' ? 3 : 2;
    const r = bat({ nom: `ht_${type}_${x}`, strate: 'hauteurs', x, sol: YH,
      etages: [rang(R, 1, HT_RDC), ...Array.from({ length: f - 1 }, () => rang(R, 1, HT_ET))],
      sommet: type === 'tour' ? 'ht_sommet_fleche' : undefined,
      accessoires: [...(type !== 'tour' ? garg(1) : []), ...(R.chance(0.4) ? [lanternes(1)[1]] : [])] });
    return { pl: r.placements, x1: r.x1 };
  });
  hts.push(...remplirHt(segH[0][0] + 16, segH[0][1] - 16));
  hts.push(...remplirHt(segH[1][0] + 16, CATH.tourG - 32));
  // la cathédrale : deux tours à flèche, deux arcs-boutants, la rosace au centre
  const cath = [];
  cath.push(...bat({ nom: 'ht_tour_nord', strate: 'hauteurs', x: CATH.tourG, sol: YH,
    etages: [['ht_rdc_fenetre'], ['ht_etage_lancette']], sommet: 'ht_sommet_fleche',
    accessoires: [{ id: 'ht_lanterne', col: 'p0', etage: 0, dx: -32, dy: 96, flip: true }] }).placements);
  const xa = CATH.cath - 192, xb = CATH.cath + largeurBatiment(2);
  cath.push(poserSur('ht_socle_pilier', xa, YH), poserSur('ht_contrefort_rdc', xa, YH - 2 * U), poserSur('ht_arc_boutant', xa, YH - 2 * U - 8 * U));
  cath.push(poserSur('ht_socle_pilier', xb + 160, YH, { flip: true }), poserSur('ht_contrefort_rdc', xb + 160, YH - 2 * U, { flip: true }), poserSur('ht_arc_boutant', xb, YH - 2 * U - 8 * U, { flip: true }));
  cath.push(...bat({ nom: 'ht_cathedrale', strate: 'hauteurs', x: CATH.cath, sol: YH,
    etages: [['ht_rdc_portail', 'ht_rdc_portail'], ['ht_rosace', null]],
    accessoires: [{ id: 'ht_gargouille', col: 'p0', etage: 'toit', dx: -64, dy: 118, flip: true }, { id: 'ht_gargouille', col: 'p2', etage: 'toit', dx: 32, dy: 118 }] }).placements);
  cath.push(...bat({ nom: 'ht_tour_sud', strate: 'hauteurs', x: CATH.tourD, sol: YH,
    etages: [['ht_rdc_fenetre'], ['ht_etage_lancette']], sommet: 'ht_sommet_fleche',
    accessoires: [{ id: 'ht_lanterne', col: 'p1', etage: 0, dy: 96 }] }).placements);
  hts.push({ pl: cath });
  hts.push(...remplirHt(CATH.tourD + largeurBatiment(1) + 32, segH[1][1] - 16));
  hts.push(...remplirHt(segH[2][0] + 16, segH[2][1] - 16));
  couche('hauteurs', [...hts.flatMap(b => b.pl), ...lifts.map(g => poserSur('st_poulie', g, YH))]);

  const placements = couches.flatMap(c => c.placements.map(p => ({ ...p, couche: c.nom })));
  return {
    ...CADRE_CITE, graine, nom, couches, batiments, placements,
    ossature: { bxs, bxe, segH, ascenseurs, herses, conduits, passerelles, volees: [...escG.volees, ...escD.volees],
      escaliers: [{ x: bxs - 128, arrivee: 'droite' }, { x: bxe, arrivee: 'gauche' }], cathedrale: { x: CATH.tourG, x1: CATH.tourD + largeurBatiment(1), portail: CATH.cath + 32 + 64 } },
  };
}
