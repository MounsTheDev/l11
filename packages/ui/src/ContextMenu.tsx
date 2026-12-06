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
  /** Sous-menu ouvert au survol de la ligne. */
  submenu?: MenuItem[];
  onSelect?: () => void;
  separator?: boolean;
}

export interface ContextMenuProps {
  x?: number;
  y?: number;
  items: MenuItem[];
  onClose: () => void;
  /** Libellé accessible du menu. */
  label?: string;
  /**
   * Sous-menu : rendu dans la ligne parente, collé au panneau.
   * `right` = à droite du parent, `left` = bascule à gauche.
   */
  nested?: 'right' | 'left';
}

/** Largeur de référence d'un sous-menu, pour décider de la bascule. */
const SUBMENU_WIDTH = 214;

/**
 * Menu contextuel de style Windows 11.
 *
 * Les sous-menus ne sont **pas** positionnés par calcul de coordonnées : ils
 * sont rendus dans la ligne parente (`position: absolute; left: 100%`), donc
 * toujours collés au panneau et alignés sur leur ligne. On ne décide que du
 * côté (droite, ou gauche près du bord de l'écran) et du recadrage du panneau
 * racine.
 */
export function ContextMenu({
  x = 0,
  y = 0,
  items,
  onClose,
  label = 'Menu contextuel',
  nested,
}: ContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x, y });
  const [openSub, setOpenSub] = useState<{ index: number; side: 'right' | 'left' } | null>(null);

  // Seul le panneau racine est recadré : les sous-menus suivent leur ligne.
  useLayoutEffect(() => {
    if (nested) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const maxX = window.innerWidth - rect.width - 4;
    const maxY = window.innerHeight - rect.height - 4;
    setPos({ x: Math.max(4, Math.min(x, maxX)), y: Math.max(4, Math.min(y, maxY)) });
  }, [x, y, nested]);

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
      if (item.disabled || item.separator || item.submenu) return;
      item.onSelect?.();
      onClose();
    },
    [onClose],
  );

  const className = [
    'l11-menu',
    nested ? 'l11-menu--nested' : '',
    nested === 'left' ? 'is-left' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={ref}
      className={className}
      role="menu"
      aria-label={label}
      style={nested ? undefined : { left: pos.x, top: pos.y }}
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
              aria-haspopup={item.submenu ? 'menu' : undefined}
              aria-expanded={item.submenu ? openSub?.index === index : undefined}
              disabled={item.disabled}
              onMouseEnter={() => {
                if (!item.submenu) {
                  setOpenSub(null);
                  return;
                }
                const panel = ref.current?.getBoundingClientRect();
                const side: 'right' | 'left' =
                  panel && panel.right + SUBMENU_WIDTH > window.innerWidth - 8 ? 'left' : 'right';
                setOpenSub({ index, side });
              }}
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

            {item.submenu && openSub?.index === index ? (
              <ContextMenu
                items={item.submenu}
                onClose={onClose}
                label={item.label}
                nested={openSub.side}
              />
            ) : null}
          </div>
        ),
      )}
    </div>
  );
}
