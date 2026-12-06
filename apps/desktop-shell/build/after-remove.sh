#!/bin/bash
# Désinstallation du paquet Debian L11.
set -e

rm -f /usr/bin/l11-desktop

if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database /usr/share/applications >/dev/null 2>&1 || true
fi
