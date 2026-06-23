'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'framer-motion';

const FRAME_COUNT = 80;
const IMAGE_PATH = '/ezgif-2fc1418ac2cdd0fc-jpg/ezgif-frame-';
const DEFAULT_SIZE = 600; // CHANGE THIS VALUE to set the default size in pixels

// Text sections with their scroll positions - ARCHON themed
const textSections = [
  {
    id: 'intro',
    title: 'ARCHON',
    subtitle: 'Local Intelligence Engine',
    position: 'center',
    start: 0,
    end: 0.2,
  },
  {
    id: 'privacy',
    title: 'Your Data',
    subtitle: 'Your Control.',
    position: 'left',
    start: 0.25,
    end: 0.4,
  },
  {
    id: 'power',
    title: 'Ollama',
    subtitle: 'Powered.',
    position: 'right',
    start: 0.5,
    end: 0.65,
  },
  {
    id: 'cta',
    title: 'Think',
    subtitle: 'Locally.',
    position: 'center',
    start: 0.8,
    end: 1,
  },
];

function getCurrentFrame(progress: number): number {
  return Math.min(FRAME_COUNT - 1, Math.floor(progress * FRAME_COUNT));
}

function formatFrameNumber(num: number): string {
  return String(num + 1).padStart(3, '0');
}

export default function HeadphoneScroll() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [images, setImages] = useState<HTMLImageElement[]>([]);
  const [loadedCount, setLoadedCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [customSize, setCustomSize] = useState(DEFAULT_SIZE); // State for dynamic sizing

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  // Smooth the scroll progress for butter-smooth animation
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001,
  });

  // Preload all images
  useEffect(() => {
    const loadedImages: HTMLImageElement[] = [];
    let loaded = 0;

    const preloadImages = () => {
      for (let i = 0; i < FRAME_COUNT; i++) {
        const img = new Image();
        img.src = `${IMAGE_PATH}${formatFrameNumber(i)}.jpg`;
        
        img.onload = () => {
          loaded++;
          setLoadedCount(loaded);
          
          if (loaded === FRAME_COUNT) {
            setImages(loadedImages);
            setIsLoading(false);
          }
        };

        img.onerror = () => {
          console.error(`Failed to load frame ${i}`);
          loaded++;
          setLoadedCount(loaded);
        };

        loadedImages[i] = img;
      }
    };

    preloadImages();
  }, []);

  // Handle canvas resize - Dynamic sizing
  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current) {
        const canvas = canvasRef.current;
        // Use customSize state for the dimension
        const maxWidth = Math.min(customSize, window.innerWidth * 0.9);
        const maxHeight = Math.min(customSize, window.innerHeight * 0.9);
        
        const dpr = window.devicePixelRatio || 1;
        canvas.width = maxWidth * dpr;
        canvas.height = maxHeight * dpr;
        canvas.style.width = `${maxWidth}px`;
        canvas.style.height = `${maxHeight}px`;
        setCanvasSize({ width: maxWidth * dpr, height: maxHeight * dpr });
        
        // Redraw current frame after resize
        // We'll let the scroll listener handle the redraw or simple redraw frame 0 if static
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [customSize]); // Re-run when customSize changes

  // Draw frame to canvas
  const drawFrame = useCallback(
    (frameIndex: number) => {
      if (!canvasRef.current || images.length === 0) return;

      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const img = images[frameIndex];
      if (!img || !img.complete) return;

      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Calculate aspect-fit dimensions
      const imgRatio = img.width / img.height;
      const canvasRatio = canvas.width / canvas.height;

      let drawWidth, drawHeight, drawX, drawY;

      if (imgRatio > canvasRatio) {
        drawWidth = canvas.width;
        drawHeight = canvas.width / imgRatio;
        drawX = 0;
        drawY = (canvas.height - drawHeight) / 2;
      } else {
        drawHeight = canvas.height;
        drawWidth = canvas.height * imgRatio;
        drawX = (canvas.width - drawWidth) / 2;
        drawY = 0;
      }

      // Enable image smoothing for better quality
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      
      ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
    },
    [images]
  );

  // Update canvas on scroll
  useEffect(() => {
    if (images.length === 0) return;

    const unsubscribe = smoothProgress.on('change', (latest) => {
      const frameIndex = getCurrentFrame(latest);
      drawFrame(frameIndex);
    });

    // Draw initial frame
    drawFrame(0);

    return () => unsubscribe();
  }, [images, smoothProgress, drawFrame]);

  // Loading progress percentage
  const loadingProgress = Math.round((loadedCount / FRAME_COUNT) * 100);

  return (
    <div
      ref={containerRef}
      className="relative h-[400vh]"
      style={{ backgroundColor: '#02040a' }}
    >
      {/* TEMP: Size Controls - Remove this block when size is finalized */}
      <div className="fixed bottom-8 right-8 z-50 flex flex-col gap-2 bg-black/80 p-4 rounded-lg border border-white/10 backdrop-blur-md">
        <div className="text-white/60 text-xs font-mono mb-1">CANVAS SIZE</div>
        <div className="text-[#D4A012] text-xl font-bold font-mono">
          {customSize}px
        </div>
        <div className="flex gap-2 mt-2">
          <button 
            onClick={() => setCustomSize(s => Math.max(100, s - 50))}
            className="w-8 h-8 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded transition-colors"
          >
            -
          </button>
          <button 
            onClick={() => setCustomSize(s => Math.min(2000, s + 50))}
            className="w-8 h-8 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded transition-colors"
          >
            +
          </button>
        </div>
      </div>

      {/* Sticky Canvas Container */}
      <div className="sticky top-0 h-screen w-full flex items-center justify-center overflow-hidden">
        {/* Loading State */}
        {isLoading && (
          <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#02040a]">
            {/* Animated Loading Ring - Yellow accent */}
            <div className="relative w-24 h-24 mb-8">
              <svg className="w-full h-full animate-spin" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  fill="none"
                  stroke="rgba(255,255,255,0.1)"
                  strokeWidth="2"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  fill="none"
                  stroke="#D4A012"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeDasharray={`${loadingProgress * 2.83}, 283`}
                  transform="rotate(-90 50 50)"
                  className="transition-all duration-300"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-[#D4A012] text-lg font-light tracking-tight font-mono">
                  {loadingProgress}%
                </span>
              </div>
            </div>
            <p className="text-white/40 text-xs tracking-[0.4em] uppercase font-mono">
              Initializing ARCHON
            </p>
          </div>
        )}

        {/* Canvas - Centered and smaller */}
        <canvas
          ref={canvasRef}
          className={`object-contain transition-opacity duration-500 ${
            isLoading ? 'opacity-0' : 'opacity-100'
          }`}
          style={{ imageRendering: 'auto' }}
        />

        {/* Text Overlays */}
        {textSections.map((section) => (
          <TextOverlay
            key={section.id}
            section={section}
            scrollProgress={smoothProgress}
          />
        ))}

        {/* Scroll Indicator - Only show at the beginning */}
        <ScrollIndicator scrollProgress={smoothProgress} />
      </div>
    </div>
  );
}

// Text Overlay Component
interface TextSection {
  id: string;
  title: string;
  subtitle: string;
  position: string;
  start: number;
  end: number;
}

function TextOverlay({
  section,
  scrollProgress,
}: {
  section: TextSection;
  scrollProgress: ReturnType<typeof useSpring>;
}) {
  const opacity = useTransform(
    scrollProgress,
    [
      section.start,
      section.start + 0.05,
      section.end - 0.05,
      section.end,
    ],
    [0, 1, 1, 0]
  );

  const y = useTransform(
    scrollProgress,
    [section.start, section.start + 0.05, section.end - 0.05, section.end],
    [50, 0, 0, -50]
  );

  const positionClasses = {
    center: 'items-center justify-center text-center',
    left: 'items-center justify-start text-left pl-8 md:pl-20',
    right: 'items-center justify-end text-right pr-8 md:pr-20',
  };

  return (
    <motion.div
      className={`absolute inset-0 flex ${
        positionClasses[section.position as keyof typeof positionClasses]
      } pointer-events-none z-10`}
      style={{ opacity }}
    >
      <motion.div style={{ y }} className="max-w-xl">
        <h2 className="text-5xl md:text-7xl lg:text-8xl font-bold text-[#D4A012] tracking-tighter leading-none font-mono">
          {section.title}
        </h2>
        <h3 className="text-2xl md:text-3xl lg:text-4xl font-light text-white/60 tracking-tight leading-none mt-2">
          {section.subtitle}
        </h3>
      </motion.div>
    </motion.div>
  );
}

// Scroll Indicator Component
function ScrollIndicator({
  scrollProgress,
}: {
  scrollProgress: ReturnType<typeof useSpring>;
}) {
  const opacity = useTransform(scrollProgress, [0, 0.1], [1, 0]);

  return (
    <motion.div
      className="absolute bottom-12 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3 z-20"
      style={{ opacity }}
    >
      <span className="text-white/40 text-xs tracking-[0.3em] uppercase font-mono">
        Scroll
      </span>
      <motion.div
        className="w-px h-12 bg-gradient-to-b from-[#D4A012] to-transparent"
        animate={{ scaleY: [1, 0.5, 1] }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />
    </motion.div>
  );
}
