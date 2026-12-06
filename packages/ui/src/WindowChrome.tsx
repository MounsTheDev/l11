import { useState, type ReactNode } from 'react';
import { Icon } from './icons';

export type SnapEdge =
  | 'left'
  | 'right'
  | 'top'
  | 'bottom'
  | 'maximize'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right';

export interface WindowChromeProps {
  title: string;
  /** Icône affichée à gauche du titre (nœud, souvent `AppIcon`). */
  icon?: ReactNode;
  isMaximized: boolean;
  children: ReactNode;
  /** Contenu optionnel au centre de la barre de titre (onglets, recherche…). */
  titleBarExtra?: ReactNode;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onClose: () => void;
  onSnap: (edge: SnapEdge) => void;
}

/**
 * Chrome de fenêtre Windows 11 : barre de titre translucide de 32 px, zone de
 * glissement, boutons Réduire / Agrandir / Fermer et dispositions d'ancrage.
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
  onSnap,
}: WindowChromeProps) {
  const [snapOpen, setSnapOpen] = useState(false);

  return (
    <div className={`l11-window ${isMaximized ? 'is-maximized' : ''}`}>
      <header className="l11-caption" onDoubleClick={onToggleMaximize}>
        <div className="l11-caption__title">
          {icon ? <span className="l11-caption__icon">{icon}</span> : null}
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
            <Icon name="minimize" size={16} />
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
              <Icon name={isMaximized ? 'restore' : 'maximize'} size={16} />
            </button>
            {snapOpen ? (
              <SnapLayouts
                onPick={(edge) => {
                  onSnap(edge);
                  setSnapOpen(false);
                }}
              />
            ) : null}
          </div>

          <button
            type="button"
            className="l11-captionbtn l11-captionbtn--close"
            aria-label="Fermer"
            title="Fermer"
            onClick={onClose}
          >
            <Icon name="close" size={16} />
          </button>
        </div>
      </header>

      <main className="l11-window__content">{children}</main>
    </div>
  );
}

/** Dispositions d'ancrage, comme le survol du bouton Agrandir dans Windows 11. */
function SnapLayouts({ onPick }: { onPick: (edge: SnapEdge) => void }) {
  return (
    <div className="l11-snap" role="dialog" aria-label="Dispositions d’ancrage">
      <p className="l11-snap__title">Dispositions d’ancrage</p>
      <div className="l11-snap__layouts">
        <div className="l11-snap__layout l11-snap__layout--halves">
          <button type="button" aria-label="Ancrer à gauche" onClick={() => onPick('left')} />
          <button type="button" aria-label="Ancrer à droite" onClick={() => onPick('right')} />
        </div>
        <div className="l11-snap__layout l11-snap__layout--wide">
          <button type="button" aria-label="Ancrer à gauche" onClick={() => onPick('left')} />
          <button
            type="button"
            aria-label="Ancrer en haut à droite"
            onClick={() => onPick('top-right')}
          />
          <button
            type="button"
            aria-label="Ancrer en bas à droite"
            onClick={() => onPick('bottom-right')}
          />
        </div>
        <div className="l11-snap__layout l11-snap__layout--quad">
          <button
            type="button"
            aria-label="Ancrer en haut à gauche"
            onClick={() => onPick('top-left')}
          />
          <button
            type="button"
            aria-label="Ancrer en haut à droite"
            onClick={() => onPick('top-right')}
          />
          <button
            type="button"
            aria-label="Ancrer en bas à gauche"
            onClick={() => onPick('bottom-left')}
          />
          <button
            type="button"
            aria-label="Ancrer en bas à droite"
            onClick={() => onPick('bottom-right')}
          />
        </div>
      </div>
      <small className="l11-snap__hint">Super + ← / →</small>
    </div>
  );
}
