# ADR-0002 — Session X11 + openbox + picom

- **Statut** : accepté
- **Date** : 2026-02-14
- **Décideurs** : mainteneurs L11

## Contexte

La coquille Electron a besoin d'un serveur d'affichage, d'un gestionnaire de
fenêtres pour les applications tierces (Firefox, visionneuses) et d'un
compositeur pour la transparence des fenêtres. Debian 13 propose Wayland
(GNOME), X11, et des compositeurs légers (`labwc`, `sway`, `weston`).

## Décision

Session **X11** avec :

- **Xorg** (pilotes `xserver-xorg-video-all`),
- **openbox** comme gestionnaire de fenêtres minimal (marges réservant la barre),
- **picom** comme compositeur (flou, ombres, transparence),
- **LightDM** en autologin sur la session `l11`.

## Conséquences

**Positives**

- Transparence par fenêtre (`transparent: true`) fiable et éprouvée.
- picom fournit le flou d'arrière-plan nécessaire à l'acrylique.
- openbox est léger (~5 Mo RSS), configurable en XML, sans bureau concurrent.
- Compatibilité maximale avec les applications existantes.

**Négatives**

- X11 n'offre pas de mise à l'échelle fractionnaire propre ; prévoir 100/200 %.
- picom est un maillon fragile (démarrage, VSync, GPU Intel/AMD).
- X11 est en maintenance : migration Wayland nécessaire à moyen terme.

**Parades**

- `l11-session` tolère l'absence de picom (transparence désactivée).
- Réglage `transparency: false` exposé dans Paramètres.
- ADR de migration Wayland (wlroots/labwc + `swaybg` + protocole
  `ext-background-effect-v1`) prévu en v0.4.

## Alternatives écartées

- **GNOME/Wayland** : impossible de remplacer complètement le shell sans forker.
- **labwc + Wayland** : flou d'arrière-plan dépendant de protocoles non
  finalisés ; Electron sous Wayland n'a pas d'équivalent Mica fiable aujourd'hui.
- **cage (kiosque)** : aucune fenêtre tierce possible, donc pas un bureau.
