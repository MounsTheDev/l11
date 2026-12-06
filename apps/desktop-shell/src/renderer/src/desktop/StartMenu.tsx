import { useEffect, useMemo, useRef, useState } from 'react';
import { AppIcon, ContextMenu, Icon, type MenuItem } from '@l11/ui';
import type { AppDefinition } from '@shared/types';

interface StartMenuProps {
  apps: AppDefinition[];
  /** Identifiants épinglés, dans l'ordre d'affichage. */
  pinnedApps: string[];
  username: string;
  onLaunch: (appId: string, arg?: string) => void;
  /** Épingle ou détache une application du menu Démarrer. */
  onTogglePin: (appId: string, pinned: boolean) => void;
  /** Demande l'arrêt de la session (confirmation affichée par le bureau). */
  onRequestStop: () => void;
  onClose: () => void;
}

interface Entry {
  key: string;
  label: string;
  app: string;
  arg?: string;
  subtitle: string;
  /** Raccourci de dossier : pas une application installée. */
  folder?: boolean;
}

/** Raccourcis de dossiers listés dans « Toutes les applications ». */
const FOLDER_ENTRIES: Entry[] = [
  {
    key: 'home',
    label: 'Dossier personnel',
    app: 'files',
    subtitle: 'Dossier',
    folder: true,
  },
  {
    key: 'docs',
    label: 'Documents',
    app: 'files',
    arg: '~/Documents',
    subtitle: 'Dossier',
    folder: true,
  },
  {
    key: 'images',
    label: 'Images',
    app: 'files',
    arg: '~/Images',
    subtitle: 'Dossier',
    folder: true,
  },
  {
    key: 'downloads',
    label: 'Téléchargements',
    app: 'files',
    arg: '~/Téléchargements',
    subtitle: 'Dossier',
    folder: true,
  },
  {
    key: 'music',
    label: 'Musique',
    app: 'files',
    arg: '~/Musique',
    subtitle: 'Dossier',
    folder: true,
  },
  {
    key: 'videos',
    label: 'Vidéos',
    app: 'files',
    arg: '~/Vidéos',
    subtitle: 'Dossier',
    folder: true,
  },
];

const RECOMMENDED = [
  { key: 'rec-home', label: 'Dossier personnel', subtitle: 'Récemment utilisé', app: 'files' },
  { key: 'rec-settings', label: 'Personnalisation', subtitle: 'Paramètres', app: 'settings' },
  { key: 'rec-notepad', label: 'Bloc-notes', subtitle: 'Récemment ajouté', app: 'notepad' },
  { key: 'rec-terminal', label: 'Terminal', subtitle: 'Applications', app: 'terminal' },
];

type View = 'home' | 'all';

export function StartMenu({
  apps,
  pinnedApps,
  username,
  onLaunch,
  onTogglePin,
  onRequestStop,
  onClose,
}: StartMenuProps) {
  const [query, setQuery] = useState('');
  const [view, setView] = useState<View>('home');
  const [allLayout, setAllLayout] = useState<'list' | 'grid'>('list');
  const [powerOpen, setPowerOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [optionsMenu, setOptionsMenu] = useState<{ x: number; y: number; entry: Entry } | null>(
    null,
  );
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const allEntries = useMemo<Entry[]>(() => {
    const list: Entry[] = [
      ...apps.map((app) => ({
        key: app.id,
        label: app.name,
        app: app.id,
        subtitle: 'Application',
      })),
      ...FOLDER_ENTRIES,
    ];
    return list.sort((a, b) => a.label.localeCompare(b.label, 'fr', { sensitivity: 'base' }));
  }, [apps]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return allEntries.filter((entry) => entry.label.toLowerCase().includes(q));
  }, [allEntries, query]);

  // Groupement alphabétique de la liste « Toutes les applications ».
  const groups = useMemo(() => {
    const map = new Map<string, Entry[]>();
    for (const entry of allEntries) {
      const letter = entry.label[0]?.toLocaleUpperCase('fr') ?? '#';
      const bucket = map.get(letter) ?? [];
      bucket.push(entry);
      map.set(letter, bucket);
    }
    return [...map.entries()];
  }, [allEntries]);

  const open = (entry: Entry | { app: string; key: string }) => {
    const target = entry as Entry;
    onLaunch(target.app, target.arg);
  };

  const onSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, -1));
    } else if (event.key === 'Enter') {
      const entry = results[activeIndex] ?? results[0];
      if (entry) open(entry);
    } else if (event.key === 'Escape') {
      if (query) {
        setQuery('');
        setActiveIndex(-1);
      } else {
        onClose();
      }
    }
  };

  const pinned = pinnedApps
    .map((id) => apps.find((app) => app.id === id))
    .filter((app): app is AppDefinition => Boolean(app));
  const isPinned = (appId: string) => pinnedApps.includes(appId);

  const optionsItems = (entry: Entry): MenuItem[] => [
    { label: 'Ouvrir', icon: 'folderOpen', onSelect: () => open(entry) },
    { separator: true },
    isPinned(entry.app)
      ? {
          label: 'Détacher du menu Démarrer',
          icon: 'pin',
          onSelect: () => onTogglePin(entry.app, false),
        }
      : {
          label: 'Épingler au menu Démarrer',
          icon: 'pin',
          onSelect: () => onTogglePin(entry.app, true),
        },
  ];

  return (
    <section className="start" role="dialog" aria-label="Menu Démarrer">
      <div className="start__search">
        <Icon name="search" size={16} />
        <input
          ref={inputRef}
          type="search"
          placeholder={
            view === 'all'
              ? 'Rechercher une application'
              : 'Rechercher des applications, des paramètres et des documents'
          }
          value={query}
          aria-label="Rechercher"
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(-1);
          }}
          onKeyDown={onSearchKeyDown}
        />
        {query ? (
          <button
            type="button"
            className="start__clear"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            aria-label="Effacer la recherche"
          >
            <Icon name="close" size={12} />
          </button>
        ) : null}
      </div>

      <div className="start__body">
        {query ? (
          <div className="start__results" role="listbox" aria-label="Résultats">
            <p className="start__section-head">Meilleurs résultats</p>
            {results.length === 0 ? (
              <p className="start__empty">Aucune application ne correspond à « {query} ».</p>
            ) : (
              results.map((entry, index) => (
                <button
                  key={entry.key}
                  type="button"
                  role="option"
                  aria-selected={index === activeIndex}
                  className={`start__result ${index === activeIndex ? 'is-active' : ''}`}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => open(entry)}
                >
                  {entry.folder ? (
                    <Icon name="folder" size={24} />
                  ) : (
                    <AppIcon app={entry.app} size={24} />
                  )}
                  <span>
                    <strong>{entry.label}</strong>
                    <small>{entry.subtitle}</small>
                  </span>
                </button>
              ))
            )}
          </div>
        ) : view === 'home' ? (
          <>
            <div className="start__section">
              <div className="start__section-head">
                <span>Épinglé</span>
                <button type="button" className="start__more" onClick={() => setView('all')}>
                  Toutes les applications
                  <Icon name="chevronRight" size={12} />
                </button>
              </div>
              <div className="start__grid">
                {pinned.map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    className="start__tile"
                    onClick={() => onLaunch(app.id)}
                    onContextMenu={(event) => {
                      event.preventDefault();
                      setOptionsMenu({
                        x: event.clientX,
                        y: event.clientY,
                        entry: {
                          key: app.id,
                          label: app.name,
                          app: app.id,
                          subtitle: 'Application',
                        },
                      });
                    }}
                    title={app.name}
                  >
                    <AppIcon app={app.id} size={32} />
                    <span>{app.name}</span>
                  </button>
                ))}
                {Array.from({ length: Math.max(0, 11 - pinned.length) }).map((_, index) => (
                  <div
                    key={`slot-${index}`}
                    className="start__tile start__tile--empty"
                    aria-hidden="true"
                  />
                ))}
              </div>
            </div>

            <div className="start__section start__section--rec">
              <div className="start__section-head">
                <span>Recommandé</span>
                <button type="button" className="start__more" onClick={() => setView('all')}>
                  Plus
                  <Icon name="chevronRight" size={12} />
                </button>
              </div>
              <div className="start__rec-grid">
                {RECOMMENDED.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    className="start__rec"
                    onClick={() => onLaunch(item.app)}
                  >
                    <AppIcon app={item.app} size={26} />
                    <span>
                      <strong>{item.label}</strong>
                      <small>{item.subtitle}</small>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="start__all">
            <div className="start__section-head start__section-head--all">
              <button type="button" className="start__back" onClick={() => setView('home')}>
                <Icon name="chevronLeft" size={14} />
                Retour
              </button>
              <span>{allEntries.length} éléments</span>
              <div className="start__layout-toggle" role="group" aria-label="Disposition">
                <button
                  type="button"
                  className={allLayout === 'list' ? 'is-active' : ''}
                  aria-pressed={allLayout === 'list'}
                  aria-label="Vue liste"
                  title="Vue liste"
                  onClick={() => setAllLayout('list')}
                >
                  <Icon name="appsList" size={16} />
                </button>
                <button
                  type="button"
                  className={allLayout === 'grid' ? 'is-active' : ''}
                  aria-pressed={allLayout === 'grid'}
                  aria-label="Vue grille"
                  title="Vue grille"
                  onClick={() => setAllLayout('grid')}
                >
                  <Icon name="grid" size={16} />
                </button>
              </div>
            </div>

            <div className={`start__all-content ${allLayout === 'grid' ? 'is-grid' : ''}`}>
              {groups.map(([letter, entries]) => (
                <div
                  key={letter}
                  className="start__group"
                  role="group"
                  aria-label={`Applications : ${letter}`}
                >
                  <p className="start__letter" aria-hidden="true">
                    {letter}
                  </p>
                  <div className="start__group-items">
                    {entries.map((entry) => (
                      <button
                        key={entry.key}
                        type="button"
                        className="start__allitem"
                        onClick={() => open(entry)}
                        onContextMenu={(event) => {
                          event.preventDefault();
                          setOptionsMenu({ x: event.clientX, y: event.clientY, entry });
                        }}
                        title={entry.label}
                      >
                        {entry.folder ? (
                          <Icon name="folder" size={allLayout === 'grid' ? 28 : 20} />
                        ) : (
                          <AppIcon app={entry.app} size={allLayout === 'grid' ? 28 : 20} />
                        )}
                        <span>{entry.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {optionsMenu ? (
        <ContextMenu
          x={optionsMenu.x}
          y={optionsMenu.y}
          items={optionsItems(optionsMenu.entry)}
          label={`Options de ${optionsMenu.entry.label}`}
          onClose={() => setOptionsMenu(null)}
        />
      ) : null}

      <footer className="start__footer">
        <div className="start__footer-wrap">
          {accountOpen ? (
            <div className="start__popover" role="menu" aria-label="Compte">
              <button type="button" role="menuitem" disabled>
                <Icon name="person" size={16} />
                Changer de compte
              </button>
              <button type="button" role="menuitem" disabled>
                <Icon name="lock" size={16} />
                Verrouiller
              </button>
              <button type="button" role="menuitem" disabled>
                <Icon name="power" size={16} />
                Se déconnecter
              </button>
            </div>
          ) : null}
          <button
            type="button"
            className={`start__user ${accountOpen ? 'is-active' : ''}`}
            aria-haspopup="menu"
            aria-expanded={accountOpen}
            onClick={() => {
              setAccountOpen((v) => !v);
              setPowerOpen(false);
            }}
          >
            <span className="start__avatar">
              <Icon name="person" size={16} />
            </span>
            <span>{username}</span>
          </button>
        </div>

        <div className="start__power-wrap">
          {powerOpen ? (
            <div className="start__popover" role="menu" aria-label="Alimentation">
              <button type="button" role="menuitem" disabled>
                <Icon name="moon" size={16} />
                Veille
              </button>
              <button type="button" role="menuitem" onClick={() => window.location.reload()}>
                <Icon name="sync" size={16} />
                Redémarrer
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setPowerOpen(false);
                  onRequestStop();
                }}
              >
                <Icon name="power" size={16} />
                Quitter L11
              </button>
            </div>
          ) : null}
          <button
            type="button"
            className={`start__power ${powerOpen ? 'is-active' : ''}`}
            aria-label="Alimentation"
            aria-haspopup="menu"
            aria-expanded={powerOpen}
            onClick={() => {
              setPowerOpen((v) => !v);
              setAccountOpen(false);
            }}
          >
            <Icon name="power" size={18} />
          </button>
        </div>
      </footer>
    </section>
  );
}
