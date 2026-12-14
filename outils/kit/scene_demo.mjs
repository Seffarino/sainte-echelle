// Scène de démonstration : une coupe verticale de Sainte-Échelle.
// Trois strates superposées sur des dalles portées par des piliers géants :
//   Hauteurs (dalle en y = 1280) · Bourg (dalle en y = 2112) · Bas-Fonds (sol en y = 2944).
// Le Bourg et les Hauteurs sont reliés par l'ascenseur des nantis ; les Bas-Fonds montent
// au Bourg par un escalier en lacets qui bute sur la herse de contrôle.
import { U } from './core.mjs';
import { batiment, pilierGeant, dalle, colonne, escalierLacets, rangee, poser, poserSur } from './assemblage.mjs';

export const SCENE = { largeur: 2560, hauteur: 3136, yHauteurs: 1280, yBourg: 2112, ySol: 2944 };

export function construireScene() {
  const { yHauteurs: YH, yBourg: YB, ySol: YS } = SCENE;
  const couches = [];
  const batiments = [];
  const couche = (nom, placements) => couches.push({ nom, placements });
  const bat = b => { const r = batiment(b); batiments.push(r); return r.placements; };

  // ---------- ossature ----------
  couche('piliers_bas_fonds', [
    ...pilierGeant(160, YS, YB + 2 * U),
    ...pilierGeant(1072, YS, YB + 2 * U),
    ...pilierGeant(1936, YS, YB + 2 * U),
    ...pilierGeant(2288, YS, YB + 2 * U),
  ]);
  couche('conduits', colonne('st_conduit', 736, YH + 2 * U, YB + 2 * U));
  couche('dalle_bourg', dalle('bourg', 128, YB, 2304));
  couche('piliers_bourg', [
    ...pilierGeant(464, YB, YH + 2 * U),
    ...pilierGeant(768, YB, YH + 2 * U),
    ...pilierGeant(1600, YB, YH + 2 * U),
    ...pilierGeant(1936, YB, YH + 2 * U),
  ]);
  couche('dalle_hauteurs', [
    ...dalle('hauteurs', 448, YH, 128),
    ...dalle('hauteurs', 704, YH, 1408),
  ]);

  // ---------- les Bas-Fonds ----------
  couche('bas_fonds', [
    ...rangee('st_passerelle_planches', 1024, 1216, YS - 352 - 32),
    ...rangee('st_passerelle_planches', 1888, 2080, YS - 352 - 32),
    ...bat({ nom: 'bf_a', strate: 'bas_fonds', x: -48, sol: YS,
      etages: [['bf_travee_porte'], ['bf_travee_linge']] }),
    ...bat({ nom: 'bf_b', strate: 'bas_fonds', x: 272, sol: YS,
      etages: [['bf_travee_porte', 'bf_travee_fenetre'], ['bf_travee_tole', 'bf_travee_linge'], ['bf_travee_condamnee', 'bf_travee_fenetre']],
      accessoires: [{ id: 'bf_lanterne', col: 'p1', etage: 1, dy: 34 }] }),
    ...bat({ nom: 'bf_c', strate: 'bas_fonds', x: 640, sol: YS,
      etages: [['bf_travee_ruine'], ['bf_travee_fenetre'], ['bf_travee_tole']], sommet: 'bf_sommet_vigie' }),
    ...bat({ nom: 'bf_d', strate: 'bas_fonds', x: 848, sol: YS,
      etages: [['bf_travee_fenetre'], ['bf_travee_condamnee']] }),
    ...bat({ nom: 'bf_e', strate: 'bas_fonds', x: 1184, sol: YS,
      etages: [['bf_travee_porte', 'bf_travee_ruine', 'bf_travee_fenetre'], ['bf_travee_linge', 'bf_travee_tole', 'bf_travee_fenetre']],
      toits: ['bf_toit_tole_b', 'bf_toit_poele', 'bf_toit_tole_a'],
      accessoires: [{ id: 'bf_enseigne', col: 'p1', etage: 0, dy: 14 }, { id: 'bf_lanterne', col: 'p3', etage: 0, dy: 30 }] }),
    ...bat({ nom: 'bf_f', strate: 'bas_fonds', x: 1712, sol: YS,
      etages: [['bf_travee_porte'], ['bf_travee_fenetre'], ['bf_travee_linge'], ['bf_travee_tole']], toits: ['bf_toit_poele'] }),
    ...bat({ nom: 'bf_g', strate: 'bas_fonds', x: 2064, sol: YS,
      etages: [['bf_travee_fenetre'], ['bf_travee_tole']],
      accessoires: [{ id: 'bf_lanterne', col: 'p1', etage: 0, dy: 24 }] }),
  ]);
  couche('deversoirs', [
    poser('st_conduit_sortie', 720, YB + 2 * U),
    poser('st_conduit_sortie', 1504, YB + 2 * U),
  ]);
  couche('escalier', [
    poserSur('st_soubassement', 2432, YS),
    ...escalierLacets(2432, YS - 2 * U, 6),
  ]);

  // ---------- le Bourg ----------
  couche('bourg', [
    ...bat({ nom: 'bo_a', strate: 'bourg', x: 192, sol: YB,
      etages: [['bo_rdc_porte'], ['bo_etage_fenetre'], ['bo_etage_croix']], sommet: 'bo_sommet_tourelle',
      accessoires: [{ id: 'bo_lanterne_murale', col: 'p1', etage: 0, dy: 44 }] }),
    ...bat({ nom: 'bo_b', strate: 'bourg', x: 880, sol: YB,
      etages: [['bo_rdc_echoppe', 'bo_rdc_porte'], ['bo_etage_double', 'bo_etage_oriel'], ['bo_etage_fenetre', 'bo_etage_croix']],
      accessoires: [{ id: 'bo_enseigne_botte', col: 'p1', etage: 0, dy: 22 }, { id: 'bo_lanterne_murale', col: 'p0', etage: 0, dx: -32, dy: 44, flip: true }] }),
    ...bat({ nom: 'bo_c', strate: 'bourg', x: 1232, sol: YB,
      etages: [['bo_rdc_forge', 'bo_rdc_fenetre'], ['bo_etage_croix', 'bo_etage_fenetre']],
      accessoires: [{ id: 'bo_enseigne_cle', col: 'p2', etage: 0, dy: 26 }] }),
    ...bat({ nom: 'bo_d', strate: 'bourg', x: 1712, sol: YB,
      etages: [['bo_rdc_fenetre'], ['bo_etage_oriel'], ['bo_etage_double']],
      accessoires: [{ id: 'bo_lanterne_murale', col: 'p1', etage: 1, dy: 50 }] }),
    ...bat({ nom: 'bo_e', strate: 'bourg', x: 2048, sol: YB,
      etages: [['bo_rdc_porte'], ['bo_etage_fenetre']], toits: ['bo_pignon_poulie'] }),
    poserSur('st_herse', 2240, YB),
  ]);

  // ---------- l'ascenseur des nantis ----------
  const yCage = 1664, yContrepoids = 1504;
  couche('ascenseur', [
    ...colonne('st_chaine', 624, YH, yCage - 8),
    ...colonne('st_chaine', 688, YH, yContrepoids),
    poser('st_ascenseur', 576, yCage),
    poser('st_contrepoids', 672, yContrepoids),
  ]);

  // ---------- les Hauteurs ----------
  couche('hauteurs', [
    poserSur('ht_balustrade', 448, YH),
    poserSur('st_poulie', 576, YH),
    ...bat({ nom: 'ht_palais', strate: 'hauteurs', x: 736, sol: YH,
      etages: [['ht_rdc_portail', 'ht_rdc_fenetre'], ['ht_etage_balcon', 'ht_etage_niche']],
      toits: ['ht_balustrade', 'ht_balustrade'],
      accessoires: [
        { id: 'ht_lanterne', col: 'p0', etage: 0, dx: -32, dy: 96, flip: true },
        { id: 'ht_lanterne', col: 'p2', etage: 0, dy: 96 },
        { id: 'ht_banniere', col: 'p1', etage: 1, dy: 40 },
        { id: 'ht_gargouille', col: 'p0', etage: 'toit', dx: -64, dy: 118, flip: true },
      ] }),
    poserSur('ht_socle_pilier', 1120, YH),
    poserSur('ht_contrefort_rdc', 1120, YH - 2 * U),
    poserSur('ht_arc_boutant', 1120, YH - 2 * U - 8 * U),
    ...bat({ nom: 'ht_cathedrale', strate: 'hauteurs', x: 1312, sol: YH,
      etages: [['ht_rdc_arcade', 'ht_rdc_portail'], ['ht_rosace', null]] }),
    ...bat({ nom: 'ht_tour', strate: 'hauteurs', x: 1664, sol: YH,
      etages: [['ht_rdc_fenetre'], ['ht_etage_lancette']], sommet: 'ht_sommet_fleche' }),
    ...bat({ nom: 'ht_hotel', strate: 'hauteurs', x: 1888, sol: YH,
      etages: [['ht_rdc_mur'], ['ht_etage_vitrail']],
      accessoires: [{ id: 'ht_gargouille', col: 'p1', etage: 'toit', dx: 32, dy: 118 }] }),
  ]);

  const placements = couches.flatMap(c => c.placements.map(p => ({ ...p, couche: c.nom })));
  return { ...SCENE, couches, batiments, placements };
}
