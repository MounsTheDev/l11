import { useEffect, useState } from 'react';
import { AppIcon, WindowChrome } from '@l11/ui';
import type { WindowInfo } from '@shared/types';
import { useShellState } from '../hooks/useShell';
import { FilesApp } from './Files';
import { SettingsApp } from './Settings';
import { NotepadApp } from './Notepad';
import { TerminalApp } from './Terminal';

/** Coquille d'une fenêtre applicative : chrome + routage vers l'application. */
export function AppHost({ appId }: { appId: string }) {
  const { state, error } = useShellState();
  const [context, setContext] = useState<WindowInfo | null>(null);

  useEffect(() => {
    if (!window.l11) return;
    void window.l11.win.context().then(setContext);
  }, [state]);

  // La fenêtre sait aussi son état d'agrandissement via IPC (voir WindowChrome).
  const isMaximized = context?.maximized ?? false;
  const app = state?.apps.find((a) => a.id === appId);

  if (error) {
    return <div className="appboot appboot--error">{error}</div>;
  }
  if (!state) return <div className="appboot" aria-busy="true" />;

  return (
    <WindowChrome
      title={app?.name ?? 'L11'}
      icon={<AppIcon app={appId} size={16} />}
      isMaximized={isMaximized}
      onMinimize={() => void window.l11.win.minimize()}
      onToggleMaximize={() => void window.l11.win.toggleMaximize()}
      onClose={() => void window.l11.win.close()}
      onSnap={(edge) => void window.l11.win.snap(edge)}
    >
      {renderApp(appId, state)}
    </WindowChrome>
  );
}

function renderApp(appId: string, state: ReturnType<typeof useShellState>['state']) {
  if (!state) return null;
  switch (appId) {
    case 'files':
      return <FilesApp />;
    case 'settings':
      return <SettingsApp />;
    case 'notepad':
      return <NotepadApp />;
    case 'terminal':
      return <TerminalApp />;
    default:
      return <div className="appboot appboot--error">Application « {appId} » inconnue.</div>;
  }
}
