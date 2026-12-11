import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { HutsButton } from '../components/common/HutsButton';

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

const CORE_TOOLS = [
  {
    id: 'land-evaluator',
    badge: 'WebGIS & AI',
    title: 'AI & GIS Land Evaluator',
    description:
      'Inspect digitized PostGIS parcels or drop a custom map pin to run live DEM topography, Sentinel-2 ecology, Random Forest buildability scores, Standard recommendations, and GBR cost forecasts.',
    cta: 'Open Land Evaluator',
    href: '/tools/land-evaluator',
    iconUrl:
      'https://cdn.sanity.io/images/xi1ruvdt/production/997745ca8c10354d1cb553c5b8c2d1b5892e0b7a-103x106.svg',
  },
  {
    id: 'space-planner',
    badge: 'Interactive Layout',
    title: 'Space Planner',
    description:
      'Start from any proven TIE Standard floorplan, toggle mudrooms, screened porches, lofts, or solar prep, and share your exact modifications with our studio.',
    cta: 'Open Space Planner',
    href: '/space-planner',
    iconUrl:
      'https://cdn.sanity.io/images/xi1ruvdt/production/fcd324e9a54a7e8a1beed53e685a65c69c8dcea2-340x340.png',
  },
  {
    id: 'pro-forma',
    badge: 'Financial Modeling',
    title: 'Development Pro Forma',
    description:
      'Model land acquisition, site work, hard construction costs, soft fees, and short- or long-term rental yield before signing a contract.',
    cta: 'Unlock with TIE Tools',
    href: '/auth/register?return_to=%2Fspace-planner',
    iconUrl:
      'https://cdn.sanity.io/images/xi1ruvdt/production/e7de0f76d667f37d82a0e3656302cdd18cbfce82-340x340.svg',
  },
  {
    id: 'feasibility-checklist',
    badge: 'Site Intelligence',
    title: 'Parcel Feasibility Checklist',
    description:
      'Screen rural acreage systematically across terrain slope, power pole distance, well & septic soil suitability, and year-round driveway access.',
    cta: 'Start Site Checklist',
    href: '/auth/register?return_to=%2Fspace-planner',
    iconUrl:
      'https://cdn.sanity.io/images/xi1ruvdt/production/b282609b7a1e2b383887fdd80ccc790f30e3fd2b-117x106.svg',
  },
];

const PRICING_PERKS = [
  'Full interactive access to TIE Space Planner across all 8 Standards',
  'Dynamic Development Pro Forma with hard/soft cost breakdown & ROI',
  'Parcel Feasibility Checklist for slope, utilities, septic, and road access',
  'Save unlimited layout drafts and carry selections directly into Onboarding',
  'Cancel anytime with one click—no long-term commitment required',
];

const TOOLS_FAQS = [
  {
    question: 'What is included in the $29/month TIE Tools membership?',
    answer:
      'Your membership unlocks every planning tool we use internally on client builds: Space Planner for customizing TIE Standard layouts, the Development Pro Forma calculator, and our Parcel Feasibility Checklist.',
  },
  {
    question: 'Do I already need to own land before using TIE Tools?',
    answer:
      'Not at all. Most members subscribe while evaluating listings so they can test whether a specific lot, slope, and utility distance fit their all-in budget before making an offer.',
  },
  {
    question: 'How accurate are the Development Pro Forma build estimates?',
    answer:
      'Across our active projects, final build costs stay within 5% of pre-design TIE estimates. Pro Forma baselines update continuously from real general contractor bids in rural markets.',
  },
  {
    question: 'Can I carry my Space Planner layout into a full TIE project?',
    answer:
      'Yes. Your chosen Standard, bedroom count, modular add-ons, and custom layout notes transfer directly into our Project Onboarding flow so your architect starts with your exact brief.',
  },
  {
    question: 'How does cancellation work?',
    answer:
      'You can cancel anytime from your account settings. Your saved drafts remain accessible through the end of your current billing cycle with zero cancellation fees.',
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
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => readAuthUser());
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  useEffect(() => {
    document.title = 'TIE Tools — TIE';
  }, []);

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

  return (
    <div className="min-h-screen bg-[#FAF7ED] text-[#1E1414] font-sans selection:bg-[#CBE282] selection:text-[#0C310A]">
      {/* Header SaaS độc lập */}
      <header className="w-full px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] py-6 flex items-center justify-between gap-4">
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
          className="flex items-center gap-4 sm:gap-6 md:gap-8 text-[14px]"
        >
          <a
            href="#the-tools"
            onClick={(e) => handleAnchorScroll(e, 'the-tools')}
            className="hidden md:inline-block text-[#1E1414] hover:text-[#57772E] transition-colors no-underline"
          >
            The tools
          </a>
          <a
            href="#pricing"
            onClick={(e) => handleAnchorScroll(e, 'pricing')}
            className="hidden md:inline-block text-[#1E1414] hover:text-[#57772E] transition-colors no-underline"
          >
            Pricing
          </a>
          <a
            href="#faqs"
            onClick={(e) => handleAnchorScroll(e, 'faqs')}
            className="hidden md:inline-block text-[#1E1414] hover:text-[#57772E] transition-colors no-underline"
          >
            FAQs
          </a>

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
              Log in
            </a>
          )}

          <a
            href={primaryCtaHref}
            onClick={(e) => handleSpaLink(e, primaryCtaHref)}
            className="rounded-full bg-[#57772E] hover:bg-[#476325] text-white px-5 sm:px-6 py-2.5 text-[14px] font-medium transition-colors no-underline shrink-0"
          >
            Get started
          </a>
        </nav>
      </header>

      <main>
        {/* Hero chia 2 cột */}
        <section className="w-full px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] pt-8 md:pt-14 pb-20 md:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-12 items-center">
            <div>
              <h1 className="huts-h1 text-[#0C310A] leading-[1.06]">
                Know if the numbers work before every step.
              </h1>
              <p className="huts-p mt-6 text-[#664A42]">
                The tools behind every TIE project.
              </p>
              <p className="huts-p mt-3 text-[#1E1414]">
                All tools for{' '}
                <strong className="text-[#57772E] font-medium">$29 a month.</strong> Cancel
                anytime.
              </p>

              <div className="mt-8">
                <HutsButton
                  variant="primary"
                  withArrow
                  href={primaryCtaHref}
                  onClick={(e) => handleSpaLink(e, primaryCtaHref)}
                >
                  Get started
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

        {/* Section 1: #the-tools (3 thẻ công cụ cốt lõi) */}
        <section
          id="the-tools"
          className="w-full px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] py-16 md:py-20 border-t border-[#D0D4C8]"
        >
          <div className="max-w-[680px] mb-12">
            <span className="text-[14px] text-[#57772E] font-medium">The tools</span>
            <h2 className="huts-h3 text-[#0C310A] mt-2">
              Four core workflows for confident rural builds.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {CORE_TOOLS.map((tool) => {
              const targetHref =
                tool.id === 'land-evaluator'
                  ? '/tools/land-evaluator'
                  : tool.id === 'space-planner'
                    ? authUser
                      ? '/space-planner'
                      : '/auth/register?return_to=%2Fspace-planner'
                    : primaryCtaHref;

              return (
                <a
                  key={tool.id}
                  href={targetHref}
                  onClick={(e) => handleSpaLink(e, targetHref)}
                  className="group bg-[#FFFDF6] border border-[#D0D4C8] hover:border-[#57772E] rounded-[20px] p-7 md:p-8 flex flex-col transition-colors no-underline"
                >
                  <div className="flex items-center justify-between gap-4 mb-6">
                    <div className="w-[64px] h-[64px] rounded-[14px] bg-[#FAF7ED] border border-[#D0D4C8] group-hover:bg-[#D5E798] transition-colors flex items-center justify-center shrink-0">
                      <img
                        src={tool.iconUrl}
                        alt={tool.title}
                        loading="lazy"
                        className="w-[68%] h-[68%] object-contain select-none pointer-events-none"
                      />
                    </div>
                    <span className="text-[12px] px-3 py-1 rounded-full bg-[#FAF7ED] border border-[#D0D4C8] text-[#664A42]">
                      {tool.badge}
                    </span>
                  </div>

                  <h3 className="huts-h5 text-[#0C310A] group-hover:!text-[#57772E] transition-colors mb-3">
                    {tool.title}
                  </h3>
                  <p className="huts-p text-[#664A42] leading-[1.6] mb-7">
                    {tool.description}
                  </p>

                  <span className="mt-auto inline-flex items-center gap-1.5 text-[14px] font-medium text-[#0C310A] group-hover:text-[#57772E] transition-colors">
                    {tool.cta}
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
                  Account Dossier
                </span>
                <h3 className="huts-h5 text-[#0C310A] group-hover:!text-[#57772E] transition-colors">
                  Saved Dossier &amp; History
                </h3>
                <p className="huts-p text-[#664A42] leading-[1.55]">
                  Reopen your saved AI land evaluations, compare 2–3 parcels side-by-side, export
                  A4 feasibility PDFs, and review locked Space Plans &amp; Pro-Forma estimates.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0C310A] group-hover:bg-[#57772E] text-[#FAF7ED] px-5 py-2.5 text-[13.5px] font-medium transition-colors shrink-0 self-start sm:self-center">
                <span>Open My Dossier</span>
                <span aria-hidden="true">→</span>
              </span>
            </a>
          </div>
        </section>

        {/* Section 2: #pricing ($29 / month single plan) */}
        <section
          id="pricing"
          className="w-full px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] py-16 md:py-20 border-t border-[#D0D4C8]"
        >
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-10 lg:gap-16 items-center">
            <div>
              <span className="text-[14px] text-[#57772E] font-medium">Simple pricing</span>
              <h2 className="huts-h3 text-[#0C310A] mt-2">
                One membership. Every planning tool included.
              </h2>
              <p className="huts-p text-[#664A42] mt-4 max-w-[460px] leading-[1.65]">
                No enterprise tiers or surprise add-ons. Start modeling parcels and layouts
                today, and cancel whenever you&apos;ve locked in your plan.
              </p>
            </div>

            <div className="bg-[#FFFDF6] border border-[#D0D4C8] rounded-[24px] p-8 md:p-10 shadow-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-4 pb-6 border-b border-[#D0D4C8]">
                <div>
                  <span className="text-[13px] font-medium uppercase tracking-[0.06em] text-[#57772E]">
                    All TIE Tools Access
                  </span>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="font-serif text-[52px] leading-none text-[#0C310A]">
                      $29
                    </span>
                    <span className="text-[16px] text-[#664A42]">/ month</span>
                  </div>
                </div>
                <span className="px-3.5 py-1.5 rounded-full bg-[#CBE282]/50 text-[#0C310A] text-[12.5px] font-medium">
                  Cancel anytime
                </span>
              </div>

              <ul className="my-7 space-y-3.5">
                {PRICING_PERKS.map((perk) => (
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
                Get started
              </HutsButton>
            </div>
          </div>
        </section>

        {/* Section 3: #faqs (5 câu hỏi thường gặp) */}
        <section
          id="faqs"
          className="w-full px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] py-16 md:py-20 border-t border-[#D0D4C8]"
        >
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] gap-10 lg:gap-16 items-start">
            <div>
              <span className="text-[14px] text-[#57772E] font-medium">FAQs</span>
              <h2 className="huts-h3 text-[#0C310A] mt-2">Common questions.</h2>
            </div>

            <div>
              {TOOLS_FAQS.map((faq, idx) => {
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
                          <p className="huts-p pb-6 text-[#664A42] leading-[1.68]">
                            {faq.answer}
                          </p>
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
            Back to TIE.com
          </a>
          <a
            href="/legal/privacy-policy"
            onClick={(e) => handleSpaLink(e, '/legal/privacy-policy')}
            className="text-[#664A42] hover:text-[#0C310A] transition-colors no-underline"
          >
            Privacy Policy
          </a>
          <a
            href="/legal/terms-of-use"
            onClick={(e) => handleSpaLink(e, '/legal/terms-of-use')}
            className="text-[#664A42] hover:text-[#0C310A] transition-colors no-underline"
          >
            Terms of Use
          </a>
        </div>
      </footer>
    </div>
  );
};

export default ToolsLandingPage;
