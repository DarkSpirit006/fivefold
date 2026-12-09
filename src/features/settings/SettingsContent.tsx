import { useRef } from 'react';
import type { ChangeEvent } from 'react';
import { Download, Monitor, Moon, RotateCcw, Sun, Upload } from 'lucide-react';
import type { Settings, ThemePreference } from '../../app/types';
import { Toggle } from '../../components/Toggle';

interface SettingsContentProps {
  settings: Settings;
  onChange: (settings: Partial<Settings>) => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onReset: () => void;
  storageWarning: string | null;
}

const themes: Array<{ value: ThemePreference; label: string; icon: typeof Sun }> = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

export function SettingsContent({
  settings,
  onChange,
  onExport,
  onImport,
  onReset,
  storageWarning,
}: SettingsContentProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) onImport(file);
    event.target.value = '';
  };

  return (
    <div>
      {storageWarning && <p className="help-note storage-warning">{storageWarning}</p>}
      <section className="settings-group" aria-labelledby="appearance-heading">
        <h3 className="settings-group-title" id="appearance-heading">
          Appearance
        </h3>
        <div className="setting-row">
          <div className="setting-copy">
            <span className="setting-label">Theme</span>
            <span className="setting-description">Choose light, dark, or match your device.</span>
          </div>
          <div className="theme-options" role="group" aria-label="Theme">
            {themes.map(({ value, label, icon: Icon }) => (
              <button
                className="theme-option"
                type="button"
                key={value}
                aria-pressed={settings.theme === value}
                onClick={() => onChange({ theme: value })}
              >
                <Icon aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </div>
        <Toggle
          label="Colourblind palette"
          description="Blue and orange clues, with shape marks on every tile."
          checked={settings.colorblind}
          onChange={(colorblind) => onChange({ colorblind })}
        />
        <Toggle
          label="Reduce motion"
          description="Turn off tile flips, shakes, and win animations."
          checked={settings.reducedMotion}
          onChange={(reducedMotion) => onChange({ reducedMotion })}
        />
      </section>

      <section className="settings-group" aria-labelledby="gameplay-heading">
        <h3 className="settings-group-title" id="gameplay-heading">
          Gameplay
        </h3>
        <Toggle
          label="Hard Mode"
          description="For new puzzles only. Games already in progress keep their current rules."
          checked={settings.hardMode}
          onChange={(hardMode) => onChange({ hardMode })}
        />
        <Toggle
          label="Allow non-word guesses"
          description="Allow any five letters, even if they aren’t a word. Hard Mode still applies."
          checked={settings.allowNonWordGuesses}
          onChange={(allowNonWordGuesses) => onChange({ allowNonWordGuesses })}
        />
        <Toggle
          label="Sound effects"
          description="Simple sounds for keys and results. Off by default."
          checked={settings.sound}
          onChange={(sound) => onChange({ sound })}
        />
        <div className="setting-row">
          <div className="setting-copy">
            <label className="setting-label" htmlFor="volume">
              Volume
            </label>
            <span className="setting-description">Change the sound volume.</span>
          </div>
          <div className="volume-control">
            <input
              id="volume"
              type="range"
              min="0"
              max="100"
              step="5"
              value={Math.round(settings.volume * 100)}
              onChange={(event) => onChange({ volume: Number(event.target.value) / 100 })}
            />
            <output htmlFor="volume">{Math.round(settings.volume * 100)}%</output>
          </div>
        </div>
        <Toggle
          label="Haptic feedback"
          description="A short vibration on supported devices."
          checked={settings.haptics}
          onChange={(haptics) => onChange({ haptics })}
        />
      </section>

      <section className="settings-group" aria-labelledby="data-heading">
        <h3 className="settings-group-title" id="data-heading">
          Your data
        </h3>
        <p className="setting-description data-intro">
          Your games are saved in this browser. Download a backup before clearing browser data or switching devices.
        </p>
        <div className="data-actions">
          <button className="button button-small" type="button" onClick={onExport}>
            <Download aria-hidden="true" />
            Export data
          </button>
          <button className="button button-small" type="button" onClick={() => fileRef.current?.click()}>
            <Upload aria-hidden="true" />
            Import data
          </button>
          <button className="button button-small button-danger" type="button" onClick={onReset}>
            <RotateCcw aria-hidden="true" />
            Reset all data
          </button>
          <input
            ref={fileRef}
            className="sr-only"
            type="file"
            accept="application/json,.json"
            onChange={handleFile}
            aria-label="Import Fivefold save file"
            tabIndex={-1}
          />
        </div>
      </section>

      <details className="credits-details">
        <summary>About, privacy &amp; credits</summary>
        <p>
          <strong>Fivefold 1.0.0</strong> — a small browser word game. No accounts, ads, analytics, or cloud sync.
          Everything stays on your device.
        </p>
        <p>
          Word lists come from{' '}
          <a href="https://github.com/deepin-community/scowl" target="_blank" rel="noreferrer">
            SCOWL
          </a>
          , the public-domain{' '}
          <a href="https://github.com/dolph/dictionary" target="_blank" rel="noreferrer">
            ENABLE
          </a>{' '}
          list, and{' '}
          <a href="https://github.com/hermitdave/FrequencyWords" target="_blank" rel="noreferrer">
            FrequencyWords
          </a>
          . The full licence notices are included with the project.
        </p>
        <p>
          The Daily schedule is fixed through 2040 and then repeats. Future answers are included in the app files, so
          anyone who looks through the source can see them. Changing your device clock can also change the local Daily
          date.
        </p>
        <p>
          A challenge link gives both players the same answer and rules, but there’s no server checking the result. DM
          Sans and Newsreader are bundled locally under the SIL Open Font License.
        </p>
      </details>
    </div>
  );
}
