import React, { useCallback, useEffect } from 'react';
import { HutsButton } from '../components/common/HutsButton';
import { PreFooterBanner } from '../components/home/PreFooterBanner';
import { Footer } from '../components/common/Footer';
import { getLenis } from '../utils/smoothScroll';
import { useLocale } from '../i18n';
import { NOT_FOUND_UI_VI } from '../i18n/aboutLegalVi';
import catSvg from '../assets/not-found-cat.svg';
import arrowSvg from '../assets/not-found-arrow.svg';

export interface NotFoundPageProps {
  withLayoutChrome?: boolean;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({ withLayoutChrome = true }) => {
  const { locale } = useLocale();
  const isVi = locale === 'vi';

  useEffect(() => {
    document.title = isVi ? NOT_FOUND_UI_VI.pageTitle : 'Error - Page Not Found — TIE';
  }, [isVi]);

  useEffect(() => {
    const lenis = getLenis();
    if (lenis) {
      lenis.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  const goHome = useCallback((e?: React.MouseEvent) => {
    if (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }
      e.preventDefault();
    }
    window.history.pushState({}, '', '/');
    window.dispatchEvent(new PopStateEvent('popstate'));
    const lenis = getLenis();
    if (lenis) {
      lenis.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  return (
    <div className="bg-[#FAF7ED] text-[#1E1414] font-sans selection:bg-[#CBE282] selection:text-[#0C310A]">
      <section className="relative overflow-x-clip bg-[#FAF7ED] min-h-[calc(100dvh-1rem)] pt-[clamp(5.25rem,4.5rem+2vw,6.5rem)] pb-[clamp(2rem,1.5rem+1.5vw,3.5rem)] px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] flex flex-col items-center justify-center gap-7 md:gap-9 text-center">
        {/* 1. Minh họa mèo ngủ trên thùng carton nguyên bản HUTS (SVG trong suốt) */}
        <img
          src={catSvg}
          alt={isVi ? NOT_FOUND_UI_VI.catAlt : 'Sleeping cat on a cardboard box'}
          width={323}
          height={302}
          className="max-h-[27dvh] w-auto max-w-[clamp(13rem,10.5rem+7.5vw,18.5rem)] select-none pointer-events-none"
        />

        {/* 2. Khối nội dung 404 ERROR + tiêu đề + CTA + cuộn dây rối */}
        <div className="flex flex-col items-center text-center">
          <p className="font-sans text-[12.5px] md:text-[13px] tracking-[0.06em] uppercase text-[#664A42] mb-3">
            {isVi ? NOT_FOUND_UI_VI.eyebrow : '404 ERROR'}
          </p>
          <h1 className="huts-h1 text-[#0C310A] leading-[1.05]">
            {isVi ? NOT_FOUND_UI_VI.heading : 'Page not found'}
          </h1>
          <div className="mt-6 md:mt-7">
            <HutsButton variant="primary" withArrow href="/" onClick={goHome}>
              {isVi ? NOT_FOUND_UI_VI.cta : 'Go Back Home'}
            </HutsButton>
          </div>
          <img
            src={arrowSvg}
            alt=""
            aria-hidden="true"
            width={106}
            height={102}
            className="mt-4 w-[80px] md:w-[91px] h-auto select-none pointer-events-none"
          />
        </div>
      </section>

      {withLayoutChrome && (
        <div className="relative z-20">
          <PreFooterBanner />
          <Footer hasPreFooter />
        </div>
      )}
    </div>
  );
};

export default NotFoundPage;
