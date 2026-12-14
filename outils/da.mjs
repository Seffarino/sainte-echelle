// Visuels de la direction artistique : comparaison des trois strates à la même échelle,
// nuancier de matières, recadrages de la scène démo. Écrit dans apercus/da/ (WebP).
import { toile, rasteriser, rasterPiece } from './rendu.mjs';
import { batiment, def } from './kit/assemblage.mjs';
import { Pic, rng, clair, sombre } from './kit/core.mjs';
import { appareil, planches, bardage, tole, enduit, ardoises, poutre, poutreDiag, salissure, mousse } from './kit/materiaux.mjs';
import { PAL_BF } from './kit/bas_fonds.mjs';
import { PAL_BO } from './kit/bourg.mjs';
import { PAL_HT } from './kit/hauteurs.mjs';

const DOSSIER = 'apercus/da';

async function ecrire(c, nom, q = 0.88) {
  const blob = await new Promise(ok => c.toBlob(ok, 'image/webp', q));
  const r = await fetch(`/api/fichier?chemin=${encodeURIComponent(`${DOSSIER}/${nom}`)}`, { method: 'POST', body: blob });
  if (!r.ok) throw new Error(`${nom} : ${r.status}`);
  return { nom, ko: Math.round(blob.size / 1024), l: c.width, h: c.height };
}

function charger(src) {
  return new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
}

// Gabarit de personnage : 64 px (2 u), pieds en (cx, pied).
function gabarit(ctx, cx, pied, e, couleur) {
  const s = v => v * e, top = pied - 64;
  ctx.save();
  ctx.fillStyle = couleur;
  ctx.beginPath(); ctx.arc(s(cx), s(top + 7), s(6.5), 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(s(cx - 4), s(top + 13));
  ctx.lineTo(s(cx + 4), s(top + 13));
  ctx.quadraticCurveTo(s(cx + 11), s(top + 16), s(cx + 11), s(top + 26));
  ctx.lineTo(s(cx + 14), s(pied));
  ctx.lineTo(s(cx - 14), s(pied));
  ctx.lineTo(s(cx - 11), s(top + 26));
  ctx.quadraticCurveTo(s(cx - 11), s(top + 16), s(cx - 4), s(top + 13));
  ctx.fill();
  ctx.restore();
}

// Trois bâtiments de 2 travées (352 px), un par strate, posés sur le même sol.
export async function comparaison(e = 2) {
  const ECART = 96, L = 352;
  const bats = [
    batiment({ nom: 'bf', strate: 'bas_fonds', x: 0, sol: 0,
      etages: [['bf_travee_porte', 'bf_travee_fenetre'], ['bf_travee_linge', 'bf_travee_tole']],
      accessoires: [{ id: 'bf_lanterne', col: 'p1', etage: 1, dy: 34 }] }),
    batiment({ nom: 'bo', strate: 'bourg', x: L + ECART, sol: 0,
      etages: [['bo_rdc_echoppe', 'bo_rdc_porte'], ['bo_etage_double', 'bo_etage_oriel'], ['bo_etage_fenetre', 'bo_etage_croix']],
      accessoires: [{ id: 'bo_enseigne_botte', col: 'p1', etage: 0, dy: 22 }] }),
    batiment({ nom: 'ht', strate: 'hauteurs', x: 2 * (L + ECART), sol: 0,
      etages: [['ht_rdc_arcade', 'ht_rdc_portail'], ['ht_rosace', null]] }),
  ];
  const pls = bats.flatMap(b => b.placements);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const pl of pls) {
    const { w, h, ml = 0, mt = 0, mr = 0, mb = 0 } = def(pl.id).dims;
    x0 = Math.min(x0, pl.x - ml); y0 = Math.min(y0, pl.y - mt);
    x1 = Math.max(x1, pl.x + w + mr); y1 = Math.max(y1, pl.y + h + mb);
  }
  const PAD = 64, ox = PAD - 0, oy = PAD - y0;      // x0 vaut ~0 : on garde un pas de grille régulier
  const W = 3 * L + 2 * ECART + 2 * PAD, H = y1 - y0 + 2 * PAD - 40;
  const c = toile(W * e, H * e), ctx = c.getContext('2d');
  for (const pl of pls) {
    const d = def(pl.id), img = await rasterPiece(pl.id, 'couleur', e);
    const { w, ml = 0, mt = 0 } = d.dims;
    const x = (pl.x + ox) * e, y = (pl.y + oy) * e;
    if (!pl.flip) ctx.drawImage(img, x - ml * e, y - mt * e);
    else { ctx.save(); ctx.translate(2 * x + w * e, 0); ctx.scale(-1, 1); ctx.drawImage(img, x - ml * e, y - mt * e); ctx.restore(); }
  }
  // sol commun
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, oy * e, c.width, 3 * e);
  // gabarits 64 px au seuil des portes : rez-de-chaussée = sol − socle − poutre basse
  const rouge = '#e0506a';
  gabarit(ctx, ox + 150, oy - 96 - 9, e, rouge);
  gabarit(ctx, ox + L + ECART + 176, oy - 32, e, rouge);
  gabarit(ctx, ox + 2 * (L + ECART) + 176, oy - 64, e, rouge);
  return { c, info: { W, H, PAD, L, ECART, sol: oy } };
}

// Nuancier : textures 96 × 96 tirées des fonctions de matière du kit.
const MATIERES = {
  mat_bf_planches: p => planches(p, rng('m1'), 0, 0, 96, 96, { bois: PAL_BF.bois, irreg: 3 }),
  mat_bf_tole: p => { const R = rng('m2'); p.rect(0, 0, 96, 96, { fill: PAL_BF.joint });
    tole(p, R, -6, -4, 60, 70, { base: PAL_BF.tole[0], rouille: PAL_BF.rouille, ombre: false, angle: -3 });
    tole(p, R, 40, 22, 62, 80, { base: PAL_BF.tole[2], rouille: PAL_BF.rouille, angle: 4 }); },
  mat_bf_pierre: p => { const R = rng('m3');
    appareil(p, R, 0, 0, 96, 96, { base: PAL_BF.pierre.b, cl: PAL_BF.pierre.c, so: PAL_BF.pierre.s, joint: PAL_BF.pierreJoint });
    salissure(p, 0, 40, 96, 56, PAL_BF.suie, 0.55); mousse(p, R, 0, 92, 96, PAL_BF.mousse, 0.5); },
  mat_bf_bardage: p => bardage(p, rng('m4'), 0, 0, 96, 96, { bois: PAL_BF.boisGris }),
  mat_bo_pierre: p => appareil(p, rng('m5'), 0, 0, 96, 96, { base: PAL_BO.pierre.b, cl: PAL_BO.pierre.c, so: PAL_BO.pierre.s, joint: PAL_BO.pierreJoint, assise: 16, min: 18, max: 36 }),
  mat_bo_colombage: p => { const R = rng('m6');
    enduit(p, R, 0, 0, 96, 96, { base: PAL_BO.enduits[1], taches: 6 });
    poutreDiag(p, R, 10, 92, 86, 10, 9, { bois: PAL_BO.bois });
    poutre(p, R, 0, 0, 10, 96, { bois: PAL_BO.bois, chevilles: true });
    poutre(p, R, 86, 0, 10, 96, { bois: PAL_BO.bois, chevilles: true });
    poutre(p, R, 0, 0, 96, 10, { bois: PAL_BO.bois, chevilles: true });
    poutre(p, R, 0, 86, 96, 10, { bois: PAL_BO.bois, chevilles: true }); },
  mat_bo_ardoise: p => ardoises(p, 0, 0, 96, 96, { couleurs: PAL_BO.ardoise, joint: PAL_BO.ardoiseJoint }),
  mat_bo_brique: p => appareil(p, rng('m8'), 0, 0, 96, 96, { base: PAL_BO.brique[0], cl: clair(PAL_BO.brique[2], 0.15), so: sombre(PAL_BO.brique[1], 0.3), joint: '#4a3a31', assise: 8, min: 15, max: 17, liaison: 8, v: 0.09 }),
  mat_ht_pierre: p => appareil(p, rng('m9'), 0, 0, 96, 96, { base: PAL_HT.pierre.b, cl: PAL_HT.pierre.c, so: PAL_HT.pierre.s, joint: PAL_HT.joint, assise: 16, min: 22, max: 44, v: 0.035, relief: 0.8 }),
  mat_ht_ardoise: p => ardoises(p, 0, 0, 96, 96, { couleurs: PAL_HT.ardoise, joint: PAL_HT.ardoiseJoint }),
};
// Matières prises dans une pièce : [id, x, y] du carré de 96 px, en coordonnées d'emprise.
const RECADRES = {
  mat_ht_vitrail: ['ht_rosace', 96, 72],
  mat_ht_or: ['st_ascenseur', 0, 16],
};

export async function nuancier(e = 2) {
  const out = [];
  for (const [nom, fn] of Object.entries(MATIERES)) {
    const p = new Pic(nom, { w: 96, h: 96 });
    fn(p);
    out.push(await ecrire(await rasteriser(p, 'couleur', e), `${nom}.webp`, 0.9));
  }
  for (const [nom, [id, x, y]] of Object.entries(RECADRES)) {
    const src = await rasterPiece(id, 'couleur', e), { ml = 0, mt = 0 } = def(id).dims;
    const c = toile(96 * e, 96 * e);
    c.getContext('2d').drawImage(src, (ml + x) * e, (mt + y) * e, 96 * e, 96 * e, 0, 0, 96 * e, 96 * e);
    out.push(await ecrire(c, `${nom}.webp`, 0.9));
  }
  return out;
}

// Recadrages des rendus pleine résolution (2560 × 3136) de la scène démo.
export const CADRES = {
  hauteurs: [560, 360, 1760, 1100],
  bourg: [120, 1240, 1760, 1100],
  bas_fonds: [240, 2036, 1760, 1100],
};

export async function recadrages(largeur = 1320) {
  const out = [];
  for (const mode of ['jour', 'nuit']) {
    const img = await charger(`/apercus/scene_${mode}.png?t=${Date.now()}`);
    for (const [strate, [x, y, w, h]] of Object.entries(CADRES)) {
      const c = toile(largeur, Math.round(largeur * h / w));
      const ctx = c.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, x, y, w, h, 0, 0, c.width, c.height);
      out.push(await ecrire(c, `${strate}_${mode}.webp`, 0.86));
    }
    const demi = await charger(`/apercus/scene_${mode}_demi.png?t=${Date.now()}`);
    const c = toile(demi.width, demi.height);
    c.getContext('2d').drawImage(demi, 0, 0);
    out.push(await ecrire(c, `scene_${mode}.webp`, 0.88));
  }
  return out;
}

export async function genererDA() {
  const t = performance.now();
  const { c, info } = await comparaison(2);
  const fichiers = [await ecrire(c, 'comparaison.webp', 0.9)];
  fichiers.push(...await nuancier(2));
  fichiers.push(...await recadrages());
  return { info, fichiers, ms: Math.round(performance.now() - t) };
}
