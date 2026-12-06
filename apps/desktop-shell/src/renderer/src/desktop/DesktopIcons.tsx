import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon, type IconName } from '@l11/ui';
import type { DesktopIconSize } from '@shared/types';

export interface DesktopItem {
  id: string;
  label: string;
  icon: IconName;
  app: string;
  /** Argument passé à l'application (chemin). */
  arg?: string;
}

/** Icônes affichées sur le bureau, comme les raccourcis système de Windows 11. */
export const DESKTOP_ITEMS: DesktopItem[] = [
  { id: 'pc', label: 'Ce PC', icon: 'desktop', app: 'files', arg: '/' },
  { id: 'home', label: 'Dossier personnel', icon: 'appFiles', app: 'files' },
  { id: 'docs', label: 'Documents', icon: 'appFiles', app: 'files', arg: '~/Documents' },
  {
    id: 'trash',
    label: 'Corbeille',
    icon: 'appTrash',
    app: 'files',
    arg: '~/.local/share/Trash',
  },
];

const ICON_PX: Record<DesktopIconSize, { icon: number; cellW: number; cellH: number }> = {
  small: { icon: 32, cellW: 80, cellH: 84 },
  medium: { icon: 44, cellW: 88, cellH: 96 },
  large: { icon: 56, cellW: 100, cellH: 108 },
};

interface DesktopIconsProps {
  size: DesktopIconSize;
  align: boolean;
  onOpen: (item: DesktopItem) => void;
  onContextMenu: (event: React.MouseEvent, item: DesktopItem | null) => void;
  /** Réinitialise la sélection quand le bureau le demande (Actualiser). */
  resetToken: number;
}

/**
 * Icônes du bureau : sélection simple, Ctrl+clic, rectangle de sélection,
 * navigation clavier et menu contextuel (clic droit / Maj+F10).
 */
export function DesktopIcons({
  size,
  align,
  onOpen,
  onContextMenu,
  resetToken,
}: DesktopIconsProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [band, setBand] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const iconRefs = useRef(new Map<string, HTMLButtonElement>());
  const startRef = useRef<{ x: number; y: number } | null>(null);
  const { icon, cellW, cellH } = ICON_PX[size];

  useEffect(() => {
    setSelected(new Set());
    setBand(null);
  }, [resetToken]);

  /** Colonnes verticales : on descend, puis on passe à la colonne suivante. */
  const rowsPerColumn = useCallback(() => {
    const height = layerRef.current?.clientHeight ?? 600;
    return Math.max(1, Math.floor(height / cellH));
  }, [cellH]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest('.desk-icon')) return;

    const rect = layerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    startRef.current = { x, y };
    setBand({ x0: x, y0: y, x1: x, y1: y });
    if (!event.shiftKey) setSelected(new Set());
    layerRef.current?.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = startRef.current;
    const rect = layerRef.current?.getBoundingClientRect();
    if (!start || !rect) return;
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const box = { x0: start.x, y0: start.y, x1: x, y1: y };
    setBand(box);

    // Rectangle -> ensemble des icônes intersectées.
    const hits = new Set<string>();
    const left = Math.min(box.x0, box.x1);
    const right = Math.max(box.x0, box.x1);
    const top = Math.min(box.y0, box.y1);
    const bottom = Math.max(box.y0, box.y1);

    for (const [id, el] of iconRefs.current) {
      const iconRect = el.getBoundingClientRect();
      const ix = iconRect.left - rect.left;
      const iy = iconRect.top - rect.top;
      const intersects =
        ix < right && ix + iconRect.width > left && iy < bottom && iy + iconRect.height > top;
      if (intersects) hits.add(id);
    }
    setSelected(hits);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    layerRef.current?.releasePointerCapture?.(event.pointerId);
    startRef.current = null;
    setBand(null);
  };

  const selectIcon = (event: React.MouseEvent, id: string) => {
    event.stopPropagation();
    setSelected((previous) => {
      if (event.ctrlKey || event.metaKey) {
        const next = new Set(previous);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      }
      return new Set([id]);
    });
  };

  const openFromKeyboard = () => {
    const first = DESKTOP_ITEMS.find((item) => selected.has(item.id));
    if (first) onOpen(first);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const order = DESKTOP_ITEMS.map((item) => item.id);
    const current = order.findIndex((id) => selected.has(id));
    const rows = rowsPerColumn();

    const move = (target: number) => {
      const index = (target + order.length) % order.length;
      setSelected(new Set([order[index]]));
      iconRefs.current.get(order[index])?.focus();
    };

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        move(current < 0 ? 0 : current + 1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        move(current < 0 ? 0 : current - 1);
        break;
      case 'ArrowRight':
        event.preventDefault();
        move(current < 0 ? 0 : current + rows);
        break;
      case 'ArrowLeft':
        event.preventDefault();
        move(current < 0 ? 0 : current - rows);
        break;
      case 'Enter':
        event.preventDefault();
        openFromKeyboard();
        break;
      case 'F10':
        if (event.shiftKey) {
          event.preventDefault();
          const first = DESKTOP_ITEMS.find((item) => selected.has(item.id));
          if (first) {
            const el = iconRefs.current.get(first.id);
            const rect = el?.getBoundingClientRect();
            onContextMenu(
              {
                preventDefault: () => undefined,
                clientX: (rect?.left ?? 0) + 12,
                clientY: (rect?.top ?? 0) + 12,
                currentTarget: el ?? document.body,
                target: el ?? document.body,
              } as unknown as React.MouseEvent,
              first,
            );
          }
        }
        break;
      default:
        break;
    }
  };

  return (
    <div
      ref={layerRef}
      className={`desk-icons ${align ? 'is-aligned' : ''}`}
      style={{ ['--cell-w' as string]: `${cellW}px`, ['--cell-h' as string]: `${cellH}px` }}
      role="listbox"
      aria-label="Icônes du bureau"
      aria-multiselectable="true"
      tabIndex={0}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onKeyDown={handleKeyDown}
      onContextMenu={(event) => {
        if ((event.target as HTMLElement).closest('.desk-icon')) return;
        onContextMenu(event, null);
      }}
    >
      {DESKTOP_ITEMS.map((item) => {
        const isSelected = selected.has(item.id);
        return (
          <button
            key={item.id}
            ref={(el) => {
              if (el) iconRefs.current.set(item.id, el);
              else iconRefs.current.delete(item.id);
            }}
            type="button"
            role="option"
            aria-selected={isSelected}
            className={`desk-icon ${isSelected ? 'is-selected' : ''}`}
            style={{ ['--icon-size' as string]: `${icon}px` }}
            onClick={(event) => selectIcon(event, item.id)}
            onDoubleClick={() => onOpen(item)}
            onContextMenu={(event) => {
              event.preventDefault();
              event.stopPropagation();
              setSelected(new Set([item.id]));
              onContextMenu(event, item);
            }}
            title={item.label}
          >
            <span className="desk-icon__image">
              <Icon name={item.icon} size={icon} />
            </span>
            <span className="desk-icon__label">{item.label}</span>
          </button>
        );
      })}

      {band ? (
        <div
          className="desk-band"
          style={{
            left: Math.min(band.x0, band.x1),
            top: Math.min(band.y0, band.y1),
            width: Math.abs(band.x1 - band.x0),
            height: Math.abs(band.y1 - band.y0),
          }}
          aria-hidden="true"
        />
      ) : null}
    </div>
  );
}
