import { app, BrowserWindow, globalShortcut, screen } from 'electron';
import { registerIpc } from './ipc';
import { registerCaptureIpc } from './capture';
import { attachShellKeys } from './input';
import {
  broadcastState,
  createDesktop,
  getDesktopWindow,
  isQuitAllowed,
  KIOSK,
  openApp,
  toggleDesktopStartMenu,
} from './window-manager';

/** La coquille refuse de démarrer en root : la session doit être non privilégiée. */
if (process.getuid?.() === 0 && process.env.L11_ALLOW_ROOT !== '1') {
  console.error(
    '[l11] Démarrage en root refusé. Lancez la coquille avec un utilisateur normal,\n' +
      '      ou définissez L11_ALLOW_ROOT=1 pour un conteneur de test.',
  );
  app.exit(1);
}

// Une seule instance de la coquille par session.
if (!app.requestSingleInstanceLock()) {
  app.quit();
}

app.on('second-instance', () => {
  const desktop = getDesktopWindow();
  desktop?.show();
  desktop?.focus();
});

app.whenReady().then(() => {
  registerIpc();
  registerCaptureIpc();

  const desktop = createDesktop();
  attachShellKeys(desktop);

  // Nouvelle fenêtre applicative : on lui attache les raccourcis dès sa création.
  app.on('browser-window-created', (_event, win) => {
    if (win === getDesktopWindow()) return;
    attachShellKeys(win);
  });

  // Raccourcis globaux de secours. Super seul est capté par la session
  // (GNOME en développement) : Ctrl+Échap et Super+Espace restent fiables.
  for (const accelerator of ['Control+Escape', 'Super+Space']) {
    const ok = globalShortcut.register(accelerator, () => toggleDesktopStartMenu());
    if (!ok) console.warn(`[l11] raccourci indisponible : ${accelerator}`);
  }

  // Le bureau suit la géométrie de l'écran principal.
  const fitDesktop = () => {
    const d = getDesktopWindow();
    if (!d || d.isDestroyed()) return;
    if (KIOSK) {
      d.setFullScreen(true);
      broadcastState();
      return;
    }
    const { x, y, width, height } = screen.getPrimaryDisplay().bounds;
    d.setBounds({ x, y, width, height });
    broadcastState();
  };
  screen.on('display-metrics-changed', fitDesktop);
  screen.on('display-added', fitDesktop);
  screen.on('display-removed', fitDesktop);

  // Ouverture demandée en ligne de commande : l11-desktop files
  const wanted = process.argv.find((a) => /^(files|settings|notepad|terminal)$/.test(a));
  if (wanted) openApp(wanted);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createDesktop();
  });
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  // En kiosque, la disparition du bureau (crash, fermeture forcée) ne doit pas
  // terminer la session en douce : on le recrée, sauf arrêt demandé.
  if (isQuitAllowed()) {
    app.quit();
    return;
  }
  const desktop = getDesktopWindow();
  if (!desktop || desktop.isDestroyed()) {
    createDesktop();
    attachShellKeys(getDesktopWindow() as BrowserWindow);
  }
});

// Pas de chargement de contenu distant arbitraire dans les WebContents L11.
app.on('web-contents-created', (_event, contents) => {
  contents.on('will-navigate', (event, url) => {
    const dev = process.env.ELECTRON_RENDERER_URL;
    const allowed = dev && url.startsWith(dev);
    const file = url.startsWith('file://');
    if (!allowed && !file) event.preventDefault();
  });

  contents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      void import('electron').then(({ shell }) => shell.openExternal(url));
    }
    return { action: 'deny' };
  });
});
