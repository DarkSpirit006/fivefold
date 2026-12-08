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

export function SettingsContent({ settings, onChange, onExport, onImport, onReset, storageWarning }: SettingsContentProps) {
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
        <h3 className="settings-group-title" id="appearance-heading">Appearance</h3>
        <div className="setting-row">
          <div className="setting-copy"><span className="setting-label">Theme</span><span className="setting-description">Choose a light, dark, or system palette.</span></div>
          <div className="theme-options" role="group" aria-label="Theme">
            {themes.map(({ value, label, icon: Icon }) => (
              <button className="theme-option" type="button" key={value} aria-pressed={settings.theme === value} onClick={() => onChange({ theme: value })}>
                <Icon aria-hidden="true" />{label}
              </button>
            ))}
          </div>
        </div>
        <Toggle label="Colourblind palette" description="Blue and orange clues, with shape marks on every tile." checked={settings.colorblind} onChange={(colorblind) => onChange({ colorblind })} />
        <Toggle label="Reduce motion" description="Turn off tile flips, shakes, and celebration movement." checked={settings.reducedMotion} onChange={(reducedMotion) => onChange({ reducedMotion })} />
      </section>

      <section className="settings-group" aria-labelledby="gameplay-heading">
        <h3 className="settings-group-title" id="gameplay-heading">Gameplay</h3>
        <Toggle label="Hard Mode" description="Applies to new puzzles. Revealed clues must be reused; active games keep their rules." checked={settings.hardMode} onChange={(hardMode) => onChange({ hardMode })} />
        <Toggle label="Allow non-word guesses" description="Accept any five-letter combination. Hard Mode still applies." checked={settings.allowNonWordGuesses} onChange={(allowNonWordGuesses) => onChange({ allowNonWordGuesses })} />
        <Toggle label="Sound effects" description="Locally generated tones. Off by default." checked={settings.sound} onChange={(sound) => onChange({ sound })} />
        <div className="setting-row">
          <div className="setting-copy"><label className="setting-label" htmlFor="volume">Volume</label><span className="setting-description">Adjust key, reveal, and completion sounds.</span></div>
          <div className="volume-control">
            <input id="volume" type="range" min="0" max="100" step="5" value={Math.round(settings.volume * 100)} onChange={(event) => onChange({ volume: Number(event.target.value) / 100 })} />
            <output htmlFor="volume">{Math.round(settings.volume * 100)}%</output>
          </div>
        </div>
        <Toggle label="Haptic feedback" description="A short vibration on supported devices." checked={settings.haptics} onChange={(haptics) => onChange({ haptics })} />
      </section>

      <section className="settings-group" aria-labelledby="data-heading">
        <h3 className="settings-group-title" id="data-heading">Your data</h3>
        <p className="setting-description data-intro">Progress stays in this browser. Export a backup before clearing site data or moving devices.</p>
        <div className="data-actions">
          <button className="button button-small" type="button" onClick={onExport}><Download aria-hidden="true" />Export data</button>
          <button className="button button-small" type="button" onClick={() => fileRef.current?.click()}><Upload aria-hidden="true" />Import data</button>
          <button className="button button-small button-danger" type="button" onClick={onReset}><RotateCcw aria-hidden="true" />Reset all data</button>
          <input ref={fileRef} className="sr-only" type="file" accept="application/json,.json" onChange={handleFile} aria-label="Import Fivefold save file" tabIndex={-1} />
        </div>
      </section>

      <details className="credits-details">
        <summary>About, privacy &amp; credits</summary>
        <p><strong>Fivefold 1.0.0</strong> — a browser-based word puzzle. No accounts, analytics, advertising, remote dictionaries, or cloud sync. Game data stays on this device.</p>
        <p>Answer and guess vocabularies are derived from <a href="https://github.com/deepin-community/scowl" target="_blank" rel="noreferrer">SCOWL 2020.12.07</a>, the public-domain <a href="https://github.com/dolph/dictionary" target="_blank" rel="noreferrer">ENABLE</a> list, and frequency data from <a href="https://github.com/hermitdave/FrequencyWords" target="_blank" rel="noreferrer">FrequencyWords / OpenSubtitles 2018</a>. The adapted answer data is shared under CC BY-SA 4.0. Full notices are included in the project.</p>
        <p>Daily schedule <strong>v1</strong> is frozen through 2040 and cycles deterministically afterward. Future answers are visible in application assets; this is a casual game, not a cryptographic challenge. Changing your device clock can change the locally calculated daily date.</p>
        <p>Challenge results are self-reported. A seed reproduces the answer and rules, but another player’s guesses cannot be independently verified. Fonts: DM Sans and Newsreader, bundled locally under the SIL Open Font License.</p>
      </details>
    </div>
  );
}
