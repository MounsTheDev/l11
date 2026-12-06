import { app, ipcMain, type IpcMainInvokeEvent, type WebContents } from 'electron';
import { IPC } from '../shared/ipc';
import type { ShellSettings, SnapEdge } from '../shared/types';
import { listDirectory, homePath } from './fs';
import {
  allowQuit,
  applySettings,
  closeWindow,
  fitDesktopToViewport,
  focusWindow,
  getDesktopWindow,
  getShellState,
  isTrustedWebContents,
  minimizeAllWindows,
  minimizeWindow,
  openApp,
  snapWindow,
  toggleMaximize,
  toggleWindow,
  windowInfo,
} from './window-manager';
import { BrowserWindow } from 'electron';

const SNAP_EDGES = new Set<SnapEdge>([
  'left',
  'right',
  'top',
  'bottom',
  'maximize',
  'top-left',
  'top-right',
  'bottom-left',
  'bottom-right',
]);

function assertTrusted(sender: WebContents): void {
  if (!isTrustedWebContents(sender)) {
    throw new Error('expéditeur IPC non autorisé');
  }
}

/** Fenêtre appelante, uniquement si elle appartient à la coquille. */
function senderWindow(sender: WebContents): BrowserWindow {
  assertTrusted(sender);
  const win = BrowserWindow.fromWebContents(sender);
  if (!win) throw new Error('aucune fenêtre associée à cet expéditeur');
  return win;
}

export function registerIpc(): void {
  ipcMain.handle(IPC.shellGetState, (event) => {
    assertTrusted(event.sender);
    return getShellState();
  });

  ipcMain.handle(IPC.shellSetSettings, (event, patch: Partial<ShellSettings>) => {
    assertTrusted(event.sender);
    if (typeof patch !== 'object' || patch === null || Array.isArray(patch)) {
      throw new Error('paramètres invalides');
    }
    const allowed: Partial<ShellSettings> = {
      theme: patch.theme,
      accent: patch.accent,
      wallpaper: patch.wallpaper,
      transparency: patch.transparency,
      desktopIconSize: patch.desktopIconSize,
      alignIcons: patch.alignIcons,
      pinnedApps: Array.isArray(patch.pinnedApps)
        ? patch.pinnedApps.slice(0, 64).filter((id): id is string => typeof id === 'string')
        : undefined,
    };
    return applySettings(allowed);
  });

  ipcMain.handle(IPC.shellReportViewport, (event, width: unknown, height: unknown) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (!win || win !== getDesktopWindow()) throw new Error('expéditeur non autorisé');
    const w = Number(width);
    const h = Number(height);
    if (!Number.isFinite(w) || !Number.isFinite(h)) throw new Error('taille invalide');
    if (w < 320 || h < 240 || w > 10000 || h > 10000) throw new Error('taille invalide');
    fitDesktopToViewport(w, h);
    return true;
  });

  ipcMain.handle(IPC.shellQuit, (event) => {
    assertTrusted(event.sender);
    // Seule sortie autorisée en mode kiosque : Arrêter depuis Démarrer.
    allowQuit();
    app.quit();
    return true;
  });

  ipcMain.handle(IPC.appLaunch, (event, appId: unknown, arg: unknown) => {
    assertTrusted(event.sender);
    if (typeof appId !== 'string' || appId.length > 64) throw new Error('application inconnue');
    let target: string | undefined;
    if (arg !== undefined && arg !== null) {
      if (typeof arg !== 'string' || arg.length > 4096) throw new Error('argument invalide');
      target = arg;
    }
    openApp(appId, target);
    return true;
  });

  ipcMain.handle(IPC.winMinimize, (event) => {
    minimizeWindow(senderWindow(event.sender).id);
    return true;
  });

  ipcMain.handle(IPC.winToggleMaximize, (event) => {
    toggleMaximize(senderWindow(event.sender).id);
    return true;
  });

  ipcMain.handle(IPC.winClose, (event) => {
    closeWindow(senderWindow(event.sender).id);
    return true;
  });

  ipcMain.handle(IPC.winSnap, (event, edge: SnapEdge) => {
    if (!SNAP_EDGES.has(edge)) throw new Error('ancrage inconnu');
    snapWindow(senderWindow(event.sender).id, edge);
    return true;
  });

  ipcMain.handle(IPC.winActivate, (event, winId: unknown) => {
    assertTrusted(event.sender);
    if (typeof winId !== 'number' || !Number.isInteger(winId)) throw new Error('fenêtre inconnue');
    focusWindow(winId);
    return true;
  });

  ipcMain.handle(IPC.winToggle, (event, winId: unknown) => {
    assertTrusted(event.sender);
    if (typeof winId !== 'number' || !Number.isInteger(winId)) throw new Error('fenêtre inconnue');
    toggleWindow(winId);
    return true;
  });

  ipcMain.handle(IPC.winMinimizeAll, (event) => {
    assertTrusted(event.sender);
    minimizeAllWindows();
    return true;
  });

  ipcMain.handle(IPC.winCloseWindow, (event, winId: unknown) => {
    assertTrusted(event.sender);
    if (typeof winId !== 'number' || !Number.isInteger(winId)) throw new Error('fenêtre inconnue');
    closeWindow(winId);
    return true;
  });

  ipcMain.handle(IPC.winGetContext, (event) => {
    assertTrusted(event.sender);
    const win = BrowserWindow.fromWebContents(event.sender);
    return win ? windowInfo(win) : null;
  });

  ipcMain.handle(IPC.fsHome, (event) => {
    assertTrusted(event.sender);
    return homePath();
  });

  ipcMain.handle(IPC.fsList, async (event: IpcMainInvokeEvent, dir: unknown) => {
    assertTrusted(event.sender);
    if (typeof dir !== 'string') throw new Error('chemin invalide');
    return listDirectory(dir);
  });
}
