# Politique de sécurité

## Versions supportées

| Version            | Support de sécurité |
| ------------------ | ------------------- |
| 0.1.x (préversion) | ✅                  |
| < 0.1              | ❌                  |

## Signaler une vulnérabilité

**N'ouvrez pas d'issue publique.** Écrivez à `security@l11.invalid` (adresse à
remplacer avant publication) avec :

- une description et l'impact estimé,
- la version / le commit affecté et votre distribution,
- les étapes de reproduction (PoC minimal si possible),
- les logs pertinents.

Accusé de réception sous 72 h, première évaluation sous 10 jours ouvrés.
Embargo de 90 jours avant divulgation publique, ou plus tôt si un correctif est
publié.

## Modèle de menace du projet

La coquille Electron est le composant le plus exposé : elle rend du contenu web
et parle au WM et au système de fichiers. Mesures permanentes :

1. `contextIsolation`, `sandbox`, `nodeIntegration: false` partout, sauf
   exception documentée dans un ADR.
2. Liste blanche stricte des canaux IPC (`apps/desktop-shell/src/shared/ipc.ts`).
3. Validation de chaque argument IPC côté main : types, longueur, résolution
   `realpath` + contrôle de préfixe pour les chemins.
4. Chargement de contenu distant uniquement via `WebContentsView` isolée, sans
   accès au pont `l11` (`contextBridge` non injecté).
5. `setWindowOpenHandler` et `will-navigate` restreints à des schémas et
   origines connus.
6. En mode kiosque/session (L11), l'utilisateur du bureau n'est **jamais** root :
   l'unité systemd de session tourne avec `User=`, `NoNewPrivileges=yes`.

## Vulnérabilités connues acceptées

Aucune pour l'instant.
