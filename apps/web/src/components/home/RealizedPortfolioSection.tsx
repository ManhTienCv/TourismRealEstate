import React, { useRef, useEffect, useState } from 'react';
import { PillArrowButton } from '../common/PillArrowButton';
import { HOME_I18N, useLocale } from '../../i18n';
import { DoubleLoopArrow } from './narrative/DoubleLoopArrow';
import { navigateSpa } from '../portfolio/PortfolioDetailModules';

// Top 3 curated real Vietnamese resort / architectural projects (local optimized assets under /vn-portfolio/)
const FEATURED_REALIZED_PROJECTS = [
  {
    id: 'vn-quin-pavilion-ba-vi',
    slug: 'vn-quin-pavilion-ba-vi',
    title: 'Quin\nPavilion',
    exteriorImage: '/vn-portfolio/vn-quin-pavilion-ba-vi/hero.jpg',
    interiorImage: '/vn-portfolio/vn-quin-pavilion-ba-vi/interior.jpg',
    pills: ['Dogtrot', 'Ba Vi, Hanoi', '300 m²', 'Micro-Hospitality'],
  },
  {
    id: 'vn-up-house-soc-son',
    slug: 'vn-up-house-soc-son',
    title: 'Up House',
    exteriorImage: '/vn-portfolio/vn-up-house-soc-son/hero.jpg',
    interiorImage: '/vn-portfolio/vn-up-house-soc-son/interior.jpg',
    pills: ['Big L', 'Soc Son, Hanoi', '343 m²', 'Hybrid Home'],
  },
  {
    id: 'vn-bao-loc-house-lam-dong',
    slug: 'vn-bao-loc-house-lam-dong',
    title: 'Bao Loc\nHouse',
    exteriorImage: '/vn-portfolio/vn-bao-loc-house-lam-dong/hero.jpg',
    interiorImage: '/vn-portfolio/vn-bao-loc-house-lam-dong/interior.jpg',
    pills: ['ADU', 'Bao Loc, Lam Dong', '96 m²', 'Starter Home'],
  },
];

export const RealizedPortfolioSection: React.FC = () => {
  const { locale } = useLocale();
  const copy = HOME_I18N[locale].realized;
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
    <section
      id="portfolio-section"
      data-tie-locale={locale}
      data-tie-editorial="true"
      className="relative w-full bg-[#FAF7ED]"
    >
      
      {/* 1. Intro Editorial Header on Cream Background */}
      <div className="pt-0 pb-16 md:pb-20 max-w-[1584px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
        {/* Hand-drawn Green 2-Loop Arrow matching HUTS */}
        <div className="relative z-10 flex justify-center -mt-4 sm:-mt-6 md:-mt-8 mb-6 sm:mb-7 pointer-events-none bg-transparent">
          <DoubleLoopArrow containerClassName="h-[230px] sm:h-[252px] md:h-[268px] w-auto" />
        </div>

        <h2 className="font-serif text-[clamp(1.85rem,2.85vw+1.15rem,4rem)] font-normal tracking-[-0.025em] text-[#0C310A] leading-[1.08] max-w-[870px] mx-auto text-center">
          {copy.headingLine1} <br className="hidden sm:inline" />
          {copy.headingLine2}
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
              <div className="absolute inset-0 bg-black/25" />
              <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/25 to-transparent" />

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
                    {(copy.projects[project.id]?.pills || project.pills).map((pill, pIdx) => (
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
          label={copy.cta}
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
