import React, { useCallback, useState } from 'react';
import { ApiHttpError, apiClient } from '../../api/client';
import { FOOTER_SOLUTIONS, FOOTER_STANDARDS } from './footer/footerData';
import { FooterSocialLinks } from './footer/FooterSocialLinks';

export interface FooterProps {
  hasPreFooter?: boolean;
}

const SOLUTION_SLUG_ALIAS: Record<string, string> = {
  'income-property': 'investment-property',
};

const NEWSLETTER_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function resolveSolutionPath(rawSlug: string): string {
  const mapped = SOLUTION_SLUG_ALIAS[rawSlug] || rawSlug;
  return `/housing-solutions/${mapped}`;
}

function resolveStandardPath(rawSlug?: string): string {
  if (!rawSlug || rawSlug === 'what-is-a-standard') {
    return '/what-is-a-standard';
  }
  const clean = rawSlug === 'adu' ? 'adus' : rawSlug;
  return `/standards/${clean}`;
}

export const Footer: React.FC<FooterProps> = ({ hasPreFooter = true }) => {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<
    'idle' | 'submitting' | 'error' | 'subscribed' | 'already'
  >('idle');
  const [newsletterMessage, setNewsletterMessage] = useState('');

  const handleSpaNav = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, targetPath: string) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }
      e.preventDefault();
      if (typeof window === 'undefined') return;
      const currentClean = window.location.pathname.replace(/\/+$/, '') || '/';
      if (currentClean === targetPath) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      window.history.pushState({}, '', targetPath);
      window.dispatchEvent(new PopStateEvent('popstate'));
    },
    []
  );

  const handleNewsletterSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (newsletterStatus === 'submitting') return;
      const trimmed = newsletterEmail.trim().toLowerCase();
      if (!NEWSLETTER_EMAIL_REGEX.test(trimmed)) {
        setNewsletterStatus('error');
        setNewsletterMessage('Please enter a valid email address.');
        return;
      }
      setNewsletterStatus('submitting');
      setNewsletterMessage('');
      try {
        const res = await apiClient.subscribeNewsletter({
          email: trimmed,
          sourcePage:
            typeof window !== 'undefined' ? window.location.pathname || '/' : '/',
        });
        if (res.alreadySubscribed) {
          setNewsletterStatus('already');
          setNewsletterMessage("You're already subscribed to the TIE dispatch list.");
        } else {
          setNewsletterStatus('subscribed');
          setNewsletterMessage("Thanks for subscribing! You're on the TIE dispatch list.");
        }
        setNewsletterEmail('');
      } catch (err) {
        setNewsletterStatus('error');
        if (err instanceof ApiHttpError) {
          setNewsletterMessage(err.message || 'Please enter a valid email address.');
        } else {
          setNewsletterMessage('Unable to subscribe right now. Please try again shortly.');
        }
      }
    },
    [newsletterEmail, newsletterStatus]
  );

  const footerLinkClass =
    'font-sans text-[13px] md:text-[14px] font-normal text-[#FAF7ED]/90 hover:text-[#CFE87B] transition-colors block py-1 text-left no-underline';

  return (
    <footer className={`relative z-20 w-full ${hasPreFooter ? 'bg-transparent w-sock' : 'bg-[#FAF7ED]'}`}>
      <div className="footer-wrapper w-full bg-[#0C310A] text-[#FAF7ED] rounded-t-[24px] pt-16 md:pt-20 pb-8 px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] overflow-hidden">
        <div className="max-w-[1300px] mx-auto">
          {/* Main Footer Grid: Brand + CTA + Contact + Newsletter Left (Col-5) + 4 Menu Columns Right (Col-7) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 items-start gap-12 lg:gap-10 mb-16 md:mb-20">
            {/* Left Column: TIE Logo, Tagline, Get Started CTA, Contact & Newsletter */}
            <div className="lg:col-span-5 flex flex-col items-start gap-6 text-left">
              <div className="space-y-4">
                <a
                  href="/"
                  onClick={(e) => handleSpaNav(e, '/')}
                  className="font-sans font-black text-5xl md:text-[64px] tracking-tight leading-none text-[#FAF7ED] -mt-1 select-none cursor-pointer block hover:opacity-90 transition-opacity no-underline"
                >
                  TIE
                </a>
                <p className="font-sans text-[14px] md:text-[15px] leading-[1.6] text-[#FAF7ED]/80 max-w-[360px]">
                  Productized modular architecture and spatial intelligence to evaluate rural land and build lasting country homes.
                </p>
              </div>

              <a
                href="/get-started"
                onClick={(e) => handleSpaNav(e, '/get-started')}
                className="inline-flex items-center gap-2 rounded-full bg-[#D5E798] hover:bg-[#CBE282] text-[#0C310A] font-sans text-[14px] font-medium px-6 py-2.5 transition-colors no-underline"
              >
                <span>Get Started</span>
                <span aria-hidden="true">→</span>
              </a>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-[14px] font-sans">
                <a
                  href="mailto:hello@tie.com"
                  className="text-[#FAF7ED]/90 hover:text-[#CFE87B] transition-colors no-underline py-0.5"
                >
                  hello@tie.com
                </a>
                <a
                  href="/contact"
                  onClick={(e) => handleSpaNav(e, '/contact')}
                  className="text-[#FAF7ED]/90 hover:text-[#CFE87B] transition-colors no-underline py-0.5"
                >
                  For Partners
                </a>
              </div>

              {/* Newsletter Signup Form */}
              <div className="w-full max-w-[390px] pt-2">
                <label
                  htmlFor="footer-newsletter-email"
                  className="block font-sans text-[12px] font-medium text-[#CFE87B]/90 tracking-wide mb-2.5"
                >
                  Sign up for the newsletter
                </label>
                <form
                  onSubmit={handleNewsletterSubmit}
                  noValidate
                  className="flex flex-col sm:flex-row gap-2.5 w-full"
                >
                  <input
                    id="footer-newsletter-email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    value={newsletterEmail}
                    onChange={(e) => {
                      setNewsletterEmail(e.target.value);
                      if (newsletterStatus !== 'idle') {
                        setNewsletterStatus('idle');
                        setNewsletterMessage('');
                      }
                    }}
                    placeholder="you@example.com"
                    className="flex-1 min-w-0 rounded-full bg-[#FAF7ED]/10 border border-[#FAF7ED]/20 focus:border-[#D5E798] px-4 py-2.5 text-[14px] text-[#FAF7ED] placeholder:text-[#FAF7ED]/50 outline-none transition-colors select-text"
                  />
                  <button
                    type="submit"
                    disabled={newsletterStatus === 'submitting'}
                    className="rounded-full bg-[#D5E798] hover:bg-[#CBE282] disabled:opacity-65 text-[#0C310A] font-sans text-[14px] font-medium px-5 py-2.5 transition-colors cursor-pointer shrink-0"
                  >
                    {newsletterStatus === 'submitting' ? 'Saving...' : 'Subscribe'}
                  </button>
                </form>
                {newsletterStatus === 'error' && (
                  <p role="alert" className="mt-2 font-sans text-[12px] text-[#F5C2A3]">
                    {newsletterMessage || 'Please enter a valid email address.'}
                  </p>
                )}
                {(newsletterStatus === 'subscribed' || newsletterStatus === 'already') && (
                  <p role="status" className="mt-2 font-sans text-[12px] text-[#CFE87B]">
                    {newsletterMessage ||
                      "Thanks for subscribing! You're on the TIE dispatch list."}
                  </p>
                )}
              </div>
            </div>

            {/* Right: 4 High-Fidelity Categorized Menu Columns */}
            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-8 items-start text-left">
              {/* COLUMN 1: Housing Solutions (8 items) */}
              <div className="space-y-1">
                <h4 className="font-sans text-[12px] font-medium text-[#CFE87B]/85 tracking-wide mb-3">
                  Housing Solutions
                </h4>
                <ul className="space-y-0.5">
                  {FOOTER_SOLUTIONS.map((item) => {
                    const href = resolveSolutionPath(item.slug);
                    return (
                      <li key={item.slug}>
                        <a
                          href={href}
                          onClick={(e) => handleSpaNav(e, href)}
                          className={footerLinkClass}
                        >
                          {item.label}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* COLUMN 2: Standards (9 items) */}
              <div className="space-y-1">
                <h4 className="font-sans text-[12px] font-medium text-[#CFE87B]/85 tracking-wide mb-3">
                  Standards
                </h4>
                <ul className="space-y-0.5">
                  {FOOTER_STANDARDS.map((item) => {
                    const href = resolveStandardPath(item.slug);
                    return (
                      <li key={item.label}>
                        <a
                          href={href}
                          onClick={(e) => handleSpaNav(e, href)}
                          className={footerLinkClass}
                        >
                          {item.label}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* COLUMN 3: Company */}
              <div className="space-y-1">
                <h4 className="font-sans text-[12px] font-medium text-[#CFE87B]/85 tracking-wide mb-3">
                  Company
                </h4>
                <ul className="space-y-0.5">
                  <li>
                    <a
                      href="/the-tie-approach"
                      onClick={(e) => handleSpaNav(e, '/the-tie-approach')}
                      className={footerLinkClass}
                    >
                      The TIE Approach
                    </a>
                  </li>
                  <li>
                    <a
                      href="/our-services"
                      onClick={(e) => handleSpaNav(e, '/our-services')}
                      className={footerLinkClass}
                    >
                      Services
                    </a>
                  </li>
                  <li>
                    <a
                      href="/portfolio"
                      onClick={(e) => handleSpaNav(e, '/portfolio')}
                      className={footerLinkClass}
                    >
                      Portfolio
                    </a>
                  </li>
                  <li>
                    <a
                      href="/about"
                      onClick={(e) => handleSpaNav(e, '/about')}
                      className={footerLinkClass}
                    >
                      About
                    </a>
                  </li>
                  <li>
                    <a
                      href="/get-started"
                      onClick={(e) => handleSpaNav(e, '/get-started')}
                      className={footerLinkClass}
                    >
                      Get Started
                    </a>
                  </li>
                </ul>
              </div>

              {/* COLUMN 4: Resources (5 full SPA items) */}
              <div className="space-y-1">
                <h4 className="font-sans text-[12px] font-medium text-[#CFE87B]/85 tracking-wide mb-3">
                  Resources
                </h4>
                <ul className="space-y-0.5">
                  <li>
                    <a
                      href="/the-field-report"
                      onClick={(e) => handleSpaNav(e, '/the-field-report')}
                      className="font-sans text-[13px] md:text-[14px] font-normal text-[#FAF7ED]/90 hover:text-[#CFE87B] transition-colors py-1 text-left inline-flex items-center space-x-1.5 no-underline"
                    >
                      <span>The Field Report</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-[#CFE87B] animate-pulse" />
                    </a>
                  </li>
                  <li>
                    <a
                      href="/guides"
                      onClick={(e) => handleSpaNav(e, '/guides')}
                      className={footerLinkClass}
                    >
                      TIE Guides
                    </a>
                  </li>
                  <li>
                    <a
                      href="/developments"
                      onClick={(e) => handleSpaNav(e, '/developments')}
                      className={footerLinkClass}
                    >
                      Development Opportunities
                    </a>
                  </li>
                  <li>
                    <a
                      href="/tools"
                      onClick={(e) => handleSpaNav(e, '/tools')}
                      className={footerLinkClass}
                    >
                      TIE Tools
                    </a>
                  </li>
                  <li>
                    <a
                      href="/land-report"
                      onClick={(e) => handleSpaNav(e, '/land-report')}
                      className={footerLinkClass}
                    >
                      The Land Report
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Bottom Bar: Copyright & Terms Left + Social Pills Right */}
          <div className="pt-8 border-t border-[#FAF7ED]/10 grid grid-cols-1 md:grid-cols-12 items-center gap-6 text-[12px] text-[#FAF7ED]/75">
            <div className="md:col-span-5 flex flex-wrap items-center gap-6">
              <span className="font-sans">©2026 TIE</span>
              <div className="flex items-center gap-2 font-sans">
                <a
                  href="/legal/privacy-policy"
                  onClick={(e) => handleSpaNav(e, '/legal/privacy-policy')}
                  className="hover:text-[#CFE87B] transition-colors text-left no-underline text-[#FAF7ED]/75"
                >
                  Privacy Policy
                </a>
                <span className="text-[#FAF7ED]/30">/</span>
                <a
                  href="/legal/terms-of-use"
                  onClick={(e) => handleSpaNav(e, '/legal/terms-of-use')}
                  className="hover:text-[#CFE87B] transition-colors text-left no-underline text-[#FAF7ED]/75"
                >
                  Terms of Use
                </a>
              </div>
            </div>

            <div className="md:col-span-7 flex items-center gap-3 md:justify-end">
              <FooterSocialLinks />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
