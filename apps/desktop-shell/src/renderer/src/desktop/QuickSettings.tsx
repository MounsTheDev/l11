import { useState } from 'react';
import { Icon, type IconName } from '@l11/ui';
import type { ShellSettings, ShellState } from '@shared/types';

interface QuickSettingsProps {
  state: ShellState;
  onClose: () => void;
  onChange: (patch: Partial<ShellSettings>) => void;
}

/** Panneau « Réseau, son et batterie » de la barre des tâches. */
export function QuickSettings({ state, onClose, onChange }: QuickSettingsProps) {
  const [toggles, setToggles] = useState<Record<string, boolean>>({
    wifi: true,
    bluetooth: false,
    airplane: false,
    saver: false,
  });
  const [volume, setVolume] = useState(62);
  const [brightness, setBrightness] = useState(80);

  const flip = (key: string) => setToggles((t) => ({ ...t, [key]: !t[key] }));
  const isDark = state.settings.theme === 'dark';

  return (
    <section className="quick" role="dialog" aria-label="Paramètres rapides">
      <div className="quick__tiles">
        <QuickTile
          icon="wifi"
          label="Wi-Fi"
          sub="L11-Net"
          active={toggles.wifi}
          onClick={() => flip('wifi')}
        />
        <QuickTile
          icon="user"
          label="Bluetooth"
          sub={toggles.bluetooth ? 'Activé' : 'Désactivé'}
          active={toggles.bluetooth}
          onClick={() => flip('bluetooth')}
        />
        <QuickTile
          icon="power"
          label="Mode avion"
          active={toggles.airplane}
          onClick={() => flip('airplane')}
        />
        <QuickTile
          icon="battery"
          label="Économie"
          sub={toggles.saver ? 'Activée' : 'Désactivée'}
          active={toggles.saver}
          onClick={() => flip('saver')}
        />
        <QuickTile
          icon={isDark ? 'moon' : 'sun'}
          label={isDark ? 'Thème sombre' : 'Thème clair'}
          active={isDark}
          onClick={() => onChange({ theme: isDark ? 'light' : 'dark' })}
        />
        <QuickTile
          icon="palette"
          label="Couleur"
          sub="Accent"
          active
          onClick={() => void window.l11.apps.launch('settings')}
        />
      </div>

      <label className="quick__slider">
        <Icon name="volume" size={16} />
        <input
          type="range"
          min={0}
          max={100}
          value={volume}
          aria-label="Volume"
          onChange={(e) => setVolume(Number(e.target.value))}
        />
      </label>

      <label className="quick__slider">
        <Icon name="sun" size={16} />
        <input
          type="range"
          min={10}
          max={100}
          value={brightness}
          aria-label="Luminosité"
          onChange={(e) => setBrightness(Number(e.target.value))}
        />
      </label>

      <footer className="quick__footer">
        <span className="quick__battery">
          <Icon name="battery" size={16} /> 92 %
        </span>
        <button type="button" className="quick__settings" onClick={onClose}>
          <Icon name="settings" size={16} />
        </button>
      </footer>
    </section>
  );
}

function QuickTile({
  icon,
  label,
  sub,
  active,
  onClick,
}: {
  icon: IconName;
  label: string;
  sub?: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`quick__tile ${active ? 'is-active' : ''}`}
      aria-pressed={active}
      onClick={onClick}
    >
      <Icon name={icon} size={18} />
      <span className="quick__tile-text">
        <strong>{label}</strong>
        {sub ? <small>{sub}</small> : null}
      </span>
    </button>
  );
}
