# ADR-0001 — Coquille de bureau en Electron

- **Statut** : accepté
- **Date** : 2026-02-14
- **Décideurs** : mainteneurs L11

## Contexte

Le projet doit offrir un bureau dont l'apparence et les interactions
correspondent à Windows 11 : barre des tâches centrée, menu Démarrer acrylique,
fenêtres Mica à coins arrondis, snap layouts, animations. Trois familles de
solutions existent :

1. greffon de shell pour GNOME/KDE (thème + extensions) ;
2. gestionnaire de fenêtres natif écrit en C (wlroots/XCB) avec panneaux GTK/Qt ;
3. coquille web (Electron/CEF) qui peint le bureau et gère ses fenêtres.

## Décision

Adopter **Electron + React + TypeScript** pour la coquille, avec un gestionnaire
de fenêtres interne (fenêtres `BrowserWindow` sans cadre) et un pont IPC typé.

## Conséquences

**Positives**

- Le rendu CSS donne le Mica, l'acrylique, les rayons et les animations sans
  écrire de code graphique bas niveau.
- Une seule base de code pour la coquille et les applications L11.
- Itération rapide : rechargement à chaud, DevTools, tests DOM mesurables.
- Compétences web largement disponibles pour contribuer.

**Négatives**

- Empreinte mémoire plus élevée qu'un panneau GTK (< 60 Mo) : ~200–300 Mo.
- Le démarrage à froid est plus lent ; il faut soigner le préchargement.
- Electron n'est pas un compositeur : la transparence dépend de picom sous X11.
- Mises à jour de sécurité d'Electron à suivre de près (Chromium embarqué).

**Risques et parades**

| Risque                  | Parade                                                                 |
| ----------------------- | ---------------------------------------------------------------------- |
| Faille dans un renderer | sandbox + contextIsolation + liste blanche IPC                         |
| Perte de fluidité       | animations GPU, `backgroundThrottling: false` uniquement sur le bureau |
| Dépendance à Electron   | isoler l'interface dans `packages/ui` pour permettre un portage GTK/Qt |

## Alternatives écartées

- **Extensions GNOME** : impossible d'atteindre la fidélité demandée (barre
  centrée, fenêtres, menus) sans forker le shell ; dépendance à une version.
- **WM natif en C** : coût de développement très élevé, pas de CSS, pas d'écosystème.
- **Tauri** : fenêtres multiples et transparence par fenêtre insuffisamment
  maîtrisées ; WebView système hétérogène sur Debian.

## Références

- `apps/desktop-shell/src/main/window-manager.ts`
- `docs/ARCHITECTURE.md`
