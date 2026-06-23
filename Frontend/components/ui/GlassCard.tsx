'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  glow?: 'violet' | 'cyan' | 'emerald' | 'none';
}

export default function GlassCard({
  children,
  className,
  hover = false,
  glow = 'none',
}: GlassCardProps) {
  const glowStyles = {
    violet: 'hover:shadow-violet-500/20 hover:border-violet-500/30',
    cyan: 'hover:shadow-cyan-500/20 hover:border-cyan-500/30',
    emerald: 'hover:shadow-emerald-500/20 hover:border-emerald-500/30',
    none: '',
  };

  return (
    <div
      className={cn(
        'glass rounded-2xl p-6',
        hover && 'glass-hover cursor-pointer hover:shadow-2xl transition-all duration-300',
        glow !== 'none' && glowStyles[glow],
        className
      )}
    >
      {children}
    </div>
  );
}
