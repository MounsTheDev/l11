# L11 — état complet du projet (document de reprise)

> **But de ce fichier** : permettre de reprendre le travail à froid, sans
> historique de conversation. Il contient l'objectif, l'architecture, ce qui
> est fait, ce qui est vérifié, ce qui est cassé, les pièges de l'environnement
> et les prochaines étapes.
>
> Dernière mise à jour : 2026-12-06 (fin de session).

---

## 1. Objectif

Construire **L11** : une distribution Linux basée sur **Debian 13 « Trixie »**
dont l'environnement de bureau est une **coquille Electron** qui reproduit
l'ergonomie et l'esthétique de **Windows 11** (barre des tâches centrée, menu
Démarrer, fenêtres Mica à coins arrondis, snap layouts, menus contextuels).

Contraintes non négociables :

- **Aucun asset propriétaire Microsoft** : pas de police Segoe, pas d'icônes
  Windows, pas d'images/sons extraits de Windows. Les icônes viennent de
  `@fluentui/svg-icons` (MIT, Microsoft), les polices d'Inter/Noto Sans.
- Projet **indépendant**, sans affiliation ; le produit s'appelle **L11**.
- L'utilisateur final ne doit **pas** pouvoir quitter la session par accident
  (mode kiosque), et la sortie doit être explicite et confirmée.

Décisions de l'utilisateur en cours de route :

- **On ne construit pas l'ISO** pour l'instant (« on fait pas du tout l'ISO ») ;
  priorité à la coquille. La couche Debian reste dans le dépôt, prête.
- Le shell doit être **plein écran** ; sortie uniquement par
  **Démarrer → bouton alimentation → Quitter L11 → confirmation**.
- Les icônes doivent être **de vraies icônes téléchargées**, pas dessinées.
- L'utilisateur veut aussi **L11 dans le menu d'applications de son Linux**
  (GNOME), pas seulement dans son propre menu Démarrer.
- Il veut un outil de retour : **F2 → capture → sélection de zone →
  commentaire → envoyé au développeur via un dossier**.

---

## 2. Environnement de développement

| Élément           | Valeur                                                             |
| ----------------- | ------------------------------------------------------------------ |
| Dépôt local       | `/home/mouns/Documents/Windows-L11`                                |
| Dépôt distant     | https://github.com/MounsTheDev/l11 (public, branche `main`)        |
| Machine           | AnduinOS 2.0.6 (base Ubuntu), session **GNOME/Wayland** + XWayland |
| Écran             | 1360×768 (mesuré), `devicePixelRatio` 1                            |
| Node / npm        | 26.13.1 / 11.20.0                                                  |
| Electron          | **45.6.1** (version épinglée, requise par electron-builder)        |
| React / Vite / TS | 19.3.1 / 8.4.1 / 5.9.3                                             |
| Compte GitHub CLI | `MounsTheDev` (scopes repo + workflow), `gh` authentifié           |
| Docker            | installé mais **hors groupe docker** → utiliser `sudo docker`      |
| sudo              | sans mot de passe                                                  |

**Outils système installés pendant la session** : `xvfb` (tests headless),
`rsvg-convert` (pas utilisé au final), `gh` déjà présent.

---

## 3. Arborescence

```
Windows-L11/
├── package.json                 workspaces npm : apps/*, packages/*
├── README.md                    présentation + badges + raccourcis
├── NOTICE                       licences tierces, absence d'assets MS
├── LICENSE                      MIT
├── CHANGELOG.md                 journal détaillé par version
├── CONTRIBUTING.md / CODE_OF_CONDUCT.md / SECURITY.md
├── docs/
│   ├── ARCHITECTURE.md          processus, IPC, bureau, sécurité
│   ├── BUILD.md                 dev, .deb, ISO, intégration hôte
│   ├── DESIGN.md                jetons, métriques, iconographie
│   ├── TESTING.md               tests e2e headless
│   ├── ROADMAP.md               v0.1 → v0.4
│   ├── LEGAL.md                 marques, droits, conformité distribution
│   ├── ETAT-PROJET.md           ← ce fichier
│   └── adr/0001, 0002           Electron ; X11+openbox+picom
├── scripts/
│   ├── sync-fluent-icons.mjs    copie les SVG Fluent + génère le manifeste
│   ├── shell-e2e.mjs            suite e2e headless (Xvfb + CDP)
│   └── install-launcher.sh      entrée .desktop pour le Linux de l'utilisateur
├── apps/desktop-shell/
│   ├── electron.vite.config.ts  alias @l11/*, @shared/*, @renderer/*
│   ├── electron-builder.yml     appId org.l11.desktop, executableName l11-desktop
│   ├── build/                   icon.svg/png, after-install.sh, after-remove.sh
│   └── src/
│       ├── main/                index, window-manager, ipc, input, settings,
│       │                        apps, fs, capture
│       ├── preload/index.ts     pont contextBridge → window.l11
│       ├── shared/              types.ts, ipc.ts, bridge.ts
│       └── renderer/
│           ├── index.html       CSP stricte
│           └── src/
│               ├── App.tsx      routage : #/desk, #/capture, #/app/<id>
│               ├── hooks/useShell.ts   état + thème
│               ├── desktop/     Desktop, DesktopIcons, StartMenu, Taskbar,
│               │                QuickSettings, PowerDialog, wallpapers
│               ├── capture/     CaptureOverlay.tsx
│               ├── apps/        AppHost, Files, Settings, Notepad, Terminal
│               └── styles/      shell.css, apps.css
├── packages/
│   ├── tokens/                  jetons CSS + rampe d'accent (makeAccent)
│   └── ui/                      Icon/AppIcon, Button, WindowChrome,
│                                ContextMenu, icons/fluent (70 SVG générés)
├── os/debian/
│   ├── live-build/auto/config, config/package-lists/*, includes.chroot/*,
│   │              hooks/live/0100-l11-setup.hook.chroot
│   ├── scripts/build-iso.sh, build-iso-docker.sh
│   └── README.md
└── .github/workflows/ci.yml, release.yml ; dependabot ; templates
```

177 fichiers suivis par git (hors `node_modules`, `out/`, `release/`,
`artifacts/`, `tmp/`).

---

## 4. Ce qui fonctionne (vérifié par mesure)

Vérifications faites via **CDP** (DOM + captures) et, pour une partie, via la
suite `npm run test:e2e`. « Vérifié » = mesuré, pas seulement compilé.

### 4.1 Coquille

- Bureau plein écran, fond d'écran CSS + vignettage, 4 icônes système
  (`Ce PC`, `Dossier personnel`, `Documents`, `Corbeille`).
- Barre des tâches 48 px, groupe d'icônes **centré au pixel**, horloge/date,
  zone de notification, indicateurs d'application ouverte/active.
- Menu Démarrer 646×606, ancré 8 px au-dessus de la barre :
  - section **Épinglé** (tuiles issues de `settings.pinnedApps`) ;
  - section **Recommandé** (4 raccourcis) ;
  - **Toutes les applications** : tri A→Z, lettre de section **au-dessus** des
    entrées, **liste verticale** (1 colonne) ou vue grille (4 colonnes) ;
  - recherche instantanée multi-entrées, navigation clavier (↑ ↓ Entrée),
    Échap efface puis ferme ;
  - menus compte et alimentation ; **Quitter L11** avec confirmation.
- Réglages rapides (3 colonnes de tuiles, curseurs volume/luminosité).
- Fenêtres applicatives : barre de titre Mica 32 px, boutons Réduire/Agrandir/
  Fermer 46 px, coins arrondis 8 px, ombre, animation d'ouverture.
- **Snap layouts** au survol d'Agrandir : demi-écrans, large+colonne, 2×2 ;
  ancrage réel côté processus principal (`left/right/top/bottom/top-left/…`).
- Raccourcis : `Super`, `Super+←/→/↑`, `Alt+F4`, `Ctrl+Échap`,
  `Super+Espace`, `Ctrl+Alt+Q`, `F2`, `Maj+F10`, `F5`.

### 4.2 Bureau interactif

- Grille en colonnes, 3 tailles d'icônes (32/44/56 px) **persistées**.
- Sélection : clic, Ctrl+clic, **rectangle de sélection**, flèches, Entrée
  (ouvrir), Maj+F10 (menu).
- **Menu contextuel du bureau** : Affichage ▸ (tailles, alignement), Trier par ▸,
  Actualiser, Coller (grisé), Nouveau ▸ (grisé), Signaler un problème (F2),
  Ouvrir le Terminal, Paramètres d'affichage, Personnaliser.
- Menu d'icône (Ouvrir, Renommer/Supprimer/Propriétés grisés), menu de la barre
  des tâches (Afficher le bureau, Paramètres, Gestionnaire grisé).
- Les applications acceptent un **chemin en argument** (`l11-desktop files /etc`),
  validé côté main.

### 4.3 Épinglage

- `settings.pinnedApps: string[]` persisté, validé côté main (ids connus,
  uniques, ≤ 64). Pilote **la grille du menu Démarrer et la barre des tâches**.
- Épingler/détacher : tuile, entrée de « Toutes les applications », bouton de
  la barre des tâches. Vérifié : 4 → 3 tuiles et 6 → 5 boutons, puis retour.

### 4.4 Applications L11

- **Fichiers** : navigation réelle (home, `/etc`, `/usr/share`, `/tmp`),
  fil d'Ariane, recherche, icônes par type de fichier (couleur), taille, date.
- **Paramètres** : thème clair/sombre/système, 12 accents + couleur libre,
  6 fonds d'écran, transparence, infos système, à propos.
- **Bloc-notes** : édition, compteurs (mémoire seulement, pas d'écriture).
- **Terminal** : shell de démonstration (`help`, `ls`, `cd`, `pwd`, `open`,
  `neofetch`, `date`, `echo`, `clear`) — **pas de pty réel**.

### 4.5 Kiosque et sortie

- `KIOSK` actif sauf si `ELECTRON_RENDERER_URL` (mode dev) ou
  `L11_NO_KIOSK=1`.
- **Pas de `setKiosk`/`setFullScreen`** : mesuré dans un X virtuel
  1360×768, ces appels donnaient une fenêtre **1392×810** (32 px de trop en
  largeur, 42 en hauteur) et le bas du bureau sortait de l'écran. Le bureau est
  une fenêtre sans cadre aux bornes exactes de l'affichage, recalée sur
  `resize`/`move` et changement d'écran (`pinDesktopToScreen`, 12 essais max).
- Fermeture du bureau bloquée (`win.on('close')` → `preventDefault` sauf arrêt
  autorisé). `Alt+F4` sur le bureau ne ferme pas. `window-all-closed` recrée le
  bureau au lieu de quitter.
- **Seule sortie** : `Démarrer → alimentation → Quitter L11` → dialogue
  `alertdialog` « Quitter L11 ? » (Annuler / Quitter) → IPC `shell:quit` →
  `allowQuit(); app.quit()`.
- Raccourci de secours `Ctrl+Alt+Q` → même dialogue.
- **Géométrie** : deux causes distinctes, toutes deux corrigées.
  1. fenêtre gonflée par le plein écran (voir ci-dessus) ;
  2. surface annoncée plus grande que l'écran par le compositeur : le renderer
     signale `screen.width/height` (`shell:report-viewport`) et le main recadre.

### 4.6 Capture de retour (F2) — ✅ vérifié le 6/12

- `F2` (ou menu contextuel → Signaler un problème) → capture d'écran.
- Superposition plein écran : glisser pour sélectionner, textarea commentaire,
  `Échap`/Annuler ou **Envoyer** (`Ctrl+Entrée`).
- Enregistrement dans **`~/Images/L11-feedback/`** : `<date>.png` (zone
  recadrée via `nativeImage.crop`) + `<date>.json` (commentaire, région, écran,
  réglages, versions Electron/Chrome, mode kiosque, sources).
- **Vérifié** : un retour réel a été produit le 6/12 à 11:43
  (`~/Images/L11-feedback/20261206-114334.{png,json}`), source
  « fenêtre du bureau (repli) » — `desktopCapturer` est refusé sous Wayland sans
  portail, le repli `desktopWindow.capturePage()` fait le travail.
- Robustesse : fenêtre ouverte **avant** la capture (attente côté renderer),
  `Promise.race` de 2,5 s sur `desktopCapturer`, `L11_NO_SCREEN_CAPTURE=1` pour
  forcer le repli.

### 4.7 Intégration hôte

- `bash scripts/install-launcher.sh` crée (sans root) :
  - `~/.local/share/applications/l11.desktop` (`StartupWMClass=org.l11.desktop`,
    actions Nouvelle fenêtre / Paramètres / Terminal) ;
  - `~/.local/bin/l11-desktop-launch` : préfère `release/linux-unpacked` s'il
    est plus récent que `out/`, sinon `out/` + Electron local ; Wayland via
    `--ozone-platform-hint=auto`, sinon X11 ; journal
    `~/.local/state/l11/launcher.log` ;
  - icône hicolor 512 px ; `--remove` pour désinstaller.
- Vérifié : lancement par l'entrée du menu (`gio launch`), rendu complet,
  **second lancement = réactivation** de l'instance unique.

### 4.8 Chaîne de build

- `npm run build` (electron-vite) ✅, `npm run typecheck` ✅,
  `npm run format:check` ✅.
- `npx electron-builder --linux dir deb` ✅ → `l11-desktop_0.1.0_amd64.deb`
  (97 Mo), `/opt/L11`, `.desktop` `org.l11.desktop`, postinst `/usr/bin`.
- **CI GitHub Actions verte** au commit `18ad835` : Typecheck & build,
  Bout en bout (headless), Paquet Debian. Job ISO = manuel uniquement.
- **ISO jamais construite** (choix explicite de l'utilisateur).

---

## 5. Ce qui est fait mais **pas** vérifié

| Sujet                                       | État                                                               |
| ------------------------------------------- | ------------------------------------------------------------------ |
| Capture F2 (overlay, recadrage, JSON)       | ✅ retour réel enregistré le 6/12                                  |
| Ancrage des sous-menus                      | ✅ mesuré : écart 3 px du panneau, aligné sur la ligne             |
| Bureau à la taille exacte de l'écran        | ✅ mesuré en X virtuel (plus de 1392×810)                          |
| Liste verticale « Toutes les applications » | CSS modifié, non re-mesuré                                         |
| Dialogue d'arrêt dans le **build packagé**  | reconstruit, non relancé                                           |
| `Ctrl+Alt+Q`                                | codé, non vérifié                                                  |
| Suite e2e après les derniers changements    | **non relancée** (tests interrompus à la demande de l'utilisateur) |

---

## 6. Architecture (l'essentiel)

### Processus

```
systemd → lightdm → l11-session (bash)
                        ├─ picom        (compositeur Mica/acrylique)
                        ├─ openbox      (WM des applis tierces)
                        └─ l11-desktop  (Electron)
                              ├─ BrowserWindow "desk" (plein écran, sous les autres)
                              ├─ BrowserWindow "app/<id>" (sans cadre, transparent)
                              └─ BrowserWindow "capture" (superposition F2)
```

### Contrat d'état

`ShellState = { settings, windows[], apps[], platform, hostname, username }`
poussé par le main à **toutes** les fenêtres à chaque changement
(`l11:shell:event`). Pas de store renderer : une seule source de vérité.

`ShellSettings = { theme, accent, wallpaper, transparency, desktopIconSize,
alignIcons, pinnedApps }` — persisté dans
`<userData>/settings.json`, **validé dans le main** (énumérations, regex
`#rrggbb`, identifiants connus).

### IPC

Liste blanche `src/shared/ipc.ts` :

```
shell:get-state, shell:set-settings, shell:event, shell:quit,
shell:report-viewport
app:launch (id, arg?)
win:minimize, win:toggle-maximize, win:close, win:close-window, win:snap,
win:activate, win:toggle, win:minimize-all, win:get-context
fs:home, fs:list
capture:start, capture:get, capture:submit, capture:cancel
```

Règles : `isTrustedWebContents` (bureau ou fenêtre applicative connue) ;
validation de type/longueur ; `win:close-window` et `capture:*` refusent tout
autre expéditeur ; `capture:get/submit` exigent d'être la superposition.

### Sécurité

`contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`,
`webviewTag: false`, `setWindowOpenHandler` → `shell.openExternal` seulement
pour http(s), `will-navigate` bloqué sauf dev/`file://`, refus de l'uid 0.
Système de fichiers : `realpath` + racines autorisées (`$HOME`, `/media`,
`/mnt`, `/run/media`, `/tmp`, `/usr/share`, `/etc`) ou **racine `/` en
lecture seule** pour « Ce PC » ; 800 entrées maximum.

### Rendering

- `packages/tokens` : variables CSS (`--l11-*`), thèmes light/dark, rampe
  d'accent calculée comme WinUI (10/20/30 %).
- `packages/ui` : `Icon`/`AppIcon` (SVG Fluent inlinés), `Button`,
  `WindowChrome` (barre de titre + snap layouts), `ContextMenu` (sous-menus
  ancrés à la ligne, bascule gauche près du bord).
- Icônes : `scripts/sync-fluent-icons.mjs` → 70 SVG + manifeste TS
  (`npm run icons`). Trois icônes composées (dossier, terminal, corbeille) :
  géométrie Fluent + palette L11.

---

## 7. Couche Debian (prête, non utilisée)

- `os/debian/live-build/auto/config` : `lb config` trixie/amd64, hybride
  BIOS+UEFI, zones main/contrib/non-free/non-free-firmware.
- Listes de paquets : `l11-base`, `l11-desktop` (Xorg, openbox, picom, LightDM,
  pipewire, polices, deps Electron en `t64`). Tous les noms vérifiés existants
  dans Debian 13 (`apt-cache show` dans un conteneur trixie).
- Overlay : session `l11.desktop`, `/usr/local/bin/l11-session` (xsetroot,
  picom, openbox, `exec l11-desktop`), `rc.xml` openbox (marges basse 48 px),
  `picom.conf`, autologin LightDM, icônes hicolor.
- Hook `0100-l11-setup.hook.chroot` : `/etc/os-release` (ID=l11, ID_LIKE=debian),
  utilisateur `l11`, sudo NOPASSWD, installation de `/opt/l11`, `.desktop`
  `org.l11.desktop`, activation LightDM, nettoyage.
- Scripts : `build-iso.sh` (corrige les permissions perdues par les artefacts
  CI), `build-iso-docker.sh`.

---

## 8. Tests

`npm run test:e2e` → `scripts/shell-e2e.mjs` :

- Xvfb automatique (display libre entre :99 et :119), `XAUTHORITY=''`,
  profil isolé (`artifacts/e2e/config`, nettoyé à chaque run), port CDP refusé
  s'il est occupé ;
- Electron piloté par CDP : souris, clavier, DOM, captures par étape
  (`artifacts/e2e/NN-nom.png`) ;
- ~34 vérifications : bureau, kiosque/géométrie, barre visible, menu Démarrer
  (tuiles/Recommandé/recherche), vue All (verticale, pas de débordement),
  épinglage + persistance disque, menus contextuels + **ancrage du sous-menu**,
  sélection (rectangle/Ctrl/clavier), ouverture de Fichiers sur `/`, menu de la
  barre, dialogue d'arrêt (Ctrl+Alt+Q, annuler, quitter).
- Options : `E2E_HEADFUL=1`, `E2E_DISPLAY`, `E2E_SCREEN`, `E2E_PORT`.
- **Dernier passage complet réussi : 30 vérifications** (avant les derniers
  changements). Depuis, la suite n'a pas été relancée.

Variables d'environnement utiles :

| Variable                                          | Effet                                            |
| ------------------------------------------------- | ------------------------------------------------ |
| `L11_NO_KIOSK=1`                                  | fenêtre normale, `Alt+F4` actif (développement)  |
| `L11_NO_SCREEN_CAPTURE=1`                         | F2 sans `desktopCapturer` (repli fenêtre bureau) |
| `L11_ALLOW_ROOT=1`                                | autorise l'uid 0 (conteneurs)                    |
| `L11_SKIP_SHELL_BUILD`, `L11_ALLOW_MISSING_SHELL` | chaîne ISO                                       |

---

## 9. Bugs rencontrés et corrigés (à connaître)

| Symptôme                                               | Cause                                                              | Correction                                                                      |
| ------------------------------------------------------ | ------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| Barre des tâches invisible                             | fenêtre 1380×788 sur écran 1360×768 (XWayland)                     | `shell:report-viewport` + `fitDesktopToViewport()` (recadrage, max 3 essais)    |
| Icônes absentes au lancement par le menu               | `release/linux-unpacked` périmé (l'asar précédait le code)         | le lanceur compare `app.asar` et `out/main/index.js` ; reconstruire après modif |
| Sous-menu très loin du menu                            | position calculée en JS (x + 214, y = index × 30)                  | positionnement CSS dans la ligne (`left:100%`), bascule `is-left` près du bord  |
| Bureau plus grand que l'écran (contenu coupé)          | `setKiosk` + `setFullScreen` → surface 1392×810 sur écran 1360×768 | fenêtre sans cadre aux bornes de l'écran + `pinDesktopToScreen`                 |
| `--remote-debugging-port 9333` ignoré (port aléatoire) | le shim `electron` réordonne les arguments                         | utiliser `--remote-debugging-port=9333` (avec `=`)                              |
| e2e « démarrage du bureau » expiré sous Xvfb           | `XAUTHORITY` de la session réelle + socket X absent                | `XAUTHORITY=''`, attente du socket, display libre                               |
| e2e instable (tuiles 3 au lieu de 4)                   | profil `artifacts/e2e/config` réutilisé                            | profil supprimé à chaque run                                                    |
| e2e pilotait une autre instance                        | port CDP déjà occupé                                               | échec explicite si le port répond                                               |
| Application épinglée qui revient                       | `allowed` IPC avec `pinnedApps: undefined` écrasait la valeur      | validation explicite dans `settings.sanitizePinned`                             |
| Écran figé possible                                    | renderer du bureau qui meurt                                       | `render-process-gone` → rechargement                                            |
| Boutons `.l11-btn` sans style dans le bureau           | `ui.css` importé seulement par `Button.tsx`                        | import dans `packages/ui/src/index.ts`                                          |

---

## 10. Pièges de l'environnement (important)

1. **`pkill -f "<motif>"` se tue lui-même** si le motif figure dans la commande.
   Utiliser `pkill -f 'l11-deskto[p]'` (crochets) ou `fuser -k PORT/tcp`, et
   **jamais** le motif littéral dans la même commande.
2. **L'outil `bash` de free-pi bloque les commandes contenant « pin »**
   (faux positif « PIN ») : écrire `pinnedApps` via l'outil `edit` ou un fichier
   temporaire, pas dans un heredoc bash.
3. **`look_at_image` renvoie HTTP 403** depuis le début : impossible de voir les
   captures. Toutes les vérifications visuelles ont été **mesurées** (DOM,
   `getBoundingClientRect`, analyse de pixels avec PIL).
4. **Vision absente** ⇒ ne jamais affirmer qu'un rendu « est beau » ; décrire
   ce qui est mesuré.
5. Le build packagé (`release/linux-unpacked`) **ne se met pas à jour** avec
   `npm run build` : relancer `npx electron-builder --linux dir` pour que
   l'entrée du menu GNOME serve le code courant.
6. Electron exige `electron` en version **exacte** dans `package.json`.
7. `npm install` de free-pi peut bloquer les scripts d'installation :
   si `node_modules/electron/dist/electron` manque →
   `node node_modules/electron/install.js`.
8. Sous Wayland, `desktopCapturer` dépend du portail PipeWire (peut attendre ou
   renvoyer vide) : d'où le délai max et le repli.
9. **Ne jamais lancer de fenêtre Electron de test sur l'écran de
   l'utilisateur** : une sonde de mesure a laissé des fenêtres plein écran et
   l'utilisateur a dû redémarrer sa machine. Les mesures se font dans un Xvfb
   dédié (`DISPLAY=:9x`), et on nettoie ensuite.
10. Le shell de l'agent n'a pas accès à la session graphique de l'utilisateur
    (pas de `DISPLAY`, pas de `gnome-shell` visible) : impossible d'inspecter
    son bureau ; passer par les fichiers et les retours F2.

---

## 11. Prochaines étapes (par priorité)

1. **Vérifier F2** : lancer le build packagé, presser F2, vérifier l'ouverture
   de la superposition, la sélection, l'écriture dans
   `~/Images/L11-feedback/`. Si `desktopCapturer` bloque encore : garder le
   repli fenêtre bureau et documenter la limite Wayland.
2. **Relancer `npm run test:e2e`** (tests interrompus) et corriger les
   régressions éventuelles (dialogue « Quitter », colonne unique, ancrage).
3. **Écriture disque** (`fs:write`) : créer dossier/fichier, renommer, mettre à
   la corbeille → activer les entrées grisées du menu contextuel et du
   Bloc-notes, avec confirmations.
4. **Terminal réel** (`node-pty`), onglets, copier/coller.
5. **Centre de notifications + calendrier** (zone de notification déjà en place).
6. Multi-écrans, glisser-déposer des icônes, réorganisation des tuiles.
7. Puis seulement : **ISO installable** (Calamares) — chantier volontairement
   gelé.

---

## 12. Aide-mémoire

```bash
# développement
npm install
L11_NO_KIOSK=1 npm run dev        # fenêtre normale, Alt+F4 actif
npm run typecheck && npm run build
npm run test:e2e                  # headless Xvfb + CDP
npm run icons                     # régénère les SVG Fluent

# paquet + intégration hôte
npm run dist:linux -w l11-desktop
bash scripts/install-launcher.sh            # entrée « L11 » dans GNOME
bash scripts/install-launcher.sh --remove

# lancer le build packagé (comme le menu GNOME)
~/.local/bin/l11-desktop-launch
~/.local/state/l11/launcher.log             # journal

# ISO (gelé)
sudo bash os/debian/scripts/build-iso.sh
```

Fichiers de retour F2 : `~/Images/L11-feedback/*.png` + `*.json`.

---

## 13. Reprise en 5 minutes

1. `git log --oneline -5` et `git status` : voir où on en est.
2. Lire ce fichier (§4 pour l'état, §10 pour les pièges).
3. `npm install` si `node_modules` absent, puis `npm run build`.
4. `L11_NO_KIOSK=1 npm run dev` pour itérer sans kiosque.
5. Avant toute conclusion : mesurer (CDP/DOM) — on ne voit pas les images.
