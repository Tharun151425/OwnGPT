'use client';

import React, { useRef, useState, useEffect } from 'react';

export default function Cube3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [rotation, setRotation] = useState({ x: -15, y: 25 });
  const [isHovering, setIsHovering] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [lastPosition, setLastPosition] = useState({ x: 0, y: 0 });
  const [velocity, setVelocity] = useState({ x: 0.2, y: 0.3 });
  const [glowIntensity, setGlowIntensity] = useState(0.5);

  // Auto-rotate when not interacting
  useEffect(() => {
    if (isHovering || isDragging) return;
    
    const interval = setInterval(() => {
      setRotation(prev => ({
        x: prev.x + velocity.x,
        y: prev.y + velocity.y,
      }));
    }, 16);

    return () => clearInterval(interval);
  }, [isHovering, isDragging, velocity]);

  // Glow pulse effect
  useEffect(() => {
    const interval = setInterval(() => {
      setGlowIntensity(prev => 0.4 + Math.sin(Date.now() / 1000) * 0.3);
    }, 50);
    return () => clearInterval(interval);
  }, []);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!containerRef.current) return;

    if (isDragging) {
      const deltaX = e.clientX - lastPosition.x;
      const deltaY = e.clientY - lastPosition.y;
      
      setRotation(prev => ({
        x: prev.x - deltaY * 0.5,
        y: prev.y + deltaX * 0.5,
      }));
      setLastPosition({ x: e.clientX, y: e.clientY });
    } else if (isHovering) {
      const rect = containerRef.current.getBoundingClientRect();
      const x = (e.clientX - rect.left - rect.width / 2) / rect.width;
      const y = (e.clientY - rect.top - rect.height / 2) / rect.height;
      
      setRotation({
        x: -y * 30,
        y: x * 30,
      });
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setLastPosition({ x: e.clientX, y: e.clientY });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
    setIsDragging(false);
  };

  return (
    <div 
      ref={containerRef}
      className="relative w-full h-full flex items-center justify-center cursor-grab active:cursor-grabbing select-none"
      style={{ perspective: '1200px' }}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={handleMouseLeave}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
    >
      {/* Ambient glow */}
      <div 
        className="absolute w-80 h-80 rounded-full blur-[100px] transition-opacity duration-500"
        style={{ 
          background: `radial-gradient(circle, rgba(139, 92, 246, ${glowIntensity}) 0%, rgba(6, 182, 212, ${glowIntensity * 0.5}) 50%, transparent 70%)`,
        }}
      />

      {/* Main cube container */}
      <div 
        className="relative w-52 h-52 md:w-72 md:h-72 transition-transform duration-100"
        style={{ 
          transformStyle: 'preserve-3d',
          transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`,
        }}
      >
        {/* Cube faces */}
        {[
          { transform: 'translateZ(108px)', gradient: 'from-violet-500/30 via-violet-600/20 to-purple-600/10', border: 'violet-500/40', hasIcon: true },
          { transform: 'translateZ(-108px) rotateY(180deg)', gradient: 'from-cyan-500/25 via-cyan-600/15 to-blue-600/10', border: 'cyan-500/30' },
          { transform: 'rotateY(-90deg) translateZ(108px)', gradient: 'from-indigo-500/25 via-indigo-600/15 to-violet-600/10', border: 'indigo-500/30' },
          { transform: 'rotateY(90deg) translateZ(108px)', gradient: 'from-purple-500/25 via-purple-600/15 to-pink-600/10', border: 'purple-500/30' },
          { transform: 'rotateX(90deg) translateZ(108px)', gradient: 'from-violet-400/30 via-indigo-500/20 to-cyan-500/10', border: 'violet-400/40' },
          { transform: 'rotateX(-90deg) translateZ(108px)', gradient: 'from-indigo-600/20 via-purple-600/15 to-violet-600/10', border: 'indigo-600/25' },
        ].map((face, i) => (
          <div
            key={i}
            className={`absolute inset-0 rounded-3xl backdrop-blur-md border border-${face.border} bg-gradient-to-br ${face.gradient} shadow-2xl`}
            style={{ 
              transform: face.transform,
              boxShadow: face.hasIcon ? `0 0 60px rgba(139, 92, 246, ${glowIntensity * 0.5}), inset 0 0 60px rgba(139, 92, 246, 0.1)` : undefined,
            }}
          >
            {/* Inner glass reflection */}
            <div className="absolute inset-2 rounded-2xl bg-gradient-to-br from-white/10 via-transparent to-transparent" />
            
            {/* Front face icon */}
            {face.hasIcon && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="relative group">
                  {/* Icon glow */}
                  <div 
                    className="absolute inset-0 bg-gradient-to-r from-violet-500 to-indigo-600 rounded-2xl blur-xl transition-all duration-300"
                    style={{ opacity: glowIntensity }}
                  />
                  {/* Icon container */}
                  <div className="relative w-20 h-20 md:w-24 md:h-24 rounded-2xl bg-gradient-to-br from-violet-500 via-purple-500 to-indigo-600 flex items-center justify-center shadow-2xl border border-white/20">
                    <svg className="w-10 h-10 md:w-12 md:h-12 text-white drop-shadow-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
                    </svg>
                    {/* Shimmer effect */}
                    <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12 translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000" />
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}

        {/* Inner glow core */}
        <div 
          className="absolute inset-12 rounded-full"
          style={{ 
            transformStyle: 'preserve-3d',
            background: `radial-gradient(circle, rgba(139, 92, 246, ${glowIntensity * 0.8}) 0%, transparent 70%)`,
            filter: 'blur(20px)',
          }}
        />
      </div>

      {/* Floating particles */}
      {[...Array(8)].map((_, i) => (
        <div
          key={i}
          className="absolute rounded-full animate-float-particle"
          style={{
            width: `${4 + Math.random() * 8}px`,
            height: `${4 + Math.random() * 8}px`,
            background: `radial-gradient(circle, ${['#8b5cf6', '#06b6d4', '#a855f7', '#6366f1'][i % 4]} 0%, transparent 70%)`,
            boxShadow: `0 0 ${10 + i * 2}px ${['#8b5cf6', '#06b6d4', '#a855f7', '#6366f1'][i % 4]}`,
            animationDelay: `${i * 0.5}s`,
            animationDuration: `${4 + Math.random() * 4}s`,
          }}
        />
      ))}

      {/* Orbital rings */}
      <div 
        className="absolute w-80 h-80 md:w-96 md:h-96 rounded-full border border-violet-500/20 animate-spin-slow"
        style={{ animationDuration: '20s' }}
      />
      <div 
        className="absolute w-72 h-72 md:w-80 md:h-80 rounded-full border border-cyan-500/10 animate-spin-slow"
        style={{ animationDuration: '15s', animationDirection: 'reverse' }}
      />

      {/* Interaction hint */}
      <div className={`absolute bottom-4 text-xs text-white/30 transition-opacity duration-300 ${isHovering ? 'opacity-0' : 'opacity-100'}`}>
        Drag to rotate
      </div>
    </div>
  );
}
