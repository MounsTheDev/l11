#!/usr/bin/env bash
# Installe L11 dans le menu d'applications du système hôte (GNOME/KDE/Xfce).
#
# Usage :  bash scripts/install-launcher.sh [--remove]
#
# Crée, pour l'utilisateur courant uniquement (aucun root) :
#   ~/.local/bin/l11-desktop-launch          lanceur (préfère le build packagé)
#   ~/.local/share/applications/l11.desktop  entrée du menu d'applications
#   ~/.local/share/icons/hicolor/512x512/apps/l11.png
#
# Pour l'image Debian, l'entrée est fournie par le hook live-build : ne pas
# confondre les deux installations.
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP_DIR="$ROOT/apps/desktop-shell"
BIN_DIR="${XDG_BIN_HOME:-$HOME/.local/bin}"
APPS_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
ICON_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/icons/hicolor/512x512/apps"
STATE_DIR="${XDG_STATE_HOME:-$HOME/.local/state}/l11"
ENTRY="$APPS_DIR/l11.desktop"
LAUNCHER="$BIN_DIR/l11-desktop-launch"

log() { printf '\033[1;34m[l11]\033[0m %s\n' "$*"; }

if [ "${1:-}" = "--remove" ]; then
  rm -f "$ENTRY" "$LAUNCHER" "${ICON_DIR}/l11.png"
  command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database "$APPS_DIR" >/dev/null 2>&1 || true
  log "entrée L11 retirée du menu d'applications"
  exit 0
fi

[ -d "$APP_DIR" ] || { echo "dépôt introuvable : $APP_DIR" >&2; exit 1; }
mkdir -p "$BIN_DIR" "$APPS_DIR" "$ICON_DIR" "$STATE_DIR"

# --- 1. Lanceur ---------------------------------------------------------------
cat > "$LAUNCHER" <<LAUNCHER_EOF
#!/usr/bin/env bash
# Lanceur L11 généré par scripts/install-launcher.sh
set -u
APP_DIR="$APP_DIR"
LOG="$STATE_DIR/launcher.log"
mkdir -p "$STATE_DIR"

# Préférer le build packagé (asar) s'il est à jour, sinon le build de
# production, sinon l'erreur explicite.
PACKAGED="\$APP_DIR/release/linux-unpacked/l11-desktop"
ASAR="\$APP_DIR/release/linux-unpacked/resources/app.asar"
DEV_ENTRY="\$APP_DIR/out/main/index.js"
ELECTRON_BIN="\$APP_DIR/../../node_modules/.bin/electron"

newer() { [ -f "\$1" ] && [ -f "\$2" ] && [ "\$1" -nt "\$2" ]; }

if [ -x "\$PACKAGED" ] && { [ ! -f "\$DEV_ENTRY" ] || ! newer "\$DEV_ENTRY" "\$ASAR"; }; then
  TARGET=("\$PACKAGED")
elif [ -x "\$ELECTRON_BIN" ] && [ -f "\$DEV_ENTRY" ]; then
  TARGET=("\$ELECTRON_BIN" "\$APP_DIR")
else
  TARGET=()
fi

if [ \${#TARGET[@]} -eq 0 ]; then
  echo "L11 n'est pas construit. Lancez : npm run build (dans $ROOT)" >&2
  exit 1
fi

# Wayland si la session en fournit un (transparence gérée par le compositeur),
# sinon X11/XWayland.
if [ -n "\${WAYLAND_DISPLAY:-}" ]; then
  PLATFORM=(--ozone-platform-hint=auto --enable-features=WaylandWindowDecorations)
else
  PLATFORM=(--ozone-platform=x11)
fi

echo "--- \$(date -Is) lancement : \${TARGET[*]} \${PLATFORM[*]}" >> "\$LOG"
exec "\${TARGET[@]}" "\${PLATFORM[@]}" "\$@" >> "\$LOG" 2>&1
LAUNCHER_EOF
chmod 0755 "$LAUNCHER"

# --- 2. Icône -----------------------------------------------------------------
ICON_SRC=""
for candidate in "$APP_DIR/build/icon.png" "$ROOT/packages/ui/src/icons/fluent/appFiles.svg"; do
  [ -f "$candidate" ] && ICON_SRC="$candidate" && break
done
if [ -n "$ICON_SRC" ]; then
  cp "$ICON_SRC" "${ICON_DIR}/l11.png"
else
  log "attention : aucune icône trouvée, l'entrée utilisera l'icône par défaut"
fi

# --- 3. Entrée du menu --------------------------------------------------------
cat > "$ENTRY" <<DESKTOP_EOF
[Desktop Entry]
Type=Application
Version=1.0
Name=L11
GenericName=Bureau L11
Comment=Bureau Electron inspiré de Windows 11 (Debian 13 Trixie)
Exec=$LAUNCHER %U
TryExec=$LAUNCHER
Icon=l11
Terminal=false
Categories=System;DesktopSettings;Utility;
Keywords=bureau;desktop;shell;l11;windows;
StartupNotify=true
StartupWMClass=org.l11.desktop
Actions=window;settings;terminal;

[Desktop Action window]
Name=Nouvelle fenêtre
Exec=$LAUNCHER

[Desktop Action settings]
Name=Paramètres
Exec=$LAUNCHER settings

[Desktop Action terminal]
Name=Terminal
Exec=$LAUNCHER terminal
DESKTOP_EOF
chmod 0644 "$ENTRY"

# --- 4. Caches ----------------------------------------------------------------
command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database "$APPS_DIR" >/dev/null 2>&1 || true
command -v gtk-update-icon-cache >/dev/null 2>&1 && gtk-update-icon-cache -f -t "${XDG_DATA_HOME:-$HOME/.local/share}/icons/hicolor" >/dev/null 2>&1 || true

log "entrée installée : $ENTRY"
log "lanceur          : $LAUNCHER"
log "icône            : ${ICON_DIR}/l11.png"
log "L11 apparaît maintenant dans le menu d'applications (cherchez « L11 »)."
