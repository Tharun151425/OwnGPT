'use client';

import React from 'react';
import { GlobeIcon, XIcon, ExternalLinkIcon } from './Icons';

interface WebSource {
  url: string;
  title: string;
}

interface WebSourcesDisplayProps {
  sources: WebSource[];
  onClear: () => void;
}

export default function WebSourcesDisplay({ sources, onClear }: WebSourcesDisplayProps) {
  if (sources.length === 0) return null;

  return (
    <div className="mx-4 mb-2 p-3 rounded-lg bg-accent/10 border border-accent/20">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <GlobeIcon size={14} className="text-accent" />
          <span className="text-xs font-medium text-accent">
            Web sources used ({sources.length})
          </span>
        </div>
        <button
          onClick={onClear}
          className="p-1 rounded hover:bg-white/10 text-muted hover:text-foreground"
          title="Clear web context"
        >
          <XIcon size={12} />
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {sources.map((source, index) => (
          <a
            key={index}
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/5 
                     text-xs hover:bg-white/10 transition-colors group"
          >
            <span className="max-w-[150px] truncate">{source.title || source.url}</span>
            <ExternalLinkIcon size={10} className="opacity-50 group-hover:opacity-100" />
          </a>
        ))}
      </div>
    </div>
  );
}
