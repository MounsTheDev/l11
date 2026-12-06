# Architecture

## Vue d'ensemble

L11 est constitué de **deux couches** qui se construisent séparément :

```
┌─────────────────────────────────────────────────────────────────┐
│  Couche 2 — Coquille graphique (apps/desktop-shell)             │
│  Electron 45 · React 19 · TypeScript · Vite                     │
│                                                                 │
│   processus principal          renderers                        │
│   ├─ fenêtres / WM            ├─ /desk  bureau, taskbar, start  │
│   ├─ IPC typé + liste blanche  ├─ /app/files                     │
│   ├─ réglages persistés        ├─ /app/settings                  │
│   └─ raccourcis (Super, snap)  ├─ /app/notepad                   │
│                                └─ /app/terminal                  │
├─────────────────────────────────────────────────────────────────┤
│  Couche 1 — Système (os/debian)                                 │
│  Debian 13 Trixie · live-build · X11 · openbox · picom          │
│  LightDM autologin · pipewire · NetworkManager · systemd        │
└─────────────────────────────────────────────────────────────────┘
```

**Décision structurante** : la coquille Electron est le bureau. Il n'y a ni
GNOME, ni KDE, ni XFCE. Openbox ne sert qu'à encadrer les applications
tierces ; picom fournit le compositeur nécessaire à la transparence.

## Modèle de processus

```
systemd → lightdm → l11-session (bash)
                         ├─ picom         (compositeur)
                         ├─ openbox       (WM des applis tierces)
                         └─ l11-desktop   (Electron)
                               ├─ BrowserWindow "desk"  (plein écran, toujours en bas)
                               ├─ BrowserWindow "app/files"
                               ├─ BrowserWindow "app/settings"
                               └─ …
```

- Le bureau est une `BrowserWindow` **sans cadre, plein écran, non déplaçable**,
  créée en premier : elle reste donc sous les fenêtres applicatives.
- Chaque application est une `BrowserWindow` **sans cadre et transparente**
  (`transparent: true`) : les coins arrondis et l'effet Mica sont peints en CSS.
- La barre des tâches est **dans** la fenêtre bureau. Le gestionnaire de
  fenêtres réserve sa hauteur (`TASKBAR_HEIGHT = 48`) dans `workArea()` pour
  l'agrandissement et l'ancrage.

## Bureau et menus contextuels

Le bureau est un renderer unique qui empile quatre couches :

1. le fond d'écran (dégradés CSS + vignettage) ;
2. une surface cliquable qui referme les menus volants ;
3. la couche d'icônes (`DesktopIcons`) : grille en colonnes, sélection
   multiple, rectangle de sélection, navigation clavier ;
4. les surfaces flottantes : menu Démarrer, réglages rapides, menus
   contextuels (`ContextMenu`, un composant générique piloté par des données).

`ContextMenu` reçoit `{ x, y, items }` et gère le placement (jamais hors écran),
les sous-menus au survol, la fermeture au clic extérieur et au clavier. Les
actions sont des callbacks : aucune logique métier dans le composant.

L'état des icônes (taille, alignement) vit dans `ShellSettings` côté processus
principal, comme le thème : il survit aux redémarrages et se propage à toutes
les fenêtres par l'événement `state`.

## IPC et sécurité

| Règle                          | Mise en œuvre                                                                |
| ------------------------------ | ---------------------------------------------------------------------------- |
| Pas de Node dans les renderers | `nodeIntegration: false`, `sandbox: true`, `contextIsolation: true`          |
| Surface minimale               | `src/preload/index.ts` expose uniquement `window.l11`                        |
| Canaux figés                   | `src/shared/ipc.ts` — liste blanche, aucun canal dynamique                   |
| Validation                     | `src/main/ipc.ts` vérifie l'expéditeur (`isTrustedWebContents`) et les types |
| Filesystem                     | `src/main/fs.ts` : `realpath`, racines autorisées, 800 entrées max           |
| Navigation                     | `will-navigate` et `setWindowOpenHandler` bloquent tout sauf dev/`file://`   |
| Root interdit                  | la coquille refuse de tourner en uid 0 (`L11_ALLOW_ROOT=1` pour tester)      |

Le catalogue d'applications (`src/main/apps.ts`) est la seule source de vérité
pour les identifiants ; un identifiant inconnu est refusé côté main.

## Contrat d'état

`ShellState` (`src/shared/types.ts`) est poussé par le main à **toutes** les
fenêtres à chaque changement (ouverture, fermeture, focus, réglage) :

```ts
{ settings, windows[], apps[], platform, hostname, username }
```

Le bureau et les fenêtres applicatives dérivent leur rendu de cet état : il n'y
a pas de store partagé côté renderer, donc pas de désynchronisation possible.

## Jetons de design

`packages/tokens` porte les couleurs, rayons, ombres et durées d'animation
(thème clair/sombre, rampe d'accent calculée comme WinUI). Aucun composant ne
doit écrire une couleur en dur : les tests visuels s'appuient sur ces variables.

## Ce que la coquille ne fait pas (encore)

- Elle ne gère pas le focus inter-applications au niveau X11 (c'est openbox).
- Pas de `pty` réel dans le Terminal (IPC à ajouter en v0.3).
- Pas d'écriture disque depuis le Bloc-notes ni de création de fichiers depuis
  le menu « Nouveau » (v0.3).
- Pas de multi-écrans complet : les fenêtres s'ouvrent sur l'écran du curseur,
  le bureau reste sur l'écran principal.

Voir [ROADMAP.md](ROADMAP.md) et les [ADR](adr/).
