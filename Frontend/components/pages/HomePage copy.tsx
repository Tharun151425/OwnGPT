'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { SparklesIcon, BrainIcon, WifiOffIcon, ServerIcon } from '@/components/Icons';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import AnimatedBackground from '@/components/ui/AnimatedBackground';
import GlassCard from '@/components/ui/GlassCard';
import Button from '@/components/ui/Button';
import Cube3D from '@/components/3d/Cube3D';

const features = [
  {
    icon: WifiOffIcon,
    title: '100% Offline',
    description: 'Your conversations never leave your device. Complete privacy guaranteed.',
    color: 'violet',
  },
  {
    icon: BrainIcon,
    title: 'Local AI Power',
    description: 'Powered by Ollama, run any open-source LLM directly on your machine.',
    color: 'cyan',
  },
  {
    icon: ServerIcon,
    title: 'No Cloud Required',
    description: 'Zero dependency on external servers. Works without internet connection.',
    color: 'emerald',
  },
];

export default function HomePage() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="min-h-screen">
      <AnimatedBackground />
      <Navbar />

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center pt-20">
        <div className="max-w-7xl mx-auto px-6 py-20 grid lg:grid-cols-2 gap-12 items-center">
          {/* Left Content */}
          <div 
            className={`space-y-8 transition-all duration-700 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}
          >
            {/* Badge */}
            <div 
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass border border-violet-500/30"
              style={{ transitionDelay: '100ms' }}
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-violet-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-violet-500" />
              </span>
              <span className="text-sm text-white/80">Powered by Local AI</span>
            </div>

            {/* Heading */}
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold leading-tight">
              <span className="text-white">Your AI,</span>
              <br />
              <span className="bg-gradient-to-r from-violet-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent">
                Your Rules
              </span>
            </h1>

            {/* Description */}
            <p className="text-lg md:text-xl text-white/60 max-w-lg leading-relaxed">
              Experience the power of AI without compromising your privacy. 
              OwnGPT runs entirely on your machine — your data never leaves your device.
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap gap-4">
              <Link href="/chat">
                <Button variant="primary" size="lg">
                  <SparklesIcon size={20} />
                  Start Chatting
                </Button>
              </Link>
              <Link href="/about">
                <Button variant="secondary" size="lg">
                  Learn More
                </Button>
              </Link>
            </div>

            {/* Key benefits instead of fake stats */}
            <div className="flex flex-wrap gap-4 pt-6">
              {[
                { icon: '🔒', text: 'Fully Private' },
                { icon: '⚡', text: 'Fast & Local' },
                { icon: '🌐', text: 'Works Offline' },
              ].map((item) => (
                <div 
                  key={item.text}
                  className="flex items-center gap-2 px-3 py-2 rounded-full bg-white/5 border border-white/5"
                >
                  <span>{item.icon}</span>
                  <span className="text-sm text-white/60">{item.text}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Content - 3D Element */}
          <div 
            className={`relative h-[400px] lg:h-[500px] transition-all duration-700 delay-200 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}
          >
            <Cube3D />
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 animate-bounce">
          <span className="text-xs text-white/40">Scroll to explore</span>
          <svg className="w-6 h-6 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
          </svg>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-32 relative">
        <div className="max-w-7xl mx-auto px-6">
          {/* Section header */}
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              Why <span className="bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent">OwnGPT</span>?
            </h2>
            <p className="text-lg text-white/50 max-w-2xl mx-auto">
              Built for those who value privacy without sacrificing the power of AI
            </p>
          </div>

          {/* Feature cards */}
          <div className="grid md:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <GlassCard 
                key={feature.title} 
                hover 
                glow={feature.color as 'violet' | 'cyan' | 'emerald'}
                className="group"
              >
                <div className={`
                  w-14 h-14 rounded-2xl mb-6 flex items-center justify-center
                  bg-gradient-to-br transition-transform duration-300 group-hover:scale-110
                  ${feature.color === 'violet' ? 'from-violet-600/20 to-violet-600/5 text-violet-400' : ''}
                  ${feature.color === 'cyan' ? 'from-cyan-600/20 to-cyan-600/5 text-cyan-400' : ''}
                  ${feature.color === 'emerald' ? 'from-emerald-600/20 to-emerald-600/5 text-emerald-400' : ''}
                `}>
                  <feature.icon size={28} />
                </div>
                <h3 className="text-xl font-semibold mb-3">{feature.title}</h3>
                <p className="text-white/50 leading-relaxed">{feature.description}</p>
              </GlassCard>
            ))}
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section className="py-32 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-violet-900/10 to-transparent" />
        
        <div className="max-w-7xl mx-auto px-6 relative">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              How It Works
            </h2>
            <p className="text-lg text-white/50 max-w-2xl mx-auto">
              Get started in three simple steps
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              { step: '01', title: 'Install Ollama', desc: 'Download and install Ollama on your machine to run AI models locally.' },
              { step: '02', title: 'Pull a Model', desc: 'Choose and download your preferred AI model with a single command.' },
              { step: '03', title: 'Start Chatting', desc: 'Launch OwnGPT and enjoy private, powerful AI conversations.' },
            ].map((item, i) => (
              <div key={item.step} className="relative">
                {i < 2 && (
                  <div className="hidden md:block absolute top-12 left-full w-full h-px bg-gradient-to-r from-violet-500/50 to-transparent -translate-x-6" />
                )}
                <div className="text-6xl font-bold text-violet-500/20 mb-4">{item.step}</div>
                <h3 className="text-xl font-semibold mb-2">{item.title}</h3>
                <p className="text-white/50">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-32">
        <div className="max-w-4xl mx-auto px-6">
          <GlassCard className="text-center py-16 relative overflow-hidden">
            {/* Background glow */}
            <div className="absolute inset-0 bg-gradient-to-r from-violet-600/10 via-transparent to-cyan-600/10" />
            
            <div className="relative">
              <h2 className="text-4xl md:text-5xl font-bold mb-4">
                Ready to Own Your AI?
              </h2>
              <p className="text-lg text-white/50 mb-8 max-w-xl mx-auto">
                Join the privacy revolution. Start chatting with your personal AI assistant today.
              </p>
              <Link href="/chat">
                <Button variant="primary" size="lg">
                  <SparklesIcon size={20} />
                  Launch OwnGPT
                </Button>
              </Link>
            </div>
          </GlassCard>
        </div>
      </section>

      <Footer />
    </div>
  );
}
