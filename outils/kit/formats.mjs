// Formats d'échange d'une cité : scène JSON (convention du kit) et carte Tiled (.tmj).
import { U } from './core.mjs';
import { def } from './assemblage.mjs';

const image = id => { const d = def(id).dims; return { l: (d.ml || 0) + d.w + (d.mr || 0), h: (d.mt || 0) + d.h + (d.mb || 0) }; };

// Scène au format de scene_demo.json : pivot = coin bas-gauche de l'emprise.
export function sceneJson(sc, kit = '../kit') {
  return {
    nom: sc.nom, graine: sc.graine, largeur: sc.largeur, hauteur: sc.hauteur,
    niveaux: { dalleHauteurs: sc.yHauteurs, dalleBourg: sc.yBourg, solBasFonds: sc.ySol },
    convention: 'x, y = position du pivot (coin bas-gauche de l’emprise) en px @1x, y vers le bas. Placements dans l’ordre de dessin (z croissant). flipX : placer le pivot en (x + l) et mettre l’échelle X à -1. Doubler toutes les cotes pour les textures @2x.',
    kit: { manifeste: `${kit}/manifeste.json`, atlas: `${kit}/atlas/<strate>.json`, atlas2x: `${kit}/atlas@2x/<strate>.json`, png: `${kit}/png/<strate>/<piece>.png` },
    couches: sc.couches.map(c => c.nom),
    placements: sc.placements.map((pl, z) => {
      const d = def(pl.id);
      return { piece: pl.id, strate: d.strate, couche: pl.couche, z, x: pl.x, y: pl.y + d.dims.h, l: d.dims.w, h: d.dims.h, ...(pl.flip ? { flipX: true } : {}) };
    }),
    batiments: sc.batiments.map(b => ({ nom: b.nom, strate: b.strate, x: b.x, x1: b.x1, sol: b.sol, haut: b.haut, travees: b.travees, etages: b.etages })),
  };
}

// Carte Tiled (JSON, Tiled 1.10+) : un jeu de tuiles « collection d'images » qui pointe vers les PNG
// du kit, un calque d'objets-tuiles par couche, puis les calques de jeu (collisions, ascenseurs…).
const FLIP_H = 0x80000000;
const prop = (name, type, value) => ({ name, type, value });
const couleurTiled = hex => `#ff${hex.slice(1)}`;

export function carteTiled(sc, jeu, { kit = '../kit/png', fond = 'calques/fond_jour.png', fondNuit = 'calques/fond_nuit.png', emissive = 'calques/cite_emissive.png' } = {}) {
  const ids = [...new Set(sc.placements.map(p => p.id))].sort();
  const gid = new Map(ids.map((id, i) => [id, i + 1]));
  let oid = 1, lid = 1;
  const objet = o => ({ id: oid++, name: '', type: '', rotation: 0, visible: true, ...o });
  const rect = (r, type, name = r.nom || '', props) => objet({ name, type, x: r.x, y: r.y, width: r.l, height: r.h, ...(props ? { properties: props } : {}) });
  const point = (p, type, name, props) => objet({ name, type, x: p.x, y: p.y, width: 0, height: 0, point: true, ...(props ? { properties: props } : {}) });
  const ligne = (x0, y0, x1, y1, type, name, props) => objet({ name, type, x: x0, y: y0, width: 0, height: 0, polyline: [{ x: 0, y: 0 }, { x: x1 - x0, y: y1 - y0 }], ...(props ? { properties: props } : {}) });
  const groupe = (name, objects, o = {}) => ({ id: lid++, name, type: 'objectgroup', draworder: 'index', opacity: 1, visible: true, x: 0, y: 0, objects, ...o });
  const imageCalque = (name, img, o = {}) => ({ id: lid++, name, type: 'imagelayer', image: img, imagewidth: sc.largeur, imageheight: sc.hauteur, x: 0, y: 0, offsetx: 0, offsety: 0, opacity: 1, visible: true, repeatx: false, repeaty: false, ...o });

  const layers = [
    imageCalque('fond_jour', fond),
    imageCalque('fond_nuit', fondNuit, { visible: false }),
    ...sc.couches.map(c => groupe(c.nom, c.placements.map(p => {
      const d = def(p.id).dims, im = image(p.id);
      const x = p.flip ? p.x - (d.mr || 0) : p.x - (d.ml || 0);
      return objet({ name: p.id, gid: gid.get(p.id) + (p.flip ? FLIP_H : 0), x, y: p.y - (d.mt || 0) + im.h, width: im.l, height: im.h });
    }))),
    imageCalque('emissive (additif)', emissive, { visible: false, properties: [prop('composition', 'string', 'additive')] }),
    groupe('collisions', [
      ...jeu.solides.map(s => rect(s, 'solide')),
      ...jeu.pentes.map(p => ligne(p.x0, p.y0, p.x1, p.y1, 'pente', p.nom, [prop('traversable', 'string', p.traversable)])),
      ...jeu.plateformes.map(p => ligne(p.x0, p.y, p.x1, p.y, 'plateforme', p.nom, [prop('traversable', 'string', p.traversable)])),
    ], { color: '#00d0ff' }),
    groupe('ascenseurs', jeu.ascenseurs.map(a => rect({ ...a.puits, nom: a.nom }, 'ascenseur', a.nom,
      [prop('arret_haut', 'int', a.arrets.haut), prop('arret_bas', 'int', a.arrets.bas), prop('cabine_y', 'int', a.cabine.y)])), { color: '#ff4fd8' }),
    groupe('herses', jeu.herses.map(h => rect(h, 'herse')), { color: '#ff9b3d' }),
    groupe('portes', jeu.portes.map(p => point(p, p.type, p.batiment || '', [prop('piece', 'string', p.piece), prop('strate', 'string', p.strate)])), { color: '#6dff8a' }),
    groupe('lumieres', jeu.lumieres.map(l => point(l, 'lumiere', l.piece,
      [prop('couleur', 'color', couleurTiled(l.couleur)), prop('rayon', 'int', l.rayon), prop('intensite', 'float', l.intensite)])), { color: '#ffd23d', visible: false }),
    groupe('zones', jeu.zones.map(z => rect(z, 'strate', z.nom)), { color: '#8a7dff', visible: false }),
    groupe('reperes', [point(jeu.depart, 'depart', 'depart'), ...(jeu.arrivee ? [point(jeu.arrivee, 'arrivee', 'arrivee')] : [])], { color: '#ffffff' }),
  ];

  const maxL = Math.max(...ids.map(id => image(id).l)), maxH = Math.max(...ids.map(id => image(id).h));
  return {
    type: 'map', version: '1.10', tiledversion: '1.11.0', orientation: 'orthogonal', renderorder: 'right-down',
    width: sc.largeur / U, height: sc.hauteur / U, tilewidth: U, tileheight: U, infinite: false, compressionlevel: -1,
    backgroundcolor: '#1a1622',
    properties: [prop('nom', 'string', sc.nom), prop('unite', 'string', 'px @1x, u = 32 px'), prop('graine', 'string', sc.graine)],
    tilesets: [{
      firstgid: 1, name: 'sainte_echelle', tilewidth: maxL, tileheight: maxH, tilecount: ids.length, columns: 0, margin: 0, spacing: 0,
      grid: { orientation: 'orthogonal', width: 1, height: 1 }, objectalignment: 'bottomleft',
      tiles: ids.map((id, i) => ({ id: i, image: `${kit}/${def(id).strate}/${id}.png`, imagewidth: image(id).l, imageheight: image(id).h, properties: [prop('piece', 'string', id)] })),
    }],
    layers, nextlayerid: lid, nextobjectid: oid,
  };
}
