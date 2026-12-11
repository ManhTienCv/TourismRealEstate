import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { HutsButton } from '../components/common/HutsButton';
import {
  formatMoney,
  LocaleCurrencySwitcher,
  TOOLS_LANDING_I18N,
  useLocale,
} from '../i18n';

interface AuthUser {
  email: string;
  fullName: string;
  plan?: string;
  loggedInAt?: string;
}

const AUTH_STORAGE_KEY = 'tie_auth_user';
const AUTH_EVENT = 'tie-auth-change';

const TOOLS_HERO_IMAGE =
  'https://cdn.sanity.io/images/xi1ruvdt/production/dacfea2a387f782e7dfe3b00f40ed7276da964a5-3070x2047.jpg?w=1800&q=85&auto=format';

type CoreToolId = 'land-evaluator' | 'space-planner' | 'pro-forma' | 'feasibility-checklist';

const CORE_TOOL_MEDIA: Array<{ id: CoreToolId; iconUrl: string }> = [
  {
    id: 'land-evaluator',
    iconUrl:
      'https://cdn.sanity.io/images/xi1ruvdt/production/997745ca8c10354d1cb553c5b8c2d1b5892e0b7a-103x106.svg',
  },
  {
    id: 'space-planner',
    iconUrl:
      'https://cdn.sanity.io/images/xi1ruvdt/production/fcd324e9a54a7e8a1beed53e685a65c69c8dcea2-340x340.png',
  },
  {
    id: 'pro-forma',
    iconUrl:
      'https://cdn.sanity.io/images/xi1ruvdt/production/e7de0f76d667f37d82a0e3656302cdd18cbfce82-340x340.svg',
  },
  {
    id: 'feasibility-checklist',
    iconUrl:
      'https://cdn.sanity.io/images/xi1ruvdt/production/b282609b7a1e2b383887fdd80ccc790f30e3fd2b-117x106.svg',
  },
];

function readAuthUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    return parsed && typeof parsed.email === 'string' && parsed.email.trim() ? parsed : null;
  } catch {
    return null;
  }
}

function navigateSpa(targetPath: string): void {
  if (typeof window === 'undefined') return;
  window.history.pushState({}, '', targetPath);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export const ToolsLandingPage: React.FC = () => {
  const { locale, currency } = useLocale();
  const copy = TOOLS_LANDING_I18N[locale];
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => readAuthUser());
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  useEffect(() => {
    document.title = copy.docTitle;
  }, [copy.docTitle]);

  useEffect(() => {
    const syncAuth = () => setAuthUser(readAuthUser());
    window.addEventListener(AUTH_EVENT, syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener(AUTH_EVENT, syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  const primaryCtaHref = authUser
    ? '/space-planner'
    : '/auth/register?return_to=%2Fspace-planner';

  const handleSpaLink = useCallback(
    (e: React.MouseEvent, targetPath: string) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }
      e.preventDefault();
      navigateSpa(targetPath);
    },
    []
  );

  const handleAnchorScroll = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, sectionId: string) => {
      e.preventDefault();
      const target = document.getElementById(sectionId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    []
  );

  const membershipPriceText = formatMoney(29, currency, locale, { compact: false });

  return (
    <div
      data-tie-locale={locale}
      className="min-h-screen bg-[#FAF7ED] text-[#1E1414] font-sans [overflow-x:clip] selection:bg-[#CBE282] selection:text-[#0C310A]"
    >
      {/* Header SaaS độc lập */}
      <header className="w-full px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] py-6 flex flex-wrap items-center justify-between gap-4">
        <a
          href="/"
          onClick={(e) => handleSpaLink(e, '/')}
          className="inline-flex items-baseline no-underline shrink-0 group"
        >
          <span className="font-sans font-black text-[22px] tracking-tight text-[#1E1414]">
            TIE
          </span>
          <span className="font-serif font-normal text-[23px] text-[#1E1414] ml-1.5 group-hover:text-[#57772E] transition-colors">
            Tools
          </span>
        </a>

        <nav
          aria-label="TIE Tools navigation"
          className="flex flex-wrap items-center gap-3 sm:gap-5 md:gap-6 text-[14px]"
        >
          <a
            href="#the-tools"
            onClick={(e) => handleAnchorScroll(e, 'the-tools')}
            className="hidden lg:inline-block text-[#1E1414] hover:text-[#57772E] transition-colors no-underline"
          >
            {copy.navTools}
          </a>
          <a
            href="#pricing"
            onClick={(e) => handleAnchorScroll(e, 'pricing')}
            className="hidden lg:inline-block text-[#1E1414] hover:text-[#57772E] transition-colors no-underline"
          >
            {copy.navPricing}
          </a>
          <a
            href="#faqs"
            onClick={(e) => handleAnchorScroll(e, 'faqs')}
            className="hidden lg:inline-block text-[#1E1414] hover:text-[#57772E] transition-colors no-underline"
          >
            {copy.navFaqs}
          </a>

          <LocaleCurrencySwitcher compact />

          {authUser ? (
            <a
              href="/space-planner"
              onClick={(e) => handleSpaLink(e, '/space-planner')}
              className="rounded-full bg-[#FFFDF6] border border-[#D0D4C8] hover:border-[#57772E] px-4 py-2 text-[13px] font-medium text-[#0C310A] max-w-[180px] truncate transition-colors no-underline"
            >
              {authUser.fullName || authUser.email}
            </a>
          ) : (
            <a
              href="/auth/login?return_to=%2Ftools"
              onClick={(e) => handleSpaLink(e, '/auth/login?return_to=%2Ftools')}
              className="text-[#1E1414] hover:text-[#57772E] transition-colors no-underline"
            >
              {copy.navLogin}
            </a>
          )}

          <a
            href={primaryCtaHref}
            onClick={(e) => handleSpaLink(e, primaryCtaHref)}
            className="rounded-full bg-[#57772E] hover:bg-[#476325] text-white px-5 sm:px-6 py-2.5 text-[14px] font-medium transition-colors no-underline shrink-0"
          >
            {copy.navCta}
          </a>
        </nav>
      </header>

      <main>
        {/* Hero chia 2 cột */}
        <section className="w-full px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] pt-8 md:pt-14 pb-20 md:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-12 items-center">
            <div>
              <h1 className="huts-h1 text-[#0C310A] leading-[1.06]">{copy.heroTitle}</h1>
              <p className="huts-p mt-6 text-[#664A42]">{copy.heroLead}</p>
              <p className="huts-p mt-3 text-[#1E1414]">
                {copy.heroPricePrefix}{' '}
                <strong className="text-[#57772E] font-medium">
                  {membershipPriceText} {copy.heroPriceSuffix}
                </strong>{' '}
                {copy.heroCancel}
              </p>

              <div className="mt-8">
                <HutsButton
                  variant="primary"
                  withArrow
                  href={primaryCtaHref}
                  onClick={(e) => handleSpaLink(e, primaryCtaHref)}
                >
                  {copy.navCta}
                </HutsButton>
              </div>
            </div>

            <figure className="aspect-[4/3.6] w-full rounded-[24px] overflow-hidden bg-[#E9E4D4] border border-[#D0D4C8]/70 shadow-sm m-0">
              <img
                src={TOOLS_HERO_IMAGE}
                alt="TIE architectural country residence"
                className="w-full h-full object-cover block"
              />
            </figure>
          </div>
        </section>

        {/* Section 1: #the-tools (4 thẻ công cụ cốt lõi + Saved Dossier) */}
        <section
          id="the-tools"
          className="w-full px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] py-16 md:py-20 border-t border-[#D0D4C8]"
        >
          <div className="max-w-[680px] mb-12">
            <span className="text-[14px] text-[#57772E] font-medium">{copy.toolsKicker}</span>
            <h2 className="huts-h3 text-[#0C310A] mt-2">{copy.toolsTitle}</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {CORE_TOOL_MEDIA.map((media) => {
              const card = copy.cards[media.id];
              const targetHref =
                media.id === 'land-evaluator'
                  ? '/tools/land-evaluator'
                  : media.id === 'space-planner'
                    ? authUser
                      ? '/space-planner'
                      : '/auth/register?return_to=%2Fspace-planner'
                    : primaryCtaHref;

              return (
                <a
                  key={media.id}
                  href={targetHref}
                  onClick={(e) => handleSpaLink(e, targetHref)}
                  className="group bg-[#FFFDF6] border border-[#D0D4C8] hover:border-[#57772E] rounded-[20px] p-7 md:p-8 flex flex-col transition-colors no-underline"
                >
                  <div className="flex items-center justify-between gap-4 mb-6">
                    <div className="w-[64px] h-[64px] rounded-[14px] bg-[#FAF7ED] border border-[#D0D4C8] group-hover:bg-[#D5E798] transition-colors flex items-center justify-center shrink-0">
                      <img
                        src={media.iconUrl}
                        alt={card.title}
                        loading="lazy"
                        className="w-[68%] h-[68%] object-contain select-none pointer-events-none"
                      />
                    </div>
                    <span className="text-[12px] px-3 py-1 rounded-full bg-[#FAF7ED] border border-[#D0D4C8] text-[#664A42]">
                      {card.badge}
                    </span>
                  </div>

                  <h3 className="huts-h5 text-[#0C310A] group-hover:!text-[#57772E] transition-colors mb-3">
                    {card.title}
                  </h3>
                  <p className="huts-p text-[#664A42] leading-[1.6] mb-7">{card.description}</p>

                  <span className="mt-auto inline-flex items-center gap-1.5 text-[14px] font-medium text-[#0C310A] group-hover:text-[#57772E] transition-colors">
                    {card.cta}
                    <span
                      aria-hidden="true"
                      className="transition-transform duration-200 group-hover:translate-x-1"
                    >
                      →
                    </span>
                  </span>
                </a>
              );
            })}
          </div>

          {/* Saved Dossier & Account History Banner */}
          <div className="mt-6">
            <a
              href="/my-evaluations"
              onClick={(e) => handleSpaLink(e, '/my-evaluations')}
              className="group bg-[#FFFDF6] border border-[#D0D4C8] hover:border-[#57772E] rounded-[20px] p-6 md:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5 transition-colors no-underline"
            >
              <div className="space-y-1.5 max-w-[740px]">
                <span className="inline-block text-[12px] px-3 py-1 rounded-full bg-[#EDF4D4] border border-[#57772E]/30 text-[#0C310A] font-medium">
                  {copy.dossierBadge}
                </span>
                <h3 className="huts-h5 text-[#0C310A] group-hover:!text-[#57772E] transition-colors">
                  {copy.dossierTitle}
                </h3>
                <p className="huts-p text-[#664A42] leading-[1.55]">{copy.dossierDesc}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0C310A] group-hover:bg-[#57772E] text-[#FAF7ED] px-5 py-2.5 text-[13.5px] font-medium transition-colors shrink-0 self-start sm:self-center">
                <span>{copy.dossierCta}</span>
                <span aria-hidden="true">→</span>
              </span>
            </a>
          </div>
        </section>

        {/* Section 2: #pricing */}
        <section
          id="pricing"
          className="w-full px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] py-16 md:py-20 border-t border-[#D0D4C8]"
        >
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-10 lg:gap-16 items-center">
            <div>
              <span className="text-[14px] text-[#57772E] font-medium">{copy.pricingKicker}</span>
              <h2 className="huts-h3 text-[#0C310A] mt-2">{copy.pricingTitle}</h2>
              <p className="huts-p text-[#664A42] mt-4 max-w-[460px] leading-[1.65]">
                {copy.pricingDesc}
              </p>
            </div>

            <div className="bg-[#FFFDF6] border border-[#D0D4C8] rounded-[24px] p-8 md:p-10 shadow-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-4 pb-6 border-b border-[#D0D4C8]">
                <div>
                  <span className="text-[13px] font-medium uppercase tracking-[0.06em] text-[#57772E]">
                    {copy.pricingPlanLabel}
                  </span>
                  <div className="mt-2 flex flex-wrap items-baseline gap-2">
                    <span className="font-serif text-[40px] sm:text-[48px] leading-none text-[#0C310A] tabular-nums">
                      {membershipPriceText}
                    </span>
                    <span className="text-[16px] text-[#664A42]">{copy.pricingPerMonth}</span>
                  </div>
                </div>
                <span className="px-3.5 py-1.5 rounded-full bg-[#CBE282]/50 text-[#0C310A] text-[12.5px] font-medium">
                  {copy.heroCancel}
                </span>
              </div>

              <ul className="my-7 space-y-3.5">
                {copy.pricingPerks.map((perk) => (
                  <li key={perk} className="flex items-start gap-3 text-[15px] text-[#1E1414]">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 20 20"
                      fill="none"
                      aria-hidden="true"
                      className="shrink-0 mt-0.5 text-[#57772E]"
                    >
                      <path
                        d="M4.5 10.5L8.2 14.2L15.8 6.4"
                        stroke="currentColor"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span className="leading-[1.5] text-[#664A42]">{perk}</span>
                  </li>
                ))}
              </ul>

              <HutsButton
                variant="primary"
                withArrow
                href={primaryCtaHref}
                onClick={(e) => handleSpaLink(e, primaryCtaHref)}
              >
                {copy.navCta}
              </HutsButton>
            </div>
          </div>
        </section>

        {/* Section 3: #faqs */}
        <section
          id="faqs"
          className="w-full px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] py-16 md:py-20 border-t border-[#D0D4C8]"
        >
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] gap-10 lg:gap-16 items-start">
            <div>
              <span className="text-[14px] text-[#57772E] font-medium">{copy.faqKicker}</span>
              <h2 className="huts-h3 text-[#0C310A] mt-2">{copy.faqTitle}</h2>
            </div>

            <div>
              {copy.faqs.map((faq, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div
                    key={faq.question}
                    className={`border-t border-[#D0D4C8] last:border-b transition-colors ${
                      isOpen ? 'border-b border-b-[#57772E]' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer"
                    >
                      <span
                        className={`font-serif text-[20px] md:text-[22px] leading-[1.3] transition-colors ${
                          isOpen ? 'text-[#57772E]' : 'text-[#0C310A]'
                        }`}
                      >
                        {faq.question}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`text-[22px] leading-none shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-45 text-[#57772E]' : 'text-[#1E1414]'
                        }`}
                      >
                        +
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.28, ease: [0.33, 1, 0.68, 1] }}
                          className="overflow-hidden"
                        >
                          <p className="huts-p pb-6 text-[#664A42] leading-[1.68]">{faq.answer}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Footer tối giản của TIE Tools */}
      <footer className="w-full px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] py-10 border-t border-[#D0D4C8] flex flex-col sm:flex-row items-center justify-between gap-4 text-[13.5px] text-[#664A42]">
        <div className="flex items-center gap-3">
          <span className="font-sans font-black text-[#1E1414]">TIE</span>
          <span>©2026 TIE Tools</span>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <a
            href="/"
            onClick={(e) => handleSpaLink(e, '/')}
            className="text-[#1E1414] hover:text-[#57772E] transition-colors no-underline"
          >
            {copy.footerBack}
          </a>
          <a
            href="/legal/privacy-policy"
            onClick={(e) => handleSpaLink(e, '/legal/privacy-policy')}
            className="text-[#664A42] hover:text-[#0C310A] transition-colors no-underline"
          >
            {copy.footerPrivacy}
          </a>
          <a
            href="/legal/terms-of-use"
            onClick={(e) => handleSpaLink(e, '/legal/terms-of-use')}
            className="text-[#664A42] hover:text-[#0C310A] transition-colors no-underline"
          >
            {copy.footerTerms}
          </a>
        </div>
      </footer>
    </div>
  );
};

export default ToolsLandingPage;
