'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import HeadphoneScroll from './HeadphoneScroll';

// Core capabilities
const capabilities = [
  { label: 'Response Time', value: '<50ms' },
  { label: 'Privacy', value: '100%' },
  { label: 'Models', value: '∞' },
  { label: 'Cloud Deps', value: '0' },
];

// Features for ARCHON
const features = [
  {
    title: 'Local LLM Engine',
    description: 'Direct integration with Ollama. Run Llama, Mistral, Phi, or any model entirely on your hardware.',
    tag: 'CORE',
  },
  {
    title: 'Web Intelligence',
    description: 'Real-time web search and retrieval. Get current information while keeping processing local.',
    tag: 'SEARCH',
  },
  {
    title: 'Zero Telemetry',
    description: 'No data collection. No analytics. No external calls. Your conversations exist only on your machine.',
    tag: 'PRIVACY',
  },
  {
    title: 'System Control',
    description: 'Custom personas, temperature controls, context management. Full authority over AI behavior.',
    tag: 'CONTROL',
  },
];

export default function HomePage() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="min-h-screen bg-[#02040a]">
      {/* Fixed Navigation - Swiss Style */}
      <nav className="fixed top-0 left-0 right-0 z-50 px-6 py-5 mix-blend-difference">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="flex items-center gap-3"
          >
            <div className="w-2 h-2 bg-[#D4A012]" />
            <span className="text-white font-mono text-sm tracking-[0.2em]">ARCHON</span>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="flex items-center gap-8"
          >
            <a href="#capabilities" className="text-white/60 hover:text-[#D4A012] text-xs tracking-[0.15em] uppercase transition-colors font-mono">
              Specs
            </a>
            <a href="#features" className="text-white/60 hover:text-[#D4A012] text-xs tracking-[0.15em] uppercase transition-colors font-mono">
              Features
            </a>
            <a href="/chat" className="px-4 py-2 bg-[#D4A012] text-black text-xs font-medium tracking-[0.1em] uppercase hover:bg-[#E8B414] transition-colors">
              Launch
            </a>
          </motion.div>
        </div>
      </nav>

      {/* Scrollytelling Hero Section */}
      <HeadphoneScroll />

      {/* Name Explanation - Swiss Typography */}
      <section className="relative py-24 bg-[#02040a] border-t border-white/5">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-12 gap-8">
            {/* Left - Large Typography */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              viewport={{ once: true }}
              className="md:col-span-5"
            >
              <div className="text-xs text-[#D4A012] tracking-[0.3em] uppercase font-mono mb-4">Etymology</div>
              <h2 className="text-6xl md:text-7xl font-bold text-white tracking-tighter leading-none">
                ἄρχων
              </h2>
              <p className="text-white/40 text-sm mt-4 font-mono">Greek: Archōn</p>
            </motion.div>
            
            {/* Right - Definition */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.1 }}
              viewport={{ once: true }}
              className="md:col-span-7 md:border-l border-white/10 md:pl-8"
            >
              <div className="space-y-6">
                <div>
                  <div className="text-xs text-white/30 tracking-[0.2em] uppercase font-mono mb-2">Meaning</div>
                  <p className="text-xl text-white/80">Ruler. Overseer. Authority.</p>
                </div>
                <div>
                  <div className="text-xs text-white/30 tracking-[0.2em] uppercase font-mono mb-2">Philosophy</div>
                  <p className="text-white/50 leading-relaxed">
                    System-level intelligence that governs, reasons, and controls. 
                    ARCHON represents sovereign AI — technology that answers only to you.
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Capabilities Section - Irregular Swiss Grid */}
      <section id="capabilities" className="relative py-32 bg-[#02040a]">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true, margin: '-100px' }}
            className="mb-16"
          >
            <div className="text-xs text-[#D4A012] tracking-[0.3em] uppercase font-mono mb-4">System Specifications</div>
            <h2 className="text-4xl md:text-5xl font-bold text-white tracking-tighter">
              Technical Overview
            </h2>
          </motion.div>

          {/* Irregular Grid Layout */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-white/10">
            {capabilities.map((spec, index) => (
              <motion.div
                key={spec.label}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                viewport={{ once: true }}
                className={`bg-[#02040a] p-8 md:p-12 ${index === 1 ? 'md:col-span-1' : ''}`}
              >
                <div className="text-5xl md:text-6xl font-bold text-[#D4A012] tracking-tighter mb-3 font-mono">
                  {spec.value}
                </div>
                <div className="text-xs text-white/40 tracking-[0.2em] uppercase font-mono">
                  {spec.label}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid - Asymmetric Boxes */}
      <section id="features" className="relative py-32 bg-[#02040a]">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true, margin: '-100px' }}
            className="mb-16"
          >
            <div className="text-xs text-[#D4A012] tracking-[0.3em] uppercase font-mono mb-4">Capabilities</div>
            <h2 className="text-4xl md:text-5xl font-bold text-white tracking-tighter">
              Core Functions
            </h2>
          </motion.div>

          {/* Asymmetric Scandinavian Grid */}
          <div className="grid md:grid-cols-12 gap-4">
            {features.map((feature, index) => {
              // Create irregular layout
              const colSpans = ['md:col-span-7', 'md:col-span-5', 'md:col-span-5', 'md:col-span-7'];
              const heights = ['md:row-span-1', 'md:row-span-1', 'md:row-span-1', 'md:row-span-1'];
              
              return (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                  viewport={{ once: true }}
                  className={`group ${colSpans[index]} ${heights[index]} p-8 md:p-10 border border-white/10 hover:border-[#D4A012]/50 bg-white/[0.02] hover:bg-[#D4A012]/5 transition-all duration-500`}
                >
                  <div className="flex items-start justify-between mb-6">
                    <span className="text-[10px] text-[#D4A012] tracking-[0.3em] uppercase font-mono px-2 py-1 border border-[#D4A012]/30">
                      {feature.tag}
                    </span>
                    <span className="text-white/20 text-xs font-mono">0{index + 1}</span>
                  </div>
                  <h3 className="text-xl md:text-2xl font-bold text-white tracking-tight mb-4">
                    {feature.title}
                  </h3>
                  <p className="text-white/50 leading-relaxed text-sm">
                    {feature.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Architecture Diagram Section */}
      <section className="relative py-32 bg-[#02040a] border-t border-white/5">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <div className="text-xs text-[#D4A012] tracking-[0.3em] uppercase font-mono mb-4">Architecture</div>
            <h2 className="text-4xl md:text-5xl font-bold text-white tracking-tighter">
              How It Works
            </h2>
          </motion.div>

          {/* Minimalist Flow Diagram */}
          <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-0">
            {[
              { label: 'You', sub: 'Query' },
              { label: 'ARCHON', sub: 'Interface' },
              { label: 'Ollama', sub: 'Engine' },
              { label: 'Response', sub: 'Local' },
            ].map((item, i) => (
              <React.Fragment key={item.label}>
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5, delay: i * 0.15 }}
                  viewport={{ once: true }}
                  className={`
                    w-32 h-32 flex flex-col items-center justify-center border
                    ${i === 1 ? 'border-[#D4A012] bg-[#D4A012]/10' : 'border-white/20'}
                  `}
                >
                  <span className={`text-lg font-bold tracking-tight ${i === 1 ? 'text-[#D4A012]' : 'text-white'}`}>
                    {item.label}
                  </span>
                  <span className="text-xs text-white/40 font-mono mt-1">{item.sub}</span>
                </motion.div>
                {i < 3 && (
                  <div className="w-8 md:w-16 h-px bg-white/20 hidden md:block" />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="relative py-32 bg-[#02040a] overflow-hidden">
        {/* Geometric Accent */}
        <div className="absolute top-0 right-0 w-1/3 h-full bg-[#D4A012]/5 -skew-x-12 translate-x-1/4" />
        
        <div className="max-w-4xl mx-auto px-6 relative">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-center"
          >
            <div className="text-xs text-[#D4A012] tracking-[0.3em] uppercase font-mono mb-6">Initialize</div>
            <h2 className="text-5xl md:text-7xl font-bold text-white tracking-tighter mb-6">
              Take Control.
            </h2>
            <p className="text-lg text-white/50 mb-4 max-w-xl mx-auto">
              Your intelligence. Your rules. Your machine.
            </p>
            <p className="text-sm text-white/30 mb-10 font-mono">
              No signup. No cloud. No compromise.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a 
                href="/chat"
                className="w-full sm:w-auto px-10 py-4 bg-[#D4A012] text-black font-medium tracking-[0.1em] uppercase hover:bg-[#E8B414] transition-colors text-sm"
              >
                Launch ARCHON
              </a>
              <a 
                href="/about"
                className="w-full sm:w-auto px-10 py-4 border border-white/20 text-white/80 font-medium tracking-[0.1em] uppercase hover:border-[#D4A012] hover:text-[#D4A012] transition-colors text-sm"
              >
                Documentation
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Minimal Footer - Swiss Style */}
      <footer className="py-8 border-t border-white/10 bg-[#02040a]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-[#D4A012]" />
              <span className="text-white/60 text-xs font-mono tracking-[0.15em]">ARCHON AI</span>
            </div>
            <div className="text-white/30 text-xs font-mono">
              Local Intelligence Engine — v1.0
            </div>
            <div className="flex items-center gap-6">
              <a href="#" className="text-white/30 hover:text-[#D4A012] text-xs font-mono transition-colors">
                GitHub
              </a>
              <a href="#" className="text-white/30 hover:text-[#D4A012] text-xs font-mono transition-colors">
                Docs
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
