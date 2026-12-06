import type { AppDefinition } from '../shared/types';

/**
 * Catalogue des applications L11. Chaque identifiant correspond à une route
 * du renderer (`#/app/<id>`) et à un composant dans `renderer/src/apps`.
 */
export const APPS: AppDefinition[] = [
  {
    id: 'files',
    name: 'Explorateur de fichiers',
    icon: 'folder',
    width: 1040,
    height: 680,
    pinned: true,
    singleInstance: false,
  },
  {
    id: 'settings',
    name: 'Paramètres',
    icon: 'settings',
    width: 980,
    height: 700,
    pinned: true,
    singleInstance: true,
  },
  {
    id: 'notepad',
    name: 'Bloc-notes',
    icon: 'notepad',
    width: 780,
    height: 560,
    pinned: true,
    singleInstance: false,
  },
  {
    id: 'terminal',
    name: 'Terminal',
    icon: 'terminal',
    width: 880,
    height: 520,
    pinned: true,
    singleInstance: false,
  },
];

export const PINNED_APPS = APPS.filter((a) => a.pinned);

export function findApp(id: string): AppDefinition | undefined {
  return APPS.find((a) => a.id === id);
}
