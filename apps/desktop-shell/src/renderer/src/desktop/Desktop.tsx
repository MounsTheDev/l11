import { useCallback, useEffect, useState } from 'react';
import { ContextMenu, type MenuItem } from '@l11/ui';
import type { DesktopIconSize, ShellSettings } from '@shared/types';
import { useShellState } from '../hooks/useShell';
import { Taskbar } from './Taskbar';
import { StartMenu } from './StartMenu';
import { QuickSettings } from './QuickSettings';
import { DesktopIcons, type DesktopItem } from './DesktopIcons';
import { PowerDialog } from './PowerDialog';
import { wallpaperById } from './wallpapers';

interface MenuState {
  x: number;
  y: number;
  label: string;
  items: MenuItem[];
}

export function Desktop() {
  const { state, error } = useShellState();
  const [startOpen, setStartOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [stopDialog, setStopDialog] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);

  const closeAll = useCallback(() => {
    setStartOpen(false);
    setQuickOpen(false);
    setMenu(null);
  }, []);
  // La géométrie réelle de l'écran vient du renderer : si le compositeur a
  // agrandi la fenêtre au-delà de l'écran, la barre des tâches sortirait du
  // cadre. On recale dès le premier rendu puis à chaque redimensionnement.
  useEffect(() => {
    if (!window.l11) return;
    const report = () => {
      void window.l11.shell.reportViewport(window.screen.width, window.screen.height);
    };
    report();
    window.addEventListener('resize', report);
    return () => window.removeEventListener('resize', report);
  }, []);

  // Super (touche seule) est traduit en événement par le processus principal.
  useEffect(() => {
    if (!window.l11) return;
    return window.l11.shell.onEvent((event) => {
      if (event.type === 'toggle-start') {
        setQuickOpen(false);
        setMenu(null);
        setStartOpen((open) => !open);
      }
      if (event.type === 'quit-request') {
        setStartOpen(false);
        setQuickOpen(false);
        setMenu(null);
        setStopDialog(true);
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

  const update = (patch: Partial<ShellSettings>) => {
    void window.l11.shell.setSettings(patch);
  };

  const openItem = (item: DesktopItem) => {
    void window.l11.apps.launch(item.app, item.arg);
  };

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

  const settings = state.settings;
  const wallpaper = wallpaperById(settings.wallpaper);

  const sizeItems: MenuItem[] = (
    [
      ['large', 'Grandes icônes'],
      ['medium', 'Icônes moyennes'],
      ['small', 'Petites icônes'],
    ] as [DesktopIconSize, string][]
  ).map(([value, label]) => ({
    label,
    checked: settings.desktopIconSize === value,
    onSelect: () => update({ desktopIconSize: value }),
  }));

  const desktopMenu = (x: number, y: number): void =>
    setMenu({
      x,
      y,
      label: 'Menu du bureau',
      items: [
        { label: 'Affichage', icon: 'window', submenu: sizeItems },
        {
          label: 'Trier par',
          icon: 'grid',
          submenu: [
            { label: 'Nom', checked: true },
            { label: 'Taille', disabled: true },
            { label: 'Type', disabled: true },
            { label: 'Élément modifié', disabled: true },
          ],
        },
        {
          label: 'Actualiser',
          icon: 'sync',
          shortcut: 'F5',
          onSelect: () => setRefreshToken((n) => n + 1),
        },
        { separator: true },
        { label: 'Coller', disabled: true, shortcut: 'Ctrl+V' },
        { separator: true },
        {
          label: 'Nouveau',
          icon: 'add',
          submenu: [
            { label: 'Dossier', disabled: true },
            { label: 'Raccourci', disabled: true },
            { label: 'Document texte', disabled: true },
          ],
        },
        { separator: true },
        {
          label: 'Signaler un problème',
          icon: 'info',
          shortcut: 'F2',
          onSelect: () => void window.l11.capture.start(),
        },
        {
          label: 'Ouvrir le Terminal',
          icon: 'prompt',
          onSelect: () => void window.l11.apps.launch('terminal'),
        },
        {
          label: 'Paramètres d’affichage',
          icon: 'desktop',
          onSelect: () => void window.l11.apps.launch('settings'),
        },
        {
          label: 'Personnaliser',
          icon: 'brush',
          onSelect: () => void window.l11.apps.launch('settings'),
        },
      ],
    });

  const iconMenu = (x: number, y: number, item: DesktopItem): void =>
    setMenu({
      x,
      y,
      label: `Menu de ${item.label}`,
      items: [
        { label: 'Ouvrir', icon: 'folderOpen', onSelect: () => openItem(item) },
        { separator: true },
        { label: 'Renommer', disabled: true, shortcut: 'F2' },
        { label: 'Supprimer', icon: 'trash', disabled: true, shortcut: 'Suppr' },
        { separator: true },
        { label: 'Propriétés', disabled: true, shortcut: 'Alt+Entrée' },
      ],
    });

  return (
    <div className="desk">
      <div className="desk__wallpaper" style={{ background: wallpaper.css }} aria-hidden="true" />

      {/* Surface du bureau : un clic ferme les menus volants. */}
      <div
        className="desk__surface"
        onClick={() => {
          setStartOpen(false);
          setQuickOpen(false);
        }}
      />

      <DesktopIcons
        size={settings.desktopIconSize}
        align={settings.alignIcons}
        resetToken={refreshToken}
        onOpen={openItem}
        onContextMenu={(event, item) => {
          event.preventDefault();
          if (item) iconMenu(event.clientX, event.clientY, item);
          else desktopMenu(event.clientX, event.clientY);
        }}
      />

      {stopDialog ? (
        <PowerDialog
          onCancel={() => setStopDialog(false)}
          onConfirm={() => {
            setStopDialog(false);
            // Seule sortie du kiosque : le processus principal ferme la session.
            void window.l11.shell.quit();
          }}
        />
      ) : null}

      {menu ? (
        <ContextMenu
          x={menu.x}
          y={menu.y}
          items={menu.items}
          label={menu.label}
          onClose={() => setMenu(null)}
        />
      ) : null}

      {startOpen ? (
        <StartMenu
          apps={state.apps}
          pinnedApps={settings.pinnedApps}
          username={state.username}
          onClose={() => setStartOpen(false)}
          onLaunch={(id, arg) => {
            void window.l11.apps.launch(id, arg);
            setStartOpen(false);
          }}
          onTogglePin={(appId, shouldPin) =>
            update({
              pinnedApps: shouldPin
                ? [...settings.pinnedApps.filter((id) => id !== appId), appId]
                : settings.pinnedApps.filter((id) => id !== appId),
            })
          }
          onRequestStop={() => {
            setStartOpen(false);
            setMenu(null);
            setStopDialog(true);
          }}
        />
      ) : null}

      {quickOpen ? (
        <QuickSettings state={state} onClose={() => setQuickOpen(false)} onChange={update} />
      ) : null}

      <Taskbar
        state={state}
        pinnedApps={settings.pinnedApps}
        startOpen={startOpen}
        quickOpen={quickOpen}
        onToggleStart={() => {
          setQuickOpen(false);
          setMenu(null);
          setStartOpen((open) => !open);
        }}
        onToggleQuick={() => {
          setStartOpen(false);
          setMenu(null);
          setQuickOpen((open) => !open);
        }}
        onLaunch={(id) => {
          setStartOpen(false);
          setQuickOpen(false);
          void window.l11.apps.launch(id);
        }}
        onAppMenu={(event, appId) => {
          event.preventDefault();
          const app = state.apps.find((a) => a.id === appId);
          const windows = state.windows.filter((w) => w.appId === appId);
          const isPinnedNow = settings.pinnedApps.includes(appId);
          setMenu({
            x: event.clientX,
            y: event.clientY - 150,
            label: `Options de ${app?.name ?? 'l’application'}`,
            items: [
              {
                label: app?.name ?? 'Ouvrir',
                icon: 'folderOpen',
                onSelect: () => void window.l11.apps.launch(appId),
              },
              { separator: true },
              isPinnedNow
                ? {
                    label: 'Détacher du menu Démarrer',
                    icon: 'pin',
                    onSelect: () =>
                      update({
                        pinnedApps: settings.pinnedApps.filter((id) => id !== appId),
                      }),
                  }
                : {
                    label: 'Épingler au menu Démarrer',
                    icon: 'pin',
                    onSelect: () =>
                      update({
                        pinnedApps: [...settings.pinnedApps, appId],
                      }),
                  },
              ...(windows.length > 0
                ? [
                    { separator: true },
                    {
                      label:
                        windows.length > 1
                          ? `Fermer les ${windows.length} fenêtres`
                          : 'Fermer la fenêtre',
                      icon: 'close' as const,
                      onSelect: () => windows.forEach((w) => void window.l11.win.closeWindow(w.id)),
                    },
                  ]
                : []),
            ],
          });
        }}
        onContextMenu={(event) => {
          event.preventDefault();
          setMenu({
            x: event.clientX,
            y: event.clientY - 200,
            label: 'Menu de la barre des tâches',
            items: [
              {
                label: 'Afficher le bureau',
                icon: 'desktop',
                onSelect: () => void window.l11.win.minimizeAll(),
              },
              { separator: true },
              {
                label: 'Paramètres de la barre des tâches',
                icon: 'settings',
                onSelect: () => void window.l11.apps.launch('settings'),
              },
              { label: 'Gestionnaire des tâches', disabled: true },
            ],
          });
        }}
      />
    </div>
  );
}
