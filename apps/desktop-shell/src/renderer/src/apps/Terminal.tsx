import { useEffect, useRef, useState } from 'react';
import type { FsEntry } from '@shared/types';

interface Line {
  kind: 'input' | 'output' | 'error';
  text: string;
}

const WELCOME = [
  'L11 Terminal 0.1 — shell de démonstration',
  'Tapez « help » pour la liste des commandes.',
  '',
];

const HELP = [
  'help            cette aide',
  'ls [chemin]     lister un dossier',
  'cd <chemin>     changer de dossier (.. pour remonter)',
  'pwd             dossier courant',
  'open <app>      lancer une application (files, settings, notepad, terminal)',
  'whoami          utilisateur courant',
  'date            date et heure',
  'echo <texte>    afficher un texte',
  'neofetch        informations L11',
  'clear           effacer le terminal',
];

export function TerminalApp() {
  const [lines, setLines] = useState<Line[]>(WELCOME.map((text) => ({ kind: 'output', text })));
  const [value, setValue] = useState('');
  const [cwd, setCwd] = useState('~');
  const [home, setHome] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void window.l11.fs.home().then(setHome);
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [lines]);

  const absolute = (p: string): string => {
    if (!home) return p;
    if (p.startsWith('~')) return p.replace(/^~/, home);
    if (p.startsWith('/')) return p;
    return `${home}${cwd === '~' ? '' : cwd.slice(1)}/${p}`.replace(/\/+/g, '/');
  };

  const print = (kind: Line['kind'], text: string) =>
    setLines((prev) => [...prev, ...text.split('\n').map((t) => ({ kind, text: t }))]);

  const run = async (raw: string) => {
    const input = raw.trim();
    if (!input) return;
    print('input', `l11 ${cwd} $ ${input}`);
    setHistory((h) => [...h, input]);
    setHistoryIndex(-1);

    const [cmd, ...args] = input.split(/\s+/);
    switch (cmd) {
      case 'help':
        print('output', HELP.join('\n'));
        break;
      case 'clear':
        setLines([]);
        break;
      case 'pwd':
        print('output', absolute(cwd));
        break;
      case 'whoami':
        print('output', 'utilisateur L11 (uid 1000)');
        break;
      case 'date':
        print('output', new Date().toLocaleString('fr-FR'));
        break;
      case 'echo':
        print('output', args.join(' '));
        break;
      case 'neofetch':
        print(
          'output',
          [
            '        ▄▄▄▄▄▄▄▄        utilisateur@l11',
            '      ▄██████████▄      ---------------',
            '     ████▀    ▀████     OS      : L11 0.1 (Debian 13 Trixie)',
            '    ████  ▄▄▄▄  ████    Shell   : Electron + React',
            '    ████  ████  ████    Thème   : Fluent clair/sombre',
            '     ████▄    ▄████     Fenêtres: Mica, snap, coins arrondis',
            '      ▀██████████▀      Licence : MIT',
            '        ▀▀▀▀▀▀▀▀',
          ].join('\n'),
        );
        break;
      case 'ls': {
        const target = args[0] ? absolute(args[0]) : absolute(cwd);
        try {
          const list: FsEntry[] = await window.l11.fs.list(target);
          print(
            'output',
            list.map((e) => (e.isDir ? `${e.name}/` : e.name)).join('  ') || '(vide)',
          );
        } catch (err) {
          print('error', `ls: ${err instanceof Error ? err.message : String(err)}`);
        }
        break;
      }
      case 'cd': {
        const next = args[0] ?? '~';
        if (next === '~') {
          setCwd('~');
          break;
        }
        if (next === '..') {
          if (cwd === '~' || cwd === '/') break;
          const parts = cwd.split('/');
          parts.pop();
          setCwd(parts.length <= 1 ? '~' : parts.join('/'));
          break;
        }
        const target = absolute(next);
        try {
          await window.l11.fs.list(target);
          setCwd(target.startsWith(home) ? `~${target.slice(home.length)}` : target);
        } catch {
          print('error', `cd: ${next}: dossier introuvable`);
        }
        break;
      }
      case 'open': {
        const app = args[0];
        if (!app) {
          print('error', 'open: nom d’application requis');
          break;
        }
        const ok = await window.l11.apps.launch(app);
        print('output', ok ? `Ouverture de ${app}…` : `open: application inconnue « ${app} »`);
        break;
      }
      default:
        print('error', `commande inconnue : ${cmd} (essayez « help »)`);
    }
  };

  return (
    <div className="term">
      <div className="term__out" role="log" aria-live="polite">
        {lines.map((line, i) => (
          <div key={i} className={`term__line term__line--${line.kind}`}>
            {line.text || '\u00a0'}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <form
        className="term__prompt"
        onSubmit={(e) => {
          e.preventDefault();
          void run(value);
          setValue('');
        }}
      >
        <span className="term__label">l11 {cwd} $</span>
        <input
          autoFocus
          value={value}
          aria-label="Commande"
          spellCheck={false}
          autoComplete="off"
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              const idx = historyIndex < 0 ? history.length - 1 : Math.max(0, historyIndex - 1);
              if (history[idx] !== undefined) {
                setValue(history[idx]);
                setHistoryIndex(idx);
              }
            }
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              if (historyIndex < 0) return;
              const idx = historyIndex + 1;
              if (idx >= history.length) {
                setValue('');
                setHistoryIndex(-1);
              } else {
                setValue(history[idx]);
                setHistoryIndex(idx);
              }
            }
          }}
        />
      </form>
    </div>
  );
}
