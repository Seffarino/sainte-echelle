// Vidéo de la Cité : un personnage suit le chemin de jeu (Bas-Fonds → escalier → Bourg →
// ascenseur → Hauteurs), puis la cité se décompose en calques et en données de jeu.
// 1920 × 1080, 30 i/s, encodée image par image (mp4.mjs).
import { rendreScene, rasterPiece, toile } from './rendu.mjs';
import { encoderVideo } from './mp4.mjs';
import { cite, donneesCompletes } from './cite_atelier.mjs';
import { def } from './kit/assemblage.mjs';

const W = 1920, H = 1080, FONDU = 0.8;
const GOTH = '"Grenze Gotisch", Georgia, serif', SANS = '"Alegreya Sans", system-ui, sans-serif';
const clamp01 = t => Math.min(1, Math.max(0, t));
const ease = t => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(t));
const rampe = (t, a, b) => clamp01((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;

let D = null;

// ---------- texte ----------
function texte(ctx, s, x, y, { font, couleur = '#f1eadc', align = 'left', alpha = 1, fond = false }) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = font; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  if (fond) {
    const m = ctx.measureText(s), l = m.width + 44, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent + 26;
    const x0 = align === 'right' ? x - m.width - 22 : align === 'center' ? x - l / 2 : x - 22;
    ctx.fillStyle = 'rgba(12,10,16,0.66)';
    ctx.beginPath(); ctx.roundRect(x0, y - m.actualBoundingBoxAscent - 13, l, h, 8); ctx.fill();
  } else { ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 2; }
  ctx.fillStyle = couleur; ctx.fillText(s, x, y);
  ctx.restore();
}
function cartouche(ctx, titre, ligne, alpha) {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha = alpha;
  const g = ctx.createLinearGradient(0, H - 230, 0, H);
  g.addColorStop(0, 'rgba(8,6,12,0)'); g.addColorStop(1, 'rgba(8,6,12,0.85)');
  ctx.fillStyle = g; ctx.fillRect(0, H - 230, W, 230);
  ctx.restore();
  texte(ctx, titre, 80, H - 92, { font: `600 72px ${GOTH}`, alpha });
  texte(ctx, ligne, 84, H - 46, { font: `500 30px ${SANS}`, couleur: '#ddd3c3', alpha });
}

// ---------- préparation ----------
export async function preparer(log = () => {}) {
  await Promise.all([`600 80px ${GOTH}`, `500 30px ${SANS}`].map(f => document.fonts.load(f)));
  const sc = cite(), jeu = await donneesCompletes(sc);
  const A = sc.ossature.ascenseurs[1], g = A.g;                    // l'ascenseur que prend le personnage
  const mobile = p => p.couche === 'ascenseurs' && p.x >= g && p.x < g + 128;
  const fixe = { ...sc, placements: sc.placements.filter(p => !mobile(p)) };
  const jour = await rendreScene(fixe, { mode: 'jour', echelle: 1 }); log('jour');
  const nuit = await rendreScene(fixe, { mode: 'nuit', echelle: 1 }); log('nuit');

  // demi-résolution pour la décomposition
  const e = 0.5, W2 = sc.largeur * e, H2 = sc.hauteur * e;
  const jourD = await rendreScene(sc, { mode: 'jour', echelle: e });
  const nuitD = await rendreScene(sc, { mode: 'nuit', echelle: e });
  const fondD = await rendreScene({ ...sc, placements: [] }, { mode: 'jour', echelle: e });
  const emiD = toile(W2, H2), mx = emiD.getContext('2d');
  mx.fillStyle = '#000'; mx.fillRect(0, 0, W2, H2);
  const poser = async (ctx, pl, mode) => {
    const img = await rasterPiece(pl.id, mode, e), { w, ml = 0, mt = 0 } = def(pl.id).dims;
    const x = pl.x * e, y = pl.y * e;
    if (!pl.flip) { ctx.drawImage(img, x - ml * e, y - mt * e); return; }
    ctx.save(); ctx.translate(2 * x + w * e, 0); ctx.scale(-1, 1); ctx.drawImage(img, x - ml * e, y - mt * e); ctx.restore();
  };
  for (const pl of sc.placements) await poser(mx, pl, 'emissif');
  const GROUPES = [
    ['structures', ['piliers_bas_fonds', 'conduits', 'dalle_bourg', 'piliers_bourg', 'dalle_hauteurs', 'deversoirs', 'escaliers', 'ascenseurs']],
    ['bas_fonds', ['bas_fonds']], ['bourg', ['bourg']], ['hauteurs', ['hauteurs']],
  ];
  const groupes = [];
  for (const [nom, couches] of GROUPES) {
    const c = toile(W2, H2), cx = c.getContext('2d');
    for (const pl of sc.placements.filter(p => couches.includes(p.couche))) await poser(cx, pl, 'couleur');
    cx.globalCompositeOperation = 'source-in'; cx.drawImage(jourD, 0, 0);
    groupes.push({ nom, c });
  }
  log('calques');

  // fond flou de l'ouverture
  const titre = toile(W, H), tx = titre.getContext('2d');
  tx.filter = 'blur(9px) brightness(0.6)';
  tx.drawImage(nuit, 1120, 260, 2560, 1440, -40, -40, W + 80, H + 80);
  tx.filter = 'none';

  const imgs = { cage: await rasterPiece('st_ascenseur', 'couleur', 1), chaine: await rasterPiece('st_chaine', 'couleur', 1), cw: await rasterPiece('st_contrepoids', 'couleur', 1) };
  D = { sc, jeu, A, jour, nuit, jourD, nuitD, fondD, emiD, groupes, titre, imgs, chemin: chemin(sc, jeu) };
  return { placements: sc.placements.length, batiments: sc.batiments.length, lumieres: jeu.lumieres.length, portes: jeu.portes.length, duree: programme().duree };
}

// ---------- le chemin du personnage (données de jeu) ----------
function chemin(sc, jeu) {
  const { yHauteurs: YH, yBourg: YB, ySol: YS, ossature: o } = sc;
  const g = o.ascenseurs[1].g, xc = g + 48;
  const vol = jeu.pentes.slice(6);                                  // escalier de droite
  const pts = [];                                                   // [t, x, y, action]
  let t = 0;
  const aller = (x, y, d, action = 'marche') => { t += d; pts.push([t, x, y, action]); };
  pts.push([0, jeu.depart.x, YS, 'marche']);
  aller(vol[0].x0 - 24, YS, 11);
  aller(vol[0].x0 + 8, vol[0].y0, 0.4);
  for (const v of vol) aller(v.x1, v.y1, 0.6);
  aller(xc, YB, 4.6);
  aller(xc, YB, 0.6, 'attente');
  aller(xc, YH, 3.8, 'ascenseur');
  aller(xc, YH, 0.3, 'attente');
  aller(jeu.arrivee.x, YH, 4.6);
  aller(jeu.arrivee.x, YH, 2.2, 'attente');
  return { pts, duree: t, liftDebut: pts.find(p => p[3] === 'ascenseur')[0] - 3.8, liftFin: pts.find(p => p[3] === 'ascenseur')[0] };
}
function position(t) {
  const P = D.chemin.pts;
  if (t <= 0) return { x: P[0][1], y: P[0][2], dir: 1, marche: false };
  for (let i = 1; i < P.length; i++) {
    if (t <= P[i][0]) {
      const [t0, x0, y0] = P[i - 1], [t1, x1, y1, action] = P[i], k = (t - t0) / (t1 - t0);
      const kk = action === 'ascenseur' ? ease(k) : k;
      return { x: lerp(x0, x1, kk), y: lerp(y0, y1, kk), dir: Math.sign(x1 - x0) || 0, marche: action === 'marche' };
    }
  }
  const l = P[P.length - 1];
  return { x: l[1], y: l[2], dir: 0, marche: false };
}

// ---------- éléments mobiles : ascenseur et personnage ----------
function mobiles(ctx, t, nuitK) {
  const { sc, A, imgs } = D, YH = sc.yHauteurs, YB = sc.yBourg;
  const k = ease(rampe(t, D.chemin.liftDebut, D.chemin.liftFin));
  const sol = lerp(YB, YH, k), yCage = sol - 128;
  const yCw = lerp(YH + 80, YB - 60, k);
  ctx.save();
  ctx.filter = `brightness(${lerp(0.82, 0.36, nuitK).toFixed(3)})`;
  for (let y = YH; y < yCage - 8; y += 32) ctx.drawImage(imgs.chaine, A.g + 32, y);
  for (let y = YH; y < yCw; y += 32) ctx.drawImage(imgs.chaine, A.g + 96, y);
  ctx.drawImage(imgs.cw, A.g + 96, yCw);
  ctx.drawImage(imgs.cage, A.g, yCage - (def('st_ascenseur').dims.mt || 0));
  ctx.restore();
  // personnage (silhouette encapuchonnée, lanterne à la main)
  const p = position(t), top = -64;
  const bob = p.marche ? Math.abs(Math.sin(t * 9)) * 2.5 : 0, d = p.dir || 1;
  ctx.save();
  ctx.translate(p.x, p.y - bob * 1.3); ctx.scale(1.3, 1.3);        // ~ 83 px de haut, à l'échelle des portes
  const silhouette = () => {
    ctx.beginPath(); ctx.arc(0, top + 8, 7.5, 0, Math.PI * 2);
    ctx.moveTo(-5, top + 13); ctx.lineTo(5, top + 13);
    ctx.quadraticCurveTo(12, top + 17, 12, top + 28);
    ctx.lineTo(15, 0); ctx.lineTo(-15, 0); ctx.lineTo(-12, top + 28);
    ctx.quadraticCurveTo(-12, top + 17, -5, top + 13);
  };
  ctx.lineJoin = 'round'; ctx.strokeStyle = '#140d10'; ctx.lineWidth = 3;
  silhouette(); ctx.stroke();
  const cape = ctx.createLinearGradient(-15, 0, 15, 0);
  cape.addColorStop(0, '#6e1424'); cape.addColorStop(0.55, '#a5283c'); cape.addColorStop(1, '#7a1729');
  ctx.fillStyle = cape; silhouette(); ctx.fill();
  ctx.fillStyle = '#140d10'; ctx.beginPath(); ctx.ellipse(2 * d, top + 9, 4, 5, 0, 0, Math.PI * 2); ctx.fill(); // visage dans la capuche
  const lx = 17 * d, ly = -26 + (p.marche ? Math.sin(t * 9) * 1.5 : 0);
  ctx.strokeStyle = '#140d10'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(9 * d, -34); ctx.lineTo(lx, ly - 7); ctx.stroke();
  ctx.fillStyle = '#2a1d14'; ctx.fillRect(lx - 4.5, ly - 7, 9, 11);
  ctx.fillStyle = '#ffd27a'; ctx.fillRect(lx - 3, ly - 5.5, 6, 8);
  ctx.globalCompositeOperation = 'lighter';
  const halo = ctx.createRadialGradient(lx, ly, 0, lx, ly, 60);
  halo.addColorStop(0, `rgba(255,190,90,${(0.3 + 0.45 * nuitK).toFixed(3)})`); halo.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = halo; ctx.fillRect(lx - 60, ly - 60, 120, 120);
  ctx.restore();
}

// caméra : vue monde → écran ; s = échelle, (cx, cy) = centre visé
function vue(ctx, img, cx, cy, s, eImg = 1) {
  const { largeur, hauteur } = D.sc, vw = W / s, vh = H / s;
  const x0 = Math.min(Math.max(0, cx - vw / 2), largeur - vw), y0 = Math.min(Math.max(0, cy - vh / 2), hauteur - vh);
  if (img) ctx.drawImage(img, x0 * eImg, y0 * eImg, vw * eImg, vh * eImg, 0, 0, W, H);
  return { x0, y0, s };
}
const monde = (ctx, cam) => ctx.setTransform(cam.s, 0, 0, cam.s, -cam.x0 * cam.s, -cam.y0 * cam.s);

// ---------- segments ----------
function ouverture(ctx, t) {
  ctx.drawImage(D.titre, 0, 0);
  texte(ctx, 'Sainte-Échelle', W / 2, 470, { font: `600 150px ${GOTH}`, align: 'center', alpha: rampe(t, 0.3, 1.3) });
  texte(ctx, 'La Cité', W / 2, 560, { font: `600 64px ${GOTH}`, align: 'center', couleur: '#e9d9b0', alpha: rampe(t, 0.8, 1.8) });
  texte(ctx, 'Un niveau de jeu fait avec le kit de 80 pièces', W / 2, 625, { font: `500 34px ${SANS}`, align: 'center', couleur: '#cfc5d6', alpha: rampe(t, 1.3, 2.3) });
}

function revelation(ctx, t, duree) {
  const u = ease(t / duree), s = lerp(0.375, 0.405, u);
  const vh = H / s, y = lerp(0, D.sc.hauteur - vh, u) + vh / 2;
  const cam = vue(ctx, D.jour, D.sc.largeur / 2, y, s);
  ctx.save(); monde(ctx, cam); mobiles(ctx, 0, 0); ctx.restore();
  const a = Math.min(rampe(t, 0.8, 1.6), rampe(duree - t, 0.3, 1.1));
  cartouche(ctx, 'La Cité', `5 120 × 3 136 px · ${D.sc.batiments.length} bâtiments · ${D.sc.placements.length} pièces posées · 2 escaliers, 2 ascenseurs`, a);
}

const ETAPES = [
  [0, 'Les Bas-Fonds', 'On part d’en bas : boue, tôle et lanternes'],
  [10.6, 'L’escalier et la herse', 'La seule montée vers le Bourg, sous contrôle'],
  [15.4, 'Le Bourg', 'Artisans, échoppes et colombages'],
  [19.8, 'L’ascenseur des nantis', 'Le seul passage vers les Hauteurs'],
  [24.4, 'Les Hauteurs', 'Jusqu’au portail de la cathédrale'],
];
function trajet(ctx, t, duree) {
  // caméra lissée : moyenne de la position du personnage sur ± 0,7 s
  let sx = 0, sy = 0;
  for (let k = -6; k <= 6; k++) { const p = position(t + k * 0.12); sx += p.x; sy += p.y; }
  sx /= 13; sy /= 13;
  const { yBourg: YB, yHauteurs: YH } = D.sc;
  const s = sy > YB + 200 ? 0.8 : sy > YH + 200 ? lerp(0.8, 0.86, rampe(YB + 200 - sy, 0, 300)) : 0.9;
  const nuitK = ease(rampe(t, D.chemin.liftDebut - 0.5, D.chemin.liftFin + 0.3));
  const cam = vue(ctx, D.jour, sx, sy - 160, s);
  if (nuitK > 0) { ctx.save(); ctx.globalAlpha = nuitK; vue(ctx, D.nuit, sx, sy - 160, s); ctx.restore(); }
  ctx.save(); monde(ctx, cam); mobiles(ctx, t, nuitK); ctx.restore();
  for (let i = 0; i < ETAPES.length; i++) {
    const [t0, titre, ligne] = ETAPES[i], t1 = i + 1 < ETAPES.length ? ETAPES[i + 1][0] : duree;
    if (t < t0 - 0.1 || t > t1 + 0.1) continue;
    cartouche(ctx, titre, ligne, Math.min(rampe(t, t0 + 0.2, t0 + 0.8), rampe(t1 - t, 0, 0.5), rampe(duree - t, 0.2, 0.9)));
  }
}

function decomposition(ctx, t, duree) {
  const s = 0.34, l = D.sc.largeur * s, h = D.sc.hauteur * s, ox = (W - l) / 2, oy = H - h - 8;
  ctx.fillStyle = '#0d0b11'; ctx.fillRect(0, 0, W, H);
  const pose = (img, a = 1) => { if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.drawImage(img, ox, oy, l, h); ctx.restore(); };
  const kEmi = ease(rampe(t, 8.6, 9.6)), kNuit = ease(rampe(t, 12, 13));
  pose(D.fondD, 1 - kEmi);
  D.groupes.forEach((g, i) => {
    const a = ease(rampe(t, 2.6 + i * 1.25, 3.5 + i * 1.25)) * (1 - kEmi);
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; ctx.drawImage(g.c, ox, oy - (1 - a) * 24, l, h); ctx.restore();
  });
  pose(D.emiD, kEmi * (1 - kNuit));
  pose(D.nuitD, kNuit);
  // données de jeu
  const J = D.jeu, X = x => ox + x * s, Y = y => oy + y * s;
  const a = k0 => ease(rampe(t, k0, k0 + 0.6));
  ctx.save();
  if (a(13.3) > 0) {
    ctx.globalAlpha = a(13.3); ctx.strokeStyle = '#38d6ff'; ctx.fillStyle = 'rgba(56,214,255,0.18)'; ctx.lineWidth = 2;
    for (const r of J.solides) { ctx.fillRect(X(r.x), Y(r.y), r.l * s, Math.min(r.h, 64) * s); ctx.strokeRect(X(r.x), Y(r.y), r.l * s, Math.min(r.h, 64) * s); }
    ctx.strokeStyle = '#ffe14a'; ctx.lineWidth = 3;
    for (const p of J.pentes) { ctx.beginPath(); ctx.moveTo(X(p.x0), Y(p.y0)); ctx.lineTo(X(p.x1), Y(p.y1)); ctx.stroke(); }
    ctx.setLineDash([6, 4]);
    for (const p of J.plateformes) { ctx.beginPath(); ctx.moveTo(X(p.x0), Y(p.y)); ctx.lineTo(X(p.x1), Y(p.y)); ctx.stroke(); }
    ctx.setLineDash([]);
  }
  if (a(14.1) > 0) {
    ctx.globalAlpha = a(14.1); ctx.lineWidth = 3;
    ctx.strokeStyle = '#ff5ad9'; for (const as of J.ascenseurs) ctx.strokeRect(X(as.puits.x), Y(as.puits.y), as.puits.l * s, as.puits.h * s);
    ctx.strokeStyle = '#ff9b3d'; for (const hs of J.herses) ctx.strokeRect(X(hs.x), Y(hs.y), hs.l * s, hs.h * s);
    ctx.fillStyle = '#6dff8a'; for (const p of J.portes) { ctx.beginPath(); ctx.arc(X(p.x), Y(p.y) - 3, 4.5, 0, Math.PI * 2); ctx.fill(); }
  }
  if (a(14.9) > 0) {
    ctx.globalAlpha = a(14.9);
    for (const L of J.lumieres) {                             // un point par source, un cercle pour sa portée
      ctx.strokeStyle = L.couleur + '66'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(X(L.x), Y(L.y), L.rayon * s * 0.5, 0, Math.PI * 2); ctx.stroke();
    }
    for (const L of J.lumieres) {
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(X(L.x), Y(L.y), 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = L.couleur; ctx.beginPath(); ctx.arc(X(L.x), Y(L.y), 2.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (a(15.6) > 0) {                                          // le chemin du personnage
    ctx.globalAlpha = a(15.6); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.setLineDash([3, 7]);
    ctx.beginPath(); D.chemin.pts.forEach(([, x, y], i) => (i ? ctx.lineTo(X(x), Y(y) - 4) : ctx.moveTo(X(x), Y(y) - 4))); ctx.stroke();
    ctx.setLineDash([]);
    for (const [p, c] of [[J.depart, '#ffffff'], [J.arrivee, '#ffe14a']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(X(p.x), Y(p.y) - 4, 8, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
  // légendes
  const lignes = [
    [0.4, 2.6, 'Fond en parallaxe', 'calques/fond_jour.png et fond_nuit.png'],
    [2.6, 8.6, 'Calque de jeu', `${D.sc.placements.length} pièces du kit, placées par la carte Tiled (cite.tmj)`],
    [8.6, 12, 'Carte émissive', 'calques/cite_emissive.png, à composer en additif'],
    [12, duree, 'Données de jeu', `jeu.json : collisions, pentes, ascenseurs, herses, ${J.portes.length} portes, ${J.lumieres.length} lumières`],
  ];
  texte(ctx, 'Prête pour le jeu', 70, 92, { font: `600 64px ${GOTH}`, fond: true, alpha: rampe(t, 0.1, 0.8) * rampe(duree - t, 0, 0.8) });
  for (const [t0, t1, ti, de] of lignes) {
    const al = Math.min(rampe(t, t0, t0 + 0.5), rampe(t1 - t, -0.4, 0.1), rampe(duree - t, 0, 0.8));
    texte(ctx, `${ti} · ${de}`, 70, 172, { font: `500 32px ${SANS}`, fond: true, alpha: al });
  }
  if (t > 13.3) {
    const leg = [['#38d6ff', 'solides'], ['#ffe14a', 'pentes et passerelles'], ['#ff5ad9', 'ascenseurs'], ['#ff9b3d', 'herses'], ['#6dff8a', 'portes'], ['#ffc861', 'lumières'], ['#ffffff', 'chemin']];
    ctx.save(); ctx.globalAlpha = rampe(t, 13.3, 14) * rampe(duree - t, 0, 0.8);
    ctx.fillStyle = 'rgba(12,10,16,0.66)'; ctx.beginPath(); ctx.roundRect(W - 360, 40, 310, 40 + leg.length * 36, 8); ctx.fill();
    leg.forEach(([c, n], i) => { ctx.fillStyle = c; ctx.fillRect(W - 334, 70 + i * 36, 22, 6); ctx.fillStyle = '#efe7da'; ctx.font = `500 26px ${SANS}`; ctx.fillText(n, W - 300, 80 + i * 36); });
    ctx.restore();
  }
}

function panoramique(ctx, t, duree) {
  const u = ease(t / duree), s = 0.62, cx = lerp(1700, D.sc.largeur - 1600, u);
  const cam = vue(ctx, D.nuit, cx, 1420, s);
  ctx.save(); monde(ctx, cam); mobiles(ctx, D.chemin.duree, 1); ctx.restore();
  cartouche(ctx, 'De nuit', `${D.jeu.lumieres.length} sources de lumière tirées des cartes émissives, prêtes pour l’éclairage du moteur`, Math.min(rampe(t, 0.8, 1.6), rampe(duree - t, 0.2, 1)));
}

function fin(ctx, t, duree) {
  const s = 0.34, l = D.sc.largeur * s, h = D.sc.hauteur * s;
  ctx.fillStyle = '#0b0910'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalAlpha = 0.32; ctx.drawImage(D.nuitD, (W - l) / 2, H - h - 8, l, h); ctx.restore();
  const k = rampe(t, 0.3, 1.2);
  texte(ctx, 'Sainte-Échelle · La Cité', W / 2, 440, { font: `600 112px ${GOTH}`, align: 'center', alpha: k });
  texte(ctx, 'Carte Tiled · scène JSON · calques PNG · données de jeu', W / 2, 530, { font: `500 40px ${SANS}`, align: 'center', couleur: '#e6dccb', alpha: rampe(t, 0.7, 1.6) });
  texte(ctx, 'Kit : 80 pièces en SVG et PNG @1x / @2x, atlas, cartes émissives', W / 2, 590, { font: `500 32px ${SANS}`, align: 'center', couleur: '#bdb3c9', alpha: rampe(t, 1.1, 2) });
}

export function programme() {
  const seg = [];
  let t = 0;
  const ajouter = (duree, f) => { seg.push({ debut: t, duree, f }); t += duree - FONDU; };
  ajouter(4.6, ouverture);
  ajouter(8, (c, x) => revelation(c, x, 8));
  const dT = D ? D.chemin.duree + 1 : 32;
  ajouter(dT, (c, x) => trajet(c, x, dT));
  ajouter(19.5, (c, x) => decomposition(c, x, 19.5));
  ajouter(8, (c, x) => panoramique(c, x, 8));
  ajouter(6.5, (c, x) => fin(c, x, 6.5));
  return { seg, duree: t + FONDU };
}

const tampons = [toile(W, H), toile(W, H)];
export function image(ctx, t, prog) {
  const actifs = prog.seg.filter(s => t >= s.debut && t < s.debut + s.duree);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  actifs.forEach((s, i) => {
    const b = tampons[i % 2], bx = b.getContext('2d');
    bx.setTransform(1, 0, 0, 1, 0, 0);
    s.f(bx, t - s.debut);
    ctx.globalAlpha = i === 0 ? 1 : ease(rampe(t - s.debut, 0, FONDU));
    if (prog.seg[0] === s) ctx.globalAlpha = rampe(t, 0, 0.6);
    ctx.drawImage(b, 0, 0);
    ctx.globalAlpha = 1;
  });
  const f = rampe(t, prog.duree - 0.9, prog.duree);
  if (f > 0) { ctx.fillStyle = `rgba(0,0,0,${f})`; ctx.fillRect(0, 0, W, H); }
}

export function apercu(t) {
  const prog = programme(), c = document.getElementById('ecran');
  image(c.getContext('2d'), t, prog);
  return prog.duree;
}

export async function planche(temps, chemin = 'apercus/cite/controle_video.webp') {
  const c = document.getElementById('ecran'), P = toile(1920, 540 * Math.ceil(temps.length / 2)), px = P.getContext('2d');
  temps.forEach((t, i) => {
    apercu(t);
    px.drawImage(c, (i % 2) * 960, Math.floor(i / 2) * 540, 960, 540);
    px.fillStyle = '#ff0'; px.font = '28px sans-serif'; px.fillText(`${t} s`, (i % 2) * 960 + 12, Math.floor(i / 2) * 540 + 36);
  });
  const blob = await new Promise(ok => P.toBlob(ok, 'image/webp', 0.85));
  await fetch(`/api/fichier?chemin=${encodeURIComponent(chemin)}`, { method: 'POST', body: blob });
  return blob.size;
}

export async function enregistrer(chemin = 'depot/video/sainte_echelle_la_cite.mp4', { debit = 5e6, ips = 30 } = {}) {
  const prog = programme(), c = document.getElementById('ecran'), ctx = c.getContext('2d');
  const N = Math.round(prog.duree * ips), t0 = performance.now();
  const r = await encoderVideo(c, N, i => image(ctx, i / ips, prog), { ips, debit, progres: (i, n) => { window.__progres = `${i} / ${n}`; } });
  const rep = await fetch(`/api/fichier?chemin=${encodeURIComponent(chemin)}`, { method: 'POST', body: r.blob });
  return { ok: rep.ok, images: r.images, cles: r.cles, ordonne: r.ordonne, duree: N / ips, s: Math.round((performance.now() - t0) / 1000), Mo: +(r.blob.size / 1048576).toFixed(1) };
}
