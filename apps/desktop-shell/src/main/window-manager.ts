import { BrowserWindow, screen, shell } from 'electron';
import { join } from 'node:path';
import type { SnapEdge, ShellSettings, ShellState, WindowInfo } from '../shared/types';
import { APPS, findApp } from './apps';
import { getSettings, updateSettings } from './settings';

/**
 * Mode kiosque : le bureau occupe tout l'écran et refuse de se fermer.
 * Désactivable pour le développement (fenêtre normale, Alt+F4 actif) :
 *   L11_NO_KIOSK=1 npm run dev
 */
export const KIOSK =
  process.env.L11_NO_KIOSK !== '1' && process.env.ELECTRON_RENDERER_URL === undefined;

let quitAllowed = false;

/** Autorise la fermeture du bureau (appelé par le canal shell:quit). */
export function allowQuit(): void {
  quitAllowed = true;
}

export function isQuitAllowed(): boolean {
  return quitAllowed;
}

/**
 * Certains compositeurs (XWayland + GNOME) donnent une surface plus grande
 * que l'écran : la barre des tâches passe alors sous le bord visible.
 * Le renderer signale la taille réelle de l'écran ; on recale la fenêtre.
 */
let viewportFixes = 0;

export function fitDesktopToViewport(viewWidth: number, viewHeight: number): void {
  const win = desktopWindow;
  if (!win || win.isDestroyed()) return;
  const b = win.getBounds();
  const display = screen.getDisplayMatching(b);
  const width = Math.max(320, Math.min(Math.round(viewWidth), b.width, display.bounds.width));
  const height = Math.max(240, Math.min(Math.round(viewHeight), b.height, display.bounds.height));
  if (width === b.width && height === b.height) return;
  if (viewportFixes >= 3) return;
  viewportFixes += 1;
  win.setBounds({ x: display.bounds.x, y: display.bounds.y, width, height });
  console.warn(
    `[l11] bureau recadré à ${width}×${height} (surface compositeur ${b.width}×${b.height})`,
  );
}

/**
 * Le bureau doit occuper **exactement** l'écran.
 *
 * `setKiosk(true)` et `setFullScreen(true)` sont volontairement évités : sur
 * XWayland/GNOME ils gonflent la surface au-delà de l'écran (mesuré : fenêtre
 * 1392×810 pour un écran 1360×768), et le bas du bureau — barre des tâches
 * comprise — sort de l'écran. On garde une fenêtre sans cadre dimensionnée sur
 * les bornes de l'affichage, et on la recale si le compositeur la déplace.
 */
let boundPins = 0;

export function pinDesktopToScreen(): void {
  const win = desktopWindow;
  if (!win || win.isDestroyed() || !KIOSK) return;
  const display = screen.getDisplayMatching(win.getBounds());
  const target = display.bounds;
  const current = win.getBounds();
  const same =
    current.x === target.x &&
    current.y === target.y &&
    current.width === target.width &&
    current.height === target.height;
  if (same || boundPins >= 12) return;
  boundPins += 1;
  win.setBounds(target);
  console.warn(
    `[l11] bureau recadré sur l'écran ${target.width}×${target.height} (était ${current.width}×${current.height})`,
  );
}

/** Hauteur réservée à la barre des tâches (correspond à --l11-taskbar-height). */
const TASKBAR_HEIGHT = 48;
const MIN_WIDTH = 460;
const MIN_HEIGHT = 320;

interface AppWindow {
  win: BrowserWindow;
  appId: string;
  /** Bornes à restaurer après agrandissement manuel. */
  restoreBounds: Electron.Rectangle | null;
  maximized: boolean;
}

const appWindows = new Map<number, AppWindow>();
let desktopWindow: BrowserWindow | null = null;

const PRELOAD = join(__dirname, '../preload/index.js');

function rendererUrl(hash: string, query?: Record<string, string>): string | null {
  const base = process.env.ELECTRON_RENDERER_URL;
  if (!base) return null;
  const url = new URL(`${base}/index.html`);
  url.hash = hash;
  for (const [k, v] of Object.entries(query ?? {})) url.searchParams.set(k, v);
  return url.toString();
}

function loadRenderer(win: BrowserWindow, hash: string, query?: Record<string, string>): void {
  const devUrl = rendererUrl(hash, query);
  if (devUrl) {
    void win.loadURL(devUrl);
  } else {
    void win.loadFile(join(__dirname, '../renderer/index.html'), { hash, query });
  }
}

function baseWebPreferences(): Electron.WebPreferences {
  return {
    preload: PRELOAD,
    sandbox: true,
    contextIsolation: true,
    nodeIntegration: false,
    webviewTag: false,
    spellcheck: false,
    backgroundThrottling: false,
  };
}

/** Zone utile : la surface réellement occupée par la coquille, moins la barre des tâches. */
export function workArea(
  display: Electron.Display = screen.getPrimaryDisplay(),
): Electron.Rectangle {
  const empty = { x: 0, y: 0, width: 0, height: 0 };
  const deskBounds =
    desktopWindow && !desktopWindow.isDestroyed() ? desktopWindow.getBounds() : empty;
  const b =
    deskBounds.width > 0 && deskBounds.height > 0
      ? deskBounds
      : display === screen.getPrimaryDisplay()
        ? display.workArea
        : display.bounds;
  return {
    x: b.x,
    y: b.y,
    width: b.width,
    height: Math.max(320, b.height - TASKBAR_HEIGHT),
  };
}

export function getDesktopWindow(): BrowserWindow | null {
  return desktopWindow;
}

export function createDesktop(): BrowserWindow {
  const primary = screen.getPrimaryDisplay();
  const b = primary.bounds;

  const win = new BrowserWindow({
    x: b.x,
    y: b.y,
    width: b.width,
    height: b.height,
    show: false,
    frame: false,
    transparent: false,
    backgroundColor: '#0b1220',
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    hasShadow: false,
    title: 'L11',
    autoHideMenuBar: true,
    webPreferences: baseWebPreferences(),
  });

  win.setMenuBarVisibility(false);
  win.setAlwaysOnTop(false);
  desktopWindow = win;

  // Bureau = fenêtre sans cadre aux bornes de l'écran (voir pinDesktopToScreen).
  if (KIOSK) {
    win.setBounds(b);
    win.on('resize', () => setImmediate(pinDesktopToScreen));
    win.on('move', () => setImmediate(pinDesktopToScreen));
    screen.on('display-metrics-changed', () => setImmediate(pinDesktopToScreen));
    screen.on('display-added', () => setImmediate(pinDesktopToScreen));
    screen.on('display-removed', () => setImmediate(pinDesktopToScreen));
  }

  // Le bureau ne se ferme que si la session a été arrêtée depuis Démarrer.
  win.on('close', (event) => {
    if (!quitAllowed) event.preventDefault();
  });

  win.on('closed', () => {
    desktopWindow = null;
  });

  // Un renderer qui meurt ne doit pas laisser un écran figé sans issue.
  win.webContents.on('render-process-gone', () => {
    if (quitAllowed || win.isDestroyed()) return;
    console.error('[l11] bureau : renderer interrompu, rechargement');
    win.reload();
  });

  // Les liens externes s'ouvrent hors de la coquille, jamais dans un renderer L11.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) void shell.openExternal(url);
    return { action: 'deny' };
  });

  loadRenderer(win, '/desk');
  win.once('ready-to-show', () => {
    win.showInactive();
    if (KIOSK) {
      win.setBounds(b);
      win.focus();
    }
  });
  return win;
}

function centerIn(area: Electron.Rectangle, width: number, height: number) {
  const w = Math.min(width, area.width);
  const h = Math.min(height, area.height);
  return {
    x: Math.round(area.x + (area.width - w) / 2),
    y: Math.round(area.y + (area.height - h) / 2) - 12,
    width: w,
    height: h,
  };
}

export function openApp(appId: string, arg?: string): BrowserWindow | null {
  const def = findApp(appId);
  if (!def) return null;

  if (def.singleInstance) {
    const existing = [...appWindows.values()].find((w) => w.appId === appId);
    if (existing && !existing.win.isDestroyed()) {
      focusWindow(existing.win.id);
      return existing.win;
    }
  }

  const display = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
  const area = workArea(display);
  const settings: ShellSettings = getSettings();
  const bounds = centerIn(area, def.width, def.height);

  const win = new BrowserWindow({
    ...bounds,
    show: false,
    frame: false,
    transparent: settings.transparency,
    backgroundColor: settings.transparency ? '#00000000' : '#1f1f1f',
    roundedCorners: true,
    minWidth: MIN_WIDTH,
    minHeight: MIN_HEIGHT,
    title: def.name,
    autoHideMenuBar: true,
    hasShadow: true,
    webPreferences: baseWebPreferences(),
  });

  const entry: AppWindow = { win, appId, restoreBounds: null, maximized: false };
  appWindows.set(win.id, entry);

  win.setMenuBarVisibility(false);
  loadRenderer(win, `/app/${appId}`, { win: String(win.id), ...(arg ? { arg } : {}) });

  win.once('ready-to-show', () => {
    win.show();
    win.focus();
    broadcastState();
  });

  win.on('focus', broadcastState);
  win.on('blur', broadcastState);
  win.on('minimize', broadcastState);
  win.on('restore', broadcastState);

  win.on('closed', () => {
    appWindows.delete(win.id);
    broadcastState();
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) void shell.openExternal(url);
    return { action: 'deny' };
  });

  broadcastState();
  return win;
}

function findEntry(winId: number): AppWindow | undefined {
  return appWindows.get(winId);
}

export function focusWindow(winId: number): void {
  const entry = findEntry(winId);
  if (!entry || entry.win.isDestroyed()) return;
  if (entry.win.isMinimized()) entry.win.restore();
  entry.win.show();
  entry.win.focus();
  broadcastState();
}

/** Bascule façon barre des tâches : active, ou réduit si déjà au premier plan. */
export function toggleWindow(winId: number): void {
  const entry = findEntry(winId);
  if (!entry || entry.win.isDestroyed()) return;
  if (entry.win.isFocused() && !entry.win.isMinimized()) {
    entry.win.minimize();
  } else {
    focusWindow(winId);
  }
  broadcastState();
}

/** « Afficher le bureau » : réduit toutes les fenêtres applicatives. */
export function minimizeAllWindows(): void {
  for (const entry of appWindows.values()) {
    if (!entry.win.isDestroyed() && !entry.win.isMinimized()) entry.win.minimize();
  }
  broadcastState();
}

export function minimizeWindow(winId: number): void {
  const entry = findEntry(winId);
  if (entry) entry.win.minimize();
}

export function closeWindow(winId: number): void {
  const entry = findEntry(winId);
  if (entry) entry.win.close();
}

export function toggleMaximize(winId: number): void {
  const entry = findEntry(winId);
  if (!entry || entry.win.isDestroyed()) return;
  const area = workArea(screen.getDisplayMatching(entry.win.getBounds()));

  if (entry.maximized) {
    const restore = entry.restoreBounds ?? centerIn(area, 900, 600);
    entry.win.setBounds(restore);
    entry.restoreBounds = null;
    entry.maximized = false;
  } else {
    entry.restoreBounds = entry.win.getBounds();
    entry.win.setBounds(area);
    entry.maximized = true;
  }
  broadcastState();
}

export function snapWindow(winId: number, edge: SnapEdge): void {
  const entry = findEntry(winId);
  if (!entry || entry.win.isDestroyed()) return;
  const area = workArea(screen.getDisplayMatching(entry.win.getBounds()));
  const half = Math.round(area.width / 2);
  const halfH = Math.round(area.height / 2);

  entry.restoreBounds ??= entry.win.getBounds();
  entry.maximized = edge === 'maximize';

  const target = (() => {
    switch (edge) {
      case 'left':
        return { x: area.x, y: area.y, width: half, height: area.height };
      case 'right':
        return { x: area.x + half, y: area.y, width: area.width - half, height: area.height };
      case 'top':
        return { x: area.x, y: area.y, width: area.width, height: area.height };
      case 'top-left':
        return { x: area.x, y: area.y, width: half, height: halfH };
      case 'top-right':
        return { x: area.x + half, y: area.y, width: area.width - half, height: halfH };
      case 'bottom-left':
        return { x: area.x, y: area.y + halfH, width: half, height: area.height - halfH };
      case 'bottom-right':
        return {
          x: area.x + half,
          y: area.y + halfH,
          width: area.width - half,
          height: area.height - halfH,
        };
      case 'bottom':
        return { x: area.x, y: area.y, width: area.width, height: area.height };
      case 'maximize':
      default:
        return { x: area.x, y: area.y, width: area.width, height: area.height };
    }
  })();

  entry.win.setBounds(target);
  broadcastState();
}

export function windowInfo(win: BrowserWindow): WindowInfo | null {
  const entry = findEntry(win.id);
  if (!entry) return null;
  const def = findApp(entry.appId);
  return {
    id: win.id,
    appId: entry.appId,
    title: def?.name ?? win.getTitle(),
    minimized: win.isMinimized(),
    maximized: entry.maximized,
    focused: win.isFocused(),
  };
}

export function listWindows(): WindowInfo[] {
  return [...appWindows.values()]
    .filter((e) => !e.win.isDestroyed())
    .map((e) => windowInfo(e.win))
    .filter((w): w is WindowInfo => w !== null);
}

export function getShellState(): ShellState {
  return {
    settings: getSettings(),
    windows: listWindows(),
    apps: APPS,
    platform: process.platform,
    hostname: process.env.HOSTNAME ?? 'l11',
    username: process.env.USER ?? process.env.LOGNAME ?? 'utilisateur',
  };
}

export function broadcastState(): void {
  const state = getShellState();
  const targets = [desktopWindow, ...[...appWindows.values()].map((e) => e.win)];
  for (const win of targets) {
    if (!win || win.isDestroyed()) continue;
    win.webContents.send('l11:shell:event', { type: 'state', state });
  }
}

export function applySettings(patch: Partial<ShellSettings>): ShellState {
  updateSettings(patch);
  broadcastState();
  return getShellState();
}

export function toggleDesktopStartMenu(): void {
  if (!desktopWindow || desktopWindow.isDestroyed()) return;
  desktopWindow.webContents.send('l11:shell:event', { type: 'toggle-start' });
}

/** Demande l'ouverture du dialogue d'arrêt (raccourci clavier global). */
export function requestQuitDialog(): void {
  if (!desktopWindow || desktopWindow.isDestroyed()) return;
  desktopWindow.webContents.send('l11:shell:event', { type: 'quit-request' });
}

/** Vrai si le WebContents appartient à une fenêtre créée par la coquille. */
export function isTrustedWebContents(wc: Electron.WebContents): boolean {
  if (desktopWindow && !desktopWindow.isDestroyed() && desktopWindow.webContents === wc) {
    return true;
  }
  return [...appWindows.values()].some((e) => !e.win.isDestroyed() && e.win.webContents === wc);
}
