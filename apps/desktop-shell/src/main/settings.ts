import { app } from 'electron';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { DesktopIconSize, ShellSettings, ThemeMode } from '../shared/types';
import { APPS } from './apps';

/** Applications épinglées au menu Démarrer au premier lancement. */
export const DEFAULT_PINNED = APPS.filter((a) => a.pinned).map((a) => a.id);

export const DEFAULT_SETTINGS: ShellSettings = {
  theme: 'dark',
  accent: '#0078d4',
  wallpaper: 'bloom-blue',
  transparency: true,
  desktopIconSize: 'medium',
  alignIcons: true,
  pinnedApps: DEFAULT_PINNED,
};

/** Identifiants de fonds d'écran connus (voir renderer/src/desktop/wallpapers.ts). */
const WALLPAPERS = new Set([
  'bloom-blue',
  'bloom-violet',
  'bloom-green',
  'sunrise',
  'mono-dark',
  'mono-light',
]);

const THEMES = new Set<ThemeMode>(['light', 'dark', 'system']);
const SIZES = new Set<DesktopIconSize>(['small', 'medium', 'large']);

let cache: ShellSettings | null = null;

function file(): string {
  return join(app.getPath('userData'), 'settings.json');
}

function sanitize(raw: unknown): ShellSettings {
  const input = (raw ?? {}) as Partial<ShellSettings>;
  return {
    theme: THEMES.has(input.theme as ThemeMode)
      ? (input.theme as ThemeMode)
      : DEFAULT_SETTINGS.theme,
    accent: /^#[0-9a-f]{6}$/i.test(String(input.accent))
      ? String(input.accent).toLowerCase()
      : DEFAULT_SETTINGS.accent,
    wallpaper: WALLPAPERS.has(String(input.wallpaper))
      ? String(input.wallpaper)
      : DEFAULT_SETTINGS.wallpaper,
    transparency: typeof input.transparency === 'boolean' ? input.transparency : true,
    desktopIconSize: SIZES.has(input.desktopIconSize as DesktopIconSize)
      ? (input.desktopIconSize as DesktopIconSize)
      : DEFAULT_SETTINGS.desktopIconSize,
    alignIcons: typeof input.alignIcons === 'boolean' ? input.alignIcons : true,
    pinnedApps: sanitizePinned(input.pinnedApps),
  };
}

/** N'accepte que des identifiants d'applications connus, uniques, dans l'ordre reçu. */
function sanitizePinned(value: unknown): string[] {
  if (!Array.isArray(value)) return DEFAULT_PINNED;
  const known = new Set(APPS.map((a) => a.id));
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of value.slice(0, 64)) {
    if (typeof item !== 'string' || !known.has(item) || seen.has(item)) continue;
    seen.add(item);
    result.push(item);
  }
  return result;
}

export function getSettings(): ShellSettings {
  if (cache) return cache;
  try {
    cache = sanitize(JSON.parse(readFileSync(file(), 'utf8')));
  } catch {
    cache = { ...DEFAULT_SETTINGS };
  }
  return cache;
}

export function updateSettings(patch: Partial<ShellSettings>): ShellSettings {
  const next = sanitize({ ...getSettings(), ...patch });
  cache = next;
  try {
    mkdirSync(dirname(file()), { recursive: true });
    writeFileSync(file(), JSON.stringify(next, null, 2), 'utf8');
  } catch (err) {
    console.error('[l11] impossible d’enregistrer les paramètres :', err);
  }
  return next;
}
