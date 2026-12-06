import { useCallback, useEffect, useMemo, useState } from 'react';
import { Icon } from '@l11/ui';
import type { FsEntry } from '@shared/types';

interface HistoryEntry {
  path: string;
  entries: FsEntry[];
}

const PLACES = [
  { key: 'home', label: 'Accueil', icon: 'folder' as const },
  { key: 'Documents', label: 'Documents', icon: 'notepad' as const },
  { key: 'Images', label: 'Images', icon: 'palette' as const },
  { key: 'Téléchargements', label: 'Téléchargements', icon: 'download' as const },
];

export function FilesApp() {
  const [home, setHome] = useState('');
  const [path, setPath] = useState('');
  const [entries, setEntries] = useState<FsEntry[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  const load = useCallback(async (target: string, pushHistory = true) => {
    setLoading(true);
    setError(null);
    try {
      const list = await window.l11.fs.list(target);
      setPath(target);
      setEntries(list);
      setSelected(null);
      setQuery('');
      if (pushHistory) setHistory((h) => [...h.slice(-20), { path: target, entries: list }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    void window.l11.fs.home().then((h) => {
      if (!alive) return;
      setHome(h);
      void load(h);
    });
    return () => {
      alive = false;
    };
  }, [load]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((entry) => entry.name.toLowerCase().includes(q));
  }, [entries, query]);

  const goBack = () => {
    if (history.length < 2) return;
    const previous = history[history.length - 2];
    setHistory((h) => h.slice(0, -1));
    void load(previous.path, false);
  };

  const goUp = () => {
    if (!path || path === home) return;
    const parent = path.replace(/\/[^/]+\/?$/, '') || '/';
    void load(parent);
  };

  const crumbs = path.replace(home, '~').split('/').filter(Boolean);

  return (
    <div className="files">
      <nav className="files__sidebar" aria-label="Emplacements">
        <p className="files__sidebar-title">Accès rapide</p>
        {PLACES.map((place) => {
          const target = place.key === 'home' ? home : `${home}/${place.key}`;
          const active = path === target;
          return (
            <button
              key={place.key}
              type="button"
              className={`files__place ${active ? 'is-active' : ''}`}
              onClick={() => void load(target)}
              title={target}
            >
              <Icon name={place.icon} size={16} />
              <span>{place.label}</span>
            </button>
          );
        })}
        <p className="files__sidebar-title">Système</p>
        <button type="button" className="files__place" onClick={() => void load('/etc')}>
          <Icon name="folder" size={16} />
          <span>etc</span>
        </button>
        <button type="button" className="files__place" onClick={() => void load('/usr/share')}>
          <Icon name="folder" size={16} />
          <span>usr/share</span>
        </button>
      </nav>

      <div className="files__main">
        <div className="files__toolbar">
          <button
            type="button"
            className="iconbtn"
            aria-label="Précédent"
            onClick={goBack}
            disabled={history.length < 2}
          >
            <Icon name="chevronLeft" size={16} />
          </button>
          <button
            type="button"
            className="iconbtn"
            aria-label="Dossier parent"
            onClick={goUp}
            disabled={!path || path === home}
          >
            <Icon name="chevronDown" size={16} style={{ transform: 'rotate(90deg)' }} />
          </button>

          <div className="files__breadcrumb" title={path}>
            <Icon name="folder" size={14} />
            <span>~</span>
            {crumbs.map((c, i) => (
              <span key={`${c}-${i}`} className="files__crumb">
                <Icon name="chevronRight" size={10} />
                {i === 0 && c === '~' ? 'Accueil' : c}
              </span>
            ))}
          </div>

          <div className="files__search">
            <Icon name="search" size={14} />
            <input
              type="search"
              placeholder="Rechercher"
              aria-label="Rechercher dans ce dossier"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="files__content">
          {loading ? <p className="files__status">Chargement…</p> : null}
          {error ? (
            <p className="files__status files__status--error">Accès impossible : {error}</p>
          ) : null}
          {!loading && !error && visible.length === 0 ? (
            <p className="files__status">
              {query ? 'Aucun élément ne correspond.' : 'Dossier vide.'}
            </p>
          ) : null}

          <div className="files__grid">
            {visible.map((entry) => (
              <button
                key={entry.path}
                type="button"
                className={`files__item ${selected === entry.path ? 'is-selected' : ''}`}
                aria-pressed={selected === entry.path}
                onClick={() => setSelected(entry.path)}
                onDoubleClick={() => {
                  if (entry.isDir) void load(entry.path);
                }}
                title={entry.path}
              >
                <span className={`files__item-icon ${entry.isDir ? 'is-dir' : ''}`}>
                  <Icon name={entry.isDir ? 'folder' : 'notepad'} size={32} strokeWidth={1.2} />
                </span>
                <span className="files__item-name">{entry.name}</span>
                <span className="files__item-meta">
                  {entry.isDir ? 'Dossier' : formatSize(entry.size)}
                </span>
              </button>
            ))}
          </div>
        </div>

        <footer className="files__statusbar">
          <span>{visible.length} éléments</span>
          {selected ? <span title={selected}>{selected.replace(home, '~')}</span> : null}
        </footer>
      </div>
    </div>
  );
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  const units = ['Ko', 'Mo', 'Go', 'To'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(value < 10 ? 1 : 0)} ${units[unit]}`;
}
