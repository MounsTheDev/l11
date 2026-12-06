import { useEffect, useRef, useState } from 'react';
import { Icon } from '@l11/ui';

interface Shot {
  dataUrl: string;
  width: number;
  height: number;
  screenWidth: number;
  screenHeight: number;
}

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Superposition de retour (F2) : on sélectionne une zone de la capture,
 * on écrit un commentaire, et le tout part dans ~/Images/L11-feedback.
 */
export function CaptureOverlay({ id }: { id: string | null }) {
  const [shot, setShot] = useState<Shot | null>(null);
  const [rect, setRect] = useState<Rect | null>(null);
  const [draft, setDraft] = useState<Rect | null>(null);
  const [comment, setComment] = useState('');
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const startRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!id) {
      setError('capture inconnue');
      return;
    }
    let alive = true;
    let tries = 0;

    // La fenêtre s'ouvre avant la fin de la capture (portail Wayland lent) :
    // on interroge le processus principal jusqu'à ce que l'image soit prête.
    const poll = async () => {
      while (alive && tries < 60) {
        tries += 1;
        try {
          const data = await window.l11.capture.get(id);
          if (!alive) return;
          if ('error' in data) {
            setError(data.error);
            return;
          }
          if (!('pending' in data)) {
            setShot(data);
            return;
          }
        } catch (err) {
          if (alive) setError(String(err));
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 250));
      }
      if (alive) setError('délai de capture dépassé');
    };

    void poll();
    return () => {
      alive = false;
    };
  }, [id]);

  const cancel = () => {
    void window.l11.capture.cancel();
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        cancel();
      }
      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && rect) {
        event.preventDefault();
        void submit();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
    // submit est recréé à chaque rendu : le garde ci-dessous suffit
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rect, comment]);

  const submit = async () => {
    if (!id || !rect || busy) return;
    setBusy(true);
    try {
      const result = await window.l11.capture.submit({
        id,
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
        comment: comment.trim(),
      });
      setSaved(result.saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  };

  const point = (event: React.PointerEvent) => ({ x: event.clientX, y: event.clientY });

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || saved) return;
    if ((event.target as HTMLElement).closest('.shot-ui')) return;
    const p = point(event);
    startRef.current = p;
    setRect(null);
    setDraft({ x: p.x, y: p.y, width: 0, height: 0 });
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = startRef.current;
    if (!start) return;
    const p = point(event);
    setDraft({
      x: Math.min(start.x, p.x),
      y: Math.min(start.y, p.y),
      width: Math.abs(p.x - start.x),
      height: Math.abs(p.y - start.y),
    });
  };

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = startRef.current;
    startRef.current = null;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    if (!start || !draft) return;
    if (draft.width < 8 || draft.height < 8) {
      setDraft(null);
      return;
    }
    setRect(draft);
  };

  const active = rect ?? draft;

  if (error) {
    return (
      <div className="shot shot--error">
        <div className="shot-ui shot__panel">
          <p>Capture impossible : {error}</p>
          <button type="button" className="l11-btn" onClick={cancel}>
            Fermer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="shot"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      role="application"
      aria-label="Sélection de zone pour le retour"
    >
      {shot ? (
        <img className="shot__image" src={shot.dataUrl} alt="" draggable={false} />
      ) : (
        <div className="shot__loading">Chargement de la capture…</div>
      )}

      {!active ? <div className="shot__veil" /> : null}

      {active ? (
        <div
          className="shot__selection"
          style={{
            left: active.x,
            top: active.y,
            width: active.width,
            height: active.height,
          }}
        >
          <span className="shot__size">
            {Math.round(active.width)} × {Math.round(active.height)}
          </span>
        </div>
      ) : null}

      {!rect && !saved ? (
        <div className="shot-ui shot__hint">
          Glissez pour sélectionner une zone · <kbd>Échap</kbd> pour annuler
        </div>
      ) : null}

      {saved ? (
        <div className="shot-ui shot__panel shot__panel--saved">
          <Icon name="check" size={18} />
          <div>
            <strong>Retour enregistré</strong>
            <small>{saved}</small>
          </div>
        </div>
      ) : null}

      {rect && !saved ? (
        <div className="shot-ui shot__panel">
          <label className="shot__label" htmlFor="shot-comment">
            Votre commentaire
          </label>
          <textarea
            id="shot-comment"
            className="shot__comment"
            placeholder="Ce qui ne va pas, ce qu'il faudrait changer…"
            value={comment}
            maxLength={4000}
            autoFocus
            onChange={(event) => setComment(event.target.value)}
          />
          <div className="shot__actions">
            <span className="shot__meta">
              {Math.round(rect.width)} × {Math.round(rect.height)} px
            </span>
            <button type="button" className="l11-btn" onClick={cancel} disabled={busy}>
              Annuler
            </button>
            <button
              type="button"
              className="l11-btn l11-btn--accent"
              onClick={() => void submit()}
              disabled={busy || comment.trim().length === 0}
            >
              {busy ? 'Envoi…' : 'Envoyer le retour'}
            </button>
          </div>
          <p className="shot__note">
            Enregistré dans ~/Images/L11-feedback · <kbd>Ctrl</kbd>+<kbd>Entrée</kbd> pour envoyer
          </p>
        </div>
      ) : null}
    </div>
  );
}
