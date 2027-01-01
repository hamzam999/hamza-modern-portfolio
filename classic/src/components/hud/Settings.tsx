import { useId, useState } from 'react';
import { useGame } from '@/game/store';
import { useSystemReducedMotion } from '@/lib/motion';
import { useT } from '@/i18n/react';

function Toggle({ label, hint, checked, onChange, disabled }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const id = useId();
  return (
    <div className="toggle">
      <input id={id} type="checkbox" role="switch" className="toggle__input" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} aria-describedby={hint ? `${id}-h` : undefined} />
      <label htmlFor={id} className="toggle__label">
        <span className="toggle__text">{label}</span>
        <span className="toggle__track" aria-hidden="true">
          <span className="toggle__thumb" />
        </span>
      </label>
      {hint && (
        <p id={`${id}-h`} className="toggle__hint">
          {hint}
        </p>
      )}
    </div>
  );
}

/** Play mode, Motion and Classic cursor (plan 7.6). Shared by the menu, passport and footer. */
export function SettingsToggles() {
  const settings = useGame((s) => s.settings);
  const setSettings = useGame((s) => s.setSettings);
  const system = useSystemReducedMotion();
  const t = useT().settings;
  return (
    <div className="settings">
      <Toggle label={t.play} hint={t.playHint} checked={settings.play} onChange={(play) => setSettings({ play })} />
      <Toggle
        label={t.motion}
        hint={system ? t.motionSystem : undefined}
        disabled={system}
        checked={settings.motion !== 'off' && !system}
        onChange={(on) => setSettings({ motion: on ? 'system' : 'off' })}
      />
      <Toggle label={t.cursor} checked={settings.cursor === 'classic'} onChange={(c) => setSettings({ cursor: c ? 'classic' : 'custom' })} />
    </div>
  );
}

/** Two-step reset: the first press asks, the second confirms. */
export function ResetProgress() {
  const reset = useGame((s) => s.resetProgress);
  const t = useT().settings;
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" className="btn btn--secondary" onClick={() => setAsking(true)}>
        {t.reset}
      </button>
    );
  }
  return (
    <div className="reset" role="group" aria-label={t.resetGroup}>
      <p className="reset__text">{t.resetText}</p>
      <button
        type="button"
        className="btn btn--door on-accent"
        onClick={() => {
          reset();
          setAsking(false);
        }}
      >
        {t.resetYes}
      </button>
      <button type="button" className="btn btn--ghost" onClick={() => setAsking(false)}>
        {t.cancel}
      </button>
    </div>
  );
}
