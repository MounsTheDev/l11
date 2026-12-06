import type { FsEntry, ShellEvent, ShellSettings, ShellState, SnapEdge, WindowInfo } from './types';

/** Surface exposée aux renderers via `window.l11`. Aucune API Node n'est exposée. */
export interface L11Bridge {
  /** Identifiant Electron de la fenêtre courante (null dans le bureau). */
  windowId: number | null;
  version: string;
  platform: string;
  shell: {
    getState(): Promise<ShellState>;
    setSettings(patch: Partial<ShellSettings>): Promise<ShellState>;
    onEvent(listener: (event: ShellEvent) => void): () => void;
  };
  apps: {
    launch(appId: string, arg?: string): Promise<boolean>;
  };
  win: {
    minimize(): Promise<boolean>;
    toggleMaximize(): Promise<boolean>;
    close(): Promise<boolean>;
    /** Ferme une fenêtre applicative par identifiant (barre des tâches). */
    closeWindow(windowId: number): Promise<boolean>;
    snap(edge: SnapEdge): Promise<boolean>;
    activate(windowId: number): Promise<boolean>;
    toggle(windowId: number): Promise<boolean>;
    minimizeAll(): Promise<boolean>;
    context(): Promise<WindowInfo | null>;
  };
  fs: {
    home(): Promise<string>;
    list(path: string): Promise<FsEntry[]>;
  };
}
