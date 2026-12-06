import type { CSSProperties } from 'react';

/**
 * Iconographie L11 : tracés SVG écrits pour le projet (aucun asset Microsoft).
 * Style « Fluent » : trait fin, extrémités arrondies, grille 24×24.
 */
const paths = {
  start: (
    <>
      <rect x="3" y="3" width="7.5" height="7.5" rx="1.2" />
      <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.2" />
      <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.2" />
      <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.2" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.4 15.4 21 21" />
    </>
  ),
  taskview: (
    <>
      <rect x="3" y="7" width="12" height="10" rx="1.5" />
      <path d="M18 9h1.8A1.2 1.2 0 0 1 21 10.2v7.6A3.2 3.2 0 0 1 17.8 21H10a1.2 1.2 0 0 1-1.2-1.2V18" />
    </>
  ),
  folder: (
    <path d="M3 7.2A1.7 1.7 0 0 1 4.7 5.5h3.6l1.9 2.1h9.1A1.7 1.7 0 0 1 21 9.3v8.4a1.7 1.7 0 0 1-1.7 1.7H4.7A1.7 1.7 0 0 1 3 17.7z" />
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3.1" />
      <path d="M12 2.8v2.3M12 18.9v2.3M4.5 12H2.2M21.8 12h-2.3M6.7 6.7 5.1 5.1M18.9 18.9l-1.6-1.6M6.7 17.3l-1.6 1.6M18.9 5.1l-1.6 1.6" />
      <circle cx="12" cy="12" r="7.4" />
    </>
  ),
  notepad: (
    <>
      <path d="M6 3.5h8.2L19 8.3v12.2H6z" />
      <path d="M14 3.5V8.5h5" />
      <path d="M9 12h7M9 15.5h7M9 19h4" />
    </>
  ),
  terminal: (
    <>
      <rect x="2.8" y="4.2" width="18.4" height="15.6" rx="1.8" />
      <path d="M6.8 10l3 2.6-3 2.6M12.5 15.2h4.4" />
    </>
  ),
  close: <path d="M5.2 5.2 18.8 18.8M18.8 5.2 5.2 18.8" />,
  minimize: <path d="M5 12h14" />,
  maximize: <rect x="5.4" y="5.4" width="13.2" height="13.2" rx="1.6" />,
  restore: (
    <>
      <rect x="4.6" y="7.8" width="11.6" height="11.6" rx="1.4" />
      <path d="M8.2 7.6V6.2A1.6 1.6 0 0 1 9.8 4.6h9.4A1.6 1.6 0 0 1 20.8 6.2v9.4a1.6 1.6 0 0 1-1.6 1.6h-1.4" />
    </>
  ),
  chevronDown: <path d="M6 9.5l6 6 6-6" />,
  chevronRight: <path d="M9.5 6l6 6-6 6" />,
  chevronLeft: <path d="M14.5 6l-6 6 6 6" />,
  wifi: (
    <>
      <path d="M2.8 8.8a14 14 0 0 1 18.4 0M5.9 12.4a9.4 9.4 0 0 1 12.2 0M9 15.9a4.7 4.7 0 0 1 6 0" />
      <circle cx="12" cy="19.4" r="1.1" fill="currentColor" stroke="none" />
    </>
  ),
  volume: (
    <>
      <path d="M4 9.5h3l4.4-3.6v12.2L7 14.5H4z" />
      <path d="M15.2 9.2a4 4 0 0 1 0 5.6M17.9 6.5a7.8 7.8 0 0 1 0 11" />
    </>
  ),
  battery: (
    <>
      <rect x="2.5" y="7.5" width="17" height="9" rx="2" />
      <path d="M21.5 10.8v2.4" />
      <rect x="4.4" y="9.4" width="9" height="5.2" rx="0.8" fill="currentColor" stroke="none" />
    </>
  ),
  power: (
    <>
      <path d="M12 3.5v7.2" />
      <path d="M7.2 6.4a7.4 7.4 0 1 0 9.6 0" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8.4" r="3.9" />
      <path d="M4.6 20.2a7.4 7.4 0 0 1 14.8 0" />
    </>
  ),
  plus: <path d="M12 4.8v14.4M4.8 12h14.4" />,
  pin: <path d="M9.2 3.8h5.6l-.9 4.2 3.5 2.5v2H6.6v-2l3.5-2.5zM12 12.5V20" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6" />
    </>
  ),
  moon: <path d="M20 14.4A8.4 8.4 0 0 1 9.6 4 8.5 8.5 0 1 0 20 14.4z" />,
  monitor: (
    <>
      <rect x="2.6" y="4.4" width="18.8" height="12.4" rx="1.8" />
      <path d="M9 20h6M12 17v3" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3.2a8.8 8.8 0 1 0 0 17.6c1.4 0 2-.9 2-1.8 0-1.3-1.4-1.4-1.4-2.6 0-.9.8-1.6 1.9-1.6h2.1a4.3 4.3 0 0 0 4.3-4.3c0-4-4-7.3-8.9-7.3z" />
      <circle cx="8" cy="10" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="12" cy="7.4" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="16" cy="9.6" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  information: (
    <>
      <circle cx="12" cy="12" r="8.8" />
      <path d="M12 11v5.4" />
      <circle cx="12" cy="8" r="1.1" fill="currentColor" stroke="none" />
    </>
  ),
  copy: (
    <>
      <rect x="8.4" y="8.4" width="11.2" height="11.2" rx="1.6" />
      <path d="M15.6 6.2V5.4a1.6 1.6 0 0 0-1.6-1.6H5.4A1.6 1.6 0 0 0 3.8 5.4v8.6a1.6 1.6 0 0 0 1.6 1.6h.8" />
    </>
  ),
  download: <path d="M12 3.6v10.2M7.6 10l4.4 4.4 4.4-4.4M4.6 19.4h14.8" />,
} as const;

export type IconName = keyof typeof paths;

export interface IconProps {
  name: IconName;
  size?: number;
  /** Épaisseur du trait, en px. Fluent utilise 1 à 1,5 px sur 24. */
  strokeWidth?: number;
  className?: string;
  style?: CSSProperties;
  'aria-hidden'?: boolean;
}

export function Icon({ name, size = 20, strokeWidth = 1.5, className, style }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={className}
      style={style}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}
