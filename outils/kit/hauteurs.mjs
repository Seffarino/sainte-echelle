// Strate 2 — LES HAUTEURS
// Noblesse et haut clergé : pierre blonde, contreforts à pinacles, vitraux, rosace, toitures
// d'ardoise bleue à crête dorée, flèche ajourée. Étages de 8 u (256 px), deux fois ceux des Bas-Fonds.
import { f, U, clair, sombre, chemin } from './core.mjs';
import { piece } from './registre.mjs';
import { appareil, ardoises, salissure, coulure, poutre, planches } from './materiaux.mjs';
import {
  fenetreBrisee, arcBrise, arcInterieur, bandeArc, hauteurArc, lobes, contour, crochets,
  fleuron, pinacle, gable, vitrail, rosace, statue, blason, colonnette,
} from './gothique.mjs';

const S = 'hauteurs';
const T = 4 * U;    // 128
const H = 8 * U;    // 256
const HS = 2 * U;   // socle 64
const HT = 5 * U;   // rangée de toit 160

export const PAL_HT = {
  enc: '#2a2230',
  pierre: { b: '#d6cdbb', c: '#ede6d7', s: '#aa9e89', enc: '#2a2230' },
  joint: '#a39883',
  creux: '#5e5568',
  or: { b: '#d2a53c', c: '#f6dc8e', s: '#9a7224', enc: '#3a2a14' },
  ardoise: ['#34406a', '#3b4876', '#2f3a61', '#404e80'],
  ardoiseJoint: '#1b2240',
  plomb: '#1d1922',
  vitrail: { plomb: '#1d1922', fond: ['#2a4fa8', '#22449a', '#3157b5'], bord: ['#b3283a', '#e0a830'], med: ['#b3283a', '#e0a830', '#3f8a4f', '#7b3fa0'] },
  verres: ['#2a4fa8', '#b3283a', '#e0a830', '#3f8a4f'],
  pourpre: '#5b2a72', pourpreS: '#3d1a4f', cramoisi: '#8e1f2f',
  porte: ['#5a2a24', '#4d231f', '#63302a'],
  lueur: '#f7c66a', lueurVive: '#fff0c4',
};
const P = PAL_HT, PS = P.pierre;
const def = (id, cat, nom, dims, fn, extra = {}) => piece(id, { strate: S, cat, nom, ...extra }, dims, fn);

// ---------- éléments communs ----------
function mur(p, R, w = T, h = H) {
  appareil(p, R, 0, 0, w, h, { base: PS.b, cl: PS.c, so: PS.s, joint: P.joint, assise: 16, min: 22, max: 44, v: 0.035, relief: 0.8 });
}
function cordon(p, w = T) {
  p.rect(0, 12, w, 5, { fill: '#000', op: 0.2 });
  p.rect(0, 0, w, 12, { fill: PS.b });
  p.rect(0, 0, w, 3, { fill: PS.c });
  p.rect(0, 7, w, 2, { fill: PS.s });
  p.rect(0, 10, w, 2, { fill: sombre(PS.s, 0.15) });
}
function plinthe(p, w = T, y = H - 20) {
  p.rect(0, y, w, 20, { fill: PS.s });
  p.rect(0, y, w, 6, { fill: PS.c });
  p.rect(0, y + 6, w, 2, { fill: sombre(PS.s, 0.2) });
  p.rect(0, y + 10, w, 10, { fill: PS.b });
  p.rect(0, y + 10, w, 1.5, { fill: PS.c });
  salissure(p, 0, y - 20, w, 40, '#6d624f', 0.25);
}
function appui(p, x, y, w) {
  p.rect(x, y + 6, w, 4, { fill: '#000', op: 0.22 });
  p.rect(x, y, w, 6, { fill: PS.c });
  p.rect(x, y + 4.5, w, 1.5, { fill: PS.s });
}
function cadreArc(p, x, ys, w, k, t, yb, couleur = PS.c) {
  p.poly(bandeArc(x - t, ys, w + 2 * t, (k * w + t) / (w + 2 * t), t, yb), { fill: couleur });
  p.pline(arcBrise(x - t, ys, w + 2 * t, (k * w + t) / (w + 2 * t)), { stroke: PS.s, sw: 1 });
}
// larmier (moulure d'archivolte) terminé par deux culots
function larmier(p, x, ys, w, k, t) {
  const W = w + 2 * t, kk = (k * w + t) / W;
  p.pline(arcBrise(x - t, ys, W, kk), { stroke: '#000', sw: 3, op: 0.18 });
  p.pline(arcBrise(x - t, ys - 1.5, W, kk), { stroke: PS.c, sw: 3 });
  for (const cx of [x - t, x + w + t]) {
    p.cercle(cx, ys + 2, 3.2, { fill: PS.b });
    p.cercle(cx - 0.8, ys + 1.2, 1.4, { fill: PS.c });
  }
}
function fleurDeLys(p, cx, by, s, or = P.or) {
  p.path(`M${f(cx)} ${f(by - s * 1.7)}q${f(s * 0.45)} ${f(s * 0.55)} 0 ${f(s * 1.15)}q${f(-s * 0.45)} ${f(-s * 0.6)} 0 ${f(-s * 1.15)}Z`, { fill: or.b });
  p.path(`M${f(cx - s * 0.1)} ${f(by - s * 0.55)}q${f(-s * 0.95)} ${f(-s * 0.15)} ${f(-s * 0.8)} ${f(-s * 0.95)}q${f(-s * 0.15)} ${f(s * 0.65)} ${f(s * 0.8)} ${f(s * 0.95)}Z`, { fill: or.c });
  p.path(`M${f(cx + s * 0.1)} ${f(by - s * 0.55)}q${f(s * 0.95)} ${f(-s * 0.15)} ${f(s * 0.8)} ${f(-s * 0.95)}q${f(s * 0.15)} ${f(s * 0.65)} ${f(-s * 0.8)} ${f(s * 0.95)}Z`, { fill: or.s });
  p.rect(cx - s * 0.55, by - s * 0.62, s * 1.1, s * 0.26, { fill: or.s });
  p.rect(cx - s * 0.12, by - s * 0.4, s * 0.24, s * 0.4, { fill: or.b });
}
// Balustrade ajourée de quadrilobes (vrais trous : on voit ce qu'il y a derrière).
function balustrade(p, x, y, w, h) {
  const cop = 6, base = 6, py = y + cop, ph = h - cop - base;
  const n = Math.max(1, Math.round(w / (ph * 1.05)));
  const cw = w / n;
  let d = chemin([[x, py], [x + w, py], [x + w, py + ph], [x, py + ph]]);
  const trous = [];
  for (let i = 0; i < n; i++) {
    const pts = lobes(x + cw * (i + 0.5), py + ph / 2, Math.min(cw, ph) * 0.42, 4, -Math.PI / 4);
    trous.push(pts);
    d += chemin(pts);
  }
  p.path(d, { fill: PS.b, rule: 'evenodd' });
  for (const pts of trous) p.pline(pts.slice(0, Math.floor(pts.length * 0.55)), { stroke: PS.s, sw: 1.3 });
  for (let i = 1; i < n; i++) p.rect(x + cw * i - 0.6, py, 1.2, ph, { fill: PS.s, op: 0.5 });
  p.rect(x - 2, y, w + 4, cop, { fill: PS.c });
  p.rect(x - 2, y + cop - 1.5, w + 4, 1.5, { fill: PS.s });
  p.rect(x, py, w, 2, { fill: '#000', op: 0.15 });
  p.rect(x, y + h - base, w, base, { fill: PS.b });
  p.rect(x, y + h - base, w, 1.2, { fill: PS.c });
}
function lancetteAveugle(p, x, y, w, h, k = 1) {
  p.poly(fenetreBrisee(x - 2, y - 2, w + 4, h + 2, k), { fill: PS.c });
  p.poly(fenetreBrisee(x, y, w, h, k), { fill: sombre(PS.s, 0.08) });
  p.poly(fenetreBrisee(x + 1.5, y + 2.5, w - 3, h - 2.5, k), { fill: PS.s });
  const r = w * 0.32;
  p.poly(lobes(x + w / 2, y + hauteurArc(w, k) * 0.75, r, 3, -Math.PI / 2), { fill: sombre(PS.s, 0.2) });
}
function banniere(p, x, y, w, h, o = {}) {
  const c = o.couleur ?? P.pourpre;
  const v = h * 0.12;
  const pts = [[x, y], [x + w, y], [x + w, y + h], [x + w / 2, y + h - v], [x, y + h]];
  p.poly(pts.map(([a, b]) => [a + 2, b + 3]), { fill: '#000', op: 0.28 });
  p.poly(pts, { fill: c });
  for (let i = 1; i < 4; i++) p.rect(x + w * i / 4 - 1, y, 2, h - v * 0.7, { fill: '#000', op: 0.14 });
  p.rect(x, y, w * 0.2, h - v * 0.5, { fill: '#fff', op: 0.07 });
  p.pline([[x + 2, y + 2], [x + w - 2, y + 2], [x + w - 2, y + h - 3], [x + w / 2, y + h - v - 2], [x + 2, y + h - 3], [x + 2, y + 2]], { stroke: P.or.b, sw: 1.2 });
  // échelle d'or couronnée
  const ex = x + w / 2, ey = y + h * 0.42, eh = h * 0.34, ew = w * 0.36;
  p.rect(ex - ew / 2, ey - eh / 2, 1.6, eh, { fill: P.or.b });
  p.rect(ex + ew / 2 - 1.6, ey - eh / 2, 1.6, eh, { fill: P.or.s });
  for (let i = 0; i < 4; i++) p.rect(ex - ew / 2, ey - eh / 2 + (i + 0.5) * eh / 4, ew, 1.3, { fill: P.or.b });
  const cy = ey - eh / 2 - 3;
  p.path(`M${f(ex - ew * 0.6)} ${f(cy)}l${f(ew * 0.2)} -4l${f(ew * 0.4)} 2.5l${f(ew * 0.4)} -2.5l${f(ew * 0.2)} 4Z`, { fill: P.or.b });
}
function vitrerieChaude(p, R, pts, [x, y, w, h]) {
  const clip = p.decoupe(() => p.poly(pts));
  p.g({ clip }, () => {
    p.rect(x, y, w, h, { fill: p.lin(0, y, 0, y + h, [[0, P.lueurVive], [0.6, P.lueur], [1, '#d9933e']]), emi: true });
    for (let k = -h; k < w + h; k += 7) {
      p.ligne(x + k, y, x + k + h, y + h, { stroke: P.plomb, sw: 0.7 });
      p.ligne(x + k, y + h, x + k + h, y, { stroke: P.plomb, sw: 0.7 });
    }
  });
}

// ---------- REZ-DE-CHAUSSÉE (4 u × 8 u) ----------
const dimT = { w: T, h: H };

def('ht_rdc_portail', 'travee', 'Rez-de-chaussée — portail à voussures', dimT, (p, R) => {
  mur(p, R);
  const x = 24, w = 80, ys = 132, k = 1;
  // voussures (trois rouleaux) et figures
  cadreArc(p, x - 13, ys, w + 26, (k * w + 13) / (w + 26), 6, H - 20, PS.c);
  cadreArc(p, x - 7, ys, w + 14, (k * w + 7) / (w + 14), 6, H - 20, PS.s);
  cadreArc(p, x - 1, ys, w + 2, (k * w + 1) / (w + 2), 6, H - 20, PS.c);
  const mid = arcBrise(x - 10, ys, w + 20, (k * w + 10) / (w + 20));
  for (let i = 2; i < mid.length - 2; i += 3) {
    const [mx, my] = mid[i];
    p.ellipse(mx, my, 2.2, 3, { fill: PS.c });
    p.cercle(mx, my - 3.2, 1.4, { fill: PS.c });
  }
  larmier(p, x - 13, ys, w + 26, (k * w + 13) / (w + 26), 4);
  // tympan doré
  const lint = 144;
  const ouv = [[x, H - 20], ...arcBrise(x, ys, w, k), [x + w, H - 20]];
  p.poly(ouv, { fill: '#1a1418' });
  const tymp = [...arcBrise(x + 2, ys + 2, w - 4, (k * w - 2) / (w - 4)), [x + w - 2, lint], [x + 2, lint]];
  p.poly(tymp, { fill: PS.b });
  p.poly(tymp, { fill: p.lin(0, ys - 70, 0, lint, [[0, '#000', 0.25], [1, '#000', 0]]) });
  const tx = x + w / 2, ty = 112;
  for (let i = 0; i < 16; i++) {
    const a = -Math.PI + (i + 0.5) * Math.PI / 16;
    p.ligne(tx + Math.cos(a) * 12, ty + Math.sin(a) * 12, tx + Math.cos(a) * 30, ty + Math.sin(a) * 30, { stroke: P.or.b, sw: 1.6 });
  }
  blason(p, tx, ty + 6, 20, { champ: P.pourpre, or: P.or.b, orS: P.or.s }, { enc: P.or.s });
  // linteau à quadrilobes
  p.rect(x, lint, w, 10, { fill: PS.c });
  for (let i = 0; i < 5; i++) p.poly(lobes(x + 8 + i * 16, lint + 5, 3.6, 4, -Math.PI / 4), { fill: PS.s });
  // vantaux cloutés d'or
  for (const [vx, vw] of [[x + 2, w / 2 - 6], [x + w / 2 + 4, w / 2 - 6]]) {
    planches(p, R, vx, lint + 10, vw, H - 20 - lint - 10, { bois: P.porte, joint: '#24100d', min: 8, max: 11, noeuds: 0 });
    for (let yy = lint + 20; yy < H - 24; yy += 12) for (let xx = vx + 5; xx < vx + vw - 2; xx += 8) p.cercle(xx, yy, 1.1, { fill: P.or.b });
    p.path(`M${vx} ${lint + 26}h${vw * 0.7}q6 0 6 -6`, { fill: 'none', stroke: P.or.s, sw: 2.2 });
    p.path(`M${vx} ${H - 40}h${vw * 0.7}q6 0 6 6`, { fill: 'none', stroke: P.or.s, sw: 2.2 });
  }
  p.rect(x + 2, lint + 10, w - 4, 4, { fill: '#000', op: 0.35 });
  // trumeau et sa statue
  p.rect(tx - 4, lint + 10, 8, H - 30 - lint, { fill: PS.b });
  p.rect(tx - 4, lint + 10, 2, H - 30 - lint, { fill: PS.c });
  p.rect(tx - 7, 196, 14, 5, { fill: PS.c });
  statue(p, tx, 196, 44, { ...PS }, { aureole: P.or.b, livre: P.cramoisi });
  // colonnettes d'ébrasement
  for (const cx of [x - 11, x - 5, x + w + 2, x + w + 8]) colonnette(p, cx, ys, H - 22, 3, PS);
  plinthe(p);
  p.rect(x - 4, H - 20, w + 8, 20, { fill: PS.c });
  p.rect(x - 4, H - 20, w + 8, 2, { fill: clair(PS.c, 0.4) });
  p.rect(x - 4, H - 10, w + 8, 1.5, { fill: PS.s });
  cordon(p);
}, { niveau: 'rdc' });

def('ht_rdc_arcade', 'travee', 'Rez-de-chaussée — arcade de galerie', dimT, (p, R) => {
  mur(p, R);
  const x = 16, w = 96, ys = 130, k = 0.9;
  cadreArc(p, x, ys, w, k, 7, H - 20);
  larmier(p, x, ys, w, k, 9);
  const ouv = [[x, H - 20], ...arcBrise(x, ys, w, k), [x + w, H - 20]];
  p.poly(ouv, { fill: p.lin(0, 40, 0, H, [[0, '#120f16'], [1, '#2a2430']]) });
  const clip = p.decoupe(() => p.poly(ouv));
  p.g({ clip }, () => {
    // fond de galerie : porte éclairée et voûtes
    p.poly(fenetreBrisee(46, 150, 36, 86, 1), { fill: '#3a3140' });
    p.poly(fenetreBrisee(50, 156, 28, 80, 1), { fill: p.lin(0, 156, 0, 236, [[0, P.lueurVive], [1, P.lueur]]), emi: true });
    p.ellipse(64, 236, 40, 8, { fill: P.lueur, op: 0.25, emi: true });
    for (const a of [-0.9, 0.9]) p.path(`M64 60Q${64 + a * 60} 80 ${64 + a * 50} 140`, { fill: 'none', stroke: '#3a3140', sw: 4 });
    // lampe suspendue
    p.ligne(64, 50, 64, 104, { stroke: P.or.s, sw: 1 });
    p.ellipse(64, 114, 30, 26, { fill: p.rad(64, 114, 30, [[0, '#ffd27a', 0.5], [1, '#ffd27a', 0]]), emi: 'seul' });
    p.poly([[58, 104], [70, 104], [72, 116], [56, 116]], { fill: P.or.b });
    p.rect(59, 106, 10, 9, { fill: P.lueurVive, emi: true });
    p.poly([[56, 116], [72, 116], [64, 124]], { fill: P.or.s });
  });
  p.poly([[x, H - 20], ...arcBrise(x, ys, w, k).slice(0, 15), [x + w / 2, ys - 40], [x + 12, ys], [x + 12, H - 20]], { fill: '#000', op: 0.3 });
  for (const cx of [x + 1, x + w - 5]) colonnette(p, cx, ys, H - 22, 4, PS);
  plinthe(p);
  cordon(p);
}, { niveau: 'rdc' });

function doubleLancette(p, R, x, w, ys, yb, k = 1) {
  const g = 5, lw = (w - g * 3) / 2;
  const ouv = [[x, yb], ...arcBrise(x, ys, w, k), [x + w, yb]];
  p.poly(ouv, { fill: sombre(PS.s, 0.08) });
  const lt = ys + 6 - hauteurArc(lw, 1);
  const l1 = fenetreBrisee(x + g, lt, lw, yb - lt, 1);
  const l2 = fenetreBrisee(x + g * 2 + lw, lt, lw, yb - lt, 1);
  vitrail(p, R, l1, [x + g, lt, lw, yb - lt], P.vitrail);
  vitrail(p, R, l2, [x + g * 2 + lw, lt, lw, yb - lt], P.vitrail);
  const tete = ys - hauteurArc(w, k);
  const ocr = Math.min(w * 0.21, (lt - tete) * 0.42), ocx = x + w / 2, ocy = lt - ocr - 3;
  for (const dx of [-1, 1]) {
    const sx = ocx + dx * ocr * 1.45, sy = lt + 2;
    p.poly(lobes(sx, sy - ocr * 0.35, ocr * 0.32, 3, -Math.PI / 2), { fill: P.verres[2], emi: true, ef: clair(P.verres[2], 0.45) });
  }
  p.cercle(ocx, ocy, ocr + 2.5, { fill: PS.b });
  p.poly(lobes(ocx, ocy, ocr, 6, -Math.PI / 2), { fill: P.verres[1], emi: true, ef: clair(P.verres[1], 0.45) });
  p.cercle(ocx, ocy, ocr * 0.38, { fill: P.verres[2], emi: true, ef: clair(P.verres[2], 0.45) });
  p.poly(lobes(ocx, ocy, ocr, 6, -Math.PI / 2), { fill: 'none', stroke: PS.b, sw: 1.5 });
  for (const pts of [l1, l2]) p.poly(pts, { fill: 'none', stroke: PS.b, sw: 2 });
  p.pline(arcBrise(x, ys, w, k), { stroke: PS.c, sw: 2 });
}

def('ht_rdc_fenetre', 'travee', 'Rez-de-chaussée — baie géminée à vitraux', dimT, (p, R) => {
  mur(p, R);
  const x = 22, w = 84, ys = 112;
  cadreArc(p, x, ys, w, 1, 6, 196);
  larmier(p, x, ys, w, 1, 8);
  doubleLancette(p, R, x, w, ys, 196);
  appui(p, x - 10, 196, w + 20);
  for (let i = 0; i < 3; i++) lancetteAveugle(p, 18 + i * 32, 208, 28, 26, 0.7);
  plinthe(p);
  cordon(p);
}, { niveau: 'rdc' });

def('ht_rdc_mur', 'travee', 'Rez-de-chaussée — arcature et blason', dimT, (p, R) => {
  mur(p, R);
  for (let i = 0; i < 3; i++) lancetteAveugle(p, 10 + i * 38, 150, 32, 82, 1);
  for (let i = 0; i < 4; i++) colonnette(p, 6.5 + i * 38, 166, H - 22, 3, PS);
  // blason sculpté et peint, couronné
  p.rect(30, 38, 68, 86, { fill: PS.s, rx: 4 });
  p.rect(33, 41, 62, 80, { fill: sombre(PS.b, 0.06), rx: 3 });
  blason(p, 64, 84, 42, { champ: P.pourpre, or: P.or.b, orS: P.or.s }, { enc: P.or.s });
  p.path('M46 56l6 -12l6 8l6 -12l6 12l6 -8l6 12Z', { fill: P.or.b });
  p.rect(46, 55, 36, 4, { fill: P.or.s });
  for (const cx of [50, 64, 78]) p.cercle(cx, 44 - (cx === 64 ? 4 : 0), 2, { fill: P.cramoisi });
  plinthe(p);
  cordon(p);
}, { niveau: 'rdc' });

// ---------- ÉTAGES (4 u × 8 u) ----------
def('ht_etage_vitrail', 'travee', 'Étage — grande baie à remplage et vitraux', dimT, (p, R) => {
  mur(p, R);
  const x = 16, w = 96, ys = 112;
  cadreArc(p, x, ys, w, 1, 6, 236);
  larmier(p, x, ys, w, 1, 9);
  doubleLancette(p, R, x, w, ys, 236);
  appui(p, x - 10, 236, w + 20);
  coulure(p, x, 246, w, 10, '#6d624f', 0.3);
  cordon(p);
}, { niveau: 'etage' });

def('ht_etage_lancette', 'travee', 'Étage — lancette sous accolade', dimT, (p, R) => {
  mur(p, R);
  const x = 40, w = 48, ys = 100, k = 1.15;
  const top = ys - hauteurArc(w, k);
  lancetteAveugle(p, 12, 120, 18, 112);
  lancetteAveugle(p, 98, 120, 18, 112);
  cadreArc(p, x, ys, w, k, 5, 232);
  const ouv = fenetreBrisee(x, top, w, 232 - top, k);
  vitrail(p, R, ouv, [x, top, w, 232 - top], P.vitrail, { cell: 6 });
  p.poly(ouv, { fill: 'none', stroke: PS.b, sw: 1.5 });
  // accolade à crochets et fleuron
  const ax = x + w / 2, ay = top - 30;
  const g = `M${x - 6} ${ys}C${x - 6} ${ys - 40} ${ax - 2} ${top + 8} ${ax} ${ay}`;
  const d = `M${x + w + 6} ${ys}C${x + w + 6} ${ys - 40} ${ax + 2} ${top + 8} ${ax} ${ay}`;
  for (const c of [g, d]) {
    p.path(c, { fill: 'none', stroke: '#000', sw: 5, op: 0.15 });
    p.path(c, { fill: 'none', stroke: PS.c, sw: 4 });
  }
  crochets(p, x - 4, ys - 30, ax - 4, ay + 8, 3, 2.2, PS, 1);
  crochets(p, x + w + 4, ys - 30, ax + 4, ay + 8, 3, 2.2, { ...PS, b: PS.s, c: PS.b, s: sombre(PS.s, 0.25) }, -1);
  fleuron(p, ax, ay + 1, 7, P.or);
  appui(p, x - 14, 232, w + 28);
  cordon(p);
}, { niveau: 'etage' });

def('ht_etage_balcon', 'travee', 'Étage — porte-fenêtre à balcon et bannières', { w: T, h: H, mb: 12 }, (p, R) => {
  mur(p, R);
  const x = 38, w = 52, ys = 86;
  const top = ys - hauteurArc(w, 1);
  cadreArc(p, x, ys, w, 1, 5, 200);
  larmier(p, x, ys, w, 1, 7);
  const ouv = fenetreBrisee(x, top, w, 200 - top, 1);
  vitrerieChaude(p, R, ouv, [x, top, w, 200 - top]);
  const clip = p.decoupe(() => p.poly(ouv));
  p.g({ clip }, () => {
    p.path(`M${x} ${top}L${x + 14} ${top}Q${x + 8} 150 ${x + 13} 200L${x} 200Z`, { fill: P.cramoisi });
    p.path(`M${x + w} ${top}L${x + w - 14} ${top}Q${x + w - 8} 150 ${x + w - 13} 200L${x + w} 200Z`, { fill: sombre(P.cramoisi, 0.2) });
    p.rect(x, top, w, 4, { fill: '#000', op: 0.3 });
  });
  p.rect(x + w / 2 - 1.5, top + 20, 3, 200 - top - 20, { fill: PS.b });
  // balcon
  for (const cx of [18, 58, 98]) {
    p.poly([[cx + 2, 210], [cx + 14, 210], [cx + 12, 232], [cx + 6, 236]], { fill: '#000', op: 0.25 });
    p.poly([[cx, 208], [cx + 12, 208], [cx + 10, 228], [cx + 4, 232]], { fill: PS.b });
    p.poly([[cx, 208], [cx + 6, 208], [cx + 5, 230], [cx + 4, 232]], { fill: PS.c });
  }
  p.rect(4, 210, 120, 6, { fill: '#000', op: 0.25 });
  p.rect(2, 200, 124, 10, { fill: PS.c });
  p.rect(2, 200, 124, 2, { fill: clair(PS.c, 0.4) });
  p.rect(2, 207, 124, 3, { fill: PS.s });
  balustrade(p, 6, 168, 116, 32);
  for (const cx of [6, 61, 114]) {
    p.rect(cx, 162, 8, 38, { fill: PS.c });
    p.rect(cx + 5, 162, 3, 38, { fill: PS.s });
    p.rect(cx - 1, 159, 10, 4, { fill: PS.b });
  }
  banniere(p, 22, 174, 16, 66);
  banniere(p, 90, 174, 16, 66, { couleur: P.cramoisi });
  cordon(p);
}, { niveau: 'etage' });

def('ht_etage_niche', 'travee', 'Étage — statue sous dais', dimT, (p, R) => {
  mur(p, R);
  lancetteAveugle(p, 10, 70, 20, 160);
  lancetteAveugle(p, 98, 70, 20, 160);
  const x = 36, w = 56, top = 56, yb = 216;
  p.poly(fenetreBrisee(x - 4, top - 4, w + 8, yb - top + 4, 1), { fill: PS.c });
  p.poly(fenetreBrisee(x, top, w, yb - top, 1), { fill: p.lin(0, top, 0, yb, [[0, '#2e2838'], [1, '#6a6070']]) });
  // dais
  const dy = 112;
  pinacle(p, x + 4, dy + 4, 7, 50, PS, { fleuron: 2.5 });
  pinacle(p, x + w - 4, dy + 4, 7, 50, PS, { fleuron: 2.5 });
  gable(p, x + 8, dy, w - 16, 40, PS, { ep: 4, crochet: 1.5, fleuron: 4, or: P.or, motif: (cx, cy) => p.poly(lobes(cx, cy + 2, 7, 3, -Math.PI / 2), { fill: PS.s }) });
  p.rect(x + 6, dy, w - 12, 5, { fill: PS.b });
  for (let i = 0; i < 5; i++) p.poly(fenetreBrisee(x + 9 + i * 8, dy + 5, 6, 8, 1), { fill: PS.s });
  // statue sur culot
  statue(p, 64, 212, 92, PS, { aureole: P.or.b, livre: P.cramoisi });
  p.poly([[46, 212], [82, 212], [74, 230], [54, 230]], { fill: PS.b });
  p.poly([[46, 212], [64, 212], [64, 230], [54, 230]], { fill: PS.c });
  p.rect(44, 210, 40, 4, { fill: PS.c });
  appui(p, 6, 236, 116);
  cordon(p);
}, { niveau: 'etage' });

// Rosace : pièce spéciale sur deux travées + le pilier central (9 u × 8 u).
def('ht_rosace', 'special', 'Spécial — rosace (2 travées + pilier)', { w: 9 * U, h: H }, (p, R) => {
  const W = 9 * U, cx = W / 2, cy = 120, r = 98;
  mur(p, R, W);
  p.rect(16, 6, W - 32, 228, { fill: PS.c });
  p.rect(20, 10, W - 40, 220, { fill: PS.b });
  for (const [sx, sy] of [[44, 34], [W - 44, 34], [44, 206], [W - 44, 206]]) {
    p.poly(lobes(sx, sy, 15, 3, sy < 100 ? -Math.PI / 2 : Math.PI / 2), { fill: PS.s });
    p.poly(lobes(sx, sy, 11, 3, sy < 100 ? -Math.PI / 2 : Math.PI / 2), { fill: sombre(PS.s, 0.2) });
  }
  rosace(p, cx, cy, r, { ...PS, plomb: P.plomb, verres: P.verres }, { n: 12 });
  // claire-voie
  p.rect(16, 232, W - 32, 24, { fill: PS.c });
  for (let i = 0; i < 12; i++) {
    const lx = 26 + i * 20;
    const pts = fenetreBrisee(lx, 236, 12, 16, 1);
    p.poly(pts, { fill: i % 2 ? P.verres[0] : P.verres[1], emi: true, ef: clair(i % 2 ? P.verres[0] : P.verres[1], 0.45) });
    p.poly(pts, { fill: 'none', stroke: PS.s, sw: 1 });
  }
  p.rect(16, 252, W - 32, 4, { fill: PS.s });
  cordon(p, W);
}, { niveau: 'etage', tags: ['occupe_2_travees'] });

// ---------- CONTREFORTS (piliers) ----------
function contrefort(p, R, o = {}) {
  p.rect(U, 14, 14, H - 14, { fill: p.lin(U, 0, U + 14, 0, [[0, '#000', 0.32], [1, '#000', 0]]) });
  appareil(p, R, 0, 0, U, H, { base: PS.c, cl: clair(PS.c, 0.3), so: PS.s, joint: P.joint, assise: 16, min: 30, max: 32, v: 0.02, relief: 0.8 });
  p.rect(0, 0, 2.5, H, { fill: clair(PS.c, 0.45) });
  p.rect(U - 4, 0, 4, H, { fill: PS.s });
  for (const y of o.retraits ?? []) {
    p.rect(-1, y + 8, U + 2, 5, { fill: '#000', op: 0.22 });
    p.poly([[-2, y + 8], [U + 2, y + 8], [U - 1, y], [1, y]], { fill: PS.c });
    p.rect(-2, y + 6, U + 4, 2.5, { fill: PS.s });
  }
}
def('ht_contrefort_rdc', 'pilier', 'Pilier — contrefort à larmiers', { w: U, h: H, mr: 14 }, (p, R) => {
  contrefort(p, R, { retraits: [150] });
  lancetteAveugle(p, 8, 40, 16, 90);
  plinthe(p, U);
  p.rect(-2, H - 20, U + 4, 20, { fill: PS.c });
  p.rect(-2, H - 20, U + 4, 2, { fill: clair(PS.c, 0.4) });
  p.rect(-2, H - 14, U + 4, 2, { fill: PS.s });
  cordon(p, U);
}, { niveau: 'rdc' });
def('ht_contrefort_etage', 'pilier', 'Pilier — contrefort à niche et statuette', { w: U, h: H, mr: 14 }, (p, R) => {
  contrefort(p, R, { retraits: [96, 210] });
  p.poly(fenetreBrisee(6, 116, 20, 74, 1), { fill: PS.c });
  p.poly(fenetreBrisee(8, 119, 16, 71, 1), { fill: p.lin(0, 119, 0, 190, [[0, '#3a3344'], [1, '#7a7080']]) });
  statue(p, 16, 186, 46, PS, { aureole: P.or.b });
  p.rect(7, 186, 18, 4, { fill: PS.c });
  cordon(p, U);
}, { niveau: 'etage' });

// ---------- SOCLES ----------
def('ht_socle_travee', 'socle_travee', 'Socle — soubassement mouluré à quadrilobes', { w: T, h: HS }, (p, R) => {
  mur(p, R, T, HS);
  p.rect(0, 0, T, 10, { fill: PS.c });
  p.rect(0, 0, T, 3, { fill: clair(PS.c, 0.45) });
  p.rect(0, 8, T, 2, { fill: PS.s });
  p.rect(0, 10, T, 4, { fill: '#000', op: 0.18 });
  for (let i = 0; i < 3; i++) {
    const bx = 8 + i * 40;
    p.rect(bx, 16, 32, 30, { fill: PS.c });
    p.rect(bx + 2, 18, 28, 26, { fill: PS.s });
    p.poly(lobes(bx + 16, 31, 11, 4, -Math.PI / 4), { fill: sombre(PS.s, 0.15) });
    p.poly(lobes(bx + 16, 31, 8, 4, -Math.PI / 4), { fill: sombre(PS.s, 0.3) });
  }
  p.rect(0, 50, T, 14, { fill: PS.b });
  p.rect(0, 50, T, 2, { fill: PS.c });
  salissure(p, 0, 30, T, 34, '#6d624f', 0.3);
});
def('ht_socle_pilier', 'socle_pilier', 'Socle — dé mouluré', { w: U, h: HS, mr: 14 }, (p, R) => {
  p.rect(U, 0, 14, HS, { fill: p.lin(U, 0, U + 14, 0, [[0, '#000', 0.3], [1, '#000', 0]]) });
  appareil(p, R, 0, 0, U, HS, { base: PS.c, cl: clair(PS.c, 0.3), so: PS.s, joint: P.joint, assise: 16, min: 30, max: 32, v: 0.02 });
  p.rect(-2, 0, U + 4, 10, { fill: PS.c });
  p.rect(-2, 0, U + 4, 3, { fill: clair(PS.c, 0.45) });
  p.rect(-2, 8, U + 4, 2, { fill: PS.s });
  p.rect(-2, 50, U + 4, 14, { fill: PS.b });
  p.rect(-2, 50, U + 4, 2, { fill: PS.c });
  p.rect(U - 4, 10, 4, 40, { fill: PS.s });
});

// ---------- TOITURE ----------
def('ht_gable', 'toit_travee', 'Toit — gâble ajouré sur balustrade', { w: T, h: HT, ml: 8, mr: 8, mt: 30 }, (p, R) => {
  balustrade(p, 0, HT - 34, T, 34);
  gable(p, 6, HT, T - 12, 134, PS, {
    ep: 7, crochet: 2.4, fleuron: 9, or: P.or,
    motif: (cx, cy, ih) => {
      const r = ih * 0.17;
      p.cercle(cx, cy, r + 3, { fill: PS.c });
      p.poly(lobes(cx, cy, r, 3, -Math.PI / 2), { fill: P.verres[2], emi: true, ef: clair(P.verres[2], 0.45) });
      p.cercle(cx, cy, r * 0.35, { fill: P.verres[1], emi: true, ef: clair(P.verres[1], 0.45) });
      p.poly(lobes(cx, cy, r, 3, -Math.PI / 2), { fill: 'none', stroke: PS.b, sw: 1.6 });
      for (const dx of [-1, 1]) {
        const sx = cx + dx * ih * 0.3, sy = cy + ih * 0.36;
        p.poly(fenetreBrisee(sx - 6, sy - 10, 12, 24, 1), { fill: PS.s });
      }
    },
  });
});

def('ht_balustrade', 'toit_travee', 'Toit — balustrade de terrasse', { w: T, h: HS, ml: 2, mr: 2 }, (p, R) => {
  balustrade(p, 0, 0, T, HS);
});

const dimFond = { w: U, h: HT };
function toitFond(p, R, forme, x0 = 0, x1 = U) {
  const clip = p.decoupe(() => p.poly(forme));
  p.g({ clip }, () => {
    ardoises(p, x0 - 8, 22, x1 - x0 + 16, HT - 22, { couleurs: P.ardoise, joint: P.ardoiseJoint, rangee: 8, larg: 8 });
    p.rect(x0 - 8, 22, x1 - x0 + 16, HT - 22, { fill: p.lin(0, 22, 0, HT, [[0, '#ffffff', 0.12], [0.5, '#ffffff', 0], [1, '#000', 0.3]]) });
    for (let k = 0; k < 2; k++) p.rect(x0 - 8, 60 + k * 50, x1 - x0 + 16, 1.2, { fill: P.or.b, op: 0.35 });
  });
}
def('ht_toit_fond', 'toit_travee', 'Toit — versant d\'ardoise à crête dorée (tuile 1 u répétable)', dimFond, (p, R) => {
  toitFond(p, R, [[0, 22], [U, 22], [U, HT], [0, HT]]);
  p.rect(0, 18, U, 6, { fill: '#4a4a58' });
  p.rect(0, 18, U, 1.5, { fill: '#7a7a8a' });
  p.rect(0, 14, U, 2.5, { fill: P.or.b });
  for (const cx of [8, 24]) fleurDeLys(p, cx, 15, 7);
}, { tags: ['tuile_h'], niveau: 'toit_fond' });
for (const [id, nom, cote] of [['ht_toit_fond_g', 'Toit — croupe gauche du versant', 1], ['ht_toit_fond_d', 'Toit — croupe droite du versant', -1]]) {
  def(id, 'toit_travee', nom, { w: 2 * U, h: HT, ml: cote < 0 ? 6 : 2, mr: cote > 0 ? 6 : 2, mt: 6 }, (p, R) => {
    const W = 2 * U;
    const forme = cote > 0 ? [[W, 22], [W, HT], [0, HT]] : [[0, 22], [W, HT], [0, HT]];
    contour(p, forme, P.enc, 2);
    toitFond(p, R, forme, 0, W);
    const rx = cote > 0 ? W : 0;
    p.pline(cote > 0 ? [[0, HT], [W, 22]] : [[W, HT], [0, 22]], { stroke: P.or.b, sw: 2.5 });
    fleuron(p, rx, 20, 6, P.or);
  }, { niveau: 'toit_fond' });
}

def('ht_pinacle', 'toit_pilier', 'Toit — pinacle à crochets et fleuron doré', { w: U, h: HT, ml: 8, mr: 8, mt: 30 }, (p, R) => {
  pinacle(p, U / 2, HT, 24, 182, PS, { fleuron: 7, or: P.or });
});

// ---------- SOMMET : flèche ajourée (6 u) ----------
def('ht_sommet_fleche', 'sommet', 'Sommet — flèche ajourée à lanterne', { w: 6 * U, h: 14 * U, ml: 12, mr: 12, mt: 56 }, (p, R) => {
  const W = 6 * U, Hh = 14 * U, cx = W / 2;
  // galerie basse
  balustrade(p, 0, Hh - 36, W, 36);
  // lanterne octogonale
  const lt = Hh - 150, lb = Hh - 36;
  contour(p, [[26, lb], [26, lt], [W - 26, lt], [W - 26, lb]], P.enc, 2);
  p.rect(26, lt, 30, lb - lt, { fill: PS.c });
  p.rect(56, lt, W - 112, lb - lt, { fill: PS.b });
  p.rect(W - 56, lt, 30, lb - lt, { fill: PS.s });
  const fx = 66, fw = W - 132, ftop = lt + 14;
  const ouv = fenetreBrisee(fx, ftop, fw, lb - ftop - 8, 1);
  vitrail(p, R, ouv, [fx, ftop, fw, lb - ftop - 8], P.vitrail, { cell: 6 });
  p.poly(ouv, { fill: 'none', stroke: PS.c, sw: 2 });
  p.rect(cx - 1.5, ftop + 34, 3, lb - ftop - 42, { fill: PS.b });
  for (const [lx, lw, c] of [[32, 18, sombre(PS.c, 0.2)], [W - 50, 18, sombre(PS.s, 0.25)]]) p.poly(fenetreBrisee(lx, lt + 20, lw, lb - lt - 32, 1), { fill: c });
  p.rect(20, lt - 6, W - 40, 8, { fill: PS.c });
  p.rect(20, lt + 1, W - 40, 2, { fill: PS.s });
  // pinacles d'angle
  pinacle(p, 13, Hh - 36, 20, 150, PS, { fleuron: 6, or: P.or });
  pinacle(p, W - 13, Hh - 36, 20, 150, PS, { fleuron: 6, or: P.or });
  // flèche à facettes, ajourée
  const sb = lt - 6, st = 34, bw = 64;
  contour(p, [[cx - bw, sb], [cx, st], [cx + bw, sb]], P.enc, 2.5);
  const yAt = t => sb + (st - sb) * t;
  let d = chemin([[cx - bw * 0.45, sb], [cx, st], [cx + bw * 0.45, sb]]);
  const trous = [];
  for (let i = 0; i < 6; i++) {
    const t = 0.08 + i * 0.13, y = yAt(t), demi = bw * 0.45 * (1 - t);
    const r = Math.min(demi * 0.55, 11 - i);
    if (r < 3) break;
    const pts = lobes(cx, y - r * 0.2, r, 4, -Math.PI / 4);
    trous.push(pts);
    d += chemin(pts);
  }
  p.poly([[cx - bw, sb], [cx, st], [cx - bw * 0.45, sb]], { fill: PS.c });
  p.poly([[cx + bw * 0.45, sb], [cx, st], [cx + bw, sb]], { fill: PS.s });
  p.path(d, { fill: PS.b, rule: 'evenodd' });
  for (const pts of trous) p.pline(pts.slice(0, Math.floor(pts.length / 2)), { stroke: PS.s, sw: 1.4 });
  for (const t of [0.3, 0.6]) {
    const y = yAt(t), dx = bw * (1 - t);
    p.poly([[cx - dx, y], [cx + dx, y], [cx + dx * 0.97, y - 4], [cx - dx * 0.97, y - 4]], { fill: P.or.b });
  }
  crochets(p, cx - bw + 4, sb - 6, cx - 2, st + 14, 10, 2.8, PS, 1);
  crochets(p, cx + bw - 4, sb - 6, cx + 2, st + 14, 10, 2.8, { ...PS, b: PS.s, c: PS.b, s: sombre(PS.s, 0.25) }, -1);
  // couronne, globe et croix d'or
  p.ellipse(cx, st - 2, 34, 30, { fill: p.rad(cx, st - 2, 34, [[0, '#ffe7a0', 0.5], [1, '#ffe7a0', 0]]), emi: 'seul' });
  p.poly([[cx - 9, st + 4], [cx + 9, st + 4], [cx + 11, st - 4], [cx + 5, st], [cx, st - 6], [cx - 5, st], [cx - 11, st - 4]], { fill: P.or.b });
  p.cercle(cx, st - 12, 6, { fill: P.or.b });
  p.cercle(cx - 2, st - 14, 2.2, { fill: P.or.c });
  p.rect(cx - 1.8, st - 50, 3.6, 34, { fill: P.or.b });
  p.rect(cx - 10, st - 40, 20, 3.4, { fill: P.or.b });
  p.rect(cx - 1.8, st - 50, 1.4, 34, { fill: P.or.c });
});

// ---------- ACCESSOIRES ----------
def('ht_gargouille', 'accessoire', 'Accessoire — gargouille (accroche à gauche)', { w: 2 * U, h: 48, mt: 14, mr: 10 }, (p, R) => {
  const corps = 'M0 16C14 10 30 12 40 16L52 18C58 18 62 22 61 27L64 28L63 31L58 31C54 34 48 33 44 30C34 34 22 37 12 35L0 35Z';
  const aile = 'M12 15C14 2 26 -10 38 -6C32 -2 30 4 32 13Z';
  for (const d of [aile, corps]) p.path(d, { fill: P.enc, stroke: P.enc, sw: 2.5, join: 'round' });
  p.path(aile, { fill: PS.s });
  p.path('M16 13C18 4 26 -4 34 -4C29 0 27 6 28 12Z', { fill: PS.b });
  p.path(corps, { fill: PS.b });
  p.path('M0 28C16 30 30 31 44 30C34 34 22 37 12 35L0 35Z', { fill: PS.s });
  p.path('M2 18C14 13 28 14 40 18', { fill: 'none', stroke: PS.c, sw: 2 });
  p.cercle(53, 22, 1.8, { fill: P.enc });
  p.path('M50 18l3 -7l2 7Z', { fill: PS.s });
  p.path('M58 31l2 3l2 -3Z', { fill: '#fff', op: 0.8 });
  p.path('M20 35l-2 7h4l2 -6M34 33l-1 7h4l1 -6', { fill: PS.s });
  p.rect(62, 27.5, 10, 3, { fill: '#4a4a58' });
});

def('ht_banniere', 'accessoire', 'Accessoire — bannière à l\'échelle d\'or', { w: U, h: 112, ml: 4, mr: 4 }, (p, R) => {
  p.rect(-3, 1, U + 6, 3.5, { fill: P.or.b });
  p.rect(-3, 1, U + 6, 1.2, { fill: P.or.c });
  p.cercle(-3, 2.75, 2.6, { fill: P.or.b }); p.cercle(U + 3, 2.75, 2.6, { fill: P.or.b });
  banniere(p, 3, 4.5, U - 6, 104);
});

def('ht_lanterne', 'accessoire', 'Accessoire — lanterne dorée à potence', { w: U, h: 64, mr: 18, mt: 6 }, (p, R) => {
  p.rect(0, 8, 5, 26, { fill: P.or.s });
  p.path('M2 14h34M4 30q14 0 22 -16', { fill: 'none', stroke: P.or.b, sw: 2 });
  p.path('M10 14q2 -8 9 -6q-5 1 -4 6', { fill: 'none', stroke: P.or.b, sw: 1.3 });
  const x = 36, y = 22;
  p.ligne(x, 14, x, y - 6, { stroke: P.or.s, sw: 1.2 });
  p.ellipse(x, y + 14, 34, 30, { fill: p.rad(x, y + 14, 34, [[0, '#ffe09a', 0.55], [1, '#ffe09a', 0]]), emi: 'seul' });
  p.poly([[x - 8, y], [x + 8, y], [x, y - 10]], { fill: P.or.b });
  p.poly([[x, y], [x + 8, y], [x, y - 10]], { fill: P.or.s });
  p.rect(x - 7, y, 14, 22, { fill: p.lin(0, y, 0, y + 22, [[0, P.lueurVive], [1, P.lueur]]), emi: true });
  for (const dx of [-7, -0.8, 5.4]) p.rect(x + dx, y, 1.6, 22, { fill: P.or.s });
  p.poly(fenetreBrisee(x - 5.5, y + 3, 4.7, 16, 1), { fill: 'none', stroke: P.or.s, sw: 0.8 });
  p.rect(x - 9, y + 21, 18, 3, { fill: P.or.b });
  p.poly([[x - 6, y + 24], [x + 6, y + 24], [x, y + 31]], { fill: P.or.s });
});

def('ht_arc_boutant', 'structure', 'Structure — arc-boutant (culée à gauche, mur à droite)', { w: 6 * U, h: H, ml: 6, mt: 60 }, (p, R) => {
  const W = 6 * U;
  // culée
  p.rect(U, 80, 12, H - 80, { fill: p.lin(U, 0, U + 12, 0, [[0, '#000', 0.3], [1, '#000', 0]]) });
  appareil(p, R, 0, 70, U, H - 70, { base: PS.c, cl: clair(PS.c, 0.3), so: PS.s, joint: P.joint, assise: 16, min: 30, max: 32, v: 0.02 });
  p.rect(U - 4, 70, 4, H - 70, { fill: PS.s });
  pinacle(p, U / 2, 72, 26, 128, PS, { fleuron: 6, or: P.or });
  // volée : extrados droit, intrados en arc
  const cxA = 180, cyA = 232, rA = Math.hypot(cxA - U, cyA - 150);
  const intrados = [];
  for (let i = 0; i <= 24; i++) {
    const x = U + (W - U) * i / 24;
    intrados.push([x, cyA - Math.sqrt(Math.max(0, rA * rA - (x - cxA) ** 2))]);
  }
  const volee = [[U - 4, 104], [W, 30], ...intrados.slice().reverse()];
  contour(p, volee, P.enc, 2);
  let d = chemin(volee);
  const trous = [];
  for (const t of [0.28, 0.5, 0.72]) {
    const x = U + (W - U) * t;
    const yTop = 104 + (30 - 104) * ((x - U + 4) / (W - U + 4));
    const yBot = cyA - Math.sqrt(rA * rA - (x - cxA) ** 2);
    const r = (yBot - yTop) * 0.3;
    const pts = lobes(x, (yTop + yBot) / 2, r, 4, -Math.PI / 4);
    trous.push(pts);
    d += chemin(pts);
  }
  p.path(d, { fill: PS.b, rule: 'evenodd' });
  for (const pts of trous) p.pline(pts.slice(0, Math.floor(pts.length / 2)), { stroke: PS.s, sw: 1.3 });
  p.pline(intrados, { stroke: PS.s, sw: 3 });
  p.pline([[U - 4, 104], [W, 30]], { stroke: PS.c, sw: 4 });
  crochets(p, U + 6, 101, W - 10, 34, 9, 2.4, PS, 1);
}, { tags: ['connecteur'] });
