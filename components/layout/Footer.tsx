'use client';

import React from 'react';
import Link from 'next/link';
import { SparklesIcon } from '@/components/Icons';

export default function Footer() {
  return (
    <footer className="relative border-t border-white/5 bg-black/50">
      {/* Gradient line */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/2 h-px bg-gradient-to-r from-transparent via-violet-500/50 to-transparent" />

      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
          {/* Brand */}
          <div className="md:col-span-2">
            <Link href="/" className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center">
                <SparklesIcon size={20} className="text-white" />
              </div>
              <span className="text-xl font-bold">OwnGPT</span>
            </Link>
            <p className="text-white/50 text-sm leading-relaxed max-w-sm">
              Your private AI assistant that runs entirely on your machine. 
              No data leaves your computer. Complete privacy, full control.
            </p>
          </div>

          {/* Links */}
          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Navigation</h4>
            <ul className="space-y-3">
              {['Home', 'Chat', 'About', 'Contact'].map((item) => (
                <li key={item}>
                  <Link
                    href={item === 'Home' ? '/' : `/${item.toLowerCase()}`}
                    className="text-sm text-white/50 hover:text-white transition-colors"
                  >
                    {item}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Tech */}
          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Powered By</h4>
            <ul className="space-y-3">
              {['Ollama', 'Next.js', 'Tailwind CSS', 'Vercel'].map((item) => (
                <li key={item}>
                  <span className="text-sm text-white/50">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-16 pt-8 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-white/40">
            © {new Date().getFullYear()} OwnGPT. All rights reserved.
          </p>
          <p className="text-sm text-white/40">
            Built with 💜 for privacy advocates
          </p>
        </div>
      </div>
    </footer>
  );
}
