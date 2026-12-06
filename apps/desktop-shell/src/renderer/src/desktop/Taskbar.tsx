import { useEffect, useState } from 'react';
import { AppIcon, Icon } from '@l11/ui';
import type { ShellState } from '@shared/types';

interface TaskbarProps {
  state: ShellState;
  startOpen: boolean;
  quickOpen: boolean;
  onToggleStart: () => void;
  onToggleQuick: () => void;
  onLaunch: (appId: string) => void;
  onContextMenu: (event: React.MouseEvent) => void;
}

export function Taskbar({
  state,
  startOpen,
  quickOpen,
  onToggleStart,
  onToggleQuick,
  onLaunch,
  onContextMenu,
}: TaskbarProps) {
  // Applications épinglées, puis applications en cours non épinglées.
  const pinned = state.apps.filter((a) => a.pinned);
  const extras = state.apps.filter((a) => !a.pinned && state.windows.some((w) => w.appId === a.id));
  const items = [...pinned, ...extras];

  const handleClick = (appId: string) => {
    const wins = state.windows.filter((w) => w.appId === appId);
    if (wins.length === 0) {
      onLaunch(appId);
      return;
    }
    const focused = wins.find((w) => w.focused && !w.minimized);
    const target = focused ?? wins.find((w) => !w.minimized) ?? wins[0];
    void window.l11.win.toggle(target.id);
  };

  return (
    <footer
      className="taskbar"
      role="toolbar"
      aria-label="Barre des tâches"
      onContextMenu={onContextMenu}
    >
      <div className="taskbar__side taskbar__side--left" />

      <div className="taskbar__center">
        <TaskbarButton label="Démarrer" active={startOpen} onClick={onToggleStart} start>
          <Icon name="start" size={23} />
        </TaskbarButton>

        <TaskbarButton label="Rechercher" onClick={onToggleStart}>
          <Icon name="search" size={21} />
        </TaskbarButton>

        <TaskbarButton label="Affichage des tâches" onClick={onToggleStart}>
          <Icon name="taskview" size={21} />
        </TaskbarButton>

        <span className="taskbar__sep" aria-hidden="true" />

        {items.map((app) => {
          const wins = state.windows.filter((w) => w.appId === app.id);
          const open = wins.length > 0;
          const focused = wins.some((w) => w.focused && !w.minimized);
          return (
            <TaskbarButton
              key={app.id}
              label={app.name}
              active={focused}
              open={open}
              onClick={() => handleClick(app.id)}
            >
              <AppIcon app={app.id} size={23} />
            </TaskbarButton>
          );
        })}
      </div>

      <div className="taskbar__side taskbar__side--right">
        <button
          type="button"
          className={`tray__btn ${quickOpen ? 'is-active' : ''}`}
          aria-label="Réseau, son et batterie"
          title="Réseau, son et batterie"
          onClick={onToggleQuick}
        >
          <Icon name="wifi" size={17} />
          <Icon name="volume" size={17} />
          <Icon name="battery" size={19} />
        </button>

        <Clock />

        <button type="button" className="tray__btn tray__bell" aria-label="Notifications">
          <Icon name="bell" size={17} />
          <span className="tray__badge" aria-hidden="true" />
        </button>
      </div>
    </footer>
  );
}

interface TaskbarButtonProps {
  label: string;
  children: React.ReactNode;
  active?: boolean;
  open?: boolean;
  start?: boolean;
  onClick: () => void;
}

function TaskbarButton({
  label,
  children,
  active = false,
  open = false,
  start = false,
  onClick,
}: TaskbarButtonProps) {
  return (
    <button
      type="button"
      className={`taskbtn ${active ? 'is-active' : ''} ${open ? 'is-open' : ''} ${start ? 'taskbtn--start' : ''}`}
      aria-label={label}
      title={label}
      aria-pressed={active}
      onClick={onClick}
    >
      <span className="taskbtn__icon">{children}</span>
      {open ? <span className="taskbtn__dot" aria-hidden="true" /> : null}
    </button>
  );
}

function Clock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 10_000);
    return () => window.clearInterval(id);
  }, []);

  const time = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const date = now.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  return (
    <div className="tray__clock" aria-label={`${time} ${date}`}>
      <span>{time}</span>
      <span>{date}</span>
    </div>
  );
}
