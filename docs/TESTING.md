# Tester la coquille

Trois niveaux, du plus rapide au plus complet :

| Niveau                    | Commande                             | Durée | Ce que ça couvre                                              |
| ------------------------- | ------------------------------------ | ----- | ------------------------------------------------------------- |
| Types + build             | `npm run typecheck && npm run build` | ~5 s  | API, IPC, contrats de composants                              |
| Format                    | `npm run format:check`               | ~2 s  | style du dépôt                                                |
| Bout en bout **headless** | `npm run test:e2e`                   | ~25 s | bureau, menu Démarrer, menus contextuels, sélection, fenêtres |

## Tests de bout en bout (`npm run test:e2e`)

Le script `scripts/shell-e2e.mjs` :

1. démarre **Xvfb** (1600×900, écran virtuel) sauf si `E2E_HEADFUL=1` ;
2. lance Electron avec un **profil isolé** (`XDG_CONFIG_HOME=artifacts/e2e/config`),
   donc ni vos réglages ni votre session ne sont touchés ;
3. pilote l'interface par **CDP** : souris, clavier, lecture du DOM ;
4. vérifie 30 comportements et échoue au premier écart (code de sortie 1) ;
5. écrit une capture par étape dans `artifacts/e2e/`.

Prérequis :

```bash
sudo apt install xvfb        # uniquement pour le mode headless
npm run build                # l'e2e teste le build de production
```

Options :

| Variable                  | Effet                                            |
| ------------------------- | ------------------------------------------------ |
| `E2E_HEADFUL=1`           | utilise votre écran (`DISPLAY` doit être défini) |
| `E2E_DISPLAY=:123`        | display Xvfb dédié                               |
| `E2E_SCREEN=1920x1080x24` | résolution du serveur virtuel                    |
| `E2E_PORT=9333`           | port de débogage CDP                             |

### Ce qui est réellement vérifié

- barre des tâches, horloge et zone de notification présentes ;
- grille du bureau en colonnes, 4 icônes système ;
- menu Démarrer : tuiles épinglées, Recommandé, recherche ;
- vue « Toutes les applications » : liste complète, regroupement A→Z, bascule grille ;
- recherche : filtrage, `Entrée` ouvre l'application, fenêtre avec barre de titre ;
- épinglage : « Détacher / Épingler au menu Démarrer » depuis une tuile et depuis
  la liste, effet immédiat sur la tuile **et** la barre des tâches, et écriture
  dans `settings.json` ;
- clic droit sur le bureau : menu complet (Affichage, Trier par, Actualiser, Nouveau,
  Paramètres d'affichage, Personnaliser) et séparateurs ;
- sous-menu « Affichage » → « Grandes icônes » applique bien 56 px ;
- rectangle de sélection, Ctrl+clic, clic simple, navigation clavier ;
- menu contextuel d'une icône et double-clic (ouverture de Fichiers sur `/`) ;
- clic droit sur la barre des tâches.

### Déboguer un échec

```bash
npm run test:e2e                    # le premier échec arrête tout
E2E_HEADFUL=1 npm run test:e2e      # regarder la scène en direct
```

La capture `artifacts/e2e/99-failure.png` (ou `failure`) montre l'état au moment
de l'échec. Les messages `[electron]` filtrés sont les erreurs du processus
principal.

> Les tests ne couvrent pas encore : glisser-déposer de fichiers, multi-écrans,
> effets visuels réels (Mica/acrylique), ni l'ISO. Voir
> [ROADMAP](ROADMAP.md).

## Ajouter un test

Les helpers de `Page` (`click`, `rightClick`, `drag`, `key`, `type`, `json`,
`shot`) suffisent pour la plupart des scénarios. Un test doit toujours :

1. partir d'un état déterministe (fermer menus et fenêtres d'abord) ;
2. vérifier un effet observable dans le DOM, pas un état interne React ;
3. échouer avec un message qui dit quoi corriger.
