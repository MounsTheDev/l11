export interface Wallpaper {
  id: string;
  label: string;
  css: string;
  /** Thème recommandé, utilisé pour l'aperçu dans Paramètres. */
  tone: 'dark' | 'light';
}

/** Fonds d'écran L11, entièrement en CSS (aucune image propriétaire). */
export const WALLPAPERS: Wallpaper[] = [
  {
    id: 'bloom-blue',
    label: 'Bloom bleu',
    tone: 'dark',
    css: `radial-gradient(58% 48% at 50% 78%, rgba(86, 196, 255, 0.55) 0%, rgba(24, 106, 200, 0.32) 42%, transparent 72%),
          conic-gradient(from 210deg at 50% 60%, #0a1c33, #123c74, #1c6fc9, #0a2748, #0a1c33),
          #05101d`,
  },
  {
    id: 'bloom-violet',
    label: 'Bloom violet',
    tone: 'dark',
    css: `radial-gradient(55% 45% at 50% 80%, rgba(190, 130, 255, 0.5) 0%, rgba(88, 52, 190, 0.3) 45%, transparent 72%),
          conic-gradient(from 200deg at 50% 60%, #120a24, #2b1a5c, #6a37c9, #1b1038, #120a24),
          #0b0716`,
  },
  {
    id: 'bloom-green',
    label: 'Bloom émeraude',
    tone: 'dark',
    css: `radial-gradient(55% 45% at 50% 78%, rgba(120, 240, 200, 0.42) 0%, rgba(20, 130, 110, 0.28) 45%, transparent 72%),
          conic-gradient(from 195deg at 50% 62%, #04140f, #0c3b31, #14836c, #07241d, #04140f),
          #030f0b`,
  },
  {
    id: 'sunrise',
    label: 'Aube',
    tone: 'light',
    css: `radial-gradient(70% 60% at 20% 100%, rgba(255, 196, 128, 0.75) 0%, rgba(255, 128, 96, 0.35) 45%, transparent 75%),
          radial-gradient(60% 50% at 80% 10%, rgba(146, 168, 255, 0.5) 0%, transparent 70%),
          linear-gradient(160deg, #2a1f4d 0%, #6c3f72 45%, #f0a870 100%)`,
  },
  {
    id: 'mono-dark',
    label: 'Ardoise sombre',
    tone: 'dark',
    css: `radial-gradient(90% 80% at 50% 0%, #26303c 0%, #14191f 55%, #0a0d11 100%)`,
  },
  {
    id: 'mono-light',
    label: 'Ardoise claire',
    tone: 'light',
    css: `radial-gradient(90% 80% at 50% 0%, #ffffff 0%, #eef1f6 55%, #d9dfe8 100%)`,
  },
];

export function wallpaperById(id: string): Wallpaper {
  return WALLPAPERS.find((w) => w.id === id) ?? WALLPAPERS[0];
}
