// Atelier de la Cité (navigateur) : aperçus, export game ready, contrôle de la carte Tiled.
import { rendreScene, rasterPiece, reduire, toile } from './rendu.mjs';
import { genererCite } from './kit/cite.mjs';
import { donneesJeu, sourcesPiece, lumieres } from './kit/gameplay.mjs';
import { sceneJson, carteTiled } from './kit/formats.mjs';
import { def } from './kit/assemblage.mjs';

export const GRAINE = 'parvis', NOM = 'La Cité';
export const DEPOT = 'depot';

export async function ecrire(chemin, corps) {
  const r = await fetch(`/api/fichier?chemin=${encodeURIComponent(chemin)}`, { method: 'POST', body: corps });
  if (!r.ok) throw new Error(`écriture ${chemin} : ${r.status}`);
}
async function ecrirePNG(chemin, c, bleed = 0) {
  const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height);
  const r = await fetch(`/api/png?chemin=${encodeURIComponent(chemin)}&l=${c.width}&h=${c.height}&bleed=${bleed}`, { method: 'POST', body: d.data });
  const j = await r.json();
  if (!j.ok) throw new Error(`${chemin} : ${j.erreur}`);
  return j.octets;
}
export const enWebp = (c, q = 0.85) => new Promise(ok => c.toBlob(ok, 'image/webp', q));
const json = o => JSON.stringify(o, null, 1);

function dessiner(ctx, img, id, pl) {
  const { w, ml = 0, mt = 0 } = def(id).dims;
  if (!pl.flip) { ctx.drawImage(img, pl.x - ml, pl.y - mt); return; }
  ctx.save(); ctx.translate(2 * pl.x + w, 0); ctx.scale(-1, 1); ctx.drawImage(img, pl.x - ml, pl.y - mt); ctx.restore();
}

export const cite = () => genererCite(GRAINE, { nom: NOM });

// Calque de jeu : toutes les pièces, sans décor ni éclairage (couleur) ; carte émissive avec occlusion.
export async function calquesJeu(sc) {
  const C = toile(sc.largeur, sc.hauteur), cx = C.getContext('2d');
  const E = toile(sc.largeur, sc.hauteur), ex = E.getContext('2d');
  ex.fillStyle = '#000'; ex.fillRect(0, 0, E.width, E.height);
  for (const pl of sc.placements) {
    dessiner(cx, await rasterPiece(pl.id, 'couleur', 1), pl.id, pl);
    dessiner(ex, await rasterPiece(pl.id, 'emissif', 1), pl.id, pl);
  }
  return { couleur: C, emissive: E };
}

export async function donneesCompletes(sc) {
  const jeu = donneesJeu(sc);
  const parPiece = new Map();
  for (const id of new Set(sc.placements.map(p => p.id))) {
    const s = sourcesPiece(await rasterPiece(id, 'emissif', 1));
    if (s.length) parPiece.set(id, s);
  }
  jeu.lumieres = lumieres(sc, parPiece);
  return jeu;
}

export async function exporterCite(log = () => {}) {
  const t0 = performance.now(), sc = cite(), D = `${DEPOT}/cite`;
  const tailles = {};
  const png = async (nom, c, bleed) => { tailles[nom] = await ecrirePNG(`${D}/${nom}`, c, bleed); log(nom); };
  for (const mode of ['jour', 'nuit']) {
    const fond = await rendreScene({ ...sc, placements: [] }, { mode, echelle: 1 });
    await png(`calques/fond_${mode}.png`, fond, 0);
    const tout = await rendreScene(sc, { mode, echelle: 1 });
    await ecrire(`${D}/apercu_${mode}.webp`, await enWebp(tout, 0.9));
    await ecrire(`${D}/apercu_${mode}_demi.webp`, await enWebp(reduire(tout, 0.5), 0.88));
    log(`aperçu ${mode}`);
  }
  const { couleur, emissive } = await calquesJeu(sc);
  await png('calques/cite_couleur.png', couleur, 2);
  await png('calques/cite_emissive.png', emissive, 0);
  const jeu = await donneesCompletes(sc);
  await ecrire(`${D}/cite.json`, json(sceneJson(sc)));
  await ecrire(`${D}/jeu.json`, json(jeu));
  await ecrire(`${D}/cite.tmj`, json(carteTiled(sc, jeu)));
  log('JSON et carte Tiled');
  return {
    s: Math.round((performance.now() - t0) / 1000), placements: sc.placements.length, batiments: sc.batiments.length,
    pieces: new Set(sc.placements.map(p => p.id)).size, lumieres: jeu.lumieres.length, portes: jeu.portes.length,
    Mo: Object.fromEntries(Object.entries(tailles).map(([k, v]) => [k, +(v / 1048576).toFixed(1)])),
  };
}

// Relit la carte Tiled comme le ferait un moteur (objets-tuiles ancrés en bas à gauche, bit de
// retournement horizontal) et compare au calque cite_couleur.png.
export async function verifierTiled() {
  const base = `/${DEPOT}/cite/`;
  const carte = await (await fetch(`${base}cite.tmj?t=${Date.now()}`)).json();
  const charger = src => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error(src)); i.src = src; });
  const ts = carte.tilesets[0], imgs = new Map();
  for (const t of ts.tiles) imgs.set(t.id + ts.firstgid, await charger(new URL(t.image, location.origin + base).href));
  const W = carte.width * carte.tilewidth, H = carte.height * carte.tileheight;
  const A = toile(W, H), ax = A.getContext('2d', { willReadFrequently: true });
  let objets = 0;
  for (const c of carte.layers) {
    if (c.type !== 'objectgroup') continue;
    for (const o of c.objects) {
      if (!o.gid) continue;
      const flip = (o.gid & 0x80000000) !== 0, g = o.gid & 0x1fffffff, img = imgs.get(g);
      const x = o.x, y = o.y - o.height;
      if (flip) { ax.save(); ax.translate(2 * x + o.width, 0); ax.scale(-1, 1); ax.drawImage(img, x, y, o.width, o.height); ax.restore(); }
      else ax.drawImage(img, x, y, o.width, o.height);
      objets++;
    }
  }
  const ref = await charger(`${base}calques/cite_couleur.png?t=${Date.now()}`);
  const B = toile(W, H), bx = B.getContext('2d', { willReadFrequently: true });
  bx.drawImage(ref, 0, 0);
  const da = ax.getImageData(0, 0, W, H).data, db = bx.getImageData(0, 0, W, H).data;
  let somme = 0, gros = 0, opaques = 0;
  for (let i = 0; i < da.length; i += 4) {
    if (da[i + 3] < 8 && db[i + 3] < 8) continue;
    opaques++;
    const e = (Math.abs(da[i] * da[i + 3] - db[i] * db[i + 3]) + Math.abs(da[i + 1] * da[i + 3] - db[i + 1] * db[i + 3]) + Math.abs(da[i + 2] * da[i + 3] - db[i + 2] * db[i + 3])) / 3 / 255 + Math.abs(da[i + 3] - db[i + 3]);
    somme += e; if (e > 24) gros++;
  }
  return { objets, pixelsCompares: opaques, ecartMoyen: +(somme / opaques).toFixed(3), pixelsTresDifferents: gros };
}

// Planche de contrôle : une ou plusieurs graines, jour et nuit, à l'échelle f.
export async function apercus(graines, f = 0.3) {
  const rendus = [];
  for (const g of graines) {
    const sc = genererCite(g);
    for (const mode of ['jour', 'nuit']) rendus.push({ g, mode, c: reduire(await rendreScene(sc, { mode, echelle: 1 }), f) });
  }
  const l = rendus[0].c.width, h = rendus[0].c.height;
  const P = toile(l * 2 + 16, (h + 16) * graines.length), px = P.getContext('2d');
  px.fillStyle = '#111'; px.fillRect(0, 0, P.width, P.height);
  rendus.forEach((r, i) => {
    const x = (i % 2) * (l + 16), y = Math.floor(i / 2) * (h + 16);
    px.drawImage(r.c, x, y);
    px.fillStyle = '#ff0'; px.font = '22px sans-serif'; px.fillText(`${r.g} · ${r.mode}`, x + 10, y + 28);
  });
  await ecrire('apercus/cite/controle.webp', await enWebp(P));
  return { l: P.width, h: P.height };
}
