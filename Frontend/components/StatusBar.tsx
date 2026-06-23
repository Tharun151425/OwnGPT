'use client';

import React from 'react';
import { useApp } from '@/context/AppContext';
import { ServerIcon, RefreshIcon, WifiIcon, WifiOffIcon } from './Icons';

export default function StatusBar() {
  const { state, checkConnections } = useApp();
  const { connectionStatus } = state;

  return (
    <div className="flex items-center gap-4 px-4 py-2 border-b border-white/5 text-xs">
      {/* Ollama Status */}
      <StatusIndicator
        label="Ollama"
        status={connectionStatus.ollama}
        icon={<ServerIcon size={12} />}
      />

      {/* Backend Status */}
      <StatusIndicator
        label="Backend"
        status={connectionStatus.backend}
        icon={
          connectionStatus.backend === 'connected' ? (
            <WifiIcon size={12} />
          ) : (
            <WifiOffIcon size={12} />
          )
        }
      />

      {/* Refresh button */}
      <button
        onClick={checkConnections}
        className="ml-auto p-1.5 rounded-lg glass-hover text-muted hover:text-foreground transition-colors"
        title="Refresh connection status"
      >
        <RefreshIcon size={12} />
      </button>
    </div>
  );
}

interface StatusIndicatorProps {
  label: string;
  status: 'connected' | 'disconnected' | 'checking';
  icon: React.ReactNode;
}

function StatusIndicator({ label, status, icon }: StatusIndicatorProps) {
  const statusConfig = {
    connected: {
      color: 'text-success',
      bgColor: 'bg-success',
      text: 'Connected',
    },
    disconnected: {
      color: 'text-error',
      bgColor: 'bg-error',
      text: 'Disconnected',
    },
    checking: {
      color: 'text-warning',
      bgColor: 'bg-warning',
      text: 'Checking...',
    },
  };

  const config = statusConfig[status];

  return (
    <div className="flex items-center gap-2">
      <span className={config.color}>{icon}</span>
      <span className="text-muted">{label}:</span>
      <div className="flex items-center gap-1.5">
        <span
          className={`w-1.5 h-1.5 rounded-full ${config.bgColor} ${
            status === 'checking' ? 'animate-pulse-slow' : ''
          }`}
        />
        <span className={config.color}>{config.text}</span>
      </div>
    </div>
  );
}
