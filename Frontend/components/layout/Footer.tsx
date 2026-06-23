'use client';

import React from 'react';
import Link from 'next/link';
import { SparklesIcon } from '@/components/Icons';

export default function Footer() {
  return (
    <footer className="relative border-t border-white/5 bg-gradient-to-b from-transparent to-black/30">
      {/* Top gradient line */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-2/3 h-px bg-gradient-to-r from-transparent via-violet-500/50 to-transparent" />

      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          {/* Brand */}
          <div className="md:col-span-1">
            <Link href="/" className="inline-flex items-center gap-3 mb-4 group">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-violet-600 to-cyan-500 rounded-xl blur-lg opacity-0 group-hover:opacity-50 transition-opacity duration-300" />
                <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center">
                  <SparklesIcon size={18} className="text-white" />
                </div>
              </div>
              <span className="text-lg font-bold text-white">OwnGPT</span>
            </Link>
            <p className="text-white/40 text-sm leading-relaxed max-w-xs">
              Your private AI assistant that runs locally. 
              No data leaves your machine.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-sm font-semibold text-white/80 mb-4">Quick Links</h4>
            <ul className="space-y-2.5">
              {[
                { name: 'Home', href: '/' },
                { name: 'Chat', href: '/chat' },
                { name: 'About', href: '/about' },
                { name: 'Contact', href: '/contact' },
              ].map((item) => (
                <li key={item.name}>
                  <Link
                    href={item.href}
                    className="text-sm text-white/40 hover:text-white/80 transition-colors duration-200"
                  >
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Tech Stack */}
          <div>
            <h4 className="text-sm font-semibold text-white/80 mb-4">Built With</h4>
            <div className="flex flex-wrap gap-2">
              {['Ollama', 'Next.js', 'FastAPI', 'Tailwind'].map((tech) => (
                <span 
                  key={tech}
                  className="px-3 py-1.5 text-xs text-white/50 bg-white/5 rounded-full border border-white/5 hover:border-white/10 hover:text-white/70 transition-all duration-200"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-10 pt-6 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-white/30">
            © {new Date().getFullYear()} OwnGPT — Privacy-first AI
          </p>
          <div className="flex items-center gap-1 text-xs text-white/30">
            <span>Made with</span>
            <svg className="w-3.5 h-3.5 text-violet-400" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
            </svg>
            <span>for privacy</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
