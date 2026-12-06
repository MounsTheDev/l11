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
    /** Arrête la session : seule sortie autorisée en mode kiosque. */
    quit(): Promise<boolean>;
    /**
     * Le bureau signale la taille réelle de l'écran (px CSS). Le processus
     * principal recale la fenêtre si le compositeur lui a donné une surface
     * plus grande que l'écran — sinon la barre des tâches passe hors écran.
     */
    reportViewport(width: number, height: number): Promise<boolean>;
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
  /** Outil de retour : F2 puis sélection d'une zone et commentaire. */
  capture: {
    start(): Promise<boolean>;
    get(id: string): Promise<
      | { pending: true }
      | { error: string }
      | {
          dataUrl: string;
          width: number;
          height: number;
          screenWidth: number;
          screenHeight: number;
          sources: string[];
        }
    >;
    submit(payload: {
      id: string;
      x: number;
      y: number;
      width: number;
      height: number;
      comment: string;
    }): Promise<{ saved: string; dir: string }>;
    cancel(): Promise<boolean>;
  };
}
