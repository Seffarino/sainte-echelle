// Vue « Scène » de l'atelier : la coupe de démonstration, de jour et de nuit.
import { construireScene } from './kit/scene_demo.mjs';
import { rendreScene } from './rendu.mjs';
import { log } from './atelier.mjs';

export async function afficherScene(vue, etat) {
  vue.className = 'scene';
  vue.innerHTML = '';
  etat.textContent = 'rendu de la scène…';
  const t0 = performance.now();
  try {
    const sc = construireScene();
    for (const mode of ['jour', 'nuit']) {
      const c = await rendreScene(sc, { mode, echelle: 1 });
      const fig = document.createElement('figure');
      const cap = document.createElement('figcaption');
      cap.textContent = `${mode === 'jour' ? 'Jour' : 'Nuit'} — ${sc.largeur}×${sc.hauteur} px @1x`;
      fig.append(c, cap);
      vue.append(fig);
    }
    etat.textContent = `${sc.placements.length} placements · ${new Set(sc.placements.map(p => p.id)).size} pièces · ${Math.round(performance.now() - t0)} ms`;
  } catch (e) {
    console.error(e);
    log(`ERREUR scène : ${e.message}`);
    etat.textContent = 'erreur de rendu';
  }
}
