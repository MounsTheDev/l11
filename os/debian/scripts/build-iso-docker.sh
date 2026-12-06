#!/usr/bin/env bash
# Construit l'ISO dans un conteneur Debian 13, sans polluer l'hôte.
# La coquille doit être construite avant (ou fournie via L11_SKIP_SHELL_BUILD=1).
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
IMAGE="${L11_BUILD_IMAGE:-debian:trixie}"

if ! command -v docker >/dev/null 2>&1; then
  echo "[l11] docker requis" >&2
  exit 1
fi

echo "[l11] conteneur $IMAGE"
docker run --rm --privileged \
  -v "$ROOT:/src" \
  -w /src \
  -e L11_SKIP_SHELL_BUILD="${L11_SKIP_SHELL_BUILD:-0}" \
  -e L11_ALLOW_MISSING_SHELL="${L11_ALLOW_MISSING_SHELL:-0}" \
  "$IMAGE" bash -lc '
    set -e
    apt-get update
    apt-get install -y --no-install-recommends \
      live-build debootstrap xorriso squashfs-tools mtools dosfstools \
      syslinux syslinux-common isolinux grub-efi-amd64-bin \
      ca-certificates file
    bash os/debian/scripts/build-iso.sh
  '
