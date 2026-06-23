'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import AnimatedBackground from '@/components/ui/AnimatedBackground';
import GlassCard from '@/components/ui/GlassCard';
import { SparklesIcon, BrainIcon, WifiOffIcon, UserIcon } from '@/components/Icons';

const values = [
  {
    icon: WifiOffIcon,
    title: 'Privacy First',
    description: 'We believe your data belongs to you. OwnGPT ensures nothing ever leaves your device.',
  },
  {
    icon: BrainIcon,
    title: 'Open Source Power',
    description: 'Leveraging the best open-source AI models through Ollama, giving you choice and transparency.',
  },
  {
    icon: SparklesIcon,
    title: 'User Experience',
    description: 'A beautiful, intuitive interface that makes AI accessible to everyone, not just developers.',
  },
];

const techStack = [
  { name: 'Next.js 16', category: 'Frontend' },
  { name: 'Tailwind CSS 4', category: 'Styling' },
  { name: 'Ollama', category: 'AI Runtime' },
  { name: 'TypeScript', category: 'Language' },
  { name: 'FastAPI', category: 'Backend' },
  { name: 'React 19', category: 'UI Library' },
];

export default function AboutPage() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="min-h-screen">
      <AnimatedBackground />
      <Navbar />

      {/* Hero */}
      <section className={`pt-32 pb-20 transition-all duration-700 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass border border-violet-500/30 mb-6">
              <UserIcon size={16} className="text-violet-400" />
              <span className="text-sm text-white/80">About OwnGPT</span>
            </div>
            <h1 className="text-5xl md:text-6xl font-bold mb-6">
              Built for{' '}
              <span className="bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent">
                Privacy Advocates
              </span>
            </h1>
            <p className="text-xl text-white/60 leading-relaxed">
              OwnGPT is a passion project born from the belief that AI should be 
              accessible without compromising personal privacy. We&apos;re building 
              the future of private AI interaction.
            </p>
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-4xl font-bold mb-6">Our Mission</h2>
              <p className="text-lg text-white/60 mb-6 leading-relaxed">
                In a world where AI services collect and monetize your data, 
                we&apos;re taking a different approach. OwnGPT brings the power 
                of large language models directly to your device.
              </p>
              <p className="text-lg text-white/60 leading-relaxed">
                No cloud servers, no data collection, no compromises. Just you 
                and your AI, having conversations that stay completely private.
              </p>
            </div>
            <GlassCard className="relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-violet-600/10 to-cyan-600/10" />
              <div className="relative space-y-6">
                <div className="text-6xl font-bold bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent">
                  100%
                </div>
                <p className="text-2xl font-semibold">Local Processing</p>
                <p className="text-white/50">
                  Every conversation, every query, every response — processed 
                  entirely on your machine.
                </p>
              </div>
            </GlassCard>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="text-4xl font-bold mb-12 text-center">What We Stand For</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {values.map((value) => (
              <GlassCard key={value.title} hover glow="violet">
                <div className="w-14 h-14 rounded-2xl mb-6 flex items-center justify-center bg-gradient-to-br from-violet-600/20 to-violet-600/5 text-violet-400">
                  <value.icon size={28} />
                </div>
                <h3 className="text-xl font-semibold mb-3">{value.title}</h3>
                <p className="text-white/50 leading-relaxed">{value.description}</p>
              </GlassCard>
            ))}
          </div>
        </div>
      </section>

      {/* Tech Stack */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="text-4xl font-bold mb-12 text-center">Built With</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {techStack.map((tech) => (
              <GlassCard key={tech.name} hover className="text-center">
                <p className="text-lg font-semibold mb-1">{tech.name}</p>
                <p className="text-sm text-white/40">{tech.category}</p>
              </GlassCard>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-4xl font-bold mb-4">Ready to Get Started?</h2>
          <p className="text-lg text-white/50 mb-8">
            Experience private AI today. No signup required.
          </p>
          <div className="flex justify-center gap-4">
            <Link
              href="/chat"
              className="px-8 py-4 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-medium hover:from-violet-500 hover:to-indigo-500 transition-all duration-300 hover:shadow-lg hover:shadow-violet-500/25"
            >
              Launch Chat
            </Link>
            <Link
              href="/contact"
              className="px-8 py-4 rounded-xl bg-white/5 border border-white/10 text-white font-medium hover:bg-white/10 transition-colors"
            >
              Get in Touch
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
