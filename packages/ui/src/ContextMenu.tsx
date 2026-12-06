import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Icon, type IconName } from './icons';

export interface MenuItem {
  /** Libellé ; absent pour un séparateur. */
  label?: string;
  icon?: IconName;
  /** Raccourci affiché à droite (F2, Ctrl+C…). */
  shortcut?: string;
  disabled?: boolean;
  checked?: boolean;
  /** Sous-menu ouvert au survol, vers la droite. */
  submenu?: MenuItem[];
  onSelect?: () => void;
  separator?: boolean;
}

export interface ContextMenuProps {
  x: number;
  y: number;
  items: MenuItem[];
  onClose: () => void;
  /** Libellé accessible du menu. */
  label?: string;
}

/**
 * Menu contextuel de style Windows 11 : panneau acrylique, icônes 16 px,
 * sous-menus au survol, navigation clavier (flèches, Entrée, Échap).
 */
export function ContextMenu({ x, y, items, onClose, label = 'Menu contextuel' }: ContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x, y });
  const [openSub, setOpenSub] = useState<number | null>(null);

  // Le menu ne doit jamais sortir de la fenêtre.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const maxX = window.innerWidth - rect.width - 4;
    const maxY = window.innerHeight - rect.height - 4;
    setPos({ x: Math.max(4, Math.min(x, maxX)), y: Math.max(4, Math.min(y, maxY)) });
  }, [x, y, items]);

  useEffect(() => {
    const onDown = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) onClose();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('mousedown', onDown, true);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDown, true);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [onClose]);

  const run = useCallback(
    (item: MenuItem) => {
      if (item.disabled || item.separator) return;
      if (item.submenu) return;
      item.onSelect?.();
      onClose();
    },
    [onClose],
  );

  const onListKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const buttons = Array.from(
      ref.current?.querySelectorAll<HTMLButtonElement>(':scope > .l11-menu__item') ?? [],
    ).filter((b) => !b.disabled);
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      buttons[(index + 1) % buttons.length]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      buttons[(index - 1 + buttons.length) % buttons.length]?.focus();
    }
  };

  return (
    <div
      ref={ref}
      className="l11-menu"
      role="menu"
      aria-label={label}
      style={{ left: pos.x, top: pos.y }}
      onKeyDown={onListKeyDown}
      onContextMenu={(e) => e.preventDefault()}
    >
      {items.map((item, index) =>
        item.separator ? (
          <div key={`sep-${index}`} className="l11-menu__sep" role="separator" />
        ) : (
          <div key={item.label ?? index} className="l11-menu__row">
            <button
              type="button"
              role="menuitem"
              className={`l11-menu__item ${item.checked ? 'is-checked' : ''}`}
              aria-disabled={item.disabled || undefined}
              disabled={item.disabled}
              onMouseEnter={() => setOpenSub(item.submenu ? index : null)}
              onClick={() => run(item)}
            >
              <span className="l11-menu__icon">
                {item.checked ? (
                  <Icon name="check" size={16} />
                ) : item.icon ? (
                  <Icon name={item.icon} size={16} />
                ) : null}
              </span>
              <span className="l11-menu__label">{item.label}</span>
              {item.shortcut ? <span className="l11-menu__shortcut">{item.shortcut}</span> : null}
              {item.submenu ? <Icon name="chevronRight" size={12} /> : null}
            </button>
            {item.submenu && openSub === index ? (
              <ContextMenu
                x={pos.x + 214}
                y={pos.y + index * 30}
                items={item.submenu}
                onClose={onClose}
                label={item.label}
              />
            ) : null}
          </div>
        ),
      )}
    </div>
  );
}
