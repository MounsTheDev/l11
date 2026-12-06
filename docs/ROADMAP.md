# Feuille de route

Objectif : une distribution utilisable au quotidien, dont le bureau est
visuellement et ergonomiquement cohérent avec Windows 11, sans réutiliser un
seul asset propriétaire.

## v0.1 — Coquille de bureau (fait)

- [x] Bureau plein écran, barre des tâches centrée, horloge, zone de notification
- [x] Menu Démarrer acrylique : recherche, épinglés, recommandé, alimentation
- [x] Paramètres rapides (Wi-Fi, Bluetooth, mode avion, économie, thème)
- [x] Fenêtres : glissement, réduire, agrandir/restaurer, fermer, snap gauche/droite/haut
- [x] Mica/acrylique, coins arrondis, ombres, thème clair/sombre, accent dynamique
- [x] Applications : Fichiers (FS réel), Paramètres, Bloc-notes, Terminal (démo)
- [x] IPC typé + liste blanche, sandbox, refus du root
- [x] Chaîne ISO live-build (Debian 13), session X11 + openbox + picom
- [x] CI, modèles d'issues/PR, ADR, licence, NOTICE

## v0.2 — Bureau complet (fait)

- [x] Menu Démarrer : Toutes les applications (A→Z, liste/grille), recherche clavier
- [x] Bureau : grille en colonnes, 3 tailles d'icônes, alignement
- [x] Sélection : clic, Ctrl+clic, rectangle, clavier, Entrée, Maj+F10
- [x] Menu contextuel du bureau, des icônes et de la barre des tâches
- [x] Icônes système + ouverture d'une application sur un chemin
- [x] Épingler / détacher une application (tuile, liste, barre des tâches)
- [x] Tests bout en bout headless (Xvfb + CDP) et job CI dédié

## v0.3 — Intégration système

- [ ] Écriture disque du Bloc-notes (`fs:write` avec confirmation) et récents
- [ ] Terminal réel : `node-pty` + shells, onglets, copier/coller
- [ ] Corbeille, presse-papiers partagé, glisser-déposer fichiers
- [ ] Effets Mica réels via picom (teinte du fond d'écran) au lieu d'un fond translucide
- [ ] Centre de notifications et calendrier
- [ ] Multi-écrans : barre des tâches par écran, fenêtres ancrées à l'écran d'origine
- [ ] `systemd --user` : gestion de la luminosité, du son et de la batterie via UPower
- [ ] Détection de session : `L11_SESSION=1` pour activer le mode kiosque (pas de sortie)
- [ ] Empaquetage `.deb` signé et dépôt APT `l11.sources`

## v0.3 — ISO installable

- [ ] Calamares : partitionnement, utilisateur, fuseau, langue, GRUB
- [ ] Amorçage UEFI signé (shim) et Secure Boot
- [ ] Persistance live optionnelle
- [ ] Image ARM64 (Pinebook, Raspberry Pi 5) — expérimental
- [ ] Réduction de la taille de l'ISO sous 1,6 Go

## v0.4 — Vie du produit

- [ ] Mises à jour OTA : `l11-updater` (delta du paquet coquille)
- [ ] Mode tablette (barre des tâches tactile, gestes)
- [ ] Thèmes et fonds d'écran communautaires, sans asset propriétaire
- [ ] Accessibilité : lecteur d'écran (AT-SPI), contraste élevé, taille de texte
- [ ] Localisation : fr, en, es, de, ar

## Non-objectifs

- Exécuter des binaires Windows : ce n'est pas un clone de l'API Win32.
- Reproduire une identité visuelle déposée : logos, polices et sons Windows
  restent hors du dépôt (voir [LEGAL.md](LEGAL.md)).
- Remplacer systemd, X11/Wayland ou le noyau Debian.

## Priorités de contribution

1. Bugs de gestion de fenêtres (focus, snap, restauration).
2. Performance : temps de démarrage de la session, mémoire de la coquille.
3. Accessibilité clavier et lecteurs d'écran.
4. Applications manquantes (visionneuse d'images, calculatrice, éditeur de texte riche).
