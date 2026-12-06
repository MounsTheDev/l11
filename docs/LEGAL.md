# Cadre légal et limites du projet

> Ce document est une note d'ingénierie, pas un avis juridique. Faites valider
> la distribution publique par un juriste.

## 1. Le problème central

« Recopier Windows 11 à l'identique » touche trois droits distincts :

| Droit                 | Ce qu'il couvre                                          | Ce que fait L11                                                                             |
| --------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| **Marques**           | noms « Windows », « Windows 11 », logo à quatre carreaux | nom du produit **L11**, aucun logo Microsoft, usage nominatif pour décrire la compatibilité |
| **Droit d'auteur**    | code, images, sons, curseurs, polices, icônes            | aucun asset copié ; icônes SVG écrites pour le projet, polices libres                       |
| **Brevets / designs** | certains effets d'interface (États-Unis)                 | non vérifié ; risque faible en Europe, à évaluer avant diffusion commerciale                |

Reproduire **l'ergonomie** (barre centrée, menu Démarrer, snap layouts) est en
principe licite : les idées et fonctionnalités ne sont pas protégeables par le
droit d'auteur. Reproduire **les fichiers** ne l'est pas.

## 2. Règles du dépôt

1. **Aucun asset extrait de Windows.** Pas de `Segoe UI`, `Segoe Fluent Icons`,
   `.theme`, images `img0.jpg`, sons, curseurs `.cur`, ni ressources `.mui`.
2. **La police d'interface est libre** : Inter (OFL) ou Noto Sans (OFL). La
   police système Windows ne doit jamais être une dépendance du projet.
3. **L'iconographie est la nôtre** : `packages/ui/src/icons.tsx`. Vous pouvez
   utiliser `@fluentui/system-icons` (MIT, Microsoft) si vous préférez, en citant
   la licence.
4. **Pas de nom trompeur** : le produit s'appelle L11, pas « Windows ». Les
   captures ne doivent pas laisser croire à une affiliation.
5. **Pas de contournement de licence** : aucune clé, aucun binaire, aucun
   activateur Windows.

Les contributions contenant des assets propriétaires sont refusées sans débat
(voir PR template).

## 3. Marques dans le code et la documentation

L'usage nominatif (« inspiré de Windows 11 ») est admis pour décrire la
compatibilité visuelle. À éviter : « Windows 11 Linux », « Windows gratuit »,
ou toute communication laissant croire à un produit Microsoft.

Recommandation avant toute publication publique :

- nom du dépôt et du site : `l11` / `l11-os` — **pas** `windows-l11` ;
- page d'accueil mentionnant explicitement l'absence d'affiliation ;
- fichiers `NOTICE` et `README` conservés dans les paquets distribués.

## 4. Licences du projet

- **Code** : MIT (voir `LICENSE`).
- **Assets créés pour L11** (icônes, fonds d'écran CSS) : MIT.
- **Dépendances** : MIT/Apache-2.0/OFL ; l'ISO embarque Debian et doit donc
  fournir les sources correspondantes (voir plus bas).

## 5. Conformité de la distribution

Distribuer une ISO contenant Debian implique :

1. **Licences libres** : inclure les textes de licence et les copyrights des
   paquets (`/usr/share/doc`), ou fournir une URL de sources. Le hook actuel
   supprime `/usr/share/doc` pour la taille : à **retirer** avant publication.
2. **GPL/DFSG** : offrir les sources des composants modifiés (kernel, electron
   via son propre dépôt) ou les liens correspondants.
3. **Firmware non libre** : `non-free-firmware` est activé ; documenter cette
   présence et son impact sur la « liberté » revendiquée.
4. **Marquage CE / radio** : si vous distribuez du matériel avec l'ISO.
5. **RGPD** : la coquille n'envoie aucune télémétrie ; si vous en ajoutez une,
   elle doit être opt-in, documentée et désactivable.

## 6. Ce qu'il faut retirer avant une v1 publique

- [ ] le nom de dossier `Windows-L11` ;
- [ ] les mentions « à l'identique » dans la communication ;
- [ ] la suppression de `/usr/share/doc` dans le hook ;
- [ ] les adresses `@l11.invalid` (mettre de vrais contacts sécurité/conduite) ;
- [ ] toute capture d'écran contenant des éléments Windows.
