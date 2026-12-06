# Journal des changements

Format : [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/), versionnage
[SemVer](https://semver.org/lang/fr/).

## [Non publié]

### À venir

- Session X11 + autostart de la coquille dans l'image Debian.
- Installateur Calamares.

## [0.2.0] — en cours

### Ajouté

- Iconographie **Fluent System Icons** (MIT) synchronisée par script : glyphes
  monochromes héritant de la couleur du texte + variantes couleur pour les
  applications ; icônes composées pour le dossier, le terminal et la corbeille.
- Dispositions d'ancrage réelles au survol du bouton Agrandir (demi-écrans,
  large + colonne, quatre quadrants) avec ancrage bas-gauche/bas-droite.
- Icône « Corbeille » sur le bureau, avec sélection.
- Réglages rapides à trois colonnes ; barre de titre et barre des tâches
  affinées (survols, séparateurs, indicateurs d'application).

### Modifié

- `WindowChrome` reçoit un nœud d'icône et un callback `onSnap` (plus de
  couplage aux identifiants d'application).
- Application Paramètres : nouvelles icônes de catégories et de thème.

## [0.1.0] — 2026-02-14

### Ajouté

- Coquille Electron : bureau, barre des tâches centrée, horloge, zone de
  notification, menu Démarrer en acrylique avec recherche.
- Gestionnaire de fenêtres interne : déplacement, redimensionnement, réduire,
  agrandir, fermer, snap gauche/droite/plein écran, coins arrondis, Mica.
- Applications : Fichiers (navigation réelle dans `$HOME`), Paramètres
  (thème clair/sombre, couleur d'accent, fond d'écran), Bloc-notes, Terminal
  (pont pty à venir).
- `packages/tokens` : jetons de design Fluent (couleurs, élévation, mouvement).
- Chaîne de build Debian 13 Trixie via `live-build` (config, listes de paquets,
  hooks, overlay, service systemd `l11-session`).
- CI GitHub Actions : typecheck, lint, build, artefacts ; release ISO.
