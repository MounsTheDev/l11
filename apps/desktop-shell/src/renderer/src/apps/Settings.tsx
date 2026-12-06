import { useState } from 'react';
import { Icon, type IconName } from '@l11/ui';
import { presetAccents } from '@l11/tokens';
import type { ShellSettings } from '@shared/types';
import { useShellState } from '../hooks/useShell';
import { WALLPAPERS } from '../desktop/wallpapers';

type Pane = 'perso' | 'systeme' | 'about';

const PANES: { id: Pane; label: string; icon: IconName }[] = [
  { id: 'perso', label: 'Personnalisation', icon: 'palette' },
  { id: 'systeme', label: 'Système', icon: 'monitor' },
  { id: 'about', label: 'À propos', icon: 'information' },
];

export function SettingsApp() {
  const { state } = useShellState();
  const [pane, setPane] = useState<Pane>('perso');

  if (!state) return <div className="appboot" aria-busy="true" />;
  const settings = state.settings;

  const update = (patch: Partial<ShellSettings>) => {
    void window.l11.shell.setSettings(patch);
  };

  return (
    <div className="settings">
      <aside className="settings__nav" aria-label="Catégories de paramètres">
        <div className="settings__profile">
          <span className="settings__avatar">
            <Icon name="user" size={20} />
          </span>
          <span>
            <strong>{state.username}</strong>
            <small>{state.hostname}</small>
          </span>
        </div>
        {PANES.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`settings__navitem ${pane === p.id ? 'is-active' : ''}`}
            aria-current={pane === p.id}
            onClick={() => setPane(p.id)}
          >
            <Icon name={p.icon} size={16} />
            {p.label}
          </button>
        ))}
      </aside>

      <div className="settings__content">
        {pane === 'perso' ? (
          <>
            <h1>Personnalisation</h1>

            <section className="settings__card">
              <h2>Thème</h2>
              <div className="settings__choices">
                {(
                  [
                    ['light', 'Clair', 'sun'],
                    ['dark', 'Sombre', 'moon'],
                    ['system', 'Système', 'monitor'],
                  ] as const
                ).map(([value, label, icon]) => (
                  <button
                    key={value}
                    type="button"
                    className={`settings__choice ${settings.theme === value ? 'is-active' : ''}`}
                    aria-pressed={settings.theme === value}
                    onClick={() => update({ theme: value })}
                  >
                    <Icon name={icon} size={18} />
                    {label}
                  </button>
                ))}
              </div>
            </section>

            <section className="settings__card">
              <h2>Couleur d’accent</h2>
              <div className="settings__accents">
                {presetAccents.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`settings__swatch ${settings.accent === color ? 'is-active' : ''}`}
                    style={{ background: color }}
                    aria-label={`Accent ${color}`}
                    aria-pressed={settings.accent === color}
                    onClick={() => update({ accent: color })}
                  />
                ))}
                <label
                  className="settings__swatch settings__swatch--custom"
                  title="Couleur personnalisée"
                >
                  <input
                    type="color"
                    value={settings.accent}
                    aria-label="Couleur personnalisée"
                    onChange={(e) => update({ accent: e.target.value })}
                  />
                </label>
              </div>
            </section>

            <section className="settings__card">
              <h2>Arrière-plan</h2>
              <div className="settings__wallpapers">
                {WALLPAPERS.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    className={`settings__wall ${settings.wallpaper === w.id ? 'is-active' : ''}`}
                    aria-pressed={settings.wallpaper === w.id}
                    onClick={() => update({ wallpaper: w.id })}
                  >
                    <span style={{ background: w.css }} />
                    <small>{w.label}</small>
                  </button>
                ))}
              </div>
            </section>

            <section className="settings__card settings__row">
              <div>
                <h2>Effets de transparence</h2>
                <p>Mica et acrylique sur les fenêtres et la barre des tâches.</p>
              </div>
              <Switch
                checked={settings.transparency}
                onChange={(v) => update({ transparency: v })}
                label="Effets de transparence"
              />
            </section>
          </>
        ) : null}

        {pane === 'systeme' ? (
          <>
            <h1>Système</h1>
            <section className="settings__card">
              <h2>Informations sur l’appareil</h2>
              <dl className="settings__dl">
                <dt>Nom de l’appareil</dt>
                <dd>{state.hostname}</dd>
                <dt>Utilisateur</dt>
                <dd>{state.username}</dd>
                <dt>Plateforme</dt>
                <dd>{state.platform}</dd>
                <dt>Session</dt>
                <dd>L11 Shell (Electron)</dd>
                <dt>Base système</dt>
                <dd>Debian 13 « Trixie »</dd>
              </dl>
            </section>
            <section className="settings__card">
              <h2>Composants de la coquille</h2>
              <p>
                {state.apps.length} applications enregistrées · gestionnaire de fenêtres interne ·
                effets Mica.
              </p>
            </section>
          </>
        ) : null}

        {pane === 'about' ? (
          <>
            <h1>À propos de L11</h1>
            <section className="settings__card">
              <h2>L11 0.1.0 « Trixie »</h2>
              <p>
                Distribution Linux basée sur Debian 13 Trixie, dont le bureau est une coquille
                Electron. Projet indépendant, sans affiliation avec Microsoft ; aucun asset
                propriétaire n’est distribué.
              </p>
              <p className="settings__muted">Licence MIT — voir NOTICE dans le dépôt.</p>
            </section>
          </>
        ) : null}
      </div>
    </div>
  );
}

function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`switch ${checked ? 'is-on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className="switch__thumb" />
    </button>
  );
}
