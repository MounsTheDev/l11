import './ui.css';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon, type IconName } from './icons';

type Variant = 'subtle' | 'standard' | 'accent';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  icon?: IconName;
  children?: ReactNode;
}

/** Bouton Fluent : 4 px de rayon, hauteur 32 px, fond subtil au survol. */
export function Button({
  variant = 'standard',
  icon,
  children,
  className = '',
  ...rest
}: ButtonProps) {
  return (
    <button type="button" className={`l11-btn l11-btn--${variant} ${className}`} {...rest}>
      {icon ? <Icon name={icon} size={16} /> : null}
      {children ? <span className="l11-btn__label">{children}</span> : null}
    </button>
  );
}
