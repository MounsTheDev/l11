import { app, BrowserWindow, desktopCapturer, ipcMain, screen } from 'electron';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { IPC } from '../shared/ipc';
import type { ShellSettings } from '../shared/types';
import { getSettings } from './settings';
import { getDesktopWindow } from './window-manager';

const PRELOAD = join(__dirname, '../preload/index.js');
const CAPTURE_TIMEOUT_MS = 2500;

interface CaptureSession {
  image: Electron.NativeImage | null;
  screenWidth: number;
  screenHeight: number;
  createdAt: string;
  sources: string[];
  error: string | null;
}

const sessions = new Map<string, CaptureSession>();
let overlay: BrowserWindow | null = null;

/** Dossier de retour, lisible par le développeur : ~/Images/L11-feedback. */
export function feedbackDir(): string {
  const dir = join(app.getPath('pictures'), 'L11-feedback');
  mkdirSync(dir, { recursive: true });
  return dir;
}

function stamp(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

function rendererUrl(hash: string, query: Record<string, string>): string | null {
  const base = process.env.ELECTRON_RENDERER_URL;
  if (!base) return null;
  const url = new URL(`${base}/index.html`);
  url.hash = hash;
  for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v);
  return url.toString();
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([
    promise.catch(() => null),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), ms)),
  ]);
}

/** Capture l'écran ; sous Wayland le portail peut bloquer, d'où le délai max. */
async function grab(): Promise<{ image: Electron.NativeImage | null; sources: string[] }> {
  const { width, height } = screen.getPrimaryDisplay().bounds;
  const sources: string[] = [];

  if (process.env.L11_NO_SCREEN_CAPTURE !== '1') {
    const found = await withTimeout(
      desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width, height } }),
      CAPTURE_TIMEOUT_MS,
    );
    if (found) {
      for (const source of found) sources.push(source.name);
      const first = found.find((s) => !s.thumbnail.isEmpty()) ?? found[0];
      if (first && !first.thumbnail.isEmpty()) return { image: first.thumbnail, sources };
    }
  }

  // Repli : la fenêtre du bureau seule.
  const desk = getDesktopWindow();
  if (desk && !desk.isDestroyed()) {
    sources.push('fenêtre du bureau (repli)');
    return { image: await desk.webContents.capturePage(), sources };
  }

  return { image: null, sources };
}

export async function startCapture(): Promise<void> {
  if (overlay && !overlay.isDestroyed()) {
    overlay.show();
    overlay.focus();
    return;
  }

  const display = screen.getPrimaryDisplay();
  const id = Date.now().toString(36);

  // La fenêtre s'ouvre tout de suite : l'utilisateur voit la sélection même si
  // la capture système prend quelques instants (portail Wayland).
  const session: CaptureSession = {
    image: null,
    screenWidth: display.bounds.width,
    screenHeight: display.bounds.height,
    createdAt: new Date().toISOString(),
    sources: [],
    error: null,
  };
  sessions.set(id, session);

  const { x, y, width, height } = display.bounds;
  const win = new BrowserWindow({
    x,
    y,
    width,
    height,
    frame: false,
    // Pas de `fullscreen` : sur XWayland la surface dépasse l'écran et la
    // sélection ne correspondrait plus aux coordonnées affichées.
    alwaysOnTop: true,
    skipTaskbar: true,
    movable: false,
    resizable: false,
    minimizable: false,
    maximizable: false,
    backgroundColor: '#0b1220',
    title: 'L11-capture',
    webPreferences: {
      preload: PRELOAD,
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });
  overlay = win;
  win.setBounds({ x, y, width, height });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setMenuBarVisibility(false);
  win.on('closed', () => {
    overlay = null;
    sessions.delete(id);
  });

  const devUrl = rendererUrl('/capture', { id });
  if (devUrl) void win.loadURL(devUrl);
  else
    void win.loadFile(join(__dirname, '../renderer/index.html'), {
      hash: '/capture',
      query: { id },
    });

  win.once('ready-to-show', () => {
    win.show();
    win.focus();
  });

  try {
    const { image, sources } = await grab();
    session.image = image;
    session.sources = sources;
    if (!image) session.error = 'aucune image disponible (capture système refusée)';
  } catch (err) {
    session.error = err instanceof Error ? err.message : String(err);
  }
}

function closeOverlay(): void {
  if (overlay && !overlay.isDestroyed()) overlay.close();
  overlay = null;
}

export function registerCaptureIpc(): void {
  ipcMain.handle(IPC.captureStart, (event) => {
    if (!BrowserWindow.fromWebContents(event.sender)) throw new Error('expéditeur non autorisé');
    void startCapture();
    return true;
  });

  ipcMain.handle(IPC.captureGet, (event, id: unknown) => {
    if (!overlay || event.sender !== overlay.webContents) throw new Error('capture non autorisée');
    if (typeof id !== 'string' || !sessions.has(id)) throw new Error('capture inconnue');
    const session = sessions.get(id)!;

    if (session.error) return { error: session.error };
    if (!session.image) return { pending: true };

    const size = session.image.getSize();
    return {
      dataUrl: session.image.toDataURL(),
      width: size.width,
      height: size.height,
      screenWidth: session.screenWidth,
      screenHeight: session.screenHeight,
      sources: session.sources,
    };
  });

  ipcMain.handle(
    IPC.captureSubmit,
    (
      event,
      payload: { id: string; x: number; y: number; width: number; height: number; comment: string },
    ) => {
      if (!overlay || event.sender !== overlay.webContents)
        throw new Error('capture non autorisée');
      const session = payload?.id ? sessions.get(payload.id) : undefined;
      if (!session?.image) throw new Error('capture non prête');

      const source = session.image.getSize();
      const scaleX = source.width / session.screenWidth;
      const scaleY = source.height / session.screenHeight;

      const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
      const rect = {
        x: Math.round(clamp(Number(payload.x), 0, session.screenWidth - 8) * scaleX),
        y: Math.round(clamp(Number(payload.y), 0, session.screenHeight - 8) * scaleY),
        width: Math.round(clamp(Number(payload.width), 8, session.screenWidth) * scaleX),
        height: Math.round(clamp(Number(payload.height), 8, session.screenHeight) * scaleY),
      };
      rect.width = Math.min(rect.width, source.width - rect.x);
      rect.height = Math.min(rect.height, source.height - rect.y);

      const cropped = session.image.crop(rect);
      const dir = feedbackDir();
      const name = stamp(new Date(session.createdAt));
      const pngPath = join(dir, `${name}.png`);
      writeFileSync(pngPath, cropped.toPNG());

      const settings: ShellSettings = getSettings();
      const meta = {
        id: name,
        createdAt: new Date().toISOString(),
        comment: String(payload.comment ?? '').slice(0, 4000),
        image: `${name}.png`,
        region: rect,
        screen: { width: session.screenWidth, height: session.screenHeight },
        sources: session.sources,
        settings,
        app: {
          version: app.getVersion(),
          electron: process.versions.electron,
          chrome: process.versions.chrome,
          platform: `${process.platform} ${process.arch}`,
          kiosk: process.env.L11_NO_KIOSK !== '1',
        },
      };
      writeFileSync(join(dir, `${name}.json`), JSON.stringify(meta, null, 2), 'utf8');
      console.log(`[l11] retour enregistré : ${pngPath}`);

      closeOverlay();
      return { saved: pngPath, dir };
    },
  );

  ipcMain.handle(IPC.captureCancel, (event) => {
    if (!overlay || event.sender !== overlay.webContents) return false;
    closeOverlay();
    return true;
  });
}
