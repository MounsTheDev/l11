import { useEffect, useState } from 'react';
import type { ShellEvent, ShellState } from '@shared/types';
import { makeAccent } from '@l11/tokens';

export function bridge() {
  if (!window.l11) {
    throw new Error(
      'Le pont L11 (preload) est introuvable. Lancez la coquille avec `npm run dev`.',
    );
  }
  return window.l11;
}

/** Applique thème + accent à <html> et aux variables CSS. */
export function applyTheme(state: ShellState): void {
  const root = document.documentElement;
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const theme =
    state.settings.theme === 'system' ? (prefersDark ? 'dark' : 'light') : state.settings.theme;

  root.dataset.theme = theme;
  const accent = makeAccent(state.settings.accent);
  root.style.setProperty('--l11-accent', accent.base);
  root.style.setProperty('--l11-accent-dark1', accent.dark1);
  root.style.setProperty('--l11-accent-dark2', accent.dark2);
  root.style.setProperty('--l11-accent-dark3', accent.dark3);
  root.style.setProperty('--l11-accent-light1', accent.light1);
  root.style.setProperty('--l11-accent-light2', accent.light2);
  root.style.setProperty('--l11-accent-light3', accent.light3);

  const [r, g, b] = [1, 3, 5].map((i) => parseInt(accent.base.slice(i, i + 2), 16));
  root.style.setProperty('--l11-accent-tint', `rgba(${r}, ${g}, ${b}, 0.16)`);
}

/**
 * État global de la coquille, synchronisé par le processus principal.
 * Chaque renderer (bureau ou fenêtre d'application) en reçoit une copie.
 */
export function useShellState(): { state: ShellState | null; error: string | null } {
  const [state, setState] = useState<ShellState | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const api = bridge();

    api.shell
      .getState()
      .then((initial) => {
        if (!alive) return;
        setState(initial);
      })
      .catch((err: unknown) => setError(String(err)));

    const off = api.shell.onEvent((event: ShellEvent) => {
      if (event.type === 'state') setState(event.state);
    });

    return () => {
      alive = false;
      off();
    };
  }, []);

  useEffect(() => {
    if (state) applyTheme(state);
  }, [state]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      if (state?.settings.theme === 'system') applyTheme(state);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [state]);

  return { state, error };
}
