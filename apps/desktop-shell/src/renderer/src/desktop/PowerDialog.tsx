import { useEffect, useRef } from 'react';
import { Icon } from '@l11/ui';

interface PowerDialogProps {
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Boîte de dialogue d'arrêt, seule sortie du mode kiosque.
 * La session ne se termine que si l'utilisateur confirme explicitement.
 */
export function PowerDialog({ onCancel, onConfirm }: PowerDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onCancel]);

  return (
    <div className="dialog-scrim" role="presentation">
      <div className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="l11-stop-title">
        <div className="dialog__head">
          <span className="dialog__icon">
            <Icon name="power" size={28} />
          </span>
          <div>
            <h2 id="l11-stop-title" className="dialog__title">
              Quitter L11 ?
            </h2>
            <p className="dialog__text">
              La session se termine et toutes les fenêtres se ferment. Vous pourrez relancer L11
              depuis le menu d’applications de votre système.
            </p>
          </div>
        </div>

        <div className="dialog__actions">
          <button ref={cancelRef} type="button" className="l11-btn" onClick={onCancel}>
            Annuler
          </button>
          <button type="button" className="l11-btn l11-btn--accent" onClick={onConfirm}>
            Quitter
          </button>
        </div>
      </div>
    </div>
  );
}
