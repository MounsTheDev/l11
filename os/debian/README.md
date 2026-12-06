# Couche système

Cette arborescence produit l'image Debian 13 « Trixie » dans laquelle la
coquille Electron est le bureau.

```
live-build/
  auto/config                     paramètres `lb config`
  config/package-lists/           paquets installés dans le chroot
  config/includes.chroot/         fichiers copiés dans l'image
    etc/lightdm/…                 autologin sur la session l11
    etc/xdg/openbox/rc.xml        WM des applications tierces
    etc/xdg/l11/picom.conf        compositeur (transparence, flou)
    usr/local/bin/l11-session     script de session
    usr/share/xsessions/l11.desktop
  config/hooks/live/0100-…        identité, utilisateur, installation /opt/l11
scripts/
  build-iso.sh                    build complet (root)
  build-iso-docker.sh             build conteneurisé
stage/opt/l11                     coquille pré-construite (non versionnée)
```

## Enchaînement

1. `npm run dist:linux -w @l11/desktop-shell` → `release/linux-unpacked`.
2. `build-iso.sh` copie cette arborescence dans `stage/opt/l11`, puis dans
   `config/includes.chroot/opt/l11`.
3. `lb config` + `lb build` produisent une ISO hybride BIOS/UEFI.

## Ajouter un paquet

Éditez `config/package-lists/l11-desktop.list.chroot` (un paquet par ligne) et
relancez le build. Évitez `Recommends` inutiles pour garder l'ISO sous 2 Go.

## Identité

`/etc/os-release` est réécrit par le hook : `ID=l11`, `ID_LIKE=debian`.
Les mises à jour Debian restent compatibles (APT pointe sur trixie).

## Limites connues (v0.1)

- Installateur absent : l'ISO est **live uniquement** (Calamares en v0.3).
- Secure Boot non signé : désactivez-le ou utilisez le mode BIOS.
- Pas de persistance live (v0.3).
