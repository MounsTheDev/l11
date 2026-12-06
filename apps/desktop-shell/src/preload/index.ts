import { contextBridge, ipcRenderer } from 'electron';
import type { L11Bridge } from '../shared/bridge';
import { IPC } from '../shared/ipc';
import type { ShellSettings, SnapEdge } from '../shared/types';

const search = (globalThis as unknown as { location?: { search?: string } }).location?.search ?? '';
const params = new URLSearchParams(search);
const rawId = Number(params.get('win'));

const bridge: L11Bridge = {
  windowId: Number.isInteger(rawId) && rawId > 0 ? rawId : null,
  version: process.env.npm_package_version ?? '0.1.0',
  platform: process.platform,

  shell: {
    getState: () => ipcRenderer.invoke(IPC.shellGetState),
    setSettings: (patch: Partial<ShellSettings>) => ipcRenderer.invoke(IPC.shellSetSettings, patch),
    quit: () => ipcRenderer.invoke(IPC.shellQuit),
    reportViewport: (width: number, height: number) =>
      ipcRenderer.invoke(IPC.shellReportViewport, width, height),
    onEvent: (listener) => {
      const handler = (_event: Electron.IpcRendererEvent, payload: unknown) =>
        listener(payload as Parameters<typeof listener>[0]);
      ipcRenderer.on(IPC.shellEvent, handler);
      return () => ipcRenderer.removeListener(IPC.shellEvent, handler);
    },
  },

  apps: {
    launch: (appId: string, arg?: string) => ipcRenderer.invoke(IPC.appLaunch, appId, arg),
  },

  win: {
    minimize: () => ipcRenderer.invoke(IPC.winMinimize),
    toggleMaximize: () => ipcRenderer.invoke(IPC.winToggleMaximize),
    close: () => ipcRenderer.invoke(IPC.winClose),
    closeWindow: (windowId: number) => ipcRenderer.invoke(IPC.winCloseWindow, windowId),
    snap: (edge: SnapEdge) => ipcRenderer.invoke(IPC.winSnap, edge),
    activate: (windowId: number) => ipcRenderer.invoke(IPC.winActivate, windowId),
    toggle: (windowId: number) => ipcRenderer.invoke(IPC.winToggle, windowId),
    minimizeAll: () => ipcRenderer.invoke(IPC.winMinimizeAll),
    context: () => ipcRenderer.invoke(IPC.winGetContext),
  },

  fs: {
    home: () => ipcRenderer.invoke(IPC.fsHome),
    list: (path: string) => ipcRenderer.invoke(IPC.fsList, path),
  },

  capture: {
    start: () => ipcRenderer.invoke(IPC.captureStart),
    get: (id: string) => ipcRenderer.invoke(IPC.captureGet, id),
    submit: (payload: {
      id: string;
      x: number;
      y: number;
      width: number;
      height: number;
      comment: string;
    }) => ipcRenderer.invoke(IPC.captureSubmit, payload),
    cancel: () => ipcRenderer.invoke(IPC.captureCancel),
  },
};

contextBridge.exposeInMainWorld('l11', bridge);
