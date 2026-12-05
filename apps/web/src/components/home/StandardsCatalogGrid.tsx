import React, { useRef, useState, useEffect } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'framer-motion';
import { navigateSpa } from '../portfolio/PortfolioDetailModules';

// Authentic Standards slider items matching exact HUTS DOM & assets
const STANDARDS_SLIDER_ITEMS = [
  {
    slug: 'adu',
    title: 'ADUs',
    coverImg: '/standards/covers/adu.jpg',
    axonImg: '/standards/axonometric/adu.png',
    tags: ['Sleeping Areas', 'Wet Room'],
  },
  {
    slug: 'small-bar',
    title: 'Small Bar',
    coverImg: '/standards/covers/small-bar.jpg',
    axonImg: '/standards/axonometric/small-bar.jpg',
    tags: ['1 Bed', '1 Bath'],
  },
  {
    slug: 'medium-bar',
    title: 'Medium Bar',
    coverImg: '/standards/covers/medium-bar.jpg',
    axonImg: '/standards/axonometric/medium-bar.jpg',
    tags: ['2.5 Bed', '1 Bath'],
  },
  {
    slug: 'big-bar',
    title: 'Big Bar',
    coverImg: '/standards/covers/big-bar.jpg',
    axonImg: '/standards/axonometric/big-bar.jpg',
    tags: ['3 Bed', '2 Bath'],
  },
  {
    slug: 'dogtrot',
    title: 'Dogtrot',
    coverImg: '/standards/covers/dogtrot.png',
    axonImg: '/standards/axonometric/dogtrot.jpg',
    tags: ['2 Bed', '1.5 Bath'],
  },
  {
    slug: 'small-l',
    title: 'Small L',
    coverImg: '/standards/covers/small-l.jpg',
    axonImg: '/standards/axonometric/small-l.jpg',
    tags: ['2.5 Bed', '1.5 Bath'],
  },
  {
    slug: 'big-l',
    title: 'Big L',
    coverImg: '/standards/covers/big-l.jpg',
    axonImg: '/standards/axonometric/big-l.jpg',
    tags: ['3 Bed', '2.5 Bath'],
  },
  {
    slug: 'village',
    title: 'Village',
    coverImg: '/standards/covers/village.jpg',
    axonImg: '/standards/axonometric/village.jpg',
    tags: ['3 Bed', '2.5 Bath'],
  },
];

export const StandardsCatalogGrid: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [maxTranslateX, setMaxTranslateX] = useState(0);

  // State và refs kiểm soát cơ chế "Lướt trôi + Đứng im chuột mới lật thẻ" (Hover Intent + Scroll Lock)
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
    // Độ trễ hover intent 200ms khi chuột đứng im trên thẻ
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

  // Tính động quãng đường trượt ngang maxTranslateX chuẩn xác tuyệt đối đến từng pixel
  useEffect(() => {
    const trackEl = trackRef.current;
    const containerEl = containerRef.current;
    if (!trackEl || !containerEl) return;

    const updateDistance = () => {
      const children = Array.from(trackEl.children) as HTMLElement[];
      if (children.length === 0) return;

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
      // Quãng đường trượt ngang để thẻ cuối cùng nằm khớp lề phải, triệt tiêu khoảng trống thừa
      const dist = Math.max(0, Math.max(totalContentWidth, trackEl.scrollWidth) - viewportWidth);
      setMaxTranslateX(dist);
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

  // Sticky Horizontal Scroll driven by vertical viewport scroll across 350vh (trôi mượt tương đương UseCaseSelector)
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  // Lọc scrollYProgress qua useSpring độ phản hồi cao để triệt tiêu bước nhảy con lăn chuột
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 30,
    mass: 0.2,
    restDelta: 0.0005,
  });

  // Ánh xạ smoothProgress với khoảng nghỉ đầu (0.05) và cuối (0.95) để thẻ cuối dừng vững ở lề phải
  const x = useTransform(smoothProgress, [0.05, 0.95], [0, -maxTranslateX]);

  const handleStandardClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    targetHref: string
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    navigateSpa(targetHref);
  };

  return (
    <section
      ref={containerRef}
      id="standards-section"
      className="card-slider relative w-full h-[350vh] bg-[#FAF7ED]"
    >
      {/* Scoped CSS chuẩn HUTS: 3 thẻ chữ nhật ngang ~422x361px tại 1442x788, h3=56px, h5=32px, rounded-24px */}
      <style>{`
        #standards-section {
          padding-top: 0 !important;
        }

        #standards-section .scroll-content {
          padding-top: 5.5rem !important;
          padding-bottom: 1.5rem !important;
          display: flex !important;
          flex-direction: column !important;
          justify-content: center !important;
          height: 100vh !important;
          height: 100dvh !important;
          box-sizing: border-box !important;
        }
        @media (min-width: 768px) {
          #standards-section .scroll-content {
            justify-content: flex-start !important;
            padding-top: 98px !important; /* Đứng dưới Navbar 86px + 12px buffer */
            padding-bottom: 1.5rem !important;
          }
        }

        #standards-section .heading-wrapper {
          margin-bottom: clamp(1rem, 2.2dvh, 1.4rem) !important;
        }

        #standards-section .heading-wrapper h3 {
          font-size: clamp(2.25rem, 3.88vw, 3.5rem) !important;
          line-height: 1.1 !important;
          letter-spacing: -0.02em !important;
        }

        #standards-section .heading-wrapper p {
          font-size: 16px !important;
          line-height: 1.5 !important;
          max-width: 750px !important;
        }

        #standards-section .h-scroll-container {
          width: 100% !important;
          height: auto !important;
          min-height: 0 !important;
          overflow: hidden !important;
          display: flex !important;
          align-items: center !important;
        }

        #standards-section .card-wrapper {
          width: clamp(270px, 78vw, 310px) !important;
          height: auto !important;
          row-gap: 14px !important;
        }
        @media (min-width: 768px) {
          #standards-section .card-wrapper {
            width: clamp(320px, 29.27vw, 424px) !important;
            row-gap: 14px !important;
          }
        }

        #standards-section .card.standard {
          width: 100% !important;
          height: min(320px, 44dvh) !important;
          flex: none !important;
          border-radius: 24px !important;
        }
        @media (min-width: 768px) {
          #standards-section .card.standard {
            height: clamp(290px, calc(100dvh - 427px), 365px) !important;
          }
        }

        #standards-section .card.standard .card-inner,
        #standards-section .card.standard .card-front,
        #standards-section .card.standard .card-back {
          border-radius: 24px !important;
        }

        #standards-section .card.standard .card-back {
          background-color: #FFFFFF !important;
          border: 1px solid #57772E !important;
          padding: 1.5rem !important;
        }

        #standards-section .card-wrapper > h5 {
          text-align: left !important;
          font-size: clamp(1.5rem, 2.22vw, 2rem) !important;
          line-height: 1.3 !important;
          letter-spacing: -0.02em !important;
        }

        #standards-section .h-scroll-content {
          gap: clamp(18px, 1.66vw, 24px) !important;
          column-gap: clamp(18px, 1.66vw, 24px) !important;
          padding-left: clamp(1.5rem, 4.4vw, 4rem) !important;
          padding-right: clamp(1.5rem, 4.4vw, 4rem) !important;
        }
      `}</style>

      {/* 100dvh sticky container chuẩn HUTS */}
      <div className="scroll-content select-none flex flex-col justify-center">
        
        {/* Section Header */}
        <div className="heading-wrapper max-w-[min(92vw,870px)] mx-auto px-6">
          <div className="block-text">
            <div className="block-text-col">
              <h3 className="text-[clamp(2.25rem,3.88vw,3.5rem)] leading-[1.1] tracking-[-0.02em] font-serif font-normal text-[#0C310A] text-center mb-3">
                It all starts with our Standards...
              </h3>
              <p className="max-w-[750px] mx-auto text-center text-[15px] md:text-[16px] leading-[1.5] text-[#664A42] font-sans">
                They’re more than home plans, they’re home products—designed for real land, real budgets, and real life. TIE Standards combine timeless design with construction-ready details, making it faster and easier to build a home that feels anything but standard.
              </p>
            </div>
          </div>
        </div>

        {/* Sticky Horizontal Track */}
        <div className="h-scroll-container">
          <motion.div
            ref={trackRef}
            style={{ x }}
            className="h-scroll-content flex items-center will-change-transform h-auto"
          >
            {STANDARDS_SLIDER_ITEMS.map((item) => {
              const isFlipped = flippedSlug === item.slug;
              const targetSlug = item.slug === 'adu' ? 'adus' : item.slug;
              const targetHref = `/standards/${targetSlug}`;

              return (
                <div
                  key={item.slug}
                  className="card-wrapper w-[clamp(270px,78vw,310px)] md:w-[clamp(320px,29.27vw,424px)] shrink-0 flex flex-col gap-[14px] group"
                >
                  <a
                    href={targetHref}
                    draggable={false}
                    className="card standard block w-full h-[min(320px,44dvh)] md:h-[clamp(290px,calc(100dvh-427px),365px)] rounded-[24px] [perspective:1000px] cursor-pointer no-underline"
                    onClick={(e) => handleStandardClick(e, targetHref)}
                    onMouseEnter={() => handleCardMouseEnter(item.slug)}
                    onMouseMove={() => handleCardMouseMove(item.slug)}
                    onMouseLeave={handleCardMouseLeave}
                  >
                    <div
                      className={`card-inner relative w-full h-full rounded-[24px] [transform-style:preserve-3d] transition-transform duration-[800ms] ease-[cubic-bezier(0.175,0.885,0.32,1.125)] ${
                        isFlipped ? '[transform:rotateY(180deg)]' : '[transform:rotateY(0deg)]'
                      }`}
                    >
                      {/* Front: Exterior Architectural Render */}
                      <div className="card-front absolute inset-0 w-full h-full rounded-[24px] overflow-hidden [backface-visibility:hidden] bg-[#FFFDF6] border border-[#0C310A]/25">
                        <figure className="w-full h-full">
                          <img
                            src={item.coverImg}
                            alt={item.title}
                            className="w-full h-full object-cover select-none pointer-events-none"
                            loading="lazy"
                            draggable={false}
                          />
                        </figure>
                      </div>

                      {/* Back: 3D Axonometric Drawing on Pure White BG with Tags */}
                      <div className="card-back absolute inset-0 w-full h-full rounded-[24px] overflow-hidden [backface-visibility:hidden] [transform:rotateY(180deg)] bg-[#FFFFFF] border border-[#57772E] flex flex-col justify-center items-center p-6">
                        <div className="image-wrapper w-full h-full pb-10 flex items-center justify-center">
                          <figure className="w-full h-full flex items-center justify-center">
                            <img
                              src={item.axonImg}
                              alt={`${item.title} 3D Axonometric`}
                              className="max-w-[85%] max-h-[85%] object-contain select-none pointer-events-none"
                              loading="lazy"
                              draggable={false}
                            />
                          </figure>
                        </div>

                        {/* Nhãn thông số ở góc dưới */}
                        <div className="tags-wrapper absolute bottom-[18px] left-[18px] right-[18px] flex flex-wrap items-start gap-[8px]">
                          {item.tags.map((tag, tIdx) => (
                            <div
                              key={tIdx}
                              className="tag !text-[12px] leading-[1.4] text-[#1E1414] bg-[#FFFDF6]/65 border border-[#D0D4C8] rounded-full px-[14px] py-[5px] font-sans select-none"
                            >
                              <span>{tag}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </a>

                  {/* Sibling h5 title below card: Căn trái, cỡ 32px chuẩn HUTS, đổi màu xanh #57772E khi thẻ lật */}
                  <h5
                    className={`text-[clamp(1.5rem,2.22vw,2rem)] leading-[1.3] tracking-[-0.02em] font-serif font-normal text-left transition-colors duration-200 ease-[cubic-bezier(0.33,1,0.68,1)] ${
                      isFlipped ? 'text-[#57772E]' : 'text-[#0C310A]'
                    }`}
                  >
                    <a
                      href={targetHref}
                      draggable={false}
                      onClick={(e) => handleStandardClick(e, targetHref)}
                      className="no-underline text-inherit cursor-pointer"
                    >
                      {item.title}
                    </a>
                  </h5>
                </div>
              );
            })}
          </motion.div>
        </div>

      </div>
    </section>
  );
};

export default StandardsCatalogGrid;
