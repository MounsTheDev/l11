import type { BrowserWindow } from 'electron';
import { closeWindow, snapWindow, toggleDesktopStartMenu, toggleMaximize } from './window-manager';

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

      // Alt + F4 : fermer la fenêtre active
      if (input.alt && key === 'F4') {
        event.preventDefault();
        metaAlone = false;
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
