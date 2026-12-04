import React, { useCallback } from 'react';
import { FOOTER_SOLUTIONS, FOOTER_STANDARDS } from './footer/footerData';
import { FooterSocialLinks } from './footer/FooterSocialLinks';

export interface FooterProps {
  hasPreFooter?: boolean;
}

const SOLUTION_SLUG_ALIAS: Record<string, string> = {
  'income-property': 'investment-property',
};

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

  const footerLinkClass =
    'font-sans text-[13px] md:text-[14px] font-normal text-[#FAF7ED]/90 hover:text-[#CFE87B] transition-colors block py-1 text-left no-underline';

  return (
    <footer className={`relative z-20 w-full ${hasPreFooter ? 'bg-transparent w-sock' : 'bg-[#FAF7ED]'}`}>
      <div className="footer-wrapper w-full bg-[#0C310A] text-[#FAF7ED] rounded-t-[24px] pt-14 pb-10 px-8 md:px-16 overflow-hidden select-none">
        <div className="max-w-[1240px] mx-auto">
          {/* Main Footer Grid: Logo Left (Col-4) + 4 Menu Columns Right (Col-8) */}
          <div className="grid grid-cols-1 md:grid-cols-12 items-start gap-10 mb-14">
            {/* Left Column: TIE Logo aligned with the top of menu columns */}
            <div className="md:col-span-4 flex items-start">
              <a
                href="/"
                onClick={(e) => handleSpaNav(e, '/')}
                className="font-sans font-black text-5xl md:text-[64px] tracking-tight leading-none text-[#FAF7ED] -mt-1 select-none cursor-pointer block hover:opacity-90 transition-opacity no-underline"
              >
                TIE
              </a>
            </div>

            {/* Right: 4 High-Fidelity Categorized Menu Columns */}
            <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-8 items-start text-left">
              {/* COLUMN 1: Housing Solutions (8 items) */}
              <div className="space-y-1">
                <h4 className="font-sans text-[12px] font-medium text-[#CFE87B]/80 tracking-wide mb-3">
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
                <h4 className="font-sans text-[12px] font-medium text-[#CFE87B]/80 tracking-wide mb-3">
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
                <h4 className="font-sans text-[12px] font-medium text-[#CFE87B]/80 tracking-wide mb-3">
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

              {/* COLUMN 4: Resources & Contact */}
              <div className="space-y-5">
                <div className="space-y-1">
                  <h4 className="font-sans text-[12px] font-medium text-[#CFE87B]/80 tracking-wide mb-3">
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
                  </ul>
                </div>

                <div className="space-y-1">
                  <h4 className="font-sans text-[12px] font-medium text-[#CFE87B]/80 tracking-wide mb-3">
                    Contact
                  </h4>
                  <ul className="space-y-0.5">
                    <li>
                      <a href="mailto:hello@tie.com" className={footerLinkClass}>
                        hello@tie.com
                      </a>
                    </li>
                    <li>
                      <a
                        href="/contact"
                        onClick={(e) => handleSpaNav(e, '/contact')}
                        className={footerLinkClass}
                      >
                        For Partners
                      </a>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Bar: Copyright & Terms Left + Social Pills Right */}
          <div className="pt-6 border-t border-[#FAF7ED]/10 grid grid-cols-1 md:grid-cols-12 items-center gap-6 text-[12px] text-[#FAF7ED]/70">
            <div className="md:col-span-4 flex items-center gap-6">
              <span className="font-sans">©2026 TIE</span>
              <div className="flex items-center gap-2 font-sans">
                <a
                  href="/legal/privacy-policy"
                  onClick={(e) => handleSpaNav(e, '/legal/privacy-policy')}
                  className="hover:text-[#CFE87B] transition-colors text-left no-underline text-[#FAF7ED]/70"
                >
                  Privacy Policy
                </a>
                <span className="text-[#FAF7ED]/30">/</span>
                <a
                  href="/legal/terms-of-use"
                  onClick={(e) => handleSpaNav(e, '/legal/terms-of-use')}
                  className="hover:text-[#CFE87B] transition-colors text-left no-underline text-[#FAF7ED]/70"
                >
                  Terms of Use
                </a>
              </div>
            </div>

            <div className="md:col-span-8 flex items-center gap-3">
              <FooterSocialLinks />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
