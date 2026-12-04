import React, { useRef, useEffect, useState } from 'react';
import { PillArrowButton } from '../common/PillArrowButton';
import { DoubleLoopArrow } from './narrative/DoubleLoopArrow';
import { navigateSpa } from '../portfolio/PortfolioDetailModules';

// Featured Realized Projects matching exact Huts.com portfolio specification (3 curated projects)
const FEATURED_REALIZED_PROJECTS = [
  {
    id: 'blueberry-hill-adu',
    slug: 'blueberry-hill-adu',
    title: 'Blueberry Hill ADU',
    exteriorImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/6015a1a13a97d8b2cf7e19d320b7fc3292d6e5b9-2160x1440.jpg?w=2400&q=85&auto=format',
    interiorImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/38a00606d403aa28338874a10fd89ea8e7fbe533-3200x2133.jpg?w=1400&q=85&auto=format',
    pills: ['ADU', 'Studio', '1 Bath', '<500 Sqft'],
  },
  {
    id: 'break-house',
    slug: 'break-house',
    title: 'Break House',
    exteriorImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/dacfea2a387f782e7dfe3b00f40ed7276da964a5-3070x2047.jpg?w=2400&q=85&auto=format',
    interiorImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/c45e208f072aacfdde60517b84638f6805f62aec-3200x2133.png?w=1400&q=85&auto=format',
    pills: ['Big Bar', '3 Bed', '2 Bath', '1,000–1,500 Sqft', 'Hybrid Home'],
  },
  {
    id: 'mountain-view-meadow',
    slug: 'mountain-view-meadow',
    title: 'Mountain\nView Meadow',
    exteriorImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/5c3cc3da09c516a2ba6f0339d635553934dcf2aa-2048x1365.jpg?w=2400&q=85&auto=format',
    interiorImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/4788e850b34ff622c9c47d57a7f5dc4f3a8d8947-2048x1365.png?w=1400&q=85&auto=format',
    pills: ['Big L', '2 Bed', '2.5 Bath', '1,500–2,000 Sqft', 'Investment Property'],
  },
];

export const RealizedPortfolioSection: React.FC = () => {
  const firstProjectRef = useRef<HTMLAnchorElement>(null);
  const lastProjectRef = useRef<HTMLAnchorElement>(null);
  const firstContentRef = useRef<HTMLDivElement>(null);
  const lastContentRef = useRef<HTMLDivElement>(null);

  const [isFirstEntering, setIsFirstEntering] = useState(true);
  const [isLastExiting, setIsLastExiting] = useState(false);

  useEffect(() => {
    let ticking = false;

    const checkBounds = () => {
      // Tối ưu hóa: Bỏ qua tính toán reflow nếu section chưa ở gần viewport
      const sectionEl = document.getElementById('portfolio-section');
      if (sectionEl) {
        const secRect = sectionEl.getBoundingClientRect();
        if (secRect.bottom < -400 || secRect.top > window.innerHeight + 400) {
          ticking = false;
          return;
        }
      }

      // 1. First Project Entry Check
      if (firstProjectRef.current) {
        const rect0 = firstProjectRef.current.getBoundingClientRect();
        const entering = rect0.top > 0;
        setIsFirstEntering(entering);
        if (firstContentRef.current) {
          if (entering) {
            firstContentRef.current.classList.remove('fixed');
            firstContentRef.current.classList.add('absolute');
          } else {
            firstContentRef.current.classList.remove('absolute');
            firstContentRef.current.classList.add('fixed');
          }
        }
      }

      // 2. Last Project Exit Check
      if (lastProjectRef.current) {
        const rectLast = lastProjectRef.current.getBoundingClientRect();
        // When the last project reaches top <= 0, it has locked into view and begins scrolling up into "See More Projects"
        const exiting = rectLast.top <= 0;
        setIsLastExiting(exiting);
        if (lastContentRef.current) {
          if (exiting) {
            lastContentRef.current.classList.remove('fixed');
            lastContentRef.current.classList.add('absolute');
          } else {
            lastContentRef.current.classList.remove('absolute');
            lastContentRef.current.classList.add('fixed');
          }
        }
      }

      ticking = false;
    };

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(checkBounds);
        ticking = true;
      }
    };

    checkBounds();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  return (
    <section id="portfolio-section" className="relative w-full bg-[#FAF7ED]">
      
      {/* 1. Intro Editorial Header on Cream Background */}
      <div className="pt-0 pb-16 md:pb-20 max-w-[1584px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
        {/* Hand-drawn Green 2-Loop Arrow matching HUTS */}
        <div className="relative z-10 flex justify-center -mt-4 sm:-mt-6 md:-mt-8 mb-6 sm:mb-7 pointer-events-none bg-transparent">
          <DoubleLoopArrow containerClassName="h-[230px] sm:h-[252px] md:h-[268px] w-auto" />
        </div>

        <h2 className="font-serif text-[clamp(1.85rem,2.85vw+1.15rem,4rem)] font-normal tracking-[-0.025em] text-[#0C310A] leading-[1.08] max-w-[870px] mx-auto text-center">
          ...and we work with you to make <br className="hidden sm:inline" />it yours.
        </h2>
      </div>

      {/* 2. Clip-path Wipe Transition with Fixed/Absolute Hybrid Content (Exact HUTS behavior) */}
      <div className="relative w-full">
        {FEATURED_REALIZED_PROJECTS.map((project, index) => {
          const isFirst = index === 0;
          const isLast = index === FEATURED_REALIZED_PROJECTS.length - 1;

          // Initial class before hydration / scroll events
          let initialPosClass = 'fixed inset-0';
          if (isFirst && isFirstEntering) {
            initialPosClass = 'absolute inset-0';
          } else if (isLast && isLastExiting) {
            initialPosClass = 'absolute inset-0';
          }

          return (
            <a
              key={project.id}
              ref={isFirst ? firstProjectRef : isLast ? lastProjectRef : undefined}
              href={`/portfolio/${project.slug}`}
              draggable={false}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                  return;
                }
                e.preventDefault();
                navigateSpa(`/portfolio/${project.slug}`);
              }}
              className="relative block w-full h-screen overflow-hidden [clip-path:inset(0)] select-none cursor-pointer no-underline"
              style={{
                zIndex: index + 10,
                clipPath: 'inset(0)',
                WebkitClipPath: 'inset(0)',
              }}
            >
              {/* Background Layer: Full-bleed exterior photography (NO hover scale) */}
              <img
                src={project.exteriorImage}
                alt={project.title.replace('\n', ' ')}
                className="absolute inset-0 w-full h-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-black/20" />
              <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/20 to-transparent" />

              {/* Content Layer: Switches seamlessly between fixed (curtain wipe) and absolute (clean float-up with card) */}
              <div
                ref={isFirst ? firstContentRef : isLast ? lastContentRef : undefined}
                className={`${initialPosClass} pointer-events-none flex flex-col md:flex-row items-start md:items-center justify-center md:justify-between gap-6 md:gap-8 w-[88vw] md:w-[82vw] max-w-[1260px] mx-auto z-10`}
              >
                {/* Left Column: 2-line Display Title & 1-line Glassmorphism Pill Tags (NO hover effects) */}
                <div className="w-full md:w-[50%] lg:w-[540px] max-w-[540px] pointer-events-auto text-[#FAF7ED]">
                  <h3 className="font-serif text-[clamp(2.5rem,5.2vw,4.75rem)] leading-[1.06] tracking-[-0.025em] whitespace-pre-line mb-6 drop-shadow-md font-normal text-[#FAF7ED] max-w-[540px]">
                    {project.title}
                  </h3>
                  <div className="flex items-center flex-wrap md:flex-nowrap gap-2 whitespace-nowrap overflow-hidden">
                    {project.pills.map((pill, pIdx) => (
                      <span
                        key={pIdx}
                        className="px-3 py-1 text-[12px] rounded-full bg-black/35 backdrop-blur-md border border-white/20 text-white font-medium shrink-0 shadow-sm"
                      >
                        {pill}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Right Column: Inset Interior Photo locked to 16:9 (~533x300px on desktop, NO hover effects) */}
                <div className="w-full md:w-[45%] lg:w-[500px] xl:w-[533px] shrink-0 pointer-events-auto">
                  <div className="w-full aspect-[16/9] rounded-2xl overflow-hidden shadow-2xl bg-neutral-900 border border-white/10">
                    <img
                      src={project.interiorImage}
                      alt={`${project.title.replace('\n', ' ')} interior`}
                      className="w-full h-full object-cover select-none pointer-events-none"
                      loading="lazy"
                    />
                  </div>
                </div>

              </div>
            </a>
          );
        })}
      </div>

      {/* 3. Outro CTA: Reusable Unified Pill Arrow Button (Relative z-20) */}
      <div className="relative z-20 pt-16 pb-12 bg-[#FAF7ED] flex items-center justify-center">
        <PillArrowButton
          label="See More Projects"
          href="/portfolio"
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
              return;
            }
            e.preventDefault();
            navigateSpa('/portfolio');
          }}
          variant="dark"
        />
      </div>

    </section>
  );
};

export default RealizedPortfolioSection;
