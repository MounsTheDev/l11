import type { BrowserWindow } from 'electron';
import {
  closeWindow,
  getDesktopWindow,
  requestQuitDialog,
  snapWindow,
  toggleDesktopStartMenu,
  toggleMaximize,
} from './window-manager';
import { startCapture } from './capture';

/**
 * Raccourcis clavier de la coquille, appliqués à chaque fenêtre L11.
 *
 * `before-input-event` est utilisé plutôt que `globalShortcut` : il fonctionne
 * aussi pour la touche Super seule, que les gestionnaires de fenêtres Linux
 * refusent d'enregistrer globalement.
 */
export function attachShellKeys(win: BrowserWindow): void {
  let metaAlone = false;

  win.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown') {
      if (input.key === 'Meta') {
        metaAlone = !input.control && !input.alt && !input.shift;
        return;
      }

      const key = input.key;
      const lower = key.toLowerCase();

      // Super + flèches : ancrage, comme Win + ←/→/↑
      if (input.meta && (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'ArrowUp')) {
        event.preventDefault();
        metaAlone = false;
        snapWindow(win.id, key === 'ArrowLeft' ? 'left' : key === 'ArrowRight' ? 'right' : 'top');
        return;
      }

      // Super + Haut : agrandir / restaurer
      if (input.meta && (key === 'ArrowDown' || lower === 'd')) {
        if (key === 'ArrowDown') {
          event.preventDefault();
          toggleMaximize(win.id);
        }
        metaAlone = false;
        return;
      }

      // F2 : capture d'écran annotée (retour développeur)
      if (key === 'F2') {
        event.preventDefault();
        metaAlone = false;
        void startCapture();
        return;
      }

      // Ctrl + Alt + Q : ouvrir le dialogue d'arrêt (sortie de secours)
      if (input.control && input.alt && lower === 'q') {
        event.preventDefault();
        metaAlone = false;
        requestQuitDialog();
        return;
      }

      // Alt + F4 : fermer la fenêtre active (jamais le bureau en kiosque)
      if (input.alt && key === 'F4') {
        event.preventDefault();
        metaAlone = false;
        if (win === getDesktopWindow()) {
          toggleDesktopStartMenu();
          return;
        }
        closeWindow(win.id);
        return;
      }

      if (input.meta || input.control) metaAlone = false;
      return;
    }

    if (input.type === 'keyUp' && input.key === 'Meta') {
      if (metaAlone) toggleDesktopStartMenu();
      metaAlone = false;
    }
  });
}
