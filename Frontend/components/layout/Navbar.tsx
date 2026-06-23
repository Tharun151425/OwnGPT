'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { SparklesIcon } from '@/components/Icons';

const navLinks = [
  { href: '/', label: 'Home' },
  { href: '/chat', label: 'Chat' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [activeIndicator, setActiveIndicator] = React.useState({ left: 0, width: 0 });
  const navRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Update active indicator position
  React.useEffect(() => {
    if (!navRef.current) return;
    const activeLink = navRef.current.querySelector(`[data-active="true"]`) as HTMLElement;
    if (activeLink) {
      const navRect = navRef.current.getBoundingClientRect();
      const linkRect = activeLink.getBoundingClientRect();
      setActiveIndicator({
        left: linkRect.left - navRect.left,
        width: linkRect.width,
      });
    }
  }, [pathname]);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 px-4 pt-4">
      {/* Floating Navbar Container */}
      <nav
        className={cn(
          'relative max-w-4xl mx-auto transition-all duration-500 ease-out',
          scrolled ? 'scale-[0.98]' : 'scale-100'
        )}
      >
        {/* Main navbar with liquid glass effect */}
        <div
          className={cn(
            'relative flex items-center justify-between px-3 py-2 transition-all duration-500',
            // Liquid glass morphism effect with curved edges
            'bg-gradient-to-b from-white/[0.12] to-white/[0.04]',
            'backdrop-blur-xl backdrop-saturate-150',
            'border border-white/[0.15]',
            'shadow-[0_8px_32px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.1)]',
            // Curved pill shape with more curve in middle
            'rounded-[28px]',
            scrolled && 'bg-black/40 border-white/10'
          )}
          style={{
            // Custom clip-path for curved middle effect
            borderRadius: '28px',
          }}
        >
          {/* Liquid glass inner glow */}
          <div className="absolute inset-0 rounded-[28px] bg-gradient-to-b from-white/5 via-transparent to-transparent pointer-events-none" />
          
          {/* Animated border gradient */}
          <div className="absolute inset-0 rounded-[28px] p-[1px] pointer-events-none overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-violet-500/0 via-violet-500/30 to-violet-500/0 animate-shimmer" />
          </div>

          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 group relative z-10 pl-1">
            <div className="relative">
              {/* Logo glow */}
              <div className="absolute inset-0 bg-gradient-to-r from-violet-600 to-cyan-500 rounded-xl blur-lg opacity-0 group-hover:opacity-60 transition-all duration-500" />
              {/* Logo container */}
              <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 via-purple-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/30 transition-transform duration-300 group-hover:scale-105">
                <SparklesIcon size={18} className="text-white" />
                {/* Shine effect */}
                <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-transparent via-white/30 to-transparent -skew-x-12 translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-700" />
              </div>
            </div>
            <span className="text-lg font-bold bg-gradient-to-r from-white to-white/70 bg-clip-text text-transparent hidden sm:block">
              OwnGPT
            </span>
          </Link>

          {/* Desktop Navigation - Centered */}
          <div ref={navRef} className="hidden md:flex items-center gap-1 relative">
            {/* Active indicator pill */}
            <div 
              className="absolute h-9 bg-white/10 rounded-full transition-all duration-300 ease-out"
              style={{
                left: activeIndicator.left,
                width: activeIndicator.width,
                opacity: activeIndicator.width > 0 ? 1 : 0,
              }}
            />
            
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                data-active={pathname === link.href}
                className={cn(
                  'relative px-4 py-2 rounded-full text-sm font-medium transition-all duration-300 z-10',
                  pathname === link.href
                    ? 'text-white'
                    : 'text-white/50 hover:text-white/90'
                )}
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* CTA Button */}
          <div className="hidden md:block relative z-10">
            <Link
              href="/chat"
              className={cn(
                'group relative px-5 py-2 rounded-full text-sm font-medium overflow-hidden',
                'bg-gradient-to-r from-violet-600 to-indigo-600',
                'hover:from-violet-500 hover:to-indigo-500',
                'transition-all duration-300',
                'shadow-lg shadow-violet-500/25 hover:shadow-violet-500/40',
                'hover:scale-105 active:scale-100'
              )}
            >
              <span className="relative z-10 text-white flex items-center gap-2">
                <SparklesIcon size={14} />
                Start Chat
              </span>
              {/* Button shine */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12 translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-500" />
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden relative z-10 p-2 rounded-full hover:bg-white/10 transition-colors"
          >
            <div className="w-5 h-4 flex flex-col justify-between">
              <span
                className={cn(
                  'w-full h-0.5 bg-white rounded-full transition-all duration-300 origin-center',
                  mobileOpen && 'rotate-45 translate-y-[7px]'
                )}
              />
              <span
                className={cn(
                  'w-full h-0.5 bg-white rounded-full transition-all duration-300',
                  mobileOpen && 'opacity-0 scale-0'
                )}
              />
              <span
                className={cn(
                  'w-full h-0.5 bg-white rounded-full transition-all duration-300 origin-center',
                  mobileOpen && '-rotate-45 -translate-y-[7px]'
                )}
              />
            </div>
          </button>
        </div>

        {/* Mobile Menu - Floating dropdown */}
        <div
          className={cn(
            'md:hidden absolute top-full left-0 right-0 mt-2 transition-all duration-300 ease-out',
            mobileOpen 
              ? 'opacity-100 visible translate-y-0' 
              : 'opacity-0 invisible -translate-y-4'
          )}
        >
          <div className="bg-gradient-to-b from-white/[0.1] to-white/[0.05] backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
            <div className="p-3 space-y-1">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'block px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200',
                    pathname === link.href
                      ? 'text-white bg-white/10'
                      : 'text-white/60 hover:text-white hover:bg-white/5'
                  )}
                >
                  {link.label}
                </Link>
              ))}
              <Link
                href="/chat"
                onClick={() => setMobileOpen(false)}
                className="block mt-2 px-4 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-medium text-center"
              >
                <span className="flex items-center justify-center gap-2">
                  <SparklesIcon size={16} />
                  Start Chatting
                </span>
              </Link>
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}
