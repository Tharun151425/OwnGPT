'use client';

import React from 'react';
import { useApp } from '@/context/AppContext';

interface ToggleProps {
  enabled: boolean;
  onChange: (enabled: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}

export function Toggle({ enabled, onChange, label, description, disabled }: ToggleProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {description && <p className="text-xs text-muted mt-0.5">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        disabled={disabled}
        onClick={() => onChange(!enabled)}
        className={`
          relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full
          transition-colors duration-200 ease-in-out
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent
          disabled:opacity-50 disabled:cursor-not-allowed
          ${enabled ? 'bg-accent' : 'bg-white/10'}
        `}
      >
        <span
          className={`
            pointer-events-none inline-block h-5 w-5 rounded-full
            bg-white shadow-lg transform transition-transform duration-200
            ${enabled ? 'translate-x-5' : 'translate-x-0.5'}
            mt-0.5
          `}
        />
      </button>
    </div>
  );
}

export default function SettingsToggles() {
  const { state, dispatch } = useApp();
  const { settings } = state;

  const updateSetting = (key: keyof typeof settings, value: boolean | string) => {
    dispatch({ type: 'SET_SETTINGS', payload: { [key]: value } });
  };

  return (
    <div className="space-y-4">
      <Toggle
        enabled={settings.offlineMode}
        onChange={(v) => updateSetting('offlineMode', v)}
        label="Offline Mode"
        description="Run AI completely offline using Ollama"
      />

      <Toggle
        enabled={settings.allowWebLookup}
        onChange={(v) => updateSetting('allowWebLookup', v)}
        label="Web Lookup"
        description="Allow AI to search the web (requires manual approval)"
        disabled={settings.offlineMode}
      />
    </div>
  );
}
