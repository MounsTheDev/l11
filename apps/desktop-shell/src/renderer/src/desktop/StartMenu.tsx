import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon, type IconName } from '@l11/ui';
import type { AppDefinition, AppIcon } from '@shared/types';

const ICONS: Record<AppIcon, IconName> = {
  folder: 'folder',
  settings: 'settings',
  notepad: 'notepad',
  terminal: 'terminal',
};

interface StartMenuProps {
  apps: AppDefinition[];
  username: string;
  onLaunch: (appId: string) => void;
  onClose: () => void;
}

export function StartMenu({ apps, username, onLaunch, onClose }: StartMenuProps) {
  const [query, setQuery] = useState('');
  const [powerOpen, setPowerOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return apps.filter((a) => a.name.toLowerCase().includes(q));
  }, [apps, query]);

  const pinned = apps.filter((a) => a.pinned);

  return (
    <section className="start" role="dialog" aria-label="Menu Démarrer">
      <div className="start__search">
        <Icon name="search" size={16} />
        <input
          ref={inputRef}
          type="search"
          placeholder="Rechercher des applications"
          value={query}
          aria-label="Rechercher des applications"
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && results[0]) onLaunch(results[0].id);
            if (e.key === 'Escape') onClose();
          }}
        />
        {query ? (
          <button
            type="button"
            className="start__clear"
            onClick={() => setQuery('')}
            aria-label="Effacer"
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
              results.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  role="option"
                  aria-selected={false}
                  className="start__result"
                  onClick={() => onLaunch(app.id)}
                >
                  <span className="start__result-icon">
                    <Icon name={ICONS[app.icon]} size={22} />
                  </span>
                  <span>
                    <strong>{app.name}</strong>
                    <small>Application</small>
                  </span>
                </button>
              ))
            )}
          </div>
        ) : (
          <>
            <div className="start__section">
              <div className="start__section-head">
                <span>Épinglé</span>
                <button type="button" className="start__more">
                  Tout afficher <Icon name="chevronRight" size={12} />
                </button>
              </div>
              <div className="start__grid">
                {pinned.map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    className="start__tile"
                    onClick={() => onLaunch(app.id)}
                    title={app.name}
                  >
                    <Icon name={ICONS[app.icon]} size={28} strokeWidth={1.4} />
                    <span>{app.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="start__section start__section--rec">
              <div className="start__section-head">
                <span>Recommandé</span>
                <button type="button" className="start__more">
                  Plus <Icon name="chevronRight" size={12} />
                </button>
              </div>
              <div className="start__rec-grid">
                <button type="button" className="start__rec" onClick={() => onLaunch('files')}>
                  <Icon name="folder" size={20} />
                  <span>
                    <strong>Dossier personnel</strong>
                    <small>Explorateur de fichiers</small>
                  </span>
                </button>
                <button type="button" className="start__rec" onClick={() => onLaunch('settings')}>
                  <Icon name="settings" size={20} />
                  <span>
                    <strong>Paramètres</strong>
                    <small>Personnaliser L11</small>
                  </span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <footer className="start__footer">
        <button type="button" className="start__user">
          <span className="start__avatar">
            <Icon name="user" size={16} />
          </span>
          <span>{username}</span>
        </button>

        <div className="start__power-wrap">
          {powerOpen ? (
            <div className="start__power-menu" role="menu">
              <button type="button" role="menuitem" onClick={() => window.location.reload()}>
                Redémarrer
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  window.close();
                }}
              >
                Arrêter
              </button>
            </div>
          ) : null}
          <button
            type="button"
            className={`start__power ${powerOpen ? 'is-active' : ''}`}
            aria-label="Alimentation"
            aria-haspopup="menu"
            aria-expanded={powerOpen}
            onClick={() => setPowerOpen((v) => !v)}
          >
            <Icon name="power" size={18} />
          </button>
        </div>
      </footer>
    </section>
  );
}
