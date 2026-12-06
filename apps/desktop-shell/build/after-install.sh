#!/bin/bash
# Post-installation du paquet Debian L11.
# electron-builder installe l'application dans /opt/L11 ; on expose le binaire
# dans le PATH pour la session (l11-session lance `l11-desktop`).
set -e

ln -sfn /opt/L11/l11-desktop /usr/bin/l11-desktop

if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database /usr/share/applications >/dev/null 2>&1 || true
fi

if command -v gtk-update-icon-cache >/dev/null 2>&1; then
  gtk-update-icon-cache -f -t /usr/share/icons/hicolor >/dev/null 2>&1 || true
fi

echo "L11 installé : lancez « l11-desktop » ou choisissez la session « L11 »."
