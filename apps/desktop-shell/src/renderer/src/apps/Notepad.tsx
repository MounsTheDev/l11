import { useMemo, useState } from 'react';
import { Button } from '@l11/ui';

const SAMPLE = `L11 — Bloc-notes

Ceci est une fenêtre L11. La coquille est une application Electron
qui reproduit l'ergonomie de Windows 11 sur une base Debian 13 Trixie.

Raccourcis :
  Super              menu Démarrer
  Super + ←/→        ancrer à gauche / à droite
  Super + ↑          agrandir
  Alt + F4           fermer la fenêtre
`;

export function NotepadApp() {
  const [text, setText] = useState(SAMPLE);

  const stats = useMemo(() => {
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    return { words, chars: text.length, lines: text.split('\n').length };
  }, [text]);

  return (
    <div className="notepad">
      <div className="notepad__toolbar">
        <Button variant="subtle" icon="plus" onClick={() => setText('')}>
          Nouveau
        </Button>
        <span className="notepad__hint">
          Enregistrement sur disque à venir (v0.2) — le contenu reste en mémoire.
        </span>
      </div>
      <textarea
        className="notepad__area"
        value={text}
        spellCheck={false}
        aria-label="Zone de texte du Bloc-notes"
        onChange={(e) => setText(e.target.value)}
      />
      <footer className="notepad__status">
        <span>Ln {stats.lines}</span>
        <span>{stats.words} mots</span>
        <span>{stats.chars} caractères</span>
        <span>UTF-8</span>
      </footer>
    </div>
  );
}
