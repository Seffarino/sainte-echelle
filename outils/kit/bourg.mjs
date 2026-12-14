// Strate 1 — LE BOURG
// Artisans et marchands : rez-de-chaussée en pierre, étages à colombages en encorbellement,
// pignons sur rue couverts d'ardoise. Étages de 5 u (160 px).
import { f, U, clair, sombre, mix } from './core.mjs';
import { piece } from './registre.mjs';
import { appareil, enduit, ardoises, poutre, poutreDiag, planches, salissure, coulure, mousse } from './materiaux.mjs';
import { fenetreBrisee, arcBrise, arcInterieur, bandeArc, hauteurArc, contour } from './gothique.mjs';

const S = 'bourg';
const T = 4 * U;    // 128
const H = 5 * U;    // 160
const HS = U;       // socle 32
const HT = 5 * U;   // rangée de toit 160

export const PAL_BO = {
  enc: '#1a1410',
  pierre: { b: '#8b8177', c: '#a99e91', s: '#655d55', enc: '#1a1410' },
  pierreJoint: '#4c453e',
  enduits: ['#cdb98f', '#d8c7a3', '#c8a68a', '#b8b49b', '#d0b39c'],
  bois: '#4b3527', boisC: '#6a4c3b', boisS: '#2e2018',
  ardoise: ['#4b5361', '#535c6b', '#454d5a', '#5a6270'],
  ardoiseJoint: '#262b33',
  vitre: '#252d38', plomb: '#1d1a18', lueur: '#eaa94d', lueurVive: '#ffdf9c',
  volets: ['#3f5f45', '#7e3530', '#3d5674', '#6b5a2e'],
  fleurs: ['#c0392b', '#e0b33a', '#d16a8a', '#e8e0c8'],
  feuilles: ['#4b6b35', '#3c5a2b'],
  fer: '#26252a',
  brique: ['#8a4a36', '#7a3f2e', '#9a573f', '#83473a'],
  auvent: ['#8c3a32', '#d8c7a0'],
  or: { b: '#c39a3e', c: '#e8c56e', s: '#8c6a24' },
};
const P = PAL_BO;

const def = (id, cat, nom, dims, fn, extra = {}) =>
  piece(id, { strate: S, cat, nom, ...(id.startsWith('bo_rdc_') ? { niveau: 'rdc' } : {}), ...extra }, dims, fn);
const bois = (p, R, x, y, w, h, c = P.bois) => poutre(p, R, x, y, w, h, { bois: c, chevilles: true });
const diag = (p, R, x1, y1, x2, y2, t = 7) => poutreDiag(p, R, x1, y1, x2, y2, t, { bois: P.bois });

// ---------- rez-de-chaussée en pierre ----------
function murPierre(p, R, w = T) {
  appareil(p, R, 0, 0, w, H, { base: P.pierre.b, cl: P.pierre.c, so: P.pierre.s, joint: P.pierreJoint, assise: 16, min: 18, max: 36 });
}
function cordonEtPlinthe(p, R, w = T) {
  p.rect(0, 8, w, 4, { fill: '#000', op: 0.28 });
  p.rect(0, 0, w, 8, { fill: P.pierre.c });
  p.rect(0, 0, w, 1.5, { fill: clair(P.pierre.c, 0.3) });
  p.rect(0, 6.5, w, 1.5, { fill: P.pierre.s });
  p.rect(0, H - 12, w, 12, { fill: sombre(P.pierre.b, 0.12) });
  p.rect(0, H - 12, w, 1.5, { fill: P.pierre.c });
  salissure(p, 0, H - 40, w, 40, '#2a231c', 0.45);
  mousse(p, R, 0, H - 12, w, ['#5b6b3a', '#4d5c31'], 0.12);
}
function vitrage(p, x, y, w, h, o = {}) {
  const clip = p.decoupe(() => p.rect(x, y, w, h));
  p.g({ clip }, () => {
    if (o.allume) p.rect(x, y, w, h, { fill: p.lin(0, y, 0, y + h, [[0, P.lueurVive], [1, P.lueur]]), emi: true });
    else {
      p.rect(x, y, w, h, { fill: P.vitre });
      p.poly([[x, y + h * 0.75], [x + w * 0.55, y], [x + w * 0.8, y], [x, y + h]], { fill: '#9fb2c4', op: 0.12 });
    }
    const s = o.pas ?? 6;
    for (let k = -h; k < w + h; k += s) {
      p.ligne(x + k, y, x + k + h, y + h, { stroke: P.plomb, sw: 0.7 });
      p.ligne(x + k, y + h, x + k + h, y, { stroke: P.plomb, sw: 0.7 });
    }
    p.rect(x, y, w, 2.5, { fill: '#000', op: 0.35 });
  });
}

const dimRdc = { w: T, h: H };

def('bo_rdc_porte', 'travee', 'Rez-de-chaussée — porte en arc brisé', dimRdc, (p, R) => {
  murPierre(p, R);
  const x = 34, w = 60, k = 0.9, ys = 72;
  // archivolte
  p.poly(bandeArc(x - 8, ys, w + 16, (k * w + 8) / (w + 16), 8, ys), { fill: P.pierre.c });
  const ext = arcBrise(x - 8, ys, w + 16, (k * w + 8) / (w + 16)), int = arcInterieur(x - 8, ys, w + 16, (k * w + 8) / (w + 16), 8);
  for (let i = 1; i < ext.length - 1; i += 2) p.ligne(ext[i][0], ext[i][1], int[i][0], int[i][1], { stroke: P.pierreJoint, sw: 0.9 });
  p.pline(ext, { stroke: P.pierre.s, sw: 1.2 });
  // ébrasement et vantail
  const ouv = [[x, H - 4], ...arcBrise(x, ys, w, k), [x + w, H - 4]];
  p.poly(ouv, { fill: '#17110c' });
  const vantail = [[x + 3, H - 4], ...arcBrise(x + 3, ys + 2, w - 6, k), [x + w - 3, H - 4]];
  const clip = p.decoupe(() => p.poly(vantail));
  p.g({ clip }, () => {
    planches(p, R, x, ys - 60, w, H - ys + 56, { bois: ['#5a3d2a', '#4f3524', '#634330'], joint: '#1b120c', min: 9, max: 13, noeuds: 0.2 });
    for (const yy of [ys + 6, H - 30]) {
      p.path(`M${x + 3} ${yy}h${w * 0.55}q8 0 10 -6`, { fill: 'none', stroke: P.fer, sw: 3 });
      p.path(`M${x + w - 3} ${yy + 3}h${-w * 0.3}`, { fill: 'none', stroke: P.fer, sw: 3 });
    }
    for (let i = 0; i < 18; i++) p.cercle(x + 8 + (i % 6) * (w - 16) / 5, ys + 16 + Math.floor(i / 6) * 22, 1.1, { fill: '#18171a' });
    p.rect(x + w / 2 - 1, ys - 40, 2, H, { fill: '#1b120c' });
    p.cercle(x + w / 2 + 9, ys + 34, 4, { fill: 'none', stroke: '#2e2c30', sw: 1.6 });
  });
  p.poly([[x + 3, H - 4], ...arcBrise(x + 3, ys + 2, w - 6, k).slice(0, 15), [x + 9, ys + 2], [x + 9, H - 4]], { fill: '#000', op: 0.35 });
  // seuil
  p.rect(x - 6, H - 6, w + 12, 6, { fill: P.pierre.c });
  p.rect(x - 6, H - 6, w + 12, 1.2, { fill: clair(P.pierre.c, 0.3) });
  cordonEtPlinthe(p, R);
  p.rect(x - 6, H - 12, w + 12, 6, { fill: sombre(P.pierre.b, 0.05) });
});

def('bo_rdc_echoppe', 'travee', 'Rez-de-chaussée — échoppe à étal', dimRdc, (p, R) => {
  murPierre(p, R);
  const x0 = 12, x1 = 116, y0 = 46, y1 = 118;
  // intérieur éclairé
  p.rect(x0, y0, x1 - x0, y1 - y0, { fill: p.lin(0, y0, 0, y1, [[0, '#a8662c'], [1, '#e9a24c']]), emi: true, ef: '#ffc46e' });
  for (const yy of [64, 86]) {
    p.rect(x0, yy, x1 - x0, 3, { fill: '#3b2618', emi: false });
    for (let xx = x0 + 6; xx < x1 - 6; xx += R.r(8, 13)) {
      const t = R.i(0, 2);
      if (t === 0) p.rect(xx, yy - 9, 6, 9, { fill: R.pick(['#6b4a2a', '#7a3d2a', '#4e5a3a']), rx: 1.5 });
      else if (t === 1) p.ellipse(xx + 3, yy - 3.5, 4, 3.5, { fill: '#9a6a34' });
      else p.rect(xx, yy - 11, 3, 11, { fill: '#2f4a3a', rx: 1 });
    }
  }
  p.rect(x0, y0, x1 - x0, 6, { fill: '#000', op: 0.45 });
  p.rect(x0, y0, 6, y1 - y0, { fill: '#000', op: 0.3 });
  // linteau de bois sous arc de décharge
  p.poly(bandeArc(x0 - 4, y0 - 2, x1 - x0 + 8, 0.62, 7, y0 - 2), { fill: P.pierre.c });
  bois(p, R, x0 - 4, y0 - 8, x1 - x0 + 8, 9);
  // étal rabattu et volet bas
  p.rect(x0 - 2, y1 + 6, x1 - x0 + 4, 3, { fill: '#000', op: 0.35 });
  bois(p, R, x0 - 6, y1, x1 - x0 + 12, 7, '#5a4030');
  for (const [xx, c] of [[20, '#c79a52'], [34, '#b5833f'], [50, '#d8c08a'], [70, '#8a4a2a'], [88, '#c79a52'], [100, '#9c6b38']]) {
    p.ellipse(xx, y1 - 3, 6, 3.5, { fill: c });
    p.ellipse(xx - 1.5, y1 - 4.5, 3, 1.2, { fill: clair(c, 0.35) });
  }
  planches(p, R, x0, y1 + 7, x1 - x0, H - 12 - y1 - 7, { bois: ['#5a4030', '#4f3828'], joint: '#1b120c', min: 10, max: 14, noeuds: 0 });
  // auvent rayé
  const aY = y0 - 4;
  const auvent = [[x0 - 8, aY], [x1 + 8, aY], [x1 + 4, aY + 20], [x0 - 4, aY + 20]];
  p.poly(auvent.map(([a, b]) => [a + 2, b + 6]), { fill: '#000', op: 0.35 });
  const clipA = p.decoupe(() => p.poly(auvent));
  p.g({ clip: clipA }, () => {
    for (let xx = x0 - 10, i = 0; xx < x1 + 10; xx += 10, i++) p.rect(xx, aY, 10, 22, { fill: P.auvent[i % 2] });
    p.rect(x0 - 10, aY, x1 - x0 + 20, 3, { fill: '#000', op: 0.3 });
  });
  for (let xx = x0 - 4, i = 0; xx < x1 + 4; xx += 10, i++) p.path(`M${xx} ${aY + 20}q5 6 10 0Z`, { fill: P.auvent[i % 2] });
  p.rect(x0 - 9, aY - 2, x1 - x0 + 18, 3, { fill: P.fer });
  cordonEtPlinthe(p, R);
});

def('bo_rdc_fenetre', 'travee', 'Rez-de-chaussée — croisée à barreaux', dimRdc, (p, R) => {
  murPierre(p, R);
  const x = 34, y = 40, w = 60, h = 72;
  p.poly(bandeArc(x - 6, y - 2, w + 12, 0.6, 6, y - 2), { fill: P.pierre.c });
  p.rect(x - 4, y - 4, w + 8, h + 8, { fill: P.pierre.s });
  vitrage(p, x, y, w, h * 0.45, {});
  vitrage(p, x, y + h * 0.45, w, h * 0.55, { allume: true });
  p.rect(x + w / 2 - 3, y, 6, h, { fill: P.pierre.c });
  p.rect(x + w / 2 + 1, y, 2, h, { fill: P.pierre.s });
  p.rect(x, y + h * 0.45 - 3, w, 6, { fill: P.pierre.c });
  for (let xx = x + 7; xx < x + w; xx += 10) p.rect(xx, y + h * 0.45, 1.8, h * 0.55, { fill: P.fer });
  p.rect(x, y + h * 0.72, w, 1.8, { fill: P.fer });
  p.rect(x - 8, y + h, w + 16, 6, { fill: P.pierre.c });
  p.rect(x - 8, y + h, w + 16, 1.2, { fill: clair(P.pierre.c, 0.3) });
  p.rect(x - 8, y + h + 6, w + 16, 3, { fill: '#000', op: 0.3 });
  coulure(p, x, y + h + 6, w, 30, '#3a3128', 0.35);
  cordonEtPlinthe(p, R);
});

def('bo_rdc_forge', 'travee', 'Rez-de-chaussée — forge ouverte', dimRdc, (p, R) => {
  murPierre(p, R);
  const x = 14, w = 100, ys = 82, k = 0.62;
  const ouv = [[x, H - 12], ...arcBrise(x, ys, w, k), [x + w, H - 12]];
  p.poly(bandeArc(x - 7, ys, w + 14, (k * w + 7) / (w + 14), 7, ys), { fill: P.pierre.c });
  p.poly(ouv, { fill: '#1d1410' });
  const clip = p.decoupe(() => p.poly(ouv));
  p.g({ clip }, () => {
    for (let yy = 30; yy < H; yy += 7) for (let xx = x + ((yy / 7) % 2) * 6; xx < x + w; xx += 12) p.rect(xx, yy, 11, 6, { fill: R.pick(['#2c1d16', '#33221a', '#281a14']) });
    p.ellipse(44, 118, 46, 34, { fill: p.rad(44, 118, 46, [[0, '#ffb347', 0.95], [0.45, '#e0662a', 0.6], [1, '#e0662a', 0]]), emi: true, ef: '#ffb04a' });
    // foyer
    p.rect(22, 122, 44, 26, { fill: '#3a2a22' });
    p.rect(22, 122, 44, 3, { fill: '#5a463a' });
    p.ellipse(44, 124, 16, 5, { fill: '#ffde8a', emi: true });
    for (let i = 0; i < 9; i++) p.cercle(R.r(30, 60), R.r(92, 118), R.r(0.6, 1.3), { fill: '#ffd27a', emi: true });
    // enclume et outils
    p.path('M74 132h30v5h-8v11h-14v-11h-8Z', { fill: '#141214' });
    p.path('M70 132h6l-2 -4h-8Z', { fill: '#141214' });
    for (const [tx, l] of [[84, 22], [92, 28], [100, 18]]) { p.rect(tx, 60, 1.6, l, { fill: '#141214' }); p.rect(tx - 2, 60 + l, 5.6, 4, { fill: '#141214' }); }
    p.rect(x, ys - 50, w, 8, { fill: '#000', op: 0.5 });
  });
  p.pline(arcBrise(x, ys, w, k), { stroke: P.pierre.s, sw: 1.5 });
  cordonEtPlinthe(p, R);
});

// ---------- étages à colombages ----------
function panEtage(p, R, enduitC) {
  enduit(p, R, 0, 0, T, H, { base: enduitC, taches: 6, fissures: R.i(0, 2) });
}
function sablieres(p, R, w = T) {
  bois(p, R, 0, 0, w, 9);
  p.rect(0, 9, w, 3, { fill: '#000', op: 0.25 });
  // sablière d'encorbellement + ombre portée sur l'étage du dessous
  p.rect(0, H, w, 8, { fill: '#000', op: 0.38 });
  bois(p, R, 0, H - 13, w, 13, P.boisS);
  p.rect(0, H - 13, w, 3, { fill: P.boisC });
  for (let x = 4; x < w; x += 8) p.rect(x, H - 6, 4, 3, { fill: '#000', op: 0.35 });
}
function volet(p, R, x, y, w, h, couleur) {
  p.rect(x + 2, y + 2, w, h, { fill: '#000', op: 0.3 });
  planches(p, R, x, y, w, h, { bois: [couleur, sombre(couleur, 0.08), clair(couleur, 0.06)], joint: sombre(couleur, 0.5), min: 6, max: 9, noeuds: 0 });
  p.rect(x, y + 6, w, 3, { fill: sombre(couleur, 0.3) });
  p.rect(x, y + h - 9, w, 3, { fill: sombre(couleur, 0.3) });
  p.ligne(x + 1, y + h - 8, x + w - 1, y + 9, { stroke: sombre(couleur, 0.3), sw: 2.5 });
}
function jardiniere(p, R, x, y, w) {
  p.rect(x + 2, y + 2, w, 9, { fill: '#000', op: 0.3 });
  for (let i = 0; i < w / 3; i++) p.ellipse(x + R.r(2, w - 2), y - R.r(1, 6), R.r(2, 4), R.r(1.5, 3), { fill: R.pick(P.feuilles) });
  for (let i = 0; i < w / 5; i++) p.cercle(x + R.r(3, w - 3), y - R.r(2, 9), R.r(1.3, 2.2), { fill: R.pick(P.fleurs) });
  bois(p, R, x, y, w, 8, '#5d3f2c');
}
function fenetreColombage(p, R, x, y, w, h, o = {}) {
  p.rect(x - 2, y - 2, w + 4, h + 4, { fill: P.boisS });
  vitrage(p, x, y, w, h, { allume: o.allume });
  p.rect(x + w / 2 - 1.5, y, 3, h, { fill: P.bois });
  p.rect(x, y + h * 0.38, w, 3, { fill: P.bois });
}

const dimEt = { w: T, h: H, mb: 8 };

def('bo_etage_fenetre', 'travee', 'Étage — colombage et fenêtre fleurie', dimEt, (p, R) => {
  const c = R.pick(P.enduits);
  panEtage(p, R, c);
  bois(p, R, 28, 9, 8, H - 22); bois(p, R, 92, 9, 8, H - 22);
  diag(p, R, 4, H - 14, 28, 60); diag(p, R, 124, H - 14, 100, 60);
  bois(p, R, 0, 70, 28, 7); bois(p, R, 100, 70, 28, 7);
  bois(p, R, 28, 26, 72, 8);
  diag(p, R, 38, H - 15, 90, 112); diag(p, R, 90, H - 15, 38, 112);
  bois(p, R, 28, 104, 72, 8);
  volet(p, R, 10, 34, 17, 68, P.volets[R.i(0, 3)]);
  volet(p, R, 101, 34, 17, 68, P.volets[R.i(0, 3)]);
  fenetreColombage(p, R, 38, 36, 52, 66, { allume: true });
  jardiniere(p, R, 30, 104, 68);
  coulure(p, 34, 112, 60, 26, '#3b2f24', 0.25);
  sablieres(p, R);
}, { niveau: 'etage' });

def('bo_etage_double', 'travee', 'Étage — deux fenêtres à volets', dimEt, (p, R) => {
  panEtage(p, R, R.pick(P.enduits));
  for (const x of [16, 60, 104]) bois(p, R, x, 9, 8, H - 22);
  bois(p, R, 16, 28, 96, 8); bois(p, R, 16, 100, 96, 8);
  diag(p, R, 26, H - 15, 58, 108, 6); diag(p, R, 58, H - 15, 26, 108, 6);
  diag(p, R, 70, H - 15, 102, 108, 6); diag(p, R, 102, H - 15, 70, 108, 6);
  diag(p, R, 2, H - 14, 16, 90, 6); diag(p, R, 126, H - 14, 112, 90, 6);
  fenetreColombage(p, R, 26, 38, 32, 60, { allume: R.chance(0.5) });
  fenetreColombage(p, R, 70, 38, 32, 60, { allume: false });
  volet(p, R, 70, 38, 16, 60, P.volets[2]);
  volet(p, R, 86, 38, 16, 60, P.volets[2]);
  sablieres(p, R);
}, { niveau: 'etage' });

def('bo_etage_croix', 'travee', 'Étage — colombage en losange', dimEt, (p, R) => {
  panEtage(p, R, R.pick(P.enduits));
  bois(p, R, 40, 9, 8, H - 22); bois(p, R, 80, 9, 8, H - 22);
  bois(p, R, 0, 78, T, 8);
  diag(p, R, 2, 76, 40, 12, 7); diag(p, R, 2, 14, 40, 76, 7);
  diag(p, R, 88, 76, 126, 12, 7); diag(p, R, 88, 14, 126, 76, 7);
  diag(p, R, 2, H - 15, 40, 88, 7); diag(p, R, 2, 88, 40, H - 15, 7);
  diag(p, R, 88, H - 15, 126, 88, 7); diag(p, R, 88, 88, 126, H - 15, 7);
  // oculus éclairé entre les poteaux
  p.cercle(64, 46, 13, { fill: P.boisS });
  p.cercle(64, 46, 10, { fill: p.rad(62, 44, 11, [[0, P.lueurVive], [1, P.lueur]]), emi: true });
  p.rect(63, 36, 2, 20, { fill: P.plomb }); p.rect(54, 45, 20, 2, { fill: P.plomb });
  // panneau sculpté
  p.rect(48, 96, 32, 40, { fill: P.boisS });
  p.rect(51, 99, 26, 34, { fill: P.bois });
  p.poly(fenetreBrisee(56, 103, 16, 26, 1), { fill: P.boisS });
  sablieres(p, R);
}, { niveau: 'etage' });

def('bo_etage_oriel', 'travee', 'Étage — oriel en encorbellement', { w: T, h: H, mb: 8, mt: 6 }, (p, R) => {
  panEtage(p, R, R.pick(P.enduits));
  bois(p, R, 14, 9, 8, H - 22); bois(p, R, 106, 9, 8, H - 22);
  diag(p, R, 2, 70, 14, 20, 6); diag(p, R, 126, 70, 114, 20, 6);
  sablieres(p, R);
  // ombre portée de l'oriel
  p.poly([[30, 22], [104, 22], [112, 30], [112, 128], [74, 152], [38, 128]], { fill: '#000', op: 0.3 });
  // cul-de-lampe
  p.poly([[26, 118], [102, 118], [70, 150], [58, 150]], { fill: P.bois });
  p.poly([[26, 118], [64, 118], [64, 150], [58, 150]], { fill: P.boisC });
  for (let i = 1; i < 4; i++) p.ligne(26 + i * 9, 118 + i * 0.5, 58 + i * 2, 150, { stroke: P.boisS, sw: 1 });
  // caisson vitré
  p.rect(24, 30, 80, 90, { fill: P.boisS });
  for (const [x, w] of [[29, 20], [54, 20], [79, 20]]) fenetreColombage(p, R, x, 40, w, 62, { allume: true });
  bois(p, R, 22, 104, 84, 8);
  bois(p, R, 22, 112, 84, 6, P.boisS);
  // petit toit d'ardoise
  const toit = [[16, 34], [112, 34], [100, 12], [28, 12]];
  contour(p, toit, P.enc, 2);
  const clip = p.decoupe(() => p.poly(toit));
  p.g({ clip }, () => {
    ardoises(p, 14, 10, 100, 26, { couleurs: P.ardoise, joint: P.ardoiseJoint });
    p.rect(14, 10, 100, 26, { fill: p.lin(14, 0, 114, 0, [[0, '#fff', 0.1], [1, '#000', 0.25]]) });
  });
  p.rect(14, 32, 100, 3, { fill: P.fer });
}, { niveau: 'etage' });

// ---------- PILIERS ----------
def('bo_pilier_rdc', 'pilier', 'Pilier — chaîne d\'angle en pierre', { w: U, h: H, mr: 5 }, (p, R) => {
  appareil(p, R, 0, 0, U, H, { base: P.pierre.c, cl: clair(P.pierre.c, 0.25), so: P.pierre.s, joint: P.pierreJoint, assise: 16, min: 30, max: 32, liaison: 12, v: 0.03 });
  p.rect(U, 6, 5, H - 6, { fill: '#000', op: 0.25 });
  p.rect(U - 3, 0, 3, H, { fill: P.pierre.s, op: 0.6 });
  cordonEtPlinthe(p, R, U);
}, { niveau: 'rdc' });

def('bo_pilier_etage', 'pilier', 'Pilier — poteau cornier sculpté', { w: U, h: H, mr: 5, mb: 8 }, (p, R) => {
  enduit(p, R, 0, 0, U, H, { base: P.enduits[0], taches: 2, fissures: 0 });
  p.rect(28, 9, 9, H - 22, { fill: '#000', op: 0.3 });
  bois(p, R, 4, 0, 24, H);
  p.rect(4, 0, 3, H, { fill: P.boisC });
  p.rect(25, 0, 3, H, { fill: P.boisS });
  for (const x of [11, 20]) p.rect(x, 12, 1.4, H - 40, { fill: P.boisS, op: 0.8 });
  // figure sculptée (saint patron de la guilde)
  p.rect(7, 50, 18, 46, { fill: P.boisS });
  const pal = { b: P.boisC, c: clair(P.boisC, 0.2), s: P.boisS };
  p.poly([[11, 92], [21, 92], [19, 64], [13, 64]], { fill: pal.b });
  p.poly([[16, 92], [21, 92], [19, 64], [16, 64]], { fill: pal.s, op: 0.6 });
  p.cercle(16, 59, 4, { fill: pal.c });
  p.path('M10 56q6 -9 12 0', { fill: 'none', stroke: P.or.b, sw: 1 });
  p.rect(9, 96, 14, 4, { fill: P.boisC });
  sablieres(p, R, U);
  // console sous l'encorbellement
  p.poly([[4, H - 13], [28, H - 13], [24, H + 6], [8, H + 6]], { fill: P.bois });
  p.poly([[4, H - 13], [16, H - 13], [16, H + 6], [8, H + 6]], { fill: P.boisC });
}, { niveau: 'etage' });

// ---------- SOCLES ----------
def('bo_socle_travee', 'socle_travee', 'Socle — soubassement à soupirail', { w: T, h: HS }, (p, R) => {
  appareil(p, R, 0, 0, T, HS, { base: sombre(P.pierre.b, 0.1), cl: P.pierre.c, so: P.pierre.s, joint: P.pierreJoint, assise: 16, min: 20, max: 40 });
  p.rect(0, 0, T, 2, { fill: P.pierre.c });
  p.rect(48, 6, 32, 20, { fill: P.pierre.c });
  p.rect(51, 9, 26, 15, { fill: '#100c0a' });
  for (let x = 55; x < 77; x += 6) p.rect(x, 9, 2, 15, { fill: P.fer });
  salissure(p, 0, 0, T, HS, '#1d1813', 0.4);
});
def('bo_socle_pilier', 'socle_pilier', 'Socle — dé de pierre', { w: U, h: HS, mr: 5 }, (p, R) => {
  appareil(p, R, 0, 0, U, HS, { base: P.pierre.b, cl: P.pierre.c, so: P.pierre.s, joint: P.pierreJoint, assise: 16, min: 30, max: 32 });
  p.rect(0, 0, U, 2, { fill: P.pierre.c });
  p.rect(U, 2, 5, HS - 2, { fill: '#000', op: 0.25 });
  salissure(p, 0, 0, U, HS, '#1d1813', 0.4);
});

// ---------- TOITS : pignons sur rue ----------
const dimPignon = { w: T, h: HT, ml: 12, mr: 12, mt: 30, mb: 8 };
function pignon(p, R, interieur) {
  const ax = T / 2, ay = 6, gx0 = -10, gx1 = T + 10, gy = HT;
  const ext = [[gx0, gy], [ax, ay], [gx1, gy]];
  const rive = 9;
  const xAt = (x0, y) => x0 + (ax - x0) * ((gy - y) / (gy - ay));
  // ardoises de rive (bord du versant visible)
  contour(p, [[gx0 - 4, gy + 1], [ax, ay - 5], [gx1 + 4, gy + 1]], P.enc, 2);
  p.poly([[gx0 - 4, gy + 1], [ax, ay - 5], [gx1 + 4, gy + 1]], { fill: P.ardoise[0] });
  // mur du pignon
  const mur = [[gx0 + rive, gy], [ax, ay + rive * 1.25], [gx1 - rive, gy]];
  p.poly(ext, { fill: P.bois });
  const clip = p.decoupe(() => p.poly(mur));
  const c = R.pick(P.enduits);
  p.g({ clip }, () => {
    enduit(p, R, -12, 0, T + 24, HT, { base: c, taches: 5, fissures: 0 });
    interieur(xAt);
    salissure(p, -12, ay, T + 24, 50, '#1d150e', 0.35, 'haut');
  });
  // ombre des rives sur l'enduit
  p.pline([[gx0 + rive + 2, gy], [ax, ay + rive * 1.25 + 3], [gx1 - rive - 2, gy]], { stroke: '#000', sw: 4, op: 0.25 });
  // planches de rive festonnées
  for (const s of [1, -1]) {
    const x0 = s === 1 ? gx0 : gx1;
    const bord = [[x0, gy], [ax, ay], [ax, ay + rive * 1.25], [x0 + s * rive, gy]];
    p.poly(bord, { fill: s === 1 ? P.boisC : P.bois });
    for (let t = 0.08; t < 0.95; t += 0.075) {
      const y = gy - (gy - ay) * t, x = xAt(x0 + s * rive, y);
      p.cercle(x + s * 1.5, y + 2, 2.6, { fill: s === 1 ? P.boisC : P.bois });
    }
  }
  bois(p, R, gx0 + 4, gy - 9, gx1 - gx0 - 8, 9);
  // épi de faîtage
  p.rect(ax - 1.5, ay - 26, 3, 26, { fill: P.fer });
  p.cercle(ax, ay - 12, 4, { fill: P.fer });
  p.cercle(ax - 1.2, ay - 13.2, 1.4, { fill: '#5d5a63' });
  p.path(`M${ax} ${ay - 34}l4 8h-8Z`, { fill: P.fer });
}

def('bo_pignon', 'toit_travee', 'Toit — pignon sur rue à colombages', dimPignon, (p, R) => {
  pignon(p, R, xAt => {
    bois(p, R, -12, 98, T + 24, 8);
    bois(p, R, 60, 20, 8, 80);
    diag(p, R, 18, 100, 60, 50); diag(p, R, 110, 100, 68, 50);
    bois(p, R, 30, 106, 8, 46); bois(p, R, 90, 106, 8, 46);
    fenetreColombage(p, R, 44, 112, 40, 32, { allume: R.chance(0.6) });
    p.cercle(64, 70, 8, { fill: P.boisS });
    p.cercle(64, 70, 5.5, { fill: '#120d0a' });
  });
});

def('bo_pignon_poulie', 'toit_travee', 'Toit — pignon d\'entrepôt à poulie', dimPignon, (p, R) => {
  pignon(p, R, xAt => {
    bois(p, R, -12, 86, T + 24, 8);
    bois(p, R, 36, 94, 8, 60); bois(p, R, 84, 94, 8, 60);
    diag(p, R, 8, 150, 36, 98); diag(p, R, 120, 150, 92, 98);
    // porte de chargement entrouverte
    p.rect(44, 98, 40, 54, { fill: '#120d0a' });
    p.rect(44, 98, 40, 54, { fill: p.lin(44, 0, 84, 0, [[0, '#000', 0], [1, P.lueur, 0.25]]), emi: true, ef: '#7a4a1a' });
    planches(p, R, 44, 98, 16, 54, { bois: ['#5a4030', '#4f3828'], joint: '#1b120c', min: 7, max: 9, noeuds: 0 });
    // potence et capucine
    p.poly([[50, 44], [78, 44], [64, 28]], { fill: P.ardoise[1] });
    bois(p, R, 52, 44, 24, 12, P.boisS);
    p.rect(60, 50, 8, 6, { fill: '#0d0a08' });
  });
  // poulie, corde, caisse
  p.cercle(64, 62, 6, { fill: P.fer }); p.cercle(64, 62, 2, { fill: '#5d5a63' });
  p.ligne(58, 62, 58, 132, { stroke: '#8a7550', sw: 1.2 });
  p.ligne(70, 62, 70, 120, { stroke: '#8a7550', sw: 1.2 });
  p.rect(60, 120, 20, 16, { fill: '#000', op: 0.3 });
  planches(p, R, 58, 118, 22, 16, { bois: ['#7a5a3a', '#6a4e32'], joint: '#2a1d12', min: 5, max: 8, noeuds: 0 });
  p.rect(58, 118, 22, 16, { fill: 'none', stroke: '#3a2a1a', sw: 1.5 });
});

const dimToitPil = { w: U, h: HT, ml: 10, mr: 10, mt: 60 };
function noue(p, R) {
  // fond de noue (vu entre deux pignons), derrière les pignons
  const clip = p.decoupe(() => p.poly([[-10, HT], [-10, 128], [U + 10, 128], [U + 10, HT]]));
  p.g({ clip }, () => ardoises(p, -10, 126, U + 20, 40, { couleurs: P.ardoise, joint: P.ardoiseJoint }));
  p.rect(-10, 124, U + 20, 4, { fill: P.fer });
  p.rect(-10, 124, U + 20, 1, { fill: '#5d5a63' });
}
def('bo_toit_cheminee', 'toit_pilier', 'Toit — souche de cheminée', dimToitPil, (p, R) => {
  noue(p, R);
  const x0 = 2, x1 = 30, top = -34;
  contour(p, [[x0, 130], [x0, top], [x1, top], [x1, 130]], P.enc, 2);
  for (let y = top, r = 0; y < 130; y += 6, r++) {
    for (let x = x0 - (r % 2) * 5; x < x1; x += 10) {
      const a = Math.max(x, x0), b = Math.min(x + 10, x1);
      p.rect(a + 0.5, y + 0.5, b - a - 1, 5, { fill: R.pick(P.brique) });
    }
  }
  p.rect(x0, top, x1 - x0, 130 - top, { fill: p.lin(x0, 0, x1, 0, [[0, '#fff', 0.08], [0.6, '#000', 0], [1, '#000', 0.35]]) });
  p.rect(x0 - 3, top - 5, x1 - x0 + 6, 6, { fill: P.pierre.c });
  p.rect(x0 - 3, top - 5, x1 - x0 + 6, 1.2, { fill: clair(P.pierre.c, 0.3) });
  for (const cx of [10, 22]) {
    p.rect(cx - 3.5, top - 15, 7, 10, { fill: '#7a3f2e' });
    p.rect(cx - 4.5, top - 16, 9, 2.5, { fill: '#8a4a36' });
    p.ellipse(cx, top - 15, 2.6, 0.9, { fill: '#100c0a' });
  }
  salissure(p, x0, top, x1 - x0, 30, '#120e0b', 0.55, 'haut');
});
def('bo_toit_cheneau', 'toit_pilier', 'Toit — noue et chéneau', dimToitPil, (p, R) => {
  noue(p, R);
  p.rect(6, 118, 20, 10, { fill: '#3a3a40' });
  p.rect(6, 118, 20, 2, { fill: '#6d6c74' });
  p.poly([[12, 128], [20, 128], [18, 136], [14, 136]], { fill: '#3a3a40' });
});

// ---------- SOMMET : tourelle (6 u) ----------
def('bo_sommet_tourelle', 'sommet', 'Sommet — toit conique de tourelle', { w: 6 * U, h: 8 * U, ml: 16, mr: 16, mt: 60, mb: 6 }, (p, R) => {
  const W = 6 * U, Hh = 8 * U, ax = W / 2, ay = 26;
  const cone = [[-14, Hh], [-6, Hh - 14]];
  for (let i = 0; i <= 20; i++) { const t = i / 20; cone.push([-6 + (ax - -6) * t, Hh - 14 - (Hh - 14 - ay) * Math.pow(t, 0.92)]); }
  for (let i = 19; i >= 0; i--) { const t = i / 20; cone.push([W + 6 - (W + 6 - ax) * t, Hh - 14 - (Hh - 14 - ay) * Math.pow(t, 0.92)]); }
  cone.push([W + 6, Hh - 14], [W + 14, Hh]);
  contour(p, cone, P.enc, 2.5);
  const clip = p.decoupe(() => p.poly(cone));
  p.g({ clip }, () => {
    ardoises(p, -16, ay - 4, W + 32, Hh - ay + 8, { couleurs: P.ardoise, joint: P.ardoiseJoint, rangee: 7, larg: 8 });
    p.rect(-16, 0, W + 32, Hh, { fill: p.lin(-14, 0, W + 14, 0, [[0, '#ffffff', 0.12], [0.35, '#ffffff', 0], [0.7, '#000', 0.2], [1, '#000', 0.5]]) });
  });
  p.rect(-14, Hh - 4, W + 28, 4, { fill: P.fer });
  // lucarne
  const lx = ax - 18, ly = 150;
  p.poly([[lx - 6, ly + 8], [ax, ly - 26], [lx + 42, ly + 8]], { fill: P.enc });
  p.poly([[lx - 4, ly + 8], [ax, ly - 23], [lx + 40, ly + 8]], { fill: P.ardoise[2] });
  p.rect(lx, ly + 6, 36, 42, { fill: P.bois });
  fenetreColombage(p, R, lx + 6, ly + 12, 24, 30, { allume: true });
  p.rect(lx - 2, ly + 46, 40, 6, { fill: P.ardoise[0] });
  // épi et girouette
  p.rect(ax - 1.8, ay - 50, 3.6, 52, { fill: P.fer });
  p.cercle(ax, ay - 6, 5, { fill: P.or.b }); p.cercle(ax - 1.5, ay - 7.5, 1.8, { fill: P.or.c });
  p.rect(ax - 14, ay - 34, 28, 2, { fill: P.fer });
  p.path(`M${ax + 14} ${ay - 37}l6 4l-6 4Z`, { fill: P.fer });
  p.path(`M${ax - 16} ${ay - 37}h6v6h-6l3 -3Z`, { fill: P.fer });
  // coq
  p.path(`M${ax - 6} ${ay - 40}q2 -10 8 -12q2 -4 5 -2q-1 3 1 5q4 3 2 9z`, { fill: P.or.b });
  p.path(`M${ax - 6} ${ay - 40}q-6 -6 -4 -14q3 4 6 6z`, { fill: P.or.s });
});

// ---------- ACCESSOIRES ----------
function lanterneMurale(p, x, y, s = 1) {
  p.ellipse(x, y + 10 * s, 26 * s, 24 * s, { fill: p.rad(x, y + 10 * s, 26 * s, [[0, '#ffc46a', 0.5], [1, '#ffc46a', 0]]), emi: 'seul' });
  p.poly([[x - 7 * s, y], [x + 7 * s, y], [x + 4 * s, y - 6 * s], [x - 4 * s, y - 6 * s]], { fill: P.fer });
  p.rect(x - 6 * s, y, 12 * s, 16 * s, { fill: p.lin(0, y, 0, y + 16 * s, [[0, P.lueurVive], [1, P.lueur]]), emi: true });
  for (const dx of [-6, -0.75, 4.5]) p.rect(x + dx * s, y, 1.5 * s, 16 * s, { fill: P.fer });
  p.rect(x - 7 * s, y + 15 * s, 14 * s, 3 * s, { fill: P.fer });
  p.cercle(x, y - 7 * s, 1.8 * s, { fill: P.fer });
}
def('bo_lanterne_murale', 'accessoire', 'Accessoire — lanterne murale en fer', { w: U, h: 48, mr: 10, mt: 4, mb: 12 }, (p, R) => {
  p.rect(0, 6, 5, 20, { fill: P.fer });
  p.path('M2 12h24M4 24q10 -2 16 -12', { fill: 'none', stroke: P.fer, sw: 2 });
  p.path('M26 12q4 0 4 4', { fill: 'none', stroke: P.fer, sw: 1.5 });
  lanterneMurale(p, 30, 22, 1);
});

function potence(p) {
  p.rect(0, 4, 5, 18, { fill: P.fer });
  p.rect(0, 8, 62, 3, { fill: P.fer });
  p.path('M4 22q14 -2 24 -11', { fill: 'none', stroke: P.fer, sw: 2 });
  p.path('M10 11q4 -8 10 -4q-4 0 -4 4', { fill: 'none', stroke: P.fer, sw: 1.4 });
  p.path('M62 9.5q5 0 5 5', { fill: 'none', stroke: P.fer, sw: 1.5 });
}
def('bo_enseigne_botte', 'accessoire', 'Accessoire — enseigne de cordonnier', { w: 2 * U, h: 2 * U, mr: 8, mb: 6 }, (p, R) => {
  potence(p);
  p.ligne(40, 11, 40, 20, { stroke: P.fer, sw: 1 });
  p.path('M32 20h16v22q0 6 6 8l10 3q4 2 2 7h-34q-2 0 -2 -3v-30z', { fill: '#000', op: 0.3, tf: 'translate(2 2)' });
  p.path('M32 20h16v22q0 6 6 8l10 3q4 2 2 7h-34q-2 0 -2 -3v-30z', { fill: P.or.b });
  p.path('M32 20h6v37h-4q-2 0 -2 -3z', { fill: P.or.c });
  p.rect(31, 19, 18, 4, { fill: P.or.s });
  p.path('M38 54h28', { fill: 'none', stroke: P.or.s, sw: 1.5 });
});
def('bo_enseigne_cle', 'accessoire', 'Accessoire — enseigne de serrurier', { w: 2 * U, h: 2 * U, mr: 8, mb: 6 }, (p, R) => {
  potence(p);
  p.ligne(44, 11, 44, 18, { stroke: P.fer, sw: 1 });
  p.g({ tf: 'rotate(90 44 36)' }, () => {
    p.cercle(30, 36, 9, { fill: 'none', stroke: '#000', sw: 4, op: 0.3 });
    p.cercle(29, 35, 9, { fill: 'none', stroke: P.or.b, sw: 4 });
    p.rect(37, 33, 26, 4, { fill: P.or.b });
    p.rect(55, 37, 4, 7, { fill: P.or.b }); p.rect(60, 37, 3, 5, { fill: P.or.b });
    p.rect(37, 33, 26, 1.2, { fill: P.or.c });
  });
});
