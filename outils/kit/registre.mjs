// Registre des pièces du kit. Chaque pièce est une fonction de dessin déterministe :
// le générateur aléatoire est seedé par l'identifiant, donc une pièce sort toujours identique.
import { Pic, rng } from './core.mjs';

export const PIECES = [];

// meta : { strate, cat, nom, niveau?, tags? }
//   cat : travee | pilier | socle_travee | socle_pilier | toit_travee | toit_pilier
//         | sommet | special | accessoire | structure
// dims : { w, h, ml, mt, mr, mb } en px @1x (emprise + marges de débord)
export function piece(id, meta, dims, dessin) {
  if (PIECES.some(d => d.id === id)) throw new Error(`pièce en double : ${id}`);
  PIECES.push({
    id, ...meta, dims,
    construire() {
      const p = new Pic(id, dims);
      dessin(p, rng(id));
      return p;
    },
  });
}
