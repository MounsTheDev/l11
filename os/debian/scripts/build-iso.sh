#!/usr/bin/env bash
# Construit l'ISO L11 (Debian 13 Trixie) avec live-build.
#
# Prérequis : Debian/Ubuntu, paquets live-build, debootstrap, xorriso, mtools,
#             dosfstools, squashfs-tools, système de fichiers ext4 supporté.
# Démarrage rapide :  sudo bash os/debian/scripts/build-iso.sh
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
BUILD="$ROOT/os/debian/live-build"
STAGE="$ROOT/os/debian/stage"
SHELL_DIR="$ROOT/apps/desktop-shell"

log() { printf '\033[1;34m[l11]\033[0m %s\n' "$*"; }
die() { printf '\033[1;31m[l11] erreur:\033[0m %s\n' "$*" >&2; exit 1; }

if [ "$(id -u)" -ne 0 ]; then
  die "live-build doit tourner en root (utilisez sudo)."
fi

for bin in lb debootstrap xorriso mksquashfs; do
  command -v "$bin" >/dev/null 2>&1 || die "outil manquant : $bin (apt install live-build xorriso squashfs-tools)"
done

# --- 1. Coquille -----------------------------------------------------------------
log "préparation de la coquille Electron"
mkdir -p "$STAGE"

if [ "${L11_SKIP_SHELL_BUILD:-0}" = "1" ]; then
  log "construction de la coquille ignorée (L11_SKIP_SHELL_BUILD=1)"
elif command -v npm >/dev/null 2>&1 && [ -d "$SHELL_DIR/node_modules" ]; then
  ( cd "$ROOT" && npm run build )
  ( cd "$SHELL_DIR" && npx electron-builder --linux dir --publish never --config electron-builder.yml )
  rm -rf "$STAGE/opt/l11"
  mkdir -p "$STAGE/opt"
  cp -a "$SHELL_DIR/release/linux-unpacked" "$STAGE/opt/l11"
else
  log "npm indisponible : utilisation de $STAGE/opt/l11 s'il existe"
fi

# Les artefacts téléchargés depuis la CI (zip) perdent le bit exécutable.
if [ -d "$STAGE/opt/l11" ]; then
  chmod -R a+rX "$STAGE/opt/l11"
  for bin in l11-desktop chrome-sandbox chrome_crashpad_handler; do
    [ -f "$STAGE/opt/l11/$bin" ] && chmod 0755 "$STAGE/opt/l11/$bin"
  done
fi

if [ ! -x "$STAGE/opt/l11/l11-desktop" ]; then
  if [ "${L11_ALLOW_MISSING_SHELL:-0}" = "1" ]; then
    log "ATTENTION : coquille absente, ISO produite sans bureau (mode test)"
  else
    die "coquille absente de $STAGE/opt/l11.
     Construisez-la d'abord :  npm run dist:linux -w @l11/desktop-shell
     ou autorisez une ISO incomplète : L11_ALLOW_MISSING_SHELL=1"
  fi
fi

# --- 2. Overlay ------------------------------------------------------------------
INCLUDES="$BUILD/config/includes.chroot"
rm -rf "$INCLUDES/opt/l11"
if [ -d "$STAGE/opt/l11" ]; then
  mkdir -p "$INCLUDES/opt"
  cp -a "$STAGE/opt/l11" "$INCLUDES/opt/l11"
  chmod -R a+rX "$INCLUDES/opt/l11"
  for bin in l11-desktop chrome-sandbox chrome_crashpad_handler; do
    [ -f "$INCLUDES/opt/l11/$bin" ] && chmod 0755 "$INCLUDES/opt/l11/$bin"
  done
  log "coquille copiée dans l'overlay ($(du -sh "$INCLUDES/opt/l11" | cut -f1))"
fi

# --- 3. live-build ---------------------------------------------------------------
log "configuration live-build (Debian trixie)"
cd "$BUILD"
rm -rf config/binary config/bootstrap config/chroot config/common config/source
bash auto/config

log "construction de l'image (peut prendre 20–40 min)"
lb build

ISO="$(find "$BUILD" -maxdepth 1 -name '*.iso' -printf '%f\n' | head -1)"
if [ -z "$ISO" ]; then
  die "aucune ISO produite — consulter build.log dans $BUILD"
fi

log "ISO prête : $BUILD/$ISO ($(du -h "$BUILD/$ISO" | cut -f1))"
sha256sum "$BUILD/$ISO" | tee "$BUILD/$ISO.sha256"
