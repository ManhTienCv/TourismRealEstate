import React, { useEffect, useMemo } from 'react';
import onboardingQuizDataRaw from '../data/onboardingQuizData.json';
import {
  navigateSpa,
  PortfolioDetailModules,
  PortfolioPageModule,
  PortableTextBlock,
} from '../components/portfolio/PortfolioDetailModules';
import { HutsButton } from '../components/common/HutsButton';
import { PreFooterBanner } from '../components/home/PreFooterBanner';
import { Footer } from '../components/common/Footer';

interface PageHeaderModule {
  _type: 'pageHeader';
  layout?: string;
  wArrow?: boolean;
  illo?: {
    asset?: {
      url?: string;
    };
  };
  blockText?: PortableTextBlock[];
}

interface SuccessPageData {
  id: string;
  title: string;
  slug: string;
  pageModules: Array<PageHeaderModule | PortfolioPageModule>;
}

const successPage = (
  onboardingQuizDataRaw as {
    successPage: SuccessPageData;
  }
).successPage;

function readSubmittedFirstName(): string {
  if (typeof window === 'undefined') return '';
  try {
    const raw = sessionStorage.getItem('tie_onboarding_submission');
    if (!raw) return '';
    const parsed = JSON.parse(raw) as { answers?: Record<string, unknown> };
    const first = parsed?.answers?.first_name;
    return typeof first === 'string' ? first.trim() : '';
  } catch {
    return '';
  }
}

export const QuizSuccessPage: React.FC = () => {
  const firstName = useMemo(() => readSubmittedFirstName(), []);

  useEffect(() => {
    document.title = 'Your Journey Starts Now — TIE';
  }, []);

  const headerModule = useMemo(
    () =>
      successPage.pageModules.find((m): m is PageHeaderModule => m._type === 'pageHeader'),
    []
  );

  const restModules = useMemo<PortfolioPageModule[]>(() => {
    const others = successPage.pageModules.filter(
      (m): m is PortfolioPageModule => m._type !== 'pageHeader'
    );
    if (!firstName) return others;

    return others.map((mod, idx) => {
      if (idx !== 0 || mod._type !== 'textBlock' || !mod.blockText) return mod;
      return {
        ...mod,
        blockText: mod.blockText.map((item) => {
          if (item._type !== 'block' || !item.children) return item;
          return {
            ...item,
            children: item.children.map((span, sIdx) => {
              if (sIdx === 0 && typeof span.text === 'string' && span.text.startsWith('Thank you.')) {
                return {
                  ...span,
                  text: span.text.replace(/^Thank you\./, `Thank you, ${firstName}.`),
                };
              }
              return span;
            }),
          };
        }),
      };
    });
  }, [firstName]);

  const headerLabel = useMemo(() => {
    const block = headerModule?.blockText?.find((b) => b.style === 'label');
    return (block?.children || []).map((c) => c.text || '').join('').trim();
  }, [headerModule]);

  const headerHeadline = useMemo(() => {
    const block = headerModule?.blockText?.find((b) => b.style === 'h1');
    return (block?.children || []).map((c) => c.text || '').join('').trim();
  }, [headerModule]);

  const illoUrl = headerModule?.illo?.asset?.url;

  return (
    <article className="bg-[#FAF7ED] text-[#1E1414] min-h-screen font-sans selection:bg-[#CBE282] selection:text-[#0C310A]">
      {/* 1. Centered Hero with SVG Illustration & H1 */}
      <section className="page-header page-header-centered w-illo min-h-[82svh] flex flex-col justify-center items-center text-center px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] pt-32 pb-12 gap-8">
        {illoUrl && (
          <figure className="illo w-[200px] md:w-[270px] aspect-square flex items-center justify-center m-0">
            <img
              src={illoUrl}
              alt={headerHeadline || 'Journey starts now'}
              className="w-full h-full object-contain select-none pointer-events-none"
              decoding="async"
            />
          </figure>
        )}

        <div className="max-w-[920px] mx-auto flex flex-col items-center">
          {headerLabel && (
            <p className="label text-[#57772E] text-[15.5px] font-sans mb-3 font-normal tracking-wide">
              {headerLabel}
            </p>
          )}
          {headerHeadline && <h1 className="huts-h1 text-[#0C310A]">{headerHeadline}</h1>}
        </div>
      </section>

      {/* 2. Confirmation TextBlock & BackAndForth (Find your land) */}
      <div className="bg-[#FAF7ED]">
        <PortfolioDetailModules modules={restModules} />
      </div>

      {/* 3. Navigation Actions Back to Portfolio or Home */}
      <section className="px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] pb-16 pt-4 flex flex-wrap items-center justify-center gap-4">
        <HutsButton
          variant="primary"
          withArrow
          href="/portfolio"
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
              return;
            }
            e.preventDefault();
            navigateSpa('/portfolio');
          }}
        >
          Explore Portfolio
        </HutsButton>

        <HutsButton
          variant="secondary"
          withArrow
          href="/"
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
              return;
            }
            e.preventDefault();
            navigateSpa('/');
          }}
        >
          Back to Home
        </HutsButton>
      </section>

      {/* 4. PreFooterBanner & Footer */}
      <div className="relative z-20">
        <PreFooterBanner />
        <Footer hasPreFooter />
      </div>
    </article>
  );
};

export default QuizSuccessPage;
