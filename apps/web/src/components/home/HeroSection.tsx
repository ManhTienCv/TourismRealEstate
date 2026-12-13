import React, { useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { HutsButton } from '../common/HutsButton';
import { HOME_I18N, useLocale } from '../../i18n';
import { navigateSpa } from '../portfolio/PortfolioDetailModules';

// Authentic high-res ambient background video from HUTS Sanity CDN with static image fallback
const HERO_VIDEO_URL =
  'https://cdn.sanity.io/files/xi1ruvdt/production/7452165f3b253894b0bbdd820d06a25a7dd71839.mp4';
const HERO_FALLBACK_IMAGE =
  'https://cdn.sanity.io/images/xi1ruvdt/production/adec57220fd43008ea6d5e08e95bf76e0b84c0d2-3200x2133.jpg?w=1920&q=85&auto=format';

export const HeroSection: React.FC = () => {
  const { locale } = useLocale();
  const copy = HOME_I18N[locale].hero;
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Quản lý trạng thái phát video thông minh & tối ưu phần cứng:
  // 1. Video LUÔN PHÁT liên tục, mượt mà khi HeroSection trong tầm nhìn (kể cả khi mở/chuyển tab MegaMenu).
  // 2. Chỉ tạm dừng video khi HeroSection cuộn ra khỏi màn hình (IntersectionObserver).
  // 3. Tạm dừng khi tab trình duyệt bị ẩn (visibilitychange) để tiết kiệm 100% tài nguyên CPU/GPU/Pin.
  // 4. Sử dụng điều khiển trực tiếp trên DOM (0ms overhead, 0 React re-render).
  useEffect(() => {
    const el = sectionRef.current;
    const video = videoRef.current;
    if (!el || !video) return;

    let isSectionInView = true;

    const syncVideoPlayback = () => {
      const isDocumentVisible = document.visibilityState === 'visible';
      if (isSectionInView && isDocumentVisible) {
        if (video.paused) {
          video.play().catch(() => {});
        }
      } else {
        if (!video.paused) {
          video.pause();
        }
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isSectionInView = entry.isIntersecting;
        syncVideoPlayback();
      },
      { threshold: 0.05 }
    );

    observer.observe(el);

    const handleVisibilityChange = () => {
      syncVideoPlayback();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      data-tie-locale={locale}
      data-tie-editorial="true"
      className="relative w-full min-h-[100dvh] flex items-center justify-center overflow-hidden"
    >
      
      {/* FULL-BLEED HERO BACKGROUND VIDEO WITH GPU COMPOSITOR ISOLATION */}
      <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none select-none [contain:strict] [transform:translateZ(0)]">
        <video
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          disablePictureInPicture
          disableRemotePlayback
          aria-hidden="true"
          poster={HERO_FALLBACK_IMAGE}
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none [transform:translateZ(0)] [backface-visibility:hidden]"
        >
          <source src={HERO_VIDEO_URL} type="video/mp4" />
          <img
            src={HERO_FALLBACK_IMAGE}
            alt={copy.fallbackAlt}
            className="w-full h-full object-cover object-center pointer-events-none select-none"
          />
        </video>
      </div>

      {/* Cinematic Vignette Overlay (Darker at top for navbar readability, subtle in center) */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/30 to-black/55 pointer-events-none select-none [transform:translateZ(0)]" />

      {/* CENTERED HERO CONTENT */}
      <div className="relative z-10 w-full max-w-[min(94vw,1060px)] mx-auto px-4 sm:px-6 lg:px-8 text-center pt-20 sm:pt-24 pb-12 flex flex-col items-center justify-center">
        
        {/* Editorial Serif Headline (fluid 3-line scale from 1200px laptop to 1440px+ desktop) */}
        <motion.h1
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="font-serif text-[clamp(2.35rem,4.6vw+0.5rem,5.5rem)] font-normal tracking-[-0.03em] text-[#FAF7ED] leading-[1.06] drop-shadow-md max-w-[min(92vw,980px)]"
        >
          {copy.prefix}{' '}
          <span className="relative inline-block">
            {copy.highlight}
            {/* Hand-drawn Green Underline SVGs beneath highlighted phrase */}
            <svg
              aria-hidden="true"
              className="absolute -bottom-1.5 sm:-bottom-2 left-0 w-full h-3 sm:h-4 text-[#A8C86D] overflow-visible pointer-events-none"
              viewBox="0 0 240 16"
              preserveAspectRatio="none"
              fill="none"
            >
              <path
                d="M 2 8 Q 60 2, 120 7 T 238 6"
                stroke="currentColor"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <path
                d="M 12 13 Q 70 7, 130 12 T 226 11"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                opacity="0.85"
              />
            </svg>
          </span>{' '}
          {copy.line1End}
          <br className="hidden md:inline" />{' '}
          {copy.line2}
          <br className="hidden md:inline" />{' '}
          {copy.line3}
        </motion.h1>

        {/* Clean, Confident Olive Green Pill CTA (Exact Match to Banghi.mp4: [ Get Started (→) ]) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.25 }}
          className="mt-8 sm:mt-10"
        >
          <HutsButton
            variant="primary"
            withArrow={true}
            to="/get-started"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                return;
              }
              e.preventDefault();
              navigateSpa('/get-started');
            }}
          >
            {copy.cta}
          </HutsButton>
        </motion.div>

      </div>
    </section>
  );
};
