// Atelier : prévisualisation des pièces, scène de démonstration et export.
import { PIECES, STRATES, U } from './kit/index.mjs';

const $ = s => document.querySelector(s);
const vue = $('#vue'), etat = $('#etat'), journal = $('#journal');
export const log = m => { journal.textContent += m + '\n'; };

const sel = $('#strate');
sel.innerHTML = `<option value="toutes">Toutes les strates</option>` +
  Object.entries(STRATES).map(([k, s]) => `<option value="${k}">${s.nom}</option>`).join('');
const params = new URLSearchParams(location.search);
if (params.get('strate')) sel.value = params.get('strate');
if (params.get('zoom')) $('#zoom').value = params.get('zoom');
if (params.get('emi')) $('#emi').checked = true;

export const svgUrl = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

function afficherPieces() {
  const s = sel.value, z = +$('#zoom').value, emi = $('#emi').checked, grille = $('#grille').checked;
  document.body.classList.toggle('emi', emi);
  vue.className = 'pieces';
  vue.innerHTML = '';
  const liste = PIECES.filter(d => s === 'toutes' || d.strate === s);
  let erreurs = 0;
  for (const def of liste) {
    let p;
    try { p = def.construire(); } catch (e) { erreurs++; console.error(def.id, e); log(`ERREUR ${def.id} : ${e.message}`); continue; }
    const fig = document.createElement('figure');
    const cadre = document.createElement('div');
    cadre.className = 'cadre';
    const img = new Image(p.W * z, p.H * z);
    img.src = svgUrl(p.toSVG(emi ? 'emissif' : 'couleur', z));
    cadre.append(img);
    if (grille) {
      const e = document.createElement('div');
      e.className = 'emprise';
      Object.assign(e.style, { left: p.ml * z + 'px', top: p.mt * z + 'px', width: p.w * z + 'px', height: p.h * z + 'px', backgroundSize: `${U * z}px ${U * z}px` });
      cadre.append(e);
    }
    const cap = document.createElement('figcaption');
    cap.innerHTML = `<b>${def.id}</b><br>${def.nom} · ${p.w / U}×${p.h / U} u${p.emissif ? ' · ✦' : ''}`;
    fig.append(cadre, cap);
    vue.append(fig);
  }
  etat.textContent = `${liste.length} pièces${erreurs ? ` · ${erreurs} erreur(s)` : ''}`;
}

for (const id of ['#strate', '#zoom', '#emi', '#grille']) $(id).addEventListener('change', afficherPieces);
$('#vue-pieces').addEventListener('click', afficherPieces);
$('#vue-scene').addEventListener('click', async () => {
  const m = await import('./scene.mjs');
  m.afficherScene(vue, etat);
});
$('#exporter').addEventListener('click', async () => {
  const m = await import('./export.mjs');
  m.exporterTout(etat);
});

if (params.get('vue') === 'scene') $('#vue-scene').click(); else afficherPieces();
