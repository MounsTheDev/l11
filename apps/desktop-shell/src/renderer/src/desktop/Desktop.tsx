import { useCallback, useEffect, useState } from 'react';
import { useShellState } from '../hooks/useShell';
import { Taskbar } from './Taskbar';
import { StartMenu } from './StartMenu';
import { QuickSettings } from './QuickSettings';
import { wallpaperById } from './wallpapers';

export function Desktop() {
  const { state, error } = useShellState();
  const [startOpen, setStartOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);

  const closeAll = useCallback(() => {
    setStartOpen(false);
    setQuickOpen(false);
  }, []);

  // Super (touche seule) est traduit en événement par le processus principal.
  useEffect(() => {
    if (!window.l11) return;
    return window.l11.shell.onEvent((event) => {
      if (event.type === 'toggle-start') {
        setQuickOpen(false);
        setStartOpen((open) => !open);
      }
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAll();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeAll]);

  if (error) {
    return (
      <div className="desk-error">
        <h1>L11 n’a pas pu démarrer</h1>
        <p>{error}</p>
        <p className="desk-error__hint">Lancez la coquille avec `npm run dev`.</p>
      </div>
    );
  }

  if (!state) return <div className="desk-boot" aria-busy="true" />;

  const wallpaper = wallpaperById(state.settings.wallpaper);

  return (
    <div className="desk">
      <div className="desk__wallpaper" style={{ background: wallpaper.css }} aria-hidden="true" />

      {/* Surface du bureau : un clic ferme les menus volants. */}
      <div className="desk__surface" onClick={closeAll} />

      {startOpen ? (
        <StartMenu
          apps={state.apps}
          username={state.username}
          onClose={() => setStartOpen(false)}
          onLaunch={(id) => {
            void window.l11.apps.launch(id);
            setStartOpen(false);
          }}
        />
      ) : null}

      {quickOpen ? (
        <QuickSettings
          state={state}
          onClose={() => setQuickOpen(false)}
          onChange={(patch) => void window.l11.shell.setSettings(patch)}
        />
      ) : null}

      <Taskbar
        state={state}
        startOpen={startOpen}
        quickOpen={quickOpen}
        onToggleStart={() => {
          setQuickOpen(false);
          setStartOpen((open) => !open);
        }}
        onToggleQuick={() => {
          setStartOpen(false);
          setQuickOpen((open) => !open);
        }}
        onLaunch={(id) => {
          setStartOpen(false);
          setQuickOpen(false);
          void window.l11.apps.launch(id);
        }}
      />
    </div>
  );
}
