import { useCallback, useEffect, useMemo, useState } from 'react';
import { Icon, type IconName } from '@l11/ui';
import type { FsEntry } from '@shared/types';

interface HistoryEntry {
  path: string;
  entries: FsEntry[];
}

const PLACES: { key: string; label: string; icon: IconName }[] = [
  { key: 'home', label: 'Accueil', icon: 'home' },
  { key: 'Bureau', label: 'Bureau', icon: 'desktop' },
  { key: 'Documents', label: 'Documents', icon: 'document' },
  { key: 'Images', label: 'Images', icon: 'image' },
  { key: 'Téléchargements', label: 'Téléchargements', icon: 'download' },
  { key: 'Musique', label: 'Musique', icon: 'music' },
  { key: 'Vidéos', label: 'Vidéos', icon: 'video' },
];

const SYSTEM_PLACES: { path: string; label: string; icon: IconName }[] = [
  { path: '/etc', label: 'etc', icon: 'settings' },
  { path: '/usr/share', label: 'usr/share', icon: 'folder' },
  { path: '/tmp', label: 'tmp', icon: 'folder' },
];

/** Icône d'un fichier selon son extension — variantes couleur quand elles existent. */
function iconFor(entry: FsEntry): IconName {
  if (entry.isDir) return 'appFiles';
  const ext = entry.name.split('.').pop()?.toLowerCase() ?? '';
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico', 'avif'].includes(ext)) {
    return 'colorImage';
  }
  if (['mp4', 'mkv', 'webm', 'avi', 'mov', 'm4v'].includes(ext)) return 'colorVideo';
  if (['mp3', 'flac', 'ogg', 'wav', 'm4a', 'opus'].includes(ext)) return 'music';
  if (
    ['ts', 'tsx', 'js', 'jsx', 'py', 'sh', 'c', 'cpp', 'rs', 'go', 'json', 'yml', 'yaml'].includes(
      ext,
    )
  ) {
    return 'code';
  }
  return 'colorDocument';
}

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
      const requested = new URLSearchParams(window.location.search).get('arg');
      void load(requested ? requested.replace(/^~/, h) : h);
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
        {SYSTEM_PLACES.map((place) => (
          <button
            key={place.path}
            type="button"
            className={`files__place ${path === place.path ? 'is-active' : ''}`}
            onClick={() => void load(place.path)}
            title={place.path}
          >
            <Icon name={place.icon} size={16} />
            <span>{place.label}</span>
          </button>
        ))}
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
            <Icon name="up" size={16} />
          </button>

          <div className="files__breadcrumb" title={path}>
            <Icon name="folder" size={15} />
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

          <button type="button" className="iconbtn" aria-label="Nouveau dossier" disabled>
            <Icon name="add" size={16} />
          </button>
          <button type="button" className="iconbtn" aria-label="Supprimer" disabled>
            <Icon name="trash" size={16} />
          </button>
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
                <span className="files__item-icon">
                  <Icon name={iconFor(entry)} size={38} />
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
