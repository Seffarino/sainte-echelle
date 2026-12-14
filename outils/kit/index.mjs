// Point d'entrée du kit : importe toutes les strates et expose le registre.
import './bas_fonds.mjs';
import './bourg.mjs';
import './hauteurs.mjs';
import './structures.mjs';
export { PIECES } from './registre.mjs';
export { STRATES, U, TRAVEE, PILIER } from './core.mjs';
