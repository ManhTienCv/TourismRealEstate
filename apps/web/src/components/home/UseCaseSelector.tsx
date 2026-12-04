import React, { useRef, useState, useEffect } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'framer-motion';
import { SEED_HOUSING_SOLUTIONS, HousingSolution } from '@tie/shared';
import { Archetype3DCard } from './usecase/Archetype3DCard';
import { navigateSpa } from '../portfolio/PortfolioDetailModules';

export const UseCaseSelector: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [maxTranslateX, setMaxTranslateX] = useState(0);

  // State và refs kiểm soát Hover Intent (200ms) + Scroll Lock cho 3D flip card
  const [flippedSlug, setFlippedSlug] = useState<string | null>(null);
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isScrollingRef = useRef(false);
  const scrollEndTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Khóa lật thẻ khi đang cuộn trang: úp thẻ lại ngay lập tức và hủy timer
  useEffect(() => {
    const handleScroll = () => {
      isScrollingRef.current = true;
      if (hoverTimerRef.current) {
        clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }
      setFlippedSlug(null);

      if (scrollEndTimerRef.current) {
        clearTimeout(scrollEndTimerRef.current);
      }
      scrollEndTimerRef.current = setTimeout(() => {
        isScrollingRef.current = false;
      }, 150);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
      if (scrollEndTimerRef.current) clearTimeout(scrollEndTimerRef.current);
    };
  }, []);

  const handleCardMouseEnter = (slug: string) => {
    if (isScrollingRef.current || document.documentElement.classList.contains('lenis-scrolling')) {
      return;
    }
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = setTimeout(() => {
      if (!isScrollingRef.current && !document.documentElement.classList.contains('lenis-scrolling')) {
        setFlippedSlug(slug);
      }
    }, 200);
  };

  const handleCardMouseMove = (slug: string) => {
    if (isScrollingRef.current || document.documentElement.classList.contains('lenis-scrolling')) {
      return;
    }
    if (flippedSlug !== slug && !hoverTimerRef.current) {
      hoverTimerRef.current = setTimeout(() => {
        if (!isScrollingRef.current && !document.documentElement.classList.contains('lenis-scrolling')) {
          setFlippedSlug(slug);
        }
      }, 200);
    }
  };

  const handleCardMouseLeave = () => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    setFlippedSlug(null);
  };

  // Tính chính xác tổng quãng đường trượt ngang để thẻ cuối cùng dừng khít lề phải ở mọi viewport
  useEffect(() => {
    const trackEl = trackRef.current;
    const containerEl = containerRef.current;
    if (!trackEl || !containerEl) return;

    const updateDistance = () => {
      const children = Array.from(trackEl.children) as HTMLElement[];
      const style = window.getComputedStyle(trackEl);
      const paddingLeft = parseFloat(style.paddingLeft) || 0;
      const paddingRight = parseFloat(style.paddingRight) || 0;
      const gap = parseFloat(style.columnGap) || 0;

      let totalContentWidth = paddingLeft + paddingRight;
      children.forEach((child, idx) => {
        totalContentWidth += child.offsetWidth;
        if (idx < children.length - 1) {
          totalContentWidth += gap;
        }
      });

      const viewportWidth = containerEl.clientWidth || window.innerWidth;
      const maxTranslate = Math.max(0, Math.max(totalContentWidth, trackEl.scrollWidth) - viewportWidth);
      setMaxTranslateX(maxTranslate);
    };

    updateDistance();

    const ro = new ResizeObserver(updateDistance);
    ro.observe(trackEl);
    ro.observe(containerEl);
    window.addEventListener('resize', updateDistance);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateDistance);
    };
  }, []);

  // Sticky Horizontal Scroll driven by vertical viewport scroll across 320vh
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  // Lọc scrollYProgress qua useSpring độ phản hồi cao để triệt tiêu bước nhảy con lăn chuột
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 34,
    mass: 0.2,
    restDelta: 0.0005,
  });

  // Ánh xạ smoothProgress trong khoảng [0.01, 0.97] với clamp: true
  // Quán tính dừng kịp trong 3% cuối hành trình (0.97 -> 1.0), loại bỏ đoạn cuộn chết
  const x = useTransform(smoothProgress, [0.01, 0.97], [0, -maxTranslateX], { clamp: true });

  return (
    <section
      ref={containerRef}
      id="solutions-section"
      className="card-slider relative h-[320vh] bg-[#FAF7ED]"
    >
      {/* Scoped CSS với kích thước co giãn mềm vw/dvh: hiện rõ 3 thẻ trọn vẹn + mép thẻ thứ 4 và dư khoảng thoáng dưới đáy */}
      <style>{`
        #solutions-section {
          padding-top: 0 !important;
        }

        #solutions-section .scroll-content {
          display: flex !important;
          flex-direction: column !important;
          justify-content: center !important;
          padding-top: clamp(4.25rem, 6dvh, 5.25rem) !important;
          padding-bottom: clamp(2rem, 4dvh, 3rem) !important;
          overflow: hidden !important;
          height: 100vh !important;
          height: 100dvh !important;
          box-sizing: border-box !important;
        }

        #solutions-section .heading-wrapper {
          max-width: min(92vw, 870px) !important;
          margin: 0 auto clamp(1.25rem, 2.5dvh, 2rem) !important;
          padding-left: 1.5rem !important;
          padding-right: 1.5rem !important;
          flex-shrink: 0 !important;
        }

        #solutions-section .heading-wrapper h3 {
          font-size: clamp(2rem, 3.6vw, 3.5rem) !important;
          line-height: 1.08 !important;
          letter-spacing: -0.03em !important;
          font-family: 'HW Cigars', Georgia, serif !important;
          font-weight: 400 !important;
          color: #0C310A !important;
          text-align: center !important;
          max-width: 870px !important;
          margin: 0 auto !important;
          text-wrap: balance !important;
          font-feature-settings: 'kern' 1 !important;
          font-kerning: normal !important;
        }

        #solutions-section .h-scroll-container {
          min-height: 0 !important;
          display: flex !important;
          align-items: center !important;
          width: 100% !important;
          height: auto !important;
          overflow: hidden !important;
        }

        #solutions-section .h-scroll-content {
          display: flex !important;
          align-items: center !important;
          column-gap: clamp(16px, 1.5vw, 22px) !important;
          height: auto !important;
          padding-left: clamp(1.5rem, 4vw, 4rem) !important;
          padding-right: clamp(1.5rem, 4vw, 4rem) !important;
        }

        #solutions-section .card-wrapper {
          width: clamp(260px, 76vw, 310px) !important;
          height: min(410px, 52dvh) !important;
          aspect-ratio: auto !important;
          max-width: none !important;
          flex-shrink: 0 !important;
          display: flex !important;
          flex-direction: column !important;
        }
        @media (min-width: 768px) {
          #solutions-section .card-wrapper {
            width: clamp(260px, 24.5vw, 380px) !important;
            height: min(480px, 55dvh) !important;
          }
        }

        #solutions-section .card.illustration {
          width: 100% !important;
          height: 100% !important;
          aspect-ratio: auto !important;
          max-height: none !important;
          border-radius: 22px !important;
        }

        #solutions-section .card.illustration .card-inner,
        #solutions-section .card.illustration .card-front,
        #solutions-section .card.illustration .card-back {
          border-radius: 22px !important;
        }

        #solutions-section .card.illustration .card-front {
          display: grid !important;
          grid-template-rows: 1fr auto !important;
          row-gap: clamp(0.85rem, 1.8dvh, 1.25rem) !important;
          padding: clamp(1.35rem, 2.2vw, 2rem) !important;
          box-sizing: border-box !important;
          background-color: #FAF8F1 !important;
          border: 1px solid #DFDCD0 !important;
          align-items: center !important;
        }

        #solutions-section .card.illustration .card-front .illustration-wrapper {
          width: 100% !important;
          height: 100% !important;
          min-height: 0 !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          overflow: hidden !important;
        }

        #solutions-section .card.illustration .card-front .illustration-wrapper figure {
          width: 100% !important;
          height: 100% !important;
          min-height: 0 !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          overflow: hidden !important;
        }

        #solutions-section .card.illustration .card-front .illustration-wrapper figure img {
          width: 100% !important;
          height: 100% !important;
          max-width: 92% !important;
          max-height: 92% !important;
          object-fit: contain !important;
          margin: auto !important;
        }

        #solutions-section .card.illustration .card-front .text-wrapper {
          width: 100% !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
        }

        #solutions-section .card.illustration .card-front .text-wrapper h5 {
          font-family: 'HW Cigars', Georgia, serif !important;
          font-weight: 400 !important;
          font-size: clamp(1.375rem, 0.94vw + 1.15rem, 2rem) !important;
          line-height: 1.2 !important;
          letter-spacing: -0.025em !important;
          color: #0C310A !important;
          text-align: center !important;
        }

        #solutions-section .card.illustration .card-back {
          display: flex !important;
          flex-direction: column !important;
          align-items: center !important;
          text-align: center !important;
          padding: 1.75rem !important; /* p-7 (28px) */
          box-sizing: border-box !important;
          background-color: #FAF8F1 !important;
          border: 1px solid #57772E !important;
        }
        @media (min-width: 768px) {
          #solutions-section .card.illustration .card-back {
            padding: 2.25rem !important; /* md:p-9 (36px) */
          }
        }

        #solutions-section .card.illustration .card-back figure {
          height: auto !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          margin-bottom: 0.5rem !important;
        }

        #solutions-section .card.illustration .card-back figure img {
          height: 88px !important;
          width: auto !important;
          object-fit: contain !important;
        }
        @media (min-width: 768px) {
          #solutions-section .card.illustration .card-back figure img {
            height: 104px !important;
          }
        }

        #solutions-section .card.illustration .card-back .text-wrapper {
          display: flex !important;
          flex-direction: column !important;
          align-items: center !important;
          justify-content: center !important;
          margin: auto 0 !important;
        }

        #solutions-section .card.illustration .card-back .text-wrapper h5 {
          font-family: 'HW Cigars', Georgia, serif !important;
          font-size: clamp(1.375rem, 0.94vw + 1.15rem, 1.85rem) !important;
          font-weight: 400 !important;
          line-height: 1.2 !important;
          letter-spacing: -0.025em !important;
          color: #0C310A !important;
          margin-bottom: 0.35rem !important;
          text-align: center !important;
        }

        #solutions-section .card.illustration .card-back .text-wrapper p {
          font-size: 14px !important;
          line-height: 1.4 !important;
          color: #664A42 !important;
          text-align: center !important;
        }

        #solutions-section .card.illustration .card-back .button {
          margin-top: auto !important;
        }
      `}</style>

      {/* 100dvh sticky container với phân bổ chiều dọc co giãn mềm vw/dvh */}
      <div className="scroll-content sticky top-0 left-0 w-full h-[100dvh] flex flex-col justify-center overflow-hidden select-none">
        {/* Section Header */}
        <div className="heading-wrapper max-w-[min(92vw,870px)] mx-auto px-6 mb-6 md:mb-8 shrink-0 text-center">
          <h3 className="text-[clamp(2rem,3.6vw,3.5rem)] leading-[1.08] tracking-[-0.03em] font-serif font-normal text-[#0C310A] text-center max-w-[870px] mx-auto text-balance">
            Whatever type of place you have <br className="hidden md:inline" />in mind
          </h3>
        </div>

        {/* Sticky Horizontal Track */}
        <div className="h-scroll-container flex items-center min-h-0 w-full">
          <motion.div
            ref={trackRef}
            style={{ x }}
            className="h-scroll-content flex items-center gap-[22px]"
          >
            {SEED_HOUSING_SOLUTIONS.map((sol: HousingSolution) => (
              <Archetype3DCard
                key={sol.id}
                sol={sol}
                isFlipped={flippedSlug === sol.slug}
                onMouseEnter={() => handleCardMouseEnter(sol.slug)}
                onMouseMove={() => handleCardMouseMove(sol.slug)}
                onMouseLeave={handleCardMouseLeave}
                onLearnMore={(slug) => {
                  navigateSpa(`/housing-solutions/${slug}`);
                }}
              />
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default UseCaseSelector;
