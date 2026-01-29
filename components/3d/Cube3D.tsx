'use client';

import React from 'react';

export default function Cube3D() {
  return (
    <div className="relative w-full h-full flex items-center justify-center perspective-1000">
      <div className="relative w-48 h-48 md:w-64 md:h-64 transform-style-preserve-3d animate-float">
        {/* Main cube */}
        <div className="absolute inset-0 transform-style-preserve-3d animate-rotate-3d">
          {/* Front face */}
          <div className="absolute inset-0 glass rounded-3xl border border-violet-500/30 bg-gradient-to-br from-violet-600/20 to-transparent transform translate-z-32 md:translate-z-32" 
               style={{ transform: 'translateZ(96px)' }}>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/50">
                <svg className="w-8 h-8 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
                </svg>
              </div>
            </div>
          </div>
          
          {/* Back face */}
          <div className="absolute inset-0 glass rounded-3xl border border-cyan-500/30 bg-gradient-to-br from-cyan-600/20 to-transparent"
               style={{ transform: 'translateZ(-96px) rotateY(180deg)' }} />
          
          {/* Left face */}
          <div className="absolute inset-0 glass rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-indigo-600/20 to-transparent"
               style={{ transform: 'rotateY(-90deg) translateZ(96px)' }} />
          
          {/* Right face */}
          <div className="absolute inset-0 glass rounded-3xl border border-purple-500/30 bg-gradient-to-br from-purple-600/20 to-transparent"
               style={{ transform: 'rotateY(90deg) translateZ(96px)' }} />
          
          {/* Top face */}
          <div className="absolute inset-0 glass rounded-3xl border border-violet-500/30 bg-gradient-to-br from-violet-600/30 to-transparent"
               style={{ transform: 'rotateX(90deg) translateZ(96px)' }} />
          
          {/* Bottom face */}
          <div className="absolute inset-0 glass rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-indigo-600/20 to-transparent"
               style={{ transform: 'rotateX(-90deg) translateZ(96px)' }} />
        </div>

        {/* Glow effect */}
        <div className="absolute inset-0 bg-gradient-to-r from-violet-600/30 to-cyan-600/30 rounded-full blur-[80px] animate-pulse-slow" />
      </div>

      {/* Floating orbs */}
      <div className="absolute w-4 h-4 rounded-full bg-violet-500 blur-sm animate-float-orbit" style={{ animationDelay: '0s' }} />
      <div className="absolute w-3 h-3 rounded-full bg-cyan-500 blur-sm animate-float-orbit" style={{ animationDelay: '1s' }} />
      <div className="absolute w-2 h-2 rounded-full bg-indigo-500 blur-sm animate-float-orbit" style={{ animationDelay: '2s' }} />
    </div>
  );
}
