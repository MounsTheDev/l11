// Jetons de design L11 — source de vérité unique.
// Aucune valeur de couleur, de rayon ou de durée ne doit être écrite en dur
// dans un composant : tout passe par les variables CSS de `tokens.css`.

export const radii = {
  control: '4px',
  surface: '8px',
  window: '8px',
  pill: '999px',
} as const;

export const spacing = {
  xs: '2px',
  sm: '4px',
  md: '8px',
  lg: '12px',
  xl: '16px',
  xxl: '24px',
} as const;

/** Barre des tâches Windows 11 : 48 px d'icônes dans une zone de 48 px. */
export const taskbar = {
  height: 48,
  iconSize: 24,
  gap: 4,
  /** Le bureau réserve cette marge sous les fenêtres agrandies. */
  workAreaInset: 48,
} as const;

export const motion = {
  fast: '100ms',
  normal: '167ms',
  slow: '250ms',
  /** Courbe Fluent « decelerate ». */
  decelerate: 'cubic-bezier(0.1, 0.9, 0.2, 1)',
  accelerate: 'cubic-bezier(0.7, 0, 1, 0.5)',
  spring: 'cubic-bezier(0.13, 1.02, 0.24, 1)',
} as const;

export type Theme = 'light' | 'dark' | 'system';

export interface Accent {
  /** Couleur de base, format #rrggbb. */
  base: string;
  /** Variante sombre (survol/pressé en thème sombre). */
  dark1: string;
  dark2: string;
  dark3: string;
  light1: string;
  light2: string;
  light3: string;
}

const clamp = (v: number, min = 0, max = 255) => Math.min(max, Math.max(min, Math.round(v)));

function parseHex(hex: string): [number, number, number] {
  const h = hex.replace('#', '').trim();
  const full =
    h.length === 3
      ? h
          .split('')
          .map((c) => c + c)
          .join('')
      : h;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function toHex([r, g, b]: [number, number, number]): string {
  return '#' + [r, g, b].map((v) => clamp(v).toString(16).padStart(2, '0')).join('');
}

/** Éclaircit (ratio > 0) ou assombrit (ratio < 0) une couleur, comme le fait Fluent. */
export function shade(hex: string, ratio: number): string {
  const [r, g, b] = parseHex(hex);
  if (ratio >= 0) {
    return toHex([r + (255 - r) * ratio, g + (255 - g) * ratio, b + (255 - b) * ratio]);
  }
  const k = 1 + ratio;
  return toHex([r * k, g * k, b * k]);
}

/** Génère la rampe d'accent (mêmes paliers que WinUI : 10/20/30 %). */
export function makeAccent(hex: string): Accent {
  return {
    base: hex,
    dark1: shade(hex, -0.1),
    dark2: shade(hex, -0.2),
    dark3: shade(hex, -0.3),
    light1: shade(hex, 0.1),
    light2: shade(hex, 0.2),
    light3: shade(hex, 0.3),
  };
}

/** Accents proposés par l'application Paramètres. */
export const presetAccents = [
  '#0078d4',
  '#0067c0',
  '#8b5cf6',
  '#c239b3',
  '#e3008c',
  '#ef6950',
  '#f7630c',
  '#ffb900',
  '#00b294',
  '#107c10',
  '#498205',
  '#69797e',
] as const;

export const defaultAccent = presetAccents[0];
