// Export complet du kit (bouton « Exporter tout » de l'atelier) :
//   assets/svg/<strate>/<id>[_emissive].svg
//   assets/png/<strate>/<id>[_emissive].png        (@1x, couleur étalée sous la transparence)
//   assets/png@2x/<strate>/<id>[_emissive].png     (@2x)
//   assets/atlas[@2x]/<strate>.png|_emissive.png|.json   (TexturePacker « JSON Hash », pivots)
//   assets/manifeste.json · assets/scene_demo.json
//   apercus/scene_jour|nuit[_demi].png · apercus/planche_<strate>.png
import { PIECES, STRATES, U, TRAVEE, PILIER } from './kit/index.mjs';
import { PAS } from './kit/assemblage.mjs';
import { construireScene } from './kit/scene_demo.mjs';
import { empaqueter } from './kit/empaquetage.mjs';
import { rasterPiece, rendreScene, reduire, planche, toile } from './rendu.mjs';
import { log } from './atelier.mjs';

const ECHELLES = [1, 2];
const EXTRUSION = 2, ESPACE = 2;
const dPNG = e => (e === 1 ? 'png' : `png@${e}x`);
const dAtlas = e => (e === 1 ? 'atlas' : `atlas@${e}x`);
const ORDRE = ['bas_fonds', 'bourg', 'hauteurs', 'structures'];

async function poster(url, corps) {
  const r = await fetch(url, { method: 'POST', body: corps });
  const j = await r.json();
  if (!j.ok) throw new Error(`${decodeURIComponent(url)} : ${j.erreur}`);
  return j;
}
let nbFichiers = 0, octets = 0;
async function ecrireTexte(chemin, texte) {
  const j = await poster(`/api/fichier?chemin=${encodeURIComponent(chemin)}`, texte);
  nbFichiers++; octets += j.octets;
}
async function ecrirePNG(chemin, c, bleed = 0) {
  const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height);
  const j = await poster(`/api/png?chemin=${encodeURIComponent(chemin)}&l=${c.width}&h=${c.height}&bleed=${bleed}`, d.data);
  nbFichiers++; octets += j.octets;
}

// Copie l'image puis étire ses bords d'EXTRUSION px (évite les fuites au filtrage bilinéaire).
function extruder(ctx, src, x, y, w, h, n) {
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, x, y);
  ctx.drawImage(src, 0, 0, w, 1, x, y - n, w, n);
  ctx.drawImage(src, 0, h - 1, w, 1, x, y + h, w, n);
  ctx.drawImage(src, 0, 0, 1, h, x - n, y, n, h);
  ctx.drawImage(src, w - 1, 0, 1, h, x + w, y, n, h);
  ctx.drawImage(src, 0, 0, 1, 1, x - n, y - n, n, n);
  ctx.drawImage(src, w - 1, 0, 1, 1, x + w, y - n, n, n);
  ctx.drawImage(src, 0, h - 1, 1, 1, x - n, y + h, n, n);
  ctx.drawImage(src, w - 1, h - 1, 1, 1, x + w, y + h, n, n);
}

const pivotNorm = p => ({ x: +(p.ml / p.W).toFixed(6), y: +((p.mt + p.h) / p.H).toFixed(6) });

async function atlas(strate, e, fiches) {
  const items = fiches.filter(f => f.d.strate === strate);
  const rects = items.map(f => ({ id: f.d.id, w: f.p.W * e + 2 * EXTRUSION + ESPACE, h: f.p.H * e + 2 * EXTRUSION + ESPACE }));
  const { W, H, places, remplissage } = empaqueter(rects, 4096);
  const C = toile(W, H), M = toile(W, H);
  const cc = C.getContext('2d', { willReadFrequently: true }), mc = M.getContext('2d', { willReadFrequently: true });
  const frames = {};
  let avecEmissive = false;
  for (const f of items) {
    const pl = places.get(f.d.id);
    const x = pl.x + EXTRUSION, y = pl.y + EXTRUSION, w = f.p.W * e, h = f.p.H * e;
    extruder(cc, await rasterPiece(f.d.id, 'couleur', e), x, y, w, h, EXTRUSION);
    if (f.p.emissif) { avecEmissive = true; extruder(mc, await rasterPiece(f.d.id, 'emissif', e), x, y, w, h, EXTRUSION); }
    const pivot = pivotNorm(f.p);
    frames[f.d.id] = { frame: { x, y, w, h }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w, h }, sourceSize: { w, h }, pivot, anchor: pivot };
  }
  const base = `assets/${dAtlas(e)}/${strate}`;
  await ecrirePNG(`${base}.png`, C, 2);
  if (avecEmissive) await ecrirePNG(`${base}_emissive.png`, M, 2);
  const meta = {
    app: 'Sainte-Échelle — atelier', version: '1.0', image: `${strate}.png`,
    ...(avecEmissive ? { emissive: `${strate}_emissive.png` } : {}),
    format: 'RGBA8888', size: { w: W, h: H }, scale: String(e),
    note: 'pivot/anchor = coin bas-gauche de l’emprise, normalisé (0,0 = haut-gauche de l’image). La texture _emissive partage exactement ces cadres.',
  };
  await ecrireTexte(`${base}.json`, JSON.stringify({ frames, meta }, null, 1));
  log(`  atlas ${dAtlas(e)}/${strate} : ${items.length} images, ${W}×${H}, remplissage ${Math.round(remplissage * 100)} %`);
  return { strate, echelle: e, image: `${dAtlas(e)}/${strate}.png`, emissive: avecEmissive ? `${dAtlas(e)}/${strate}_emissive.png` : null, json: `${dAtlas(e)}/${strate}.json`, taille: { w: W, h: H }, frames };
}

// Ne réécrit que les rendus de la scène (itération sur l'éclairage).
export async function exporterScenes(etat) {
  const sc = construireScene();
  for (const mode of ['jour', 'nuit']) {
    etat.textContent = `scène (${mode})…`;
    const c = await rendreScene(sc, { mode, echelle: 1 });
    await ecrirePNG(`apercus/scene_${mode}.png`, c);
    await ecrirePNG(`apercus/scene_${mode}_demi.png`, reduire(c, 0.5));
  }
  etat.textContent = 'scènes réécrites';
}

export async function exporterTout(etat) {
  const t0 = performance.now();
  nbFichiers = 0; octets = 0;
  const pas = m => { etat.textContent = m; log(m); };
  try {
    // 1. pièces : SVG + PNG @1x/@2x (+ émissifs)
    const fiches = [];
    let k = 0;
    for (const d of PIECES) {
      const p = d.construire();
      const base = `${d.strate}/${d.id}`;
      etat.textContent = `pièces ${++k}/${PIECES.length} : ${d.id}`;
      await ecrireTexte(`assets/svg/${base}.svg`, p.toSVG('couleur', 1));
      if (p.emissif) await ecrireTexte(`assets/svg/${base}_emissive.svg`, p.toSVG('emissif', 1));
      for (const e of ECHELLES) {
        await ecrirePNG(`assets/${dPNG(e)}/${base}.png`, await rasterPiece(d.id, 'couleur', e), 4 * e);
        if (p.emissif) await ecrirePNG(`assets/${dPNG(e)}/${base}_emissive.png`, await rasterPiece(d.id, 'emissif', e), 2 * e);
      }
      fiches.push({ d, p });
    }
    pas(`${PIECES.length} pièces exportées (SVG, PNG @1x et @2x)`);

    // 2. atlas par strate et par échelle
    const atlasListe = [];
    for (const e of ECHELLES) for (const s of ORDRE) atlasListe.push(await atlas(s, e, fiches));
    pas(`${atlasListe.length} atlas exportés`);

    // 3. manifeste
    const a1 = new Map(atlasListe.filter(a => a.echelle === 1).map(a => [a.strate, a]));
    const manifeste = {
      nom: 'Sainte-Échelle — kit modulaire de bâtiments gothiques en coupe (2D, vue de côté)',
      version: '1.0.0',
      grille: { u: U, travee: TRAVEE, pilier: PILIER, pas: PAS, note: 'valeurs en px @1x ; multiplier par 2 pour @2x' },
      strates: Object.fromEntries(Object.entries(STRATES).map(([k2, s]) => [k2, { ...s }])),
      conventions: {
        coordonnees: 'px, origine en haut à gauche, y vers le bas',
        emprise: 'case occupée sur la grille (w × h) ; les débords (corniches, flèches, ombres) sont dans les marges',
        pivot: 'coin bas-gauche de l’emprise, en px de l’image @1x : (marge gauche, marge haute + hauteur d’emprise)',
        pivotNormalise: 'pivot / taille de l’image (convention TexturePacker, Phaser, PixiJS)',
        emissive: 'texture _emissive de même taille : noir = rien, couleur = lumière ; à composer en additif',
        largeurBatiment: 'n travées → n × 160 + 32 px (pilier, travée, pilier, …, pilier)',
        ordreDessin: {
          general: 'socle, puis étages de bas en haut (travées puis piliers), puis rang de toiture, puis sommet, puis accessoires',
          bas_fonds: 'toits de travée puis têtes de poteau',
          bourg: 'souches et noues (toit_pilier) puis pignons (toit_travee)',
          hauteurs: 'versant (niveau toit_fond) puis gâbles ou balustrades, puis pinacles',
        },
        tuiles: 'tag tuile_h : se répète horizontalement sans couture ; tuile_v : verticalement',
      },
      pieces: fiches.map(({ d, p }) => {
        const base = `${d.strate}/${d.id}`;
        const fr = a1.get(d.strate).frames[d.id].frame;
        return {
          id: d.id, nom: d.nom, strate: d.strate, categorie: d.cat, niveau: d.niveau ?? null, tags: d.tags ?? [],
          emprise: { l: p.w, h: p.h, u: [p.w / U, p.h / U] },
          marges: { g: p.ml, h: p.mt, d: p.mr, b: p.mb },
          image: { l: p.W, h: p.H },
          pivot: { x: p.ml, y: p.mt + p.h },
          pivotNormalise: pivotNorm(p),
          emissive: p.emissif,
          fichiers: {
            svg: `svg/${base}.svg`, png: `png/${base}.png`, png2x: `png@2x/${base}.png`,
            ...(p.emissif ? { svgEmissive: `svg/${base}_emissive.svg`, pngEmissive: `png/${base}_emissive.png`, png2xEmissive: `png@2x/${base}_emissive.png` } : {}),
          },
          atlas: { json: `atlas/${d.strate}.json`, cadre: fr },
        };
      }),
      atlas: atlasListe.map(({ frames, ...a }) => a),
    };
    await ecrireTexte('assets/manifeste.json', JSON.stringify(manifeste, null, 1));
    pas('manifeste écrit');

    // 4. scène de démonstration
    const sc = construireScene();
    const parId = new Map(fiches.map(f => [f.d.id, f.p]));
    const sceneJson = {
      nom: 'Sainte-Échelle — coupe de démonstration',
      largeur: sc.largeur, hauteur: sc.hauteur,
      niveaux: { dalleHauteurs: sc.yHauteurs, dalleBourg: sc.yBourg, solBasFonds: sc.ySol },
      convention: 'x, y = position du pivot (coin bas-gauche de l’emprise) en px @1x, y vers le bas. Les placements sont dans l’ordre de dessin (z croissant). flipX : placer le pivot en (x + l) et mettre l’échelle X à -1.',
      couches: sc.couches.map(c => c.nom),
      placements: sc.placements.map((pl, z) => {
        const p = parId.get(pl.id);
        return { piece: pl.id, couche: pl.couche, z, x: pl.x, y: pl.y + p.h, l: p.w, h: p.h, ...(pl.flip ? { flipX: true } : {}) };
      }),
      batiments: sc.batiments.map(b => ({ nom: b.nom, strate: b.strate, x: b.x, x1: b.x1, sol: b.sol, haut: b.haut, travees: b.travees, etages: b.etages })),
    };
    await ecrireTexte('assets/scene_demo.json', JSON.stringify(sceneJson, null, 1));
    for (const mode of ['jour', 'nuit']) {
      etat.textContent = `scène (${mode})…`;
      const c = await rendreScene(sc, { mode, echelle: 1 });
      await ecrirePNG(`apercus/scene_${mode}.png`, c);
      await ecrirePNG(`apercus/scene_${mode}_demi.png`, reduire(c, 0.5));
    }
    pas('scène de démonstration rendue (jour et nuit)');

    // 5. planches contact
    for (const s of ORDRE) await ecrirePNG(`apercus/planche_${s}.png`, await planche(s, 1));
    pas('planches contact écrites');

    pas(`Export terminé : ${nbFichiers} fichiers, ${(octets / 1048576).toFixed(1)} Mo, ${((performance.now() - t0) / 1000).toFixed(1)} s`);
  } catch (e) {
    console.error(e);
    log(`ERREUR export : ${e.message}`);
    etat.textContent = `ERREUR export : ${e.message}`;
  }
}
