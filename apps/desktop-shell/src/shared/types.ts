/**
 * Types partagés entre le processus principal, le preload et les renderers.
 * Aucun import de React ici : ce module est chargé des deux côtés du pont IPC.
 */

export type ThemeMode = 'light' | 'dark' | 'system';

export type DesktopIconSize = 'small' | 'medium' | 'large';

export interface ShellSettings {
  theme: ThemeMode;
  /** Couleur d'accent au format #rrggbb. */
  accent: string;
  /** Identifiant de fond d'écran (voir renderer/src/desktop/wallpapers.ts). */
  wallpaper: string;
  /** Effets de transparence (Mica / Acrylique). */
  transparency: boolean;
  /** Taille des icônes du bureau. */
  desktopIconSize: DesktopIconSize;
  /** Aligner les icônes du bureau sur la grille. */
  alignIcons: boolean;
  /** Identifiants épinglés au menu Démarrer, dans l'ordre d'affichage. */
  pinnedApps: string[];
}

export type AppIcon = 'folder' | 'settings' | 'notepad' | 'terminal';

export interface AppDefinition {
  id: string;
  name: string;
  icon: AppIcon;
  /** Taille par défaut de la fenêtre, en px CSS. */
  width: number;
  height: number;
  pinned: boolean;
  /** Ne peut exister qu'en un seul exemplaire à l'écran. */
  singleInstance: boolean;
}

export interface WindowInfo {
  id: number;
  appId: string;
  title: string;
  minimized: boolean;
  maximized: boolean;
  focused: boolean;
}

export interface ShellState {
  settings: ShellSettings;
  windows: WindowInfo[];
  apps: AppDefinition[];
  platform: string;
  hostname: string;
  username: string;
}

export interface FsEntry {
  name: string;
  path: string;
  isDir: boolean;
  size: number;
  mtime: number;
}

export type SnapEdge =
  | 'left'
  | 'right'
  | 'top'
  | 'bottom'
  | 'maximize'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right';

/** Événements poussés du processus principal vers tous les renderers. */
export type ShellEvent =
  | { type: 'state'; state: ShellState }
  | { type: 'toggle-start' }
  | { type: 'quit-request' }
  | { type: 'toast'; message: string };
