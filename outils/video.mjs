// Vidéo de démonstration : le kit assemble un bâtiment par strate, puis quatre villes
// différentes, toutes faites des mêmes pièces. Rendu dans un canvas 1920 × 1080 et
// enregistré en temps réel (MediaRecorder, H.264) puis écrit par le serveur local.
import { rendreScene, rasterPiece, toile } from './rendu.mjs';
import { encoderVideo } from './mp4.mjs';
import { construireScene } from './kit/scene_demo.mjs';
import { genererVille } from './kit/villes.mjs';
import { batiment, def } from './kit/assemblage.mjs';

const W = 1920, H = 1080, FONDU = 0.8;
const GOTH = '"Grenze Gotisch", Georgia, serif', SANS = '"Alegreya Sans", system-ui, sans-serif';
const ease = t => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, t)));
const clamp01 = t => Math.min(1, Math.max(0, t));
const rampe = (t, a, b) => clamp01((t - a) / (b - a));

let D = null; // données préparées

export async function preparer(log = () => {}) {
  await Promise.all([`600 80px ${GOTH}`, `500 30px ${SANS}`, `700 30px ${SANS}`].map(f => document.fonts.load(f)));
  const villes = [
    { nom: 'Sainte-Échelle', note: 'scène de démonstration', sc: construireScene(), modes: ['jour', 'nuit'], sens: 1 },
    { nom: 'Saint-Treuil', note: 'générée', sc: genererVille('treuil'), modes: ['nuit'], sens: -1 },
    { nom: 'Haute-Abside', note: 'générée', sc: genererVille('abside', { miroir: true }), modes: ['jour'], sens: 1 },
    { nom: 'Val-Reliquaire', note: 'générée', sc: genererVille('reliquaire'), modes: ['nuit'], sens: -1 },
  ];
  for (const v of villes) {
    v.img = {};
    for (const m of v.modes) {
      const c = await rendreScene(v.sc, { mode: m, echelle: 1 });
      if (m === 'nuit') {           // pose de nuit un peu relevée pour la vidéo
        const x = c.getContext('2d'), copie = toile(c.width, c.height);
        copie.getContext('2d').drawImage(c, 0, 0);
        x.filter = 'brightness(1.3)'; x.drawImage(copie, 0, 0); x.filter = 'none';
      }
      v.img[m] = c; log(`${v.nom} ${m}`);
    }
  }

  // trois bâtiments de 2 travées, un par strate, assemblés pièce par pièce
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
  const trio = [];
  for (const [b, B] of bats.entries()) {
    for (const [i, pl] of B.placements.entries()) {
      trio.push({ pl, b, f: i / B.placements.length, d: def(pl.id), img: await rasterPiece(pl.id, 'couleur', 2) });
    }
  }
  log('assemblage');

  // fond flou de l'ouverture
  const fond = toile(W, H), fx = fond.getContext('2d');
  fx.filter = 'blur(10px) brightness(0.55)';
  fx.drawImage(villes[0].img.nuit, 0, 900, 2560, 1440, -40, -40, W + 80, H + 80);
  fx.filter = 'none';

  // vignettes du final
  const vign = villes.map(v => v.img[v.modes[0]]);
  D = { villes, trio, fond, vign, L, ECART };
  return { villes: villes.map(v => ({ nom: v.nom, pieces: v.sc.placements.length, batiments: v.sc.batiments.length })), pieces: trio.length };
}

// ---------- textes ----------
function texte(ctx, s, x, y, { font, couleur = '#f1eadc', align = 'left', ombre = true, alpha = 1, fond = false }) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = font; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  if (fond) {
    const m = ctx.measureText(s), l = m.width + 44, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent + 26;
    const x0 = align === 'right' ? x - m.width - 22 : align === 'center' ? x - l / 2 : x - 22;
    ctx.fillStyle = 'rgba(12,10,16,0.62)';
    ctx.beginPath(); ctx.roundRect(x0, y - m.actualBoundingBoxAscent - 13, l, h, 8); ctx.fill();
  }
  if (ombre) { ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 2; }
  ctx.fillStyle = couleur; ctx.fillText(s, x, y);
  ctx.restore();
}

function cartouche(ctx, titre, ligne, alpha) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const g = ctx.createLinearGradient(0, H - 230, 0, H);
  g.addColorStop(0, 'rgba(8,6,12,0)'); g.addColorStop(1, 'rgba(8,6,12,0.82)');
  ctx.fillStyle = g; ctx.fillRect(0, H - 230, W, 230);
  ctx.restore();
  texte(ctx, titre, 80, H - 92, { font: `600 72px ${GOTH}`, alpha });
  texte(ctx, ligne, 84, H - 46, { font: `500 30px ${SANS}`, couleur: '#d9cfbf', alpha });
}

// ---------- segments ----------
function ouverture(ctx, t) {
  const z = 1 + t * 0.012;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(D.fond, (W - W * z) / 2, (H - H * z) / 2, W * z, H * z);
  const a = rampe(t, 0.3, 1.3);
  texte(ctx, 'Sainte-Échelle', W / 2, 500, { font: `600 150px ${GOTH}`, align: 'center', alpha: a });
  texte(ctx, 'Kit modulaire de bâtiments gothiques', W / 2, 580, { font: `500 44px ${SANS}`, align: 'center', couleur: '#e6dccb', alpha: rampe(t, 0.9, 1.9) });
  texte(ctx, 'Pauvres en bas, riches en haut · 80 pièces · 4 villes', W / 2, 640, { font: `500 32px ${SANS}`, align: 'center', couleur: '#bdb3c9', alpha: rampe(t, 1.4, 2.4) });
}

function assemblage(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1b1724'); g.addColorStop(1, '#0f0d14');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const total = 3 * D.L + 2 * D.ECART, s = 1, ox = (W - total * s) / 2, sol = 900;
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(0, sol, W, 2);
  for (const p of D.trio) {
    const t0 = 0.5 + p.f * 4.6, k = rampe(t, t0, t0 + 0.35);
    if (k <= 0) continue;
    const { w, ml = 0, mt = 0 } = p.d.dims, e = 2;
    const x = ox + p.pl.x * s, y = sol + p.pl.y * s - (1 - ease(k)) * 36;
    ctx.save();
    ctx.globalAlpha = k;
    if (p.pl.flip) { ctx.translate(2 * x + w * s, 0); ctx.scale(-1, 1); }
    ctx.drawImage(p.img, x - ml * s, y - mt * s, p.img.width / e * s, p.img.height / e * s);
    ctx.restore();
  }
  texte(ctx, 'Les mêmes pièces, trois classes', 80, 120, { font: `600 64px ${GOTH}`, alpha: rampe(t, 0.2, 1) });
  texte(ctx, 'Socle, étages, toiture : chaque façade s’assemble sur une grille de 32 px', 84, 168, { font: `500 30px ${SANS}`, couleur: '#cfc6d8', alpha: rampe(t, 0.5, 1.3) });
  const noms = [['Les Bas-Fonds', 'étage de 4 u'], ['Le Bourg', 'étage de 5 u'], ['Les Hauteurs', 'étage de 8 u']];
  noms.forEach(([n, d], i) => {
    const cx = ox + (i * (D.L + D.ECART) + D.L / 2) * s, a = rampe(t, 5.2 + i * 0.25, 5.9 + i * 0.25);
    texte(ctx, n, cx, sol + 64, { font: `600 46px ${GOTH}`, align: 'center', alpha: a });
    texte(ctx, d, cx, sol + 102, { font: `500 28px ${SANS}`, align: 'center', couleur: '#bdb3c9', alpha: a });
  });
}

function ville(v, duree) {
  return (ctx, t) => {
    const u = ease(t / duree);
    const s = 0.86 - 0.11 * ease(t / duree), vw = W / s, vh = H / s;
    const x = (2560 - vw) / 2;
    const yMax = 3136 - vh, y = v.sens > 0 ? u * yMax : (1 - u) * yMax;
    const dessiner = img => ctx.drawImage(img, x, y, vw, vh, 0, 0, W, H);
    dessiner(v.img[v.modes[0]]);
    if (v.modes.length > 1) {
      const k = ease(rampe(t, duree * 0.42, duree * 0.68));
      if (k > 0) { ctx.save(); ctx.globalAlpha = k; dessiner(v.img[v.modes[1]]); ctx.restore(); }
    }
    // repères des strates, à droite, qui suivent la caméra
    for (const [n, wy] of [['Les Hauteurs', 1280 - 380], ['Le Bourg', 2112 - 430], ['Les Bas-Fonds', 2944 - 300]]) {
      const sy = (wy - y) * s;
      if (sy < 60 || sy > H - 250) continue;
      const a = Math.min(rampe(sy, 60, 180), rampe(H - 250 - sy, 0, 120)) * rampe(t, 0.6, 1.4);
      texte(ctx, n, W - 70, sy, { font: `600 54px ${GOTH}`, align: 'right', alpha: a, fond: true, ombre: false });
    }
    const mode = v.modes.length > 1 ? 'de jour puis de nuit' : v.modes[0] === 'nuit' ? 'de nuit' : 'de jour';
    const a = Math.min(rampe(t, 0.9, 1.7), rampe(duree - t, 0.2, 1));
    cartouche(ctx, v.nom, `${v.note} · ${v.sc.batiments.length} bâtiments · ${v.sc.placements.length} pièces posées · ${mode}`, a);
  };
}

function final(ctx, t, duree) {
  ctx.fillStyle = '#0d0b11'; ctx.fillRect(0, 0, W, H);
  const hV = 900, sV = hV / 3136, wV = 2560 * sV, gap = 44, marge = 80;
  const total = marge * 2 + 4 * wV + 3 * gap;
  const dx = -ease(rampe(t, 0.3, duree - 2.6)) * (total - W);
  D.vign.forEach((img, i) => {
    const x = dx + marge + i * (wV + gap), y = 40;
    if (x > W || x + wV < 0) return;
    ctx.drawImage(img, x, y, wV, hV);
    texte(ctx, D.villes[i].nom, x + wV / 2, y + hV + 76, { font: `600 54px ${GOTH}`, align: 'center' });
  });
  const k = rampe(t, duree - 2.8, duree - 1.9);
  if (k > 0) {
    ctx.save(); ctx.globalAlpha = k * 0.8; ctx.fillStyle = '#0b0910'; ctx.fillRect(0, 0, W, H); ctx.restore();
    texte(ctx, 'Sainte-Échelle', W / 2, 500, { font: `600 120px ${GOTH}`, align: 'center', alpha: k });
    texte(ctx, 'Un seul kit : 80 pièces sur une grille de 32 px', W / 2, 575, { font: `500 40px ${SANS}`, align: 'center', couleur: '#e6dccb', alpha: k });
    texte(ctx, 'SVG · PNG @1x et @2x · cartes émissives · atlas · scènes en JSON', W / 2, 630, { font: `500 30px ${SANS}`, align: 'center', couleur: '#bdb3c9', alpha: k });
  }
}

function programme() {
  const seg = [];
  let t = 0;
  const ajouter = (duree, f) => { seg.push({ debut: t, duree, f }); t += duree - FONDU; };
  ajouter(4.5, ouverture);
  ajouter(7.8, assemblage);
  for (const v of D.villes) { const d = v.modes.length > 1 ? 12 : 10.5; ajouter(d, ville(v, d)); }
  ajouter(9, (ctx, tt) => final(ctx, tt, 9));
  return { seg, duree: t + FONDU };
}

const tampons = [toile(W, H), toile(W, H)];
export function image(ctx, t, prog) {
  const actifs = prog.seg.filter(s => t >= s.debut && t < s.debut + s.duree);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  actifs.forEach((s, i) => {
    const b = tampons[i % 2], bx = b.getContext('2d');
    s.f(bx, t - s.debut);
    ctx.globalAlpha = i === 0 ? 1 : ease(rampe(t - s.debut, 0, FONDU));
    if (prog.seg[0] === s) ctx.globalAlpha = rampe(t, 0, 0.6);
    ctx.drawImage(b, 0, 0);
    ctx.globalAlpha = 1;
  });
  const fin = rampe(t, prog.duree - 0.9, prog.duree);
  if (fin > 0) { ctx.fillStyle = `rgba(0,0,0,${fin})`; ctx.fillRect(0, 0, W, H); }
}

export function apercu(t) {
  const prog = programme(), c = document.getElementById('ecran');
  image(c.getContext('2d'), t, prog);
  return prog.duree;
}

// ---------- encodage image par image (WebCodecs) ----------
export async function enregistrer(chemin = 'apercus/video/sainte_echelle_villes.mp4', { debit = 12e6, ips = 30 } = {}) {
  const prog = programme(), c = document.getElementById('ecran'), ctx = c.getContext('2d');
  const N = Math.round(prog.duree * ips), t0 = performance.now();
  const r = await encoderVideo(c, N, i => image(ctx, i / ips, prog), { ips, debit, progres: (i, n) => { window.__progres = `${i} / ${n}`; } });
  const rep = await fetch(`/api/fichier?chemin=${encodeURIComponent(chemin)}`, { method: 'POST', body: r.blob });
  return { ok: rep.ok, images: r.images, cles: r.cles, ordonne: r.ordonne, duree: N / ips, s: Math.round((performance.now() - t0) / 1000), Mo: +(r.blob.size / 1048576).toFixed(1) };
}
