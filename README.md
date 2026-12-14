# Sainte-Échelle · La Cité

Un niveau de jeu 2D en coupe, vue de côté : une cité gothique verticale où les pauvres vivent dans la boue, le Bourg sur la première dalle, et les nantis, avec leur cathédrale, tout en haut. Le niveau est entièrement assemblé avec les 80 pièces du kit modulaire Sainte-Échelle.

![La Cité de jour](cite/apercu_jour_demi.webp)

**Vidéo :** [video/sainte_echelle_la_cite.mp4](video/sainte_echelle_la_cite.mp4) (75 s, 1080p). Un personnage suit le chemin de jeu, de la boue jusqu'au portail de la cathédrale. La vidéo montre ensuite la cité décomposée en calques et en données de jeu.

## En chiffres

| | |
|---|---|
| Taille | 5 120 × 3 136 px @1x (grille u = 32 px, soit 160 × 98 cases) |
| Pièces posées | 942, dont 76 pièces différentes du kit |
| Bâtiments | 33, répartis en trois strates |
| Circulation | 2 escaliers (12 volées), 2 herses, 2 ascenseurs |
| Jeu | 31 portes et échoppes, 200 sources de lumière |

## Contenu du dépôt

| Chemin | Contenu |
|---|---|
| `cite/cite.tmj` | Carte **Tiled** (JSON, 1.10+). Les 942 pièces sont des objets-tuiles qui pointent vers `kit/png/`, avec un calque d'objets par couche. S'y ajoutent les calques `collisions`, `ascenseurs`, `herses`, `portes`, `lumieres`, `zones` et `reperes`. |
| `cite/cite.json` | **Scène** au format du kit : placements dans l'ordre de dessin (pièce, strate, couche, z, pivot, `flipX`) et liste des bâtiments. |
| `cite/jeu.json` | **Données de jeu** : solides, pentes d'escalier, passerelles, ascenseurs (puits et arrêts), herses, portes (bâtiment et étage), lumières (couleur, rayon, intensité), zones de strate, départ et arrivée. |
| `cite/calques/` | `fond_jour.png` et `fond_nuit.png` (décor, pour la parallaxe), `cite_couleur.png` (toutes les pièces, sans éclairage, fond transparent) et `cite_emissive.png` (à composer en additif). |
| `cite/apercu_*.webp` | Rendus éclairés de jour et de nuit, en pleine et en demi-résolution. |
| `kit/` | Le kit complet : 80 pièces en SVG et PNG @1x et @2x, cartes émissives, 8 atlas TexturePacker (JSON Hash, pivots inclus), `manifeste.json`. |
| `video/` | La vidéo de présentation. |
| `outils/` | Les générateurs qui ont produit tout cela (navigateur et petit serveur Node, sans dépendance). |
| `index.html` | La page de présentation (GitHub Pages). |

## Conventions

- Toutes les cotes sont en px @1x, avec l'origine en haut à gauche et y vers le bas. Doublez-les pour les textures @2x.
- **Pivot** d'une pièce : le coin bas-gauche de son emprise sur la grille. Les débords (corniches, flèches, ombres) sont dans les marges de l'image.
- `flipX` : placez le pivot en `x + l` et mettez l'échelle X à -1. Dans Tiled, c'est le bit de retournement horizontal du `gid`.
- Niveaux : dalle des Hauteurs en y = 1 280, dalle du Bourg en y = 2 112, sol des Bas-Fonds en y = 2 944. Les dalles font 64 px d'épaisseur.
- Les pentes et les passerelles se traversent par-dessous (plateformes à sens unique).

## Dans un moteur

- **Tiled** : ouvrez `cite/cite.tmj` tel quel.
- **Godot 4** : importez `cite.tmj` avec un importeur Tiled, ou instanciez des `Sprite2D` depuis `cite.json` et les atlas du kit. Posez `cite_emissive.png` avec un matériau additif.
- **Unity** : importez `cite.tmj` avec SuperTiled2Unity, ou utilisez les atlas du kit avec leurs pivots.
- **Phaser, PixiJS** : chargez les atlas `kit/atlas/*.json` (JSON Hash), puis créez un sprite par placement de `cite.json`.

## Régénérer

Depuis le dossier de travail d'origine : lancez `node outils/serveur.mjs`, puis ouvrez `http://localhost:5178/outils/cite.html`. La cité vient de `outils/kit/cite.mjs` avec la graine « parvis ». L'export et la vidéo sont dans `outils/cite_atelier.mjs` et `outils/video_cite.mjs`. Les outils écrivent dans `assets/` (le kit) et `depot/` (ce dépôt).
