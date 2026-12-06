# Contribuer à L11

Merci de votre intérêt ! Ce dépôt construit à la fois une **application de
bureau Electron** et une **image système Debian**. Les deux parties ont des
exigences différentes, lisez la section qui vous concerne.

## 1. Mise en place

```bash
git clone <url-du-depot> l11 && cd l11
npm install            # workspaces npm (apps/*, packages/*)
npm run dev            # la coquille Electron
npm run typecheck
npm run lint
```

Prérequis : Node.js ≥ 22, npm ≥ 10, Linux avec X11 ou Wayland (XWayland) pour
tester la coquille. Pour construire l'ISO : Debian/Ubuntu + `live-build`,
`debootstrap`, `xorriso`, ou simplement Docker.

## 2. Organisation

- `apps/desktop-shell/src/main` — processus principal : fenêtres, IPC, session.
- `apps/desktop-shell/src/preload` — pont sécurisé (`contextBridge`).
- `apps/desktop-shell/src/renderer` — React, aucune API Node directe.
- `packages/tokens` — toute valeur de design (couleur, rayon, durée) doit venir
  d'ici ; pas de valeur magique dans les composants.
- `os/debian` — tout ce qui touche au système (paquets, hooks, units systemd).

## 3. Règles techniques

1. **Sécurité Electron** : `contextIsolation: true`, `nodeIntegration: false`,
   `sandbox: true`. Toute capacité exposée passe par un canal IPC nommé,
   validé côté main (liste blanche, contrôle de type, chemins normalisés).
2. **Pas d'asset propriétaire.** Aucune police, icône, image ou son extrait de
   Windows. Utiliser `@fluentui/system-icons` (MIT), Inter, Noto Sans.
3. **Accessibilité** : tout contrôle interactif est focusable au clavier, a un
   `aria-label`, et respecte `prefers-reduced-motion` et
   `prefers-contrast: more`.
4. **Tokens** : les couleurs passent par des variables CSS définies dans
   `packages/tokens` (clair/sombre, accent dynamique).
5. **Icônes** : jamais de PNG importé à la main. Ajoutez la référence dans
   `scripts/sync-fluent-icons.mjs` puis `npm run icons` ; les SVG générés sont
   committés avec le manifeste.
6. **Pas de régression de perf** : la coquille doit rester sous ~4 % CPU au
   repos et sous 250 Mo de RSS au démarrage.

## 4. Commits

Format Conventional Commits, portée = zone concernée :

```
feat(shell): ajouter les snap layouts au survol de l'agrandir
fix(wm): corriger la restauration après désagrandissement
build(iso): épingler la version de live-build
docs(adr): ADR-0002 sur le choix d'Electron
```

Types acceptés : `feat`, `fix`, `perf`, `refactor`, `docs`, `test`, `build`,
`ci`, `chore`, `style`, `revert`.

## 5. Pull requests

- Une PR = un sujet. Décrivez le **quoi** et le **pourquoi**, ajoutez des
  captures pour tout changement visuel.
- `npm run typecheck && npm run format:check && npm run build` doit passer.
- `npm run test:e2e` (headless, ~25 s) doit rester vert : tout nouveau
  comportement visible s'accompagne d'une vérification dans
  `scripts/shell-e2e.mjs`.
- Les changements de comportement système (session, trames, permissions)
  exigent un ADR dans `docs/adr/`.

## 6. Signaler un problème de sécurité

Voir [SECURITY.md](SECURITY.md). Ne créez pas d'issue publique pour une
vulnérabilité.

## 7. Code de conduite

Ce projet suit le [Contributor Covenant](CODE_OF_CONDUCT.md) v2.1.
