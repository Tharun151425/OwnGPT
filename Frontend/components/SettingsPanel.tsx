'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { XIcon, SparklesIcon, ChevronDownIcon } from './Icons';
import { Toggle } from './SettingsToggle';
import { getOllamaModels } from '@/lib/api';

export default function SettingsPanel() {
  const { state, dispatch } = useApp();
  const { settingsOpen, settings } = state;
  const [models, setModels] = useState<string[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);

  // Fetch available models
  useEffect(() => {
    if (settingsOpen) {
      setLoadingModels(true);
      getOllamaModels().then((response) => {
        if (response.success && response.data) {
          setModels(response.data);
        }
        setLoadingModels(false);
      });
    }
  }, [settingsOpen]);

  const updateSetting = (key: keyof typeof settings, value: boolean | string) => {
    dispatch({ type: 'SET_SETTINGS', payload: { [key]: value } });
  };

  if (!settingsOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-50"
        onClick={() => dispatch({ type: 'TOGGLE_SETTINGS' })}
      />

      {/* Panel */}
      <div className="fixed right-0 top-0 h-full w-full max-w-md z-50 glass animate-slide-in">
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-white/5">
            <h2 className="text-lg font-semibold">Settings</h2>
            <button
              onClick={() => dispatch({ type: 'TOGGLE_SETTINGS' })}
              className="p-2 rounded-lg glass-hover"
            >
              <XIcon size={18} />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-6">
            {/* Model Selection */}
            <div>
              <h3 className="text-sm font-medium mb-3">Model</h3>
              <div className="relative">
                <select
                  value={settings.model}
                  onChange={(e) => updateSetting('model', e.target.value)}
                  className="
                    w-full px-4 py-3 rounded-xl glass appearance-none
                    text-sm bg-transparent cursor-pointer
                    focus:outline-none focus:ring-2 focus:ring-accent
                  "
                  disabled={loadingModels}
                >
                  {loadingModels ? (
                    <option>Loading models...</option>
                  ) : models.length > 0 ? (
                    models.map((model) => (
                      <option key={model} value={model} className="bg-background">
                        {model}
                      </option>
                    ))
                  ) : (
                    <option value={settings.model} className="bg-background">
                      {settings.model}
                    </option>
                  )}
                </select>
                <ChevronDownIcon
                  size={16}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
                />
              </div>
              <p className="text-xs text-muted mt-2">
                Select the Ollama model to use for conversations
              </p>
            </div>

            {/* Mode Toggles */}
            <div>
              <h3 className="text-sm font-medium mb-3">Privacy & Network</h3>
              <div className="space-y-4 p-4 rounded-xl glass">
                <Toggle
                  enabled={settings.offlineMode}
                  onChange={(v) => updateSetting('offlineMode', v)}
                  label="Offline Mode"
                  description="Run AI completely offline"
                />

                <div className="border-t border-white/5 pt-4">
                  <Toggle
                    enabled={settings.allowWebLookup}
                    onChange={(v) => updateSetting('allowWebLookup', v)}
                    label="Web Lookup"
                    description="Allow web searches (manual approval)"
                    disabled={settings.offlineMode}
                  />
                </div>
              </div>
            </div>

            {/* System Prompt */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-medium">System Prompt</h3>
                <button
                  onClick={() => dispatch({ type: 'TOGGLE_PERSONA_EDITOR' })}
                  className="text-xs text-accent hover:underline"
                >
                  Advanced Editor
                </button>
              </div>
              <textarea
                value={settings.systemPrompt}
                onChange={(e) => updateSetting('systemPrompt', e.target.value)}
                placeholder="You are a helpful AI assistant..."
                rows={4}
                className="
                  w-full px-4 py-3 rounded-xl glass resize-none
                  text-sm bg-transparent placeholder:text-muted
                  focus:outline-none focus:ring-2 focus:ring-accent
                "
              />
              <p className="text-xs text-muted mt-2">
                Define the AI&apos;s personality and behavior
              </p>
            </div>

            {/* Presets */}
            <div>
              <h3 className="text-sm font-medium mb-3">Quick Presets</h3>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { name: 'Default', prompt: 'You are a helpful AI assistant.' },
                  { name: 'Creative', prompt: 'You are a creative writing assistant. Be imaginative and expressive.' },
                  { name: 'Technical', prompt: 'You are a technical expert. Provide detailed, accurate technical explanations.' },
                  { name: 'Concise', prompt: 'You are a concise assistant. Keep responses brief and to the point.' },
                ].map((preset) => (
                  <button
                    key={preset.name}
                    onClick={() => updateSetting('systemPrompt', preset.prompt)}
                    className={`
                      px-3 py-2 rounded-lg text-sm text-left transition-all
                      ${settings.systemPrompt === preset.prompt
                        ? 'liquid-glass border-accent'
                        : 'glass glass-hover'
                      }
                    `}
                  >
                    <SparklesIcon size={14} className="inline mr-2 text-accent" />
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-white/5">
            <p className="text-xs text-muted text-center">
              Settings are saved automatically
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
