# Construire L11

Deux chaînes indépendantes : la **coquille** (Node/Electron) et l'**image**
Debian (live-build). En développement, on n'a besoin que de la première.

## 0. Prérequis

| Usage            | Outils                                                                                                |
| ---------------- | ----------------------------------------------------------------------------------------------------- |
| Coquille         | Node ≥ 22, npm ≥ 10, session X11/Wayland                                                              |
| Image            | Debian/Ubuntu, `live-build`, `debootstrap`, `xorriso`, `squashfs-tools`, `mtools`, `dosfstools`, root |
| Sans hôte Debian | Docker (script conteneurisé)                                                                          |

```bash
npm install
```

## 1. Développement de la coquille

```bash
npm run dev        # electron-vite dev, HMR sur le renderer
npm run typecheck
npm run build
```

Sous GNOME/KDE, la touche **Super seule** est capturée par la session hôte.
Utilisez `Ctrl + Échap` ou `Super + Espace` (raccourcis globaux enregistrés par
la coquille) pour ouvrir le menu Démarrer.

Variables utiles :

| Variable                    | Effet                                                  |
| --------------------------- | ------------------------------------------------------ |
| `L11_ALLOW_ROOT=1`          | autorise l'exécution en root (conteneur de test)       |
| `L11_SKIP_SHELL_BUILD=1`    | n'essaie pas de reconstruire la coquille pendant l'ISO |
| `L11_ALLOW_MISSING_SHELL=1` | produit une ISO sans coquille (test de la chaîne)      |

## 2. Paquet Debian de la coquille

```bash
npm run dist:linux -w l11-desktop
# -> apps/desktop-shell/release/l11-desktop_0.1.0_amd64.deb
# -> apps/desktop-shell/release/linux-unpacked/ (arborescence /opt/l11)
```

`linux-unpacked` est l'entrée utilisée par l'ISO : elle contient le binaire
`l11-desktop`, les ressources et `chrome-sandbox`.

## 2 bis. Entrée dans le menu d'applications de l'hôte

Pour retrouver L11 dans le menu de la machine de développement :

```bash
bash scripts/install-launcher.sh
# -> ~/.local/share/applications/l11.desktop
# -> ~/.local/bin/l11-desktop-launch (journal : ~/.local/state/l11/launcher.log)
```

Le lanceur préfère `release/linux-unpacked` s'il est plus récent que `out/`,
sinon il démarre `out/` avec l'Electron local. Après une modification du code,
`npm run build` suffit : l'entrée du menu reste la même.

## 3. Image ISO

```bash
# 1) coquille
npm run dist:linux -w l11-desktop

# 2) image (root requis)
sudo bash os/debian/scripts/build-iso.sh

# ou tout dans un conteneur Debian 13
L11_SKIP_SHELL_BUILD=1 bash os/debian/scripts/build-iso-docker.sh
```

Sortie : `os/debian/live-build/l11-trixie-amd64.iso` + `.sha256`.

Tester sans graver :

```bash
qemu-system-x86_64 -m 4096 -enable-kvm \
  -cdrom os/debian/live-build/l11-trixie-amd64.iso \
  -boot d -vga std
```

Pour une clé USB : `dd if=…iso of=/dev/sdX bs=4M status=progress oflag=sync`
(BIOS et UEFI sont supportés par l'hybride).

## 4. Ce que fait l'image

1. `auto/config` : `lb config` pour trixie, amd64, hybride, zones
   `main contrib non-free non-free-firmware`.
2. Listes de paquets : `l11-base` (noyau, live-boot, amorçage) et
   `l11-desktop` (Xorg, openbox, picom, LightDM, pipewire, polices).
3. `includes.chroot` : session `l11.desktop`, `/usr/local/bin/l11-session`,
   configuration openbox/picom, autologin LightDM.
4. Hook `0100-l11-setup.hook.chroot` : identité (`/etc/os-release`), utilisateur
   `l11`, installation de `/opt/l11`, activation de LightDM, nettoyage.
5. `lb build` : squashfs + ISO hybride.

> ⚠️ Le hook supprime `/usr/share/doc/*` pour gagner de la place. Si vous
> déboguez un paquet, commentez cette ligne.

## 5. Dépannage

| Symptôme                        | Cause probable           | Correctif                                                |
| ------------------------------- | ------------------------ | -------------------------------------------------------- |
| Écran noir après LightDM        | `l11-desktop` absent     | vérifier `/opt/l11` dans l'ISO, relancer l'étape 2       |
| Fenêtres sans transparence      | picom non démarré        | `picom --config /etc/xdg/l11/picom.conf` dans la session |
| `lb build` échoue sur apt       | miroir indisponible      | `--mirror-bootstrap` dans `auto/config`                  |
| Coins noirs autour des fenêtres | compositeur absent (X11) | activer picom ou `transparency: false` dans les réglages |
| Pas de son                      | pipewire non démarré     | `systemctl --user status pipewire`                       |
