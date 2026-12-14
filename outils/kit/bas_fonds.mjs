// Strate 0 — LES BAS-FONDS
// Taudis de planches et de tôle, empilés sur pilotis et bâtis dans les ruines de l'ancienne
// ville gothique. Étages bas (4 u = 128 px), lumière de lampes à huile, suie, rouille, mousse.
import { f, U, clair, sombre } from './core.mjs';
import { piece } from './registre.mjs';
import { planches, bardage, tole, appareil, poutre, poutreDiag, salissure, coulure, mousse } from './materiaux.mjs';
import { arcInterieur, bandeArc, arcBrise, contour } from './gothique.mjs';

const S = 'bas_fonds';
const T = 4 * U;   // travée : 128 px
const H = 4 * U;   // étage : 128 px
const HS = 3 * U;  // socle (pilotis) : 96 px
const HT = 2 * U;  // rangée de toit : 64 px

export const PAL_BF = {
  enc: '#120e0b',
  bois: ['#5b4936', '#4f4030', '#654f3a', '#56483a', '#4a3b2c', '#5f5040'],
  boisGris: ['#5d5850', '#4f4b45', '#655e54', '#575047'],
  poutre: '#3d2f23',
  joint: '#15100c',
  tole: ['#6a6460', '#5c5853', '#77706a'],
  rouille: ['#8a4524', '#a5582c', '#6d371d'],
  pierre: { b: '#4f4a45', c: '#655f58', s: '#34302d', enc: '#120e0b' },
  pierreJoint: '#24211e',
  tissu: ['#6b2f2a', '#7a6531', '#3e5163', '#5a3c55', '#6d6a5e'],
  vitre: '#18130f',
  lueur: '#d98a32', lueurVive: '#ffcf70',
  suie: '#0d0a08',
  mousse: ['#4a5530', '#56603a', '#3d4628'],
  corde: '#8a7550',
  fer: '#2b2a29',
};
const P = PAL_BF;

const def = (id, cat, nom, dims, fn, extra = {}) => piece(id, { strate: S, cat, nom, niveau: 'tous', ...extra }, dims, fn);

// ---------- éléments communs ----------
function poutresBF(p, R, w = T) {
  p.rect(0, 9, w, 4, { fill: '#000', op: 0.3 });
  poutre(p, R, 0, 0, w, 9, { bois: P.poutre });
  poutre(p, R, 0, H - 9, w, 9, { bois: P.poutre });
  for (let x = 5; x < w - 2; x += R.r(16, 28)) {
    p.cercle(x, 4.5, 0.9, { fill: '#0b0907' });
    p.cercle(x + R.r(-3, 3), H - 4.5, 0.9, { fill: '#0b0907' });
  }
}
function crasse(p, R, w = T) {
  salissure(p, 0, H - 52, w, 43, P.suie, 0.5);
  salissure(p, 0, 9, w, 34, P.suie, 0.35, 'haut');
  mousse(p, R, 0, H - 10, w, P.mousse, 0.22);
}
function rideau(p, R, x, y, w, h, couleur) {
  const cw = w * R.r(0.45, 0.6), n = 4;
  const pts = [[x, y], [x + cw, y]];
  for (let i = n; i >= 0; i--) pts.push([x + cw * i / n, y + h * R.r(0.72, 0.95)]);
  p.poly(pts, { fill: couleur });
  for (let i = 1; i < n; i++) p.ligne(x + cw * i / n, y + 1, x + cw * i / n + R.r(-1, 1), y + h * 0.75, { stroke: sombre(couleur, 0.35), sw: 0.8 });
  p.rect(x, y, cw, 1.5, { fill: clair(couleur, 0.2), op: 0.6 });
}
function fenetreBF(p, R, x, y, w, h, o = {}) {
  const ang = o.angle ?? R.r(-3, 3);
  p.g({ tf: `rotate(${f(ang)} ${f(x + w / 2)} ${f(y + h / 2)})` }, () => {
    p.rect(x - 3, y - 2, w + 10, h + 9, { fill: '#000', op: 0.32 });
    if (o.allumee) {
      p.rect(x, y, w, h, { fill: p.lin(0, y, 0, y + h, [[0, P.lueurVive], [1, P.lueur]]), emi: true });
      p.rect(x + w * 0.15, y + h - 7, 5, 7, { fill: '#3a2414' });
      p.rect(x + w * 0.62, y + h - 5, 7, 5, { fill: '#2e1d12' });
    } else {
      p.rect(x, y, w, h, { fill: P.vitre });
      p.ligne(x + 2, y + h - 2, x + w * 0.6, y + 3, { stroke: '#8a8070', sw: 0.8, op: 0.25 });
    }
    if (o.rideau) rideau(p, R, x, y, w, h, o.rideau);
    p.rect(x, y, w, 3, { fill: '#000', op: 0.45 });
    p.rect(x + w / 2 - 1, y, 2, h, { fill: P.poutre });
    if (h > 14) p.rect(x, y + h * 0.5 - 1, w, 2, { fill: P.poutre });
    if (o.cassee) p.poly([[x + 2, y + 2], [x + w * 0.42, y + 2], [x + w * 0.18, y + h * 0.42]], { fill: '#050403' });
    poutre(p, R, x - 4, y - 4, w + 8, 4, { bois: P.bois[0] });
    poutre(p, R, x - 4, y, 4, h, { bois: P.bois[1] });
    poutre(p, R, x + w, y, 4, h, { bois: P.bois[1] });
    poutre(p, R, x - 6, y + h, w + 12, 4.5, { bois: P.bois[2] });
  });
}
function porteBF(p, R, x, y, w, h, o = {}) {
  const ang = o.angle ?? R.r(-1.5, 1.5);
  p.g({ tf: `rotate(${f(ang)} ${f(x + w / 2)} ${f(y + h)})` }, () => {
    p.rect(x - 2, y - 2, w + 4, h + 2, { fill: '#0c0907' });
    if (o.lumiere) p.rect(x + 1, y + h - 3, w - 2, 3, { fill: P.lueur, emi: true, ef: P.lueurVive });
    planches(p, R, x, y, w, h - 3, { bois: P.boisGris, joint: P.joint, min: 6, max: 11, noeuds: 0.2 });
    if (o.lumiere) for (let k = 0; k < 3; k++) { const jx = x + R.r(6, w - 6); p.rect(jx, y + R.r(10, 30), 0.8, R.r(15, 40), { fill: P.lueur, emi: true, ef: P.lueurVive, op: 0.8 }); }
    poutre(p, R, x, y + 10, w, 5, { bois: P.bois[4] });
    poutre(p, R, x, y + h - 18, w, 5, { bois: P.bois[4] });
    poutreDiag(p, R, x + 4, y + h - 16, x + w - 4, y + 15, 4, { bois: P.bois[1] });
    for (const yy of [y + 12.5, y + h - 15.5]) {
      p.rect(x - 2, yy - 1.5, 12, 3, { fill: P.fer });
      p.cercle(x + 8, yy, 0.8, { fill: '#6b655e' });
    }
    p.path(`M${f(x + w - 8)} ${f(y + h * 0.5)}q3.5 5 0 9`, { fill: 'none', stroke: P.corde, sw: 1.5 });
    p.rect(x, y, w, 4, { fill: '#000', op: 0.4 });
    poutre(p, R, x - 6, y - 7, w + 12, 6, { bois: P.poutre });
    poutre(p, R, x - 5, y - 1, 4, h + 1, { bois: P.bois[0] });
    poutre(p, R, x + w + 1, y - 1, 4, h + 1, { bois: P.bois[0] });
  });
}
function volet(p, R, x, y, w, h, ang) {
  p.g({ tf: `rotate(${f(ang)} ${f(x)} ${f(y)})` }, () => {
    p.rect(x + 2, y + 3, w, h, { fill: '#000', op: 0.35 });
    planches(p, R, x, y, w, h, { bois: P.boisGris, joint: P.joint, min: 5, max: 8, noeuds: 0 });
    poutre(p, R, x, y + 5, w, 3.5, { bois: P.bois[4] });
    poutre(p, R, x, y + h - 9, w, 3.5, { bois: P.bois[4] });
    p.rect(x - 1, y + 5.5, 4, 2.5, { fill: P.fer });
  });
}
function affiche(p, R, x, y, w, h, ang) {
  p.g({ tf: `rotate(${f(ang)} ${f(x + w / 2)} ${f(y + h / 2)})` }, () => {
    p.rect(x + 1, y + 1.5, w, h, { fill: '#000', op: 0.3 });
    p.poly([[x, y], [x + w, y], [x + w, y + h * 0.78], [x + w * 0.7, y + h], [x, y + h]], { fill: '#b9ab88' });
    p.rect(x + 3, y + 3, w - 6, 3, { fill: '#3a2c22', op: 0.8 });
    for (let k = 0; k < 5; k++) p.rect(x + 3, y + 9 + k * 3.2, (w - 6) * R.r(0.5, 1), 1.1, { fill: '#5a4b3a', op: 0.7 });
    p.cercle(x + w * 0.72, y + h * 0.7, 3, { fill: '#8e2026' });
    p.cercle(x + w * 0.72, y + h * 0.7, 1.4, { fill: '#b8453c' });
    salissure(p, x, y, w, h, '#2a2016', 0.35);
  });
}

// ---------- TRAVÉES (4 u × 4 u) ----------
const dimT = { w: T, h: H };

def('bf_travee_porte', 'travee', 'Travée — porte de fortune', dimT, (p, R) => {
  planches(p, R, 0, 0, T, H, { bois: P.bois, joint: P.joint });
  crasse(p, R);
  tole(p, R, 5, 20, 26, 34, { base: P.tole[0], angle: -6 });
  porteBF(p, R, 42, 36, 46, 83, { lumiere: true });
  fenetreBF(p, R, 100, 30, 16, 15, { angle: 5 });
  poutresBF(p, R);
});

def('bf_travee_fenetre', 'travee', 'Travée — fenêtre éclairée', dimT, (p, R) => {
  planches(p, R, 0, 0, T, H, { bois: P.bois, joint: P.joint });
  crasse(p, R);
  coulure(p, 40, 86, 44, 30, P.suie, 0.4);
  fenetreBF(p, R, 40, 38, 44, 40, { allumee: true, rideau: P.tissu[0] });
  volet(p, R, 91, 34, 20, 42, 16);
  poutresBF(p, R);
});

def('bf_travee_condamnee', 'travee', 'Travée — fenêtre condamnée', dimT, (p, R) => {
  bardage(p, R, 0, 0, T, H, { bois: P.boisGris, joint: P.joint });
  crasse(p, R);
  fenetreBF(p, R, 34, 30, 54, 46, { cassee: true, angle: -2 });
  for (const [a, yy] of [[-14, 50], [11, 54], [-3, 40]]) {
    p.g({ tf: `rotate(${a} 61 ${yy})` }, () => {
      p.rect(24, yy - 3, 76, 9, { fill: '#000', op: 0.35 });
      poutre(p, R, 22, yy - 5, 78, 8, { bois: R.pick(P.boisGris) });
      p.cercle(26, yy - 1, 1, { fill: '#0b0907' }); p.cercle(96, yy - 1, 1, { fill: '#0b0907' });
    });
  }
  affiche(p, R, 92, 80, 22, 30, 4);
  poutresBF(p, R);
});

def('bf_travee_tole', 'travee', 'Travée — rapiéçage de tôle', dimT, (p, R) => {
  planches(p, R, 0, 0, T, H, { bois: P.bois, joint: P.joint });
  tole(p, R, 2, 12, 46, 54, { base: P.tole[0], angle: -2 });
  tole(p, R, 82, 10, 44, 60, { base: P.tole[2], angle: -1.5 });
  tole(p, R, 42, 18, 42, 46, { base: P.tole[1], angle: 3 });
  tole(p, R, 16, 64, 58, 52, { base: P.tole[1], angle: 1 });
  tole(p, R, 72, 66, 52, 50, { base: P.tole[0], angle: -3 });
  // hublot éclairé
  const hx = 100, hy = 42;
  p.cercle(hx + 1.5, hy + 2, 11, { fill: '#000', op: 0.35 });
  p.cercle(hx, hy, 11, { fill: '#3a3632' });
  p.cercle(hx, hy, 8, { fill: p.rad(hx - 2, hy - 2, 9, [[0, P.lueurVive], [1, P.lueur]]), emi: true });
  p.rect(hx - 8, hy - 0.8, 16, 1.6, { fill: '#3a3632' });
  p.rect(hx - 0.8, hy - 8, 1.6, 16, { fill: '#3a3632' });
  p.cercle(hx, hy, 9.5, { fill: 'none', stroke: '#57514b', sw: 1.2 });
  // tuyau de poêle traversant le mur
  const tx = 28, ty = 44;
  p.rect(tx - 4, ty - 16, 8, 16, { fill: p.lin(tx - 4, 0, tx + 4, 0, [[0, '#2a2725'], [0.4, '#5c5650'], [1, '#1d1b1a']]) });
  p.rect(tx - 5, ty - 18, 10, 3, { fill: '#1d1b1a' });
  p.ellipse(tx, ty, 6.5, 6.5, { fill: '#1d1b1a' });
  p.ellipse(tx, ty, 4.5, 4.5, { fill: '#0c0a09' });
  p.ellipse(tx, ty, 2.6, 2.6, { fill: P.lueur, emi: true, ef: '#ff9b3a', op: 0.85 });
  salissure(p, tx - 8, 9, 16, ty - 27, P.suie, 0.55, 'bas');
  crasse(p, R);
  poutresBF(p, R);
});

def('bf_travee_ruine', 'travee', 'Travée — ruine gothique murée', dimT, (p, R) => {
  appareil(p, R, 0, 0, T, H, { base: P.pierre.b, cl: P.pierre.c, so: P.pierre.s, joint: P.pierreJoint, assise: 16, min: 20, max: 40 });
  const x = 24, w = 80, ys = 80, t = 7;
  const ouv = [[x + t, 119], ...arcInterieur(x, ys, w, 1, t), [x + w - t, 119]];
  p.poly(ouv, { fill: '#1f1c1a' });
  const clip = p.decoupe(() => p.poly(ouv));
  p.g({ clip }, () => {
    for (let yy = 8; yy < 122; yy += R.r(6, 9)) {
      for (let xx = x + t - 8; xx < x + w; xx += R.r(8, 15)) {
        const c = R.pick(['#4a443d', '#3f3a34', '#544c43', '#5b4a3c', '#463e37']);
        p.rect(xx + 0.7, yy + 0.7, R.r(6, 13), R.r(4.5, 7.5), { fill: c, rx: 1.2 });
      }
    }
    salissure(p, x, 60, w, 60, P.suie, 0.35);
  });
  p.poly(bandeArc(x, ys, w, 1, t), { fill: P.pierre.c });
  const ext = arcBrise(x, ys, w, 1), int = arcInterieur(x, ys, w, 1, t);
  for (let i = 2; i < ext.length - 1; i += 3) p.ligne(ext[i][0], ext[i][1], int[i][0], int[i][1], { stroke: P.pierreJoint, sw: 1 });
  p.pline(ext, { stroke: P.pierre.s, sw: 1 });
  fenetreBF(p, R, 54, 52, 20, 18, { allumee: true, angle: 2 });
  // fissure et suie
  p.pline([[110, 12], [106, 26], [112, 38], [108, 52], [111, 60]], { stroke: '#151210', sw: 1.2 });
  salissure(p, 0, 9, T, 50, P.suie, 0.5, 'haut');
  salissure(p, 0, H - 50, T, 41, P.suie, 0.45);
  mousse(p, R, 0, H - 10, T, P.mousse, 0.45);
  mousse(p, R, x + 2, 120, w, P.mousse, 0.3);
  poutresBF(p, R);
});

def('bf_travee_linge', 'travee', 'Travée — fenêtre et linge', dimT, (p, R) => {
  bardage(p, R, 0, 0, T, H, { bois: P.boisGris, joint: P.joint });
  crasse(p, R);
  fenetreBF(p, R, 46, 52, 36, 32, { rideau: P.tissu[2] });
  poutresBF(p, R);
  // corde à linge entre les deux poteaux
  const P0 = [0, 22], P1 = [64, 40], P2 = [T, 22];
  const at = t => [(1 - t) ** 2 * P0[0] + 2 * (1 - t) * t * P1[0] + t * t * P2[0], (1 - t) ** 2 * P0[1] + 2 * (1 - t) * t * P1[1] + t * t * P2[1]];
  const linges = [
    [0.16, 'chemise', P.tissu[4]], [0.37, 'chiffon', P.tissu[0]], [0.55, 'braies', P.tissu[2]], [0.78, 'chiffon', P.tissu[1]],
  ];
  for (const [t, type, c] of linges) {
    const [lx, ly] = at(t);
    let pts;
    if (type === 'chemise') pts = [[lx - 11, ly], [lx + 11, ly], [lx + 15, ly + 8], [lx + 9, ly + 10], [lx + 8, ly + 26], [lx - 8, ly + 26], [lx - 9, ly + 10], [lx - 15, ly + 8]];
    else if (type === 'braies') pts = [[lx - 8, ly], [lx + 8, ly], [lx + 9, ly + 30], [lx + 2, ly + 30], [lx, ly + 12], [lx - 2, ly + 30], [lx - 9, ly + 30]];
    else pts = [[lx - 8, ly], [lx + 8, ly], [lx + 8, ly + 17], [lx + 4, ly + 21], [lx, ly + 16], [lx - 5, ly + 22], [lx - 8, ly + 18]];
    p.poly(pts.map(([a, b]) => [a + 2, b + 3]), { fill: '#000', op: 0.3 });
    p.poly(pts, { fill: c });
    p.ligne(lx - 3, ly + 3, lx - 4, ly + 18, { stroke: sombre(c, 0.35), sw: 0.8 });
    p.ligne(lx + 3, ly + 3, lx + 4, ly + 17, { stroke: sombre(c, 0.3), sw: 0.8 });
    p.rect(lx - 6, ly - 1.5, 2, 3.5, { fill: '#7b6a50' });
    p.rect(lx + 4, ly - 1.5, 2, 3.5, { fill: '#7b6a50' });
  }
  p.path(`M${P0[0]} ${P0[1]}Q${P1[0]} ${P1[1]} ${P2[0]} ${P2[1]}`, { fill: 'none', stroke: P.corde, sw: 1.1 });
});

// ---------- PILIERS (1 u × 4 u) ----------
function poteau(p, R, xl, xr, couleur) {
  const pts = [[xl, -1], [xr, -1], [xr + R.r(0.5, 1.5), H * 0.5], [xr, H + 1], [xl, H + 1], [xl - R.r(0.5, 1.5), H * 0.45]];
  p.poly([[xr - 1, 0], [U + 6, 5], [U + 6, H], [xr - 1, H]], { fill: '#000', op: 0.3 });
  p.poly(pts, { fill: couleur });
  p.rect(xl, 0, 2, H, { fill: clair(couleur, 0.18), op: 0.7 });
  p.rect(xr - 3, 0, 3, H, { fill: sombre(couleur, 0.4), op: 0.7 });
  for (let k = 0; k < 4; k++) {
    const gx = R.r(xl + 3, xr - 3);
    p.path(`M${f(gx)} 0Q${f(gx + R.r(-2, 2))} ${H / 2} ${f(gx + R.r(-1, 1))} ${H}`, { fill: 'none', stroke: sombre(couleur, 0.3), sw: 0.6, op: 0.8 });
  }
}
function ligature(p, xl, xr, y) {
  for (let k = 0; k < 4; k++) p.ligne(xl - 1, y + k * 2.6, xr + 1, y + k * 2.6 + 3, { stroke: '#2a2015', sw: 2.2 });
  for (let k = 0; k < 4; k++) p.ligne(xl - 1, y + k * 2.6, xr + 1, y + k * 2.6 + 3, { stroke: P.corde, sw: 1.3 });
}

def('bf_pilier_poteau', 'pilier', 'Pilier — poteau ligaturé', { w: U, h: H, mr: 6 }, (p, R) => {
  planches(p, R, 0, 0, U, H, { bois: P.bois, joint: P.joint, min: 8, max: 12 });
  salissure(p, 0, H - 50, U, 41, P.suie, 0.5);
  poutresBF(p, R, U);
  poteau(p, R, 5, 27, '#4a3a2b');
  ligature(p, 5, 27, 26);
  ligature(p, 5, 27, 92);
  for (const y of [14, 60, 112]) p.cercle(16 + R.r(-3, 3), y, 1.1, { fill: '#0b0907' });
  p.rect(8, 58, 16, 3, { fill: P.fer });
});

def('bf_pilier_tuyau', 'pilier', 'Pilier — poteau et descente d\'eaux usées', { w: U, h: H, mr: 6 }, (p, R) => {
  planches(p, R, 0, 0, U, H, { bois: P.bois, joint: P.joint, min: 8, max: 12 });
  salissure(p, 0, H - 50, U, 41, P.suie, 0.5);
  poutresBF(p, R, U);
  poteau(p, R, 2, 15, '#463628');
  // descente : raccord vertical continu (x 17–29) d'un étage à l'autre
  p.rect(29, 0, 5, H, { fill: '#000', op: 0.3 });
  p.rect(17, 0, 12, H, { fill: p.lin(17, 0, 29, 0, [[0, '#3a2a20'], [0.35, '#8a5534'], [0.7, '#5d3a24'], [1, '#26190f']]) });
  for (const yy of [0, H - 6]) {
    p.rect(16, yy, 14, 6, { fill: p.lin(16, 0, 30, 0, [[0, '#2d2622'], [0.4, '#6b625a'], [1, '#1b1715']]) });
  }
  for (const yy of [34, 88]) { p.rect(13, yy, 18, 3.5, { fill: P.fer }); p.cercle(14.5, yy + 1.75, 1, { fill: '#77706a' }); }
  coulure(p, 18, 6, 10, 40, '#2c3a1c', 0.5);
  coulure(p, 20, 62, 8, 30, '#2c3a1c', 0.45);
  p.ellipse(23, 50, 3, 7, { fill: P.rouille[1], op: 0.5, filter: p.flou(1.5) });
});

// ---------- SOCLES (pilotis) ----------
def('bf_socle_travee', 'socle_travee', 'Socle — pilotis contreventés', { w: T, h: HS }, (p, R) => {
  poutreDiag(p, R, 0, 16, T, HS - 4, 7, { bois: P.poutre });
  poutreDiag(p, R, T, 16, 0, HS - 4, 7, { bois: sombre(P.poutre, 0.12) });
  poutre(p, R, 0, 52, T, 6, { bois: P.bois[4] });
  // seau suspendu et chiffon
  p.ligne(34, 12, 34, 64, { stroke: P.corde, sw: 1 });
  p.poly([[27, 64], [41, 64], [39, 78], [29, 78]], { fill: '#4a3d30' });
  p.rect(27, 64, 14, 2, { fill: '#6d5a44' });
  p.rect(27, 69, 14, 1.6, { fill: P.fer });
  p.poly([[88, 12], [98, 12], [99, 38], [94, 34], [90, 41], [87, 30]], { fill: P.tissu[3] });
  // plancher vu de dessous
  poutre(p, R, 0, 0, T, 12, { bois: P.poutre });
  for (let x = 2; x < T; x += 9) p.rect(x, 9, 6, 3, { fill: sombre(P.poutre, 0.3) });
  p.rect(0, 12, T, 5, { fill: '#000', op: 0.35 });
});

def('bf_socle_pilier', 'socle_pilier', 'Socle — pieu sur gravats', { w: U, h: HS, ml: 10, mr: 10 }, (p, R) => {
  const c = '#4b3a2a';
  p.poly([[9, 0], [23, 0], [24, HS - 10], [8, HS - 10]], { fill: c });
  p.rect(9, 0, 2, HS - 10, { fill: clair(c, 0.18), op: 0.7 });
  p.rect(20, 0, 3, HS - 10, { fill: sombre(c, 0.4), op: 0.7 });
  ligature(p, 9, 23, 18);
  p.rect(7, 56, 18, 4, { fill: P.fer });
  salissure(p, 8, 40, 16, HS - 50, '#1b1a10', 0.6);
  // gravats
  const pierres = [[-8, 86, 14, 10], [3, 80, 13, 16], [14, 84, 16, 12], [26, 88, 14, 8], [-2, 90, 30, 6]];
  for (const [x, y, w, h] of pierres) {
    p.rect(x, y, w, h, { fill: R.pick(['#4a443d', '#3f3a34', '#544c43']), rx: 3 });
    p.rect(x + 1, y, w - 2, 1.4, { fill: '#6d655b', op: 0.7 });
  }
  mousse(p, R, -6, 84, 40, P.mousse, 0.5);
});

// ---------- TOITS ----------
const dimToit = { w: T, h: HT, ml: 14, mr: 14, mt: 30, mb: 4 };
function toitAppentis(p, R, yG, yD, o = {}) {
  const yAt = x => yG + (yD - yG) * (x / T);
  const mur = [[0, HT], [0, yG + 4], [T, yD + 4], [T, HT]];
  const clip = p.decoupe(() => p.poly(mur));
  p.g({ clip }, () => {
    (o.bardage ? bardage : planches)(p, R, 0, Math.min(yG, yD), T, HT - Math.min(yG, yD), { bois: o.bardage ? P.boisGris : P.bois, joint: P.joint });
    p.poly([[0, yG + 4], [T, yD + 4], [T, yD + 14], [0, yG + 14]], { fill: '#000', op: 0.4 });
    salissure(p, 0, HT - 18, T, 18, P.suie, 0.45);
  });
  const x0 = -14, x1 = T + 14, ep = 7;
  const bande = [[x0, yAt(x0) - 1], [x1, yAt(x1) - 1], [x1, yAt(x1) + ep], [x0, yAt(x0) + ep]];
  contour(p, bande, P.enc, 2.5);
  const clipB = p.decoupe(() => p.poly(bande));
  p.g({ clip: clipB }, () => {
    const segs = [[x0, 52, P.tole[0]], [x0 + 52, 58, P.tole[2]], [x0 + 108, 50, P.tole[1]]];
    for (const [sx, sw, c] of segs) {
      const dy = R.r(-1, 1);
      p.poly([[sx, yAt(sx) - 2 + dy], [sx + sw, yAt(sx + sw) - 2 + dy], [sx + sw, yAt(sx + sw) + ep + 1], [sx, yAt(sx) + ep + 1]], { fill: c });
      for (let x = sx + 1; x < sx + sw; x += 3.5) p.ligne(x, yAt(x) - 2, x, yAt(x) + ep, { stroke: sombre(c, 0.3), sw: 1, op: 0.7 });
      p.ellipse(sx + sw * R.r(0.3, 0.7), yAt(sx + sw / 2) + 3, sw * 0.3, 4, { fill: R.pick(P.rouille), op: 0.6, filter: p.flou(1.5) });
    }
    p.pline([[x0, yAt(x0)], [x1, yAt(x1)]], { stroke: '#a09a92', sw: 1.2, op: 0.7 });
  });
  for (let x = 6; x < T; x += 24) p.rect(x, yAt(x) + ep, 4, 4, { fill: '#2a2018' });
  return yAt;
}

def('bf_toit_tole_a', 'toit_travee', 'Toit — appentis de tôle (pente droite)', dimToit, (p, R) => {
  const yAt = toitAppentis(p, R, 10, 34);
  // pierre de lest et seau
  p.ellipse(34, yAt(34) - 3, 7, 4.5, { fill: '#4d4842' });
  p.ellipse(32, yAt(34) - 5, 4, 2, { fill: '#6b645c' });
  p.poly([[88, yAt(88) - 10], [98, yAt(98) - 10], [97, yAt(97)], [89, yAt(89)]], { fill: '#3e342a' });
  p.rect(87.5, yAt(88) - 11, 11, 2, { fill: P.fer });
});

def('bf_toit_tole_b', 'toit_travee', 'Toit — appentis de planches (pente gauche)', dimToit, (p, R) => {
  const yAt = toitAppentis(p, R, 36, 8, { bardage: true });
  // bâche rapiécée retenue par une corde
  const bx = 22, bw = 60;
  p.poly([[bx, yAt(bx) - 3], [bx + bw, yAt(bx + bw) - 3], [bx + bw + 3, yAt(bx + bw) + 12], [bx + bw * 0.6, yAt(bx + bw * 0.6) + 15], [bx + 4, yAt(bx) + 11]], { fill: P.tissu[1] });
  p.ligne(bx + 18, yAt(bx + 18) - 3, bx + 20, yAt(bx + 20) + 12, { stroke: sombre(P.tissu[1], 0.35), sw: 1 });
  p.ligne(bx + 40, yAt(bx + 40) - 3, bx + 43, yAt(bx + 43) + 13, { stroke: sombre(P.tissu[1], 0.35), sw: 1 });
  p.ligne(bx + 30, yAt(bx + 30) - 4, bx + 33, yAt(bx + 33) + 16, { stroke: P.corde, sw: 1.2 });
});

def('bf_toit_poele', 'toit_travee', 'Toit — appentis et tuyau de poêle', dimToit, (p, R) => {
  const yAt = toitAppentis(p, R, 14, 28);
  const tx = 82, base = yAt(tx);
  p.rect(tx + 5, base - 46, 5, 46, { fill: '#000', op: 0.3 });
  p.rect(tx - 5, base - 48, 10, 50, { fill: p.lin(tx - 5, 0, tx + 5, 0, [[0, '#24211f'], [0.35, '#5f5952'], [1, '#191716']]) });
  p.rect(tx - 6, base - 30, 12, 3, { fill: '#1b1917' });
  p.poly([[tx - 10, base - 48], [tx + 10, base - 48], [tx + 4, base - 56], [tx - 4, base - 56]], { fill: '#2b2826' });
  p.rect(tx - 10, base - 49, 20, 2, { fill: '#4a4540' });
  p.ellipse(tx, base - 51, 4, 1.5, { fill: '#ff8a30', emi: 'seul', op: 0.9 });
  p.ellipse(tx, base - 60, 9, 8, { fill: p.rad(tx, base - 60, 10, [[0, '#ff9a40', 0.55], [1, '#ff9a40', 0]]), emi: 'seul' });
  salissure(p, tx - 6, base - 48, 12, 22, P.suie, 0.6, 'haut');
});

def('bf_toit_pilier', 'toit_pilier', 'Toit — tête de poteau à lanterne', { w: U, h: HT, ml: 4, mr: 16, mt: 34 }, (p, R) => {
  const c = '#4a3a2b';
  p.poly([[5, HT + 1], [27, HT + 1], [27, -14], [22, -20], [14, -16], [5, -22]], { fill: P.enc, stroke: P.enc, sw: 2, join: 'round' });
  p.poly([[5, HT + 1], [27, HT + 1], [27, -14], [22, -20], [14, -16], [5, -22]], { fill: c });
  p.rect(5, -20, 2, HT + 20, { fill: clair(c, 0.18), op: 0.7 });
  p.rect(24, -14, 3, HT + 14, { fill: sombre(c, 0.4), op: 0.7 });
  ligature(p, 5, 27, 10);
  // potence et lanterne
  poutre(p, R, 20, -6, 22, 4, { bois: P.poutre });
  poutreDiag(p, R, 25, 14, 38, -3, 3, { bois: P.poutre });
  p.ligne(38, -2, 38, 6, { stroke: P.fer, sw: 1.2 });
  lanterne(p, 38, 6, 0.9);
});

// Lanterne à huile suspendue (point d'accroche en (x, y)).
function lanterne(p, x, y, s = 1) {
  const w = 10 * s, h = 14 * s;
  p.ellipse(x, y + h * 0.65, 26 * s, 22 * s, { fill: p.rad(x, y + h * 0.65, 26 * s, [[0, '#ffb24a', 0.55], [1, '#ffb24a', 0]]), emi: 'seul' });
  p.poly([[x - w * 0.35, y + 2 * s], [x + w * 0.35, y + 2 * s], [x + w * 0.6, y + 5 * s], [x - w * 0.6, y + 5 * s]], { fill: P.fer });
  p.rect(x - w / 2, y + 5 * s, w, h - 7 * s, { fill: p.lin(0, y + 5 * s, 0, y + h, [[0, P.lueurVive], [1, P.lueur]]), emi: true });
  p.ellipse(x, y + h * 0.6, 1.6 * s, 2.6 * s, { fill: '#fff4c8', emi: true });
  p.rect(x - w / 2, y + 5 * s, 1.2 * s, h - 7 * s, { fill: P.fer });
  p.rect(x + w / 2 - 1.2 * s, y + 5 * s, 1.2 * s, h - 7 * s, { fill: P.fer });
  p.rect(x - 0.6 * s, y + 5 * s, 1.2 * s, h - 7 * s, { fill: P.fer });
  p.rect(x - w * 0.6, y + h - 2 * s, w * 1.2, 2.4 * s, { fill: P.fer });
  p.cercle(x, y + 1 * s, 1.6 * s, { fill: 'none', stroke: P.fer, sw: 1 });
}

// ---------- SOMMET (tour d'une travée : 6 u de large) ----------
def('bf_sommet_vigie', 'sommet', 'Sommet — cabane de vigie', { w: 6 * U, h: 4 * U, ml: 10, mr: 10, mt: 70, mb: 4 }, (p, R) => {
  const W = 6 * U, Hh = 4 * U;
  // plateforme
  // cabane
  const cx0 = 46, cx1 = 150, cy0 = 44, cy1 = Hh - 14;
  p.rect(cx0 + 4, cy0 + 4, cx1 - cx0, cy1 - cy0, { fill: '#000', op: 0.35 });
  bardage(p, R, cx0, cy0, cx1 - cx0, cy1 - cy0, { bois: P.boisGris, joint: P.joint });
  salissure(p, cx0, cy1 - 30, cx1 - cx0, 30, P.suie, 0.5);
  fenetreBF(p, R, 64, 62, 26, 20, { allumee: true, angle: -2 });
  porteBF(p, R, 108, 60, 26, cy1 - 60, { lumiere: false, angle: 1 });
  poutre(p, R, cx0 - 2, cy0, 5, cy1 - cy0, { bois: P.poutre });
  poutre(p, R, cx1 - 3, cy0, 5, cy1 - cy0, { bois: P.poutre });
  // toit de tôle de la cabane
  const toit = [[cx0 - 14, cy0 - 2], [cx1 + 14, cy0 - 14], [cx1 + 14, cy0 - 6], [cx0 - 14, cy0 + 6]];
  contour(p, toit, P.enc, 2.5);
  p.poly(toit, { fill: P.tole[1] });
  const clipToit = p.decoupe(() => p.poly(toit));
  p.g({ clip: clipToit }, () => {
    for (let x = cx0 - 12; x < cx1 + 14; x += 3.5) {
      const t = (x - (cx0 - 14)) / (cx1 - cx0 + 28);
      p.ligne(x, cy0 - 2 - 12 * t, x, cy0 + 6 - 12 * t, { stroke: sombre(P.tole[1], 0.3), sw: 1, op: 0.7 });
    }
    p.ellipse(cx0 + 30, cy0 - 3, 20, 4, { fill: P.rouille[1], op: 0.5, filter: p.flou(1.5) });
  });
  // mât et drapeau en loque
  const mx = 168;
  p.rect(mx + 2, -64, 3, Hh - 8 + 64, { fill: '#000', op: 0.3 });
  p.rect(mx - 2, -66, 4, Hh - 10 + 66, { fill: '#4a3a2b' });
  p.rect(mx - 2, -66, 1.2, Hh - 10 + 66, { fill: '#6d5a44' });
  p.path(`M${mx + 2} -62Q${mx + 18} -66 ${mx + 30} -58Q${mx + 26} -52 ${mx + 34} -46L${mx + 22} -44Q${mx + 14} -40 ${mx + 2} -42Z`, { fill: P.tissu[0] });
  p.path(`M${mx + 2} -54Q${mx + 16} -56 ${mx + 26} -50`, { fill: 'none', stroke: sombre(P.tissu[0], 0.4), sw: 1 });
  // cloche d'alarme
  poutre(p, R, 14, 20, 26, 4, { bois: P.poutre });
  p.rect(14, 20, 4, Hh - 30, { fill: '#45362a' });
  p.path('M30 24q-7 3 -7 14h14q0 -11 -7 -14Z', { fill: '#6b5532' });
  p.path('M30 24q-7 3 -7 14h4q0 -9 3 -14Z', { fill: '#94784a' });
  p.cercle(30, 39, 1.5, { fill: '#3a2e1c' });
  // plateforme et garde-corps
  poutre(p, R, -10, Hh - 12, W + 20, 12, { bois: P.poutre });
  for (let x = -8; x < W + 10; x += 9) p.rect(x, Hh - 4, 7, 4, { fill: sombre(P.poutre, 0.25) });
  for (const x of [-6, 34, 158, W + 2]) p.rect(x, Hh - 40, 4, 28, { fill: '#4a3a2b' });
  p.path(`M-6 ${Hh - 36}Q14 ${Hh - 30} 36 ${Hh - 36}`, { fill: 'none', stroke: P.corde, sw: 1.4 });
  p.path(`M158 ${Hh - 36}Q${W / 2 + 80} ${Hh - 30} ${W + 6} ${Hh - 36}`, { fill: 'none', stroke: P.corde, sw: 1.4 });
  lanterne(p, 8, Hh - 44, 0.8);
});

// ---------- ACCESSOIRES ----------
def('bf_lanterne', 'accessoire', 'Accessoire — lanterne à potence', { w: U, h: 48, mr: 16, mb: 8 }, (p, R) => {
  p.rect(0, 4, 4, 18, { fill: P.fer });
  poutre(p, R, 0, 6, 30, 3.5, { bois: P.poutre });
  poutreDiag(p, R, 2, 20, 18, 8, 2.5, { bois: P.poutre });
  p.ligne(26, 9, 26, 18, { stroke: P.fer, sw: 1.2 });
  lanterne(p, 26, 18, 1.15);
});

def('bf_enseigne', 'accessoire', 'Accessoire — enseigne de taverne', { w: 2 * U, h: 2 * U, mr: 4, mb: 6 }, (p, R) => {
  p.rect(0, 6, 5, 12, { fill: P.fer });
  p.rect(0, 9, 60, 3, { fill: P.fer });
  p.path('M4 12Q14 26 26 12', { fill: 'none', stroke: P.fer, sw: 2 });
  p.ligne(14, 12, 14, 24, { stroke: P.fer, sw: 1 });
  p.ligne(54, 12, 54, 26, { stroke: P.fer, sw: 1 });
  p.g({ tf: 'rotate(4 34 40)' }, () => {
    p.rect(12, 26, 46, 34, { fill: '#000', op: 0.35 });
    planches(p, R, 8, 22, 46, 34, { bois: P.boisGris, joint: P.joint, min: 10, max: 14, noeuds: 0 });
    p.rect(8, 22, 46, 34, { fill: 'none', stroke: '#2a2018', sw: 2 });
    // chope peinte
    p.rect(22, 30, 16, 20, { fill: '#a07a3a', rx: 2 });
    p.rect(22, 30, 16, 5, { fill: '#e9dfc4', rx: 2 });
    p.path('M38 35q7 0 7 6t-7 6', { fill: 'none', stroke: '#a07a3a', sw: 2.5 });
    p.rect(25, 37, 2, 11, { fill: '#c99a4c' });
    salissure(p, 8, 22, 46, 34, '#1b140d', 0.4);
  });
});
