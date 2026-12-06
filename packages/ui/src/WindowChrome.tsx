import { useState, type ReactNode } from 'react';
import { Icon, type IconName } from './icons';

export interface WindowChromeProps {
  title: string;
  icon?: IconName;
  isMaximized: boolean;
  children: ReactNode;
  /** Contenu optionnel à droite du titre (onglets, recherche…). */
  titleBarExtra?: ReactNode;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onClose: () => void;
}

/**
 * Chrome de fenêtre Windows 11 : barre de titre Mica de 32 px, zone de
 * glissement, boutons Réduire / Agrandir / Fermer alignés à droite.
 *
 * Les boutons appellent les callbacks fournis (IPC vers le processus
 * principal) ; aucun accès direct à Electron ici.
 */
export function WindowChrome({
  title,
  icon,
  isMaximized,
  children,
  titleBarExtra,
  onMinimize,
  onToggleMaximize,
  onClose,
}: WindowChromeProps) {
  const [snapOpen, setSnapOpen] = useState(false);

  return (
    <div className={`l11-window ${isMaximized ? 'is-maximized' : ''}`}>
      <header className="l11-caption" onDoubleClick={onToggleMaximize}>
        <div className="l11-caption__title">
          {icon ? <Icon name={icon} size={16} className="l11-caption__icon" /> : null}
          <span className="l11-caption__text">{title}</span>
        </div>

        <div className="l11-caption__extra">{titleBarExtra}</div>

        <div className="l11-caption__buttons" onDoubleClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="l11-captionbtn"
            aria-label="Réduire"
            title="Réduire"
            onClick={onMinimize}
          >
            <Icon name="minimize" size={16} strokeWidth={1.2} />
          </button>

          <div
            className="l11-captionbtn-wrap"
            onMouseEnter={() => setSnapOpen(true)}
            onMouseLeave={() => setSnapOpen(false)}
          >
            <button
              type="button"
              className="l11-captionbtn"
              aria-label={isMaximized ? 'Restaurer' : 'Agrandir'}
              title={isMaximized ? 'Restaurer' : 'Agrandir'}
              onClick={onToggleMaximize}
            >
              <Icon name={isMaximized ? 'restore' : 'maximize'} size={15} strokeWidth={1.2} />
            </button>
            {snapOpen ? <SnapLayoutsHint /> : null}
          </div>

          <button
            type="button"
            className="l11-captionbtn l11-captionbtn--close"
            aria-label="Fermer"
            title="Fermer"
            onClick={onClose}
          >
            <Icon name="close" size={16} strokeWidth={1.2} />
          </button>
        </div>
      </header>

      <main className="l11-window__content">{children}</main>
    </div>
  );
}

/** Aperçu pédagogique des Snap Layouts, affiché au survol du bouton Agrandir. */
function SnapLayoutsHint() {
  return (
    <div className="l11-snap-hint" role="tooltip">
      <p>Dispositions d’ancrage</p>
      <div className="l11-snap-hint__grid">
        <span className="a" />
        <span className="b" />
      </div>
      <small>Super + ← / →</small>
    </div>
  );
}
