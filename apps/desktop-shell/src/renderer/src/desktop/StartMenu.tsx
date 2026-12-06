import { useEffect, useMemo, useRef, useState } from 'react';
import { AppIcon, Icon } from '@l11/ui';
import type { AppDefinition } from '@shared/types';

interface StartMenuProps {
  apps: AppDefinition[];
  username: string;
  onLaunch: (appId: string) => void;
  onClose: () => void;
}

/** Raccourcis de la section « Recommandé » (Windows 11 : fichiers + applis). */
const RECOMMENDED = [
  { app: 'files', title: 'Dossier personnel', subtitle: 'Explorateur de fichiers' },
  { app: 'settings', title: 'Personnalisation', subtitle: 'Paramètres' },
  { app: 'notepad', title: 'Bloc-notes', subtitle: 'Récemment ajouté' },
  { app: 'terminal', title: 'Terminal', subtitle: 'Applications' },
];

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
  const firstResult = results[0];

  return (
    <section className="start" role="dialog" aria-label="Menu Démarrer">
      <div className="start__search">
        <Icon name="search" size={16} />
        <input
          ref={inputRef}
          type="search"
          placeholder="Rechercher des applications, des paramètres et des documents"
          value={query}
          aria-label="Rechercher"
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && firstResult) onLaunch(firstResult.id);
            if (e.key === 'Escape') onClose();
          }}
        />
        {query ? (
          <button
            type="button"
            className="start__clear"
            onClick={() => setQuery('')}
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
              results.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  role="option"
                  aria-selected={false}
                  className="start__result"
                  onClick={() => onLaunch(app.id)}
                >
                  <AppIcon app={app.id} size={24} />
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
                    title={app.name}
                  >
                    <AppIcon app={app.id} size={32} />
                    <span>{app.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="start__section start__section--rec">
              <div className="start__section-head">
                <span>Recommandé</span>
                <button type="button" className="start__more">
                  Plus
                  <Icon name="chevronRight" size={12} />
                </button>
              </div>
              <div className="start__rec-grid">
                {RECOMMENDED.map((item) => (
                  <button
                    key={item.app}
                    type="button"
                    className="start__rec"
                    onClick={() => onLaunch(item.app)}
                  >
                    <AppIcon app={item.app} size={26} />
                    <span>
                      <strong>{item.title}</strong>
                      <small>{item.subtitle}</small>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      <footer className="start__footer">
        <button type="button" className="start__user">
          <span className="start__avatar">
            <Icon name="person" size={16} />
          </span>
          <span>{username}</span>
        </button>

        <div className="start__power-wrap">
          {powerOpen ? (
            <div className="start__power-menu" role="menu">
              <button type="button" role="menuitem" onClick={() => window.location.reload()}>
                <Icon name="power" size={16} />
                Redémarrer
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  window.close();
                }}
              >
                <Icon name="power" size={16} />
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
