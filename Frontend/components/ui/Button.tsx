'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'glass';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

export default function Button({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}: ButtonProps) {
  const baseStyles = `
    inline-flex items-center justify-center gap-2 font-medium
    transition-all duration-300 ease-out
    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent
    disabled:opacity-50 disabled:cursor-not-allowed
    rounded-xl
  `;

  const variants = {
    primary: `
      bg-gradient-to-r from-violet-600 to-indigo-600
      hover:from-violet-500 hover:to-indigo-500
      text-white shadow-lg shadow-violet-500/25
      hover:shadow-xl hover:shadow-violet-500/30
      hover:-translate-y-0.5 active:translate-y-0
    `,
    secondary: `
      bg-white/10 hover:bg-white/15
      text-white border border-white/10
      hover:border-white/20
    `,
    ghost: `
      bg-transparent hover:bg-white/5
      text-white/70 hover:text-white
    `,
    glass: `
      liquid-glass text-white
    `,
  };

  const sizes = {
    sm: 'px-4 py-2 text-sm',
    md: 'px-6 py-3 text-sm',
    lg: 'px-8 py-4 text-base',
  };

  return (
    <button
      className={cn(baseStyles, variants[variant], sizes[size], className)}
      {...props}
    >
      {children}
    </button>
  );
}
