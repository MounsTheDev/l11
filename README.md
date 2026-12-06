# L11 — un bureau Linux qui parle Windows 11

[![CI](https://github.com/MounsTheDev/l11/actions/workflows/ci.yml/badge.svg)](https://github.com/MounsTheDev/l11/actions/workflows/ci.yml)
[![Licence : MIT](https://img.shields.io/badge/licence-MIT-blue.svg)](LICENSE)
[![Debian 13](https://img.shields.io/badge/base-Debian%2013%20Trixie-A81D33.svg)](https://www.debian.org/)
[![Electron](https://img.shields.io/badge/shell-Electron%2045-47848F.svg)](https://www.electronjs.org/)

Distribution Linux basée sur **Debian 13 « Trixie »** dont l'environnement de
bureau est une **coquille Electron** reproduisant l'ergonomie et l'esthétique de
Windows 11 : barre des tâches centrée, menu Démarrer en acrylique, fenêtres à
coins arrondis avec effet Mica, snap layouts, centre de notifications.

> ⚠️ Projet indépendant, **sans aucune affiliation avec Microsoft**. Le dépôt ne
> distribue aucun asset propriétaire (police Segoe, images, icônes Windows).
> Voir [NOTICE](NOTICE) et [docs/LEGAL.md](docs/LEGAL.md).

## État du projet

| Brique                                                              | État            |
| ------------------------------------------------------------------- | --------------- |
| Coquille Electron (barre des tâches, menu Démarrer, fenêtres, snap) | ✅ v0.1         |
| Applications L11 (Fichiers, Paramètres, Bloc-notes, Terminal)       | 🚧 v0.1 partiel |
| Session X11 + autostart, intégration système Debian                 | 🚧 v0.2         |
| Image ISO live-build amorçable (BIOS + UEFI)                        | 🚧 v0.3         |
| Installateur Calamares, mises à jour OTA                            | ⬜ v0.4         |

## Démarrage rapide (mode développement)

```bash
git clone https://github.com/MounsTheDev/l11 && cd l11
npm install
npm run dev          # lance la coquille sur votre machine, sans toucher au système
```

Raccourcis utiles en dev :

| Touche            | Action                        |
| ----------------- | ----------------------------- |
| `Super`           | menu Démarrer                 |
| `Super + ←/→/↑/↓` | snap de la fenêtre active     |
| `Alt + F4`        | fermer la fenêtre active      |
| `Ctrl + Maj + I`  | DevTools de la fenêtre active |

## Construire l'ISO

```bash
# Hôte Debian/Ubuntu avec droits root, ou :
npm run iso:docker     # build reproductible dans un conteneur Debian 13
# sortie : os/debian/live-build/output/*.iso
```

Détails : [docs/BUILD.md](docs/BUILD.md).

> Reprise de session / état détaillé du projet : [docs/ETAT-PROJET.md](docs/ETAT-PROJET.md).

## Installer L11 dans le menu d'applications de votre Linux

L'entrée du menu Démarrer de L11 ne sert qu'à l'intérieur de L11. Pour lancer
la coquille depuis **GNOME / KDE / Xfce** de votre machine :

```bash
bash scripts/install-launcher.sh            # ajoute « L11 » au menu (utilisateur, sans root)
bash scripts/install-launcher.sh --remove   # retire l'entrée
```

Cela crée `~/.local/share/applications/l11.desktop`, l'icône, et un lanceur
`~/.local/bin/l11-desktop-launch` qui utilise le build packagé s'il est à jour,
sinon `out/` + l'Electron local. Actions rapides : _Nouvelle fenêtre_,
_Paramètres_, _Terminal_. Un second lancement réactive la fenêtre existante.

## Retours avec capture (F2)

`F2` (ou clic droit sur le bureau → _Signaler un problème_) ouvre une
superposition : on sélectionne une zone, on écrit un commentaire, _Envoyer_.

Chaque retour produit deux fichiers dans **`~/Images/L11-feedback/`** :

```
20261206-114501.png    la zone sélectionnée
20261206-114501.json   commentaire, région, taille d'écran, réglages, versions
```

Le mode kiosque reste intact : la capture se ferme avec `Échap` ou _Annuler_.
Aucune donnée n'est envoyée sur le réseau.

## Tests

```bash
npm run typecheck
npm run test:e2e     # headless : Xvfb + Electron piloté par CDP
```

30 vérifications couvrent le bureau, le menu Démarrer, l'épinglage, les menus
contextuels, la sélection et les fenêtres. Détails : [docs/TESTING.md](docs/TESTING.md).

## Arborescence

```
apps/desktop-shell/   processus principal Electron + interface React
packages/tokens/      jetons de design (couleurs, rayons, ombres, mouvement)
packages/ui/          composants d'interface partagés (accent, mica, boutons)
os/debian/            live-build : listes de paquets, hooks, overlay, systemd
docs/                 architecture, roadmap, build, légal, ADR
.github/              CI, releases, modèles d'issues et de PR
```

## Contribuer

Lisez [CONTRIBUTING.md](CONTRIBUTING.md) puis [docs/ROADMAP.md](docs/ROADMAP.md).
Les commits suivent [Conventional Commits](https://www.conventionalcommits.org/fr/).

## Licence

Code du projet : **MIT** ([LICENSE](LICENSE)). Les composants tiers conservent
leurs licences respectives ([NOTICE](NOTICE)).
