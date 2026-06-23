'use client';

import React from 'react';
import { useApp } from '@/context/AppContext';
import { MenuIcon } from './Icons';
import StatusBar from './StatusBar';
import SettingsToggles from './SettingsToggle';

export default function Header() {
  const { state, dispatch } = useApp();

  return (
    <header className="shrink-0 border-b border-white/5">
      {/* Main Header */}
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3">
          {/* Mobile menu toggle */}
          <button
            onClick={() => dispatch({ type: 'TOGGLE_SIDEBAR' })}
            className="p-2 rounded-lg glass-hover lg:hidden"
            aria-label="Toggle sidebar"
          >
            <MenuIcon size={20} />
          </button>

          {/* Chat title */}
          <div>
            <h1 className="font-semibold">
              {state.activeChat?.title || 'New Chat'}
            </h1>
            <p className="text-xs text-muted">
              {state.activeChat?.messages.length || 0} messages
            </p>
          </div>
        </div>

        {/* Desktop toggles */}
        <div className="hidden md:block">
          <SettingsToggles />
        </div>
      </div>

      {/* Status Bar */}
      <StatusBar />
    </header>
  );
}
