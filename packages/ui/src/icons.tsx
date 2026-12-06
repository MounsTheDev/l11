import type { CSSProperties } from 'react';
import { FLUENT_ICONS, type IconName } from './icons/fluent';

export type { IconName };

export interface IconProps {
  name: IconName;
  /** Côté du carré, en px. */
  size?: number;
  className?: string;
  style?: CSSProperties;
  /** Texte alternatif ; sans lui l'icône est décorative. */
  label?: string;
}

/**
 * Icône du jeu Fluent System Icons (MIT, Microsoft), synchronisée par
 * `scripts/sync-fluent-icons.mjs`. Le SVG est injecté tel quel : contenu
 * statique, versionné dans le dépôt, jamais construit à partir d'une entrée
 * utilisateur. Les variantes monochromes héritent de `currentColor`.
 */
export function Icon({ name, size = 20, className = '', style, label }: IconProps) {
  const markup = FLUENT_ICONS[name];
  if (!markup) return null;

  return (
    <span
      className={`l11-icon ${className}`}
      style={{ width: size, height: size, ...style }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}

/** Icônes d'application : variantes couleur quand elles existent. */
const APP_ICONS = {
  files: 'appFiles',
  settings: 'colorSettings',
  notepad: 'colorNotepad',
  terminal: 'appTerminal',
} as const;

export type AppIconId = keyof typeof APP_ICONS;

export function AppIcon({
  app,
  size = 24,
  className = '',
}: {
  app: string;
  size?: number;
  className?: string;
}) {
  const name = (APP_ICONS as Record<string, IconName>)[app] ?? 'colorApps';
  return <Icon name={name} size={size} className={`l11-appicon ${className}`} />;
}
