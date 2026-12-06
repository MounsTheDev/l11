# Référence de design

Toute valeur visuelle vient de `packages/tokens`. Les chiffres ci-dessous sont
les cibles de référence : si vous modifiez un composant, comparez-le à ceux-ci.

## Métriques de la barre des tâches

| Élément                          | Valeur                                                 |
| -------------------------------- | ------------------------------------------------------ |
| Hauteur                          | 48 px                                                  |
| Bouton d'application             | 40 × 40 px, rayon 4 px, espacement 4 px                |
| Icône                            | 24 px (trait ~1,4 px)                                  |
| Indicateur d'application ouverte | pastille 6 × 3 px, centrée à 3 px du bas               |
| Indicateur d'application active  | pastille 16 × 3 px, couleur d'accent                   |
| Zone de notification             | icônes 16 px, padding 10 px                            |
| Horloge                          | 12 px, deux lignes (heure / date), chiffres tabulaires |

## Fenêtres

| Élément               | Valeur                                                          |
| --------------------- | --------------------------------------------------------------- |
| Rayon                 | 8 px (0 en agrandi)                                             |
| Barre de titre        | 32 px, fond translucide, `-webkit-app-region: drag`             |
| Boutons de fenêtre    | 46 px de large, colorés en `#c42b1c` au survol du bouton Fermer |
| Ombre                 | `0 16px 40px rgba(0,0,0,.18)` en clair, `.55` en sombre         |
| Animation d'ouverture | `scale(.985) → 1`, 250 ms, courbe ressort                       |

## Menu Démarrer

| Élément         | Valeur                                    |
| --------------- | ----------------------------------------- |
| Largeur         | 640 px (max `100vw − 24px`)               |
| Hauteur         | 600 px (max `100vh − 72px`)               |
| Position        | centré, 8 px au-dessus de la barre        |
| Grille épinglée | 6 colonnes, tuiles 88 px                  |
| Recherche       | 34 px, rayon 4 px, en haut du panneau     |
| Pied            | 56 px, avatar 30 px + bouton alimentation |

## Couleurs

Thème sombre (défaut) : fond `#202020`, carte `#2b2b2b`, texte `#ffffff`,
secondaire `#c8c8cf`, séparateurs `rgba(255,255,255,.08)`.

Thème clair : fond `#f3f3f3`, carte `#ffffff`, texte `#1b1b1f`, secondaire
`#5c5c66`, séparateurs `rgba(0,0,0,.06)`.

Accent par défaut `#0078d4`. La rampe (dark1..3, light1..3) est calculée par
`makeAccent()` avec les mêmes paliers que WinUI (10/20/30 %).

## Typographie

| Rôle                          | Taille | Graisse |
| ----------------------------- | ------ | ------- |
| Corps                         | 14 px  | 400     |
| Légende / barre de titre      | 12 px  | 400     |
| Sous-titre                    | 20 px  | 600     |
| Titre de page                 | 28 px  | 600     |
| Titre de fenêtre (Paramètres) | 28 px  | 600     |

Pile : `Segoe UI Variable Text, Segoe UI, Inter, Noto Sans, system-ui`. Sur
l'ISO, Inter et Noto Sans sont installées ; Segoe n'est **jamais** embarqué.

## Bureau

| Élément                                     | Valeur                                               |
| ------------------------------------------- | ---------------------------------------------------- |
| Cellule d'icône (petite / moyenne / grande) | 80×84 / 88×96 / 100×108 px                           |
| Icône (petite / moyenne / grande)           | 32 / 44 / 56 px                                      |
| Disposition                                 | colonnes, remplissage vertical puis colonne suivante |
| Étiquette                                   | 11 px, 2 lignes maximum, ombre portée                |
| Sélection                                   | fond `rgba(255,255,255,.18)`, bordure `.30`          |
| Rectangle de sélection                      | bordure blanche 1 px, fond `rgba(120,190,255,.22)`   |

## Menus contextuels

| Élément          | Valeur                                                |
| ---------------- | ----------------------------------------------------- |
| Largeur minimale | 214 px                                                |
| Hauteur d'item   | 30 px, rayon 4 px                                     |
| Icône            | 16 px dans une colonne de 16 px                       |
| Raccourci        | 11 px, texte tertiaire, aligné à droite               |
| Séparateur       | 1 px, marges 8 px                                     |
| Sous-menu        | ouvert au survol, décalé de 214 px, jamais hors écran |

Ordre du menu du bureau (Windows 11) : Affichage, Trier par, Actualiser,
séparateur, Coller, séparateur, Nouveau, séparateur, actions L11 (Terminal,
Paramètres d'affichage, Personnaliser).

## Iconographie

- Source unique : **Fluent System Icons** (`@fluentui/svg-icons`, MIT), copiée
  dans `packages/ui/src/icons/fluent` par `npm run icons`.
- Barre des tâches, barre de titre, navigation et utilitaires : glyphes
  `regular` (trait fin), hérités de `currentColor`, à 16–24 px.
- Applications épinglées et fichiers : variantes `*_color` (dégradés d'origine)
  à 23–38 px, avec une ombre portée d'un pixel pour l'assise visuelle.
- Trois icônes d'application sont composées (dossier jaune de l'Explorateur,
  terminal sombre `>_`, corbeille) : géométrie Fluent, palette L11, jamais un
  asset Windows.
- Interdits : `Segoe Fluent Icons`, images `.ico/.png` extraites de Windows,
  icônes de la barre des tâches Microsoft.

## Mouvement

| Usage                       | Durée  | Courbe                         |
| --------------------------- | ------ | ------------------------------ |
| Survol / couleur            | 100 ms | `cubic-bezier(.1,.9,.2,1)`     |
| Panneau, thème              | 167 ms | `cubic-bezier(.1,.9,.2,1)`     |
| Ouverture de fenêtre / menu | 250 ms | `cubic-bezier(.13,1.02,.24,1)` |

`prefers-reduced-motion: reduce` ramène toutes les durées à 1 ms.

## Règles d'implémentation

1. Pas de `box-shadow` ad hoc : `--l11-flyout-shadow` ou `--l11-acrylic-shadow`.
2. Pas de couleur littérale : variables `--l11-*` uniquement.
3. Tout élément cliquable a un `aria-label` et un état `:focus-visible` visible.
4. La barre des tâches n'a **jamais** de fond opaque : elle laisse voir le fond
   d'écran à travers l'acrylique, comme Windows 11.
5. Les icônes sont des tracés 24×24, `stroke` hérité de `currentColor`, jamais
   des PNG.
