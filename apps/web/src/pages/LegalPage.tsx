import React, { useCallback, useEffect, useMemo } from 'react';
import corePagesRaw from '../data/corePagesData.json';
import { PreFooterBanner } from '../components/home/PreFooterBanner';
import { Footer } from '../components/common/Footer';
import { useLocale } from '../i18n';
import { LEGAL_PAGE_VI } from '../i18n/aboutLegalVi';

export interface LegalPageProps {
  type: 'privacy' | 'terms';
}

interface LegalSpan {
  _type?: string;
  marks?: string[];
  text?: string;
}

interface LegalMarkDef {
  _key?: string;
  _type?: string;
  href?: string;
  url?: string;
}

interface LegalBlock {
  _type?: string;
  style?: string;
  listItem?: string;
  children?: LegalSpan[];
  markDefs?: LegalMarkDef[];
}

interface LegalDocument {
  id?: string;
  title?: string;
  slug?: string;
  legal?: LegalBlock[];
}

interface CorePagesLegalDataset {
  privacyPolicy: LegalDocument;
  termsOfUse: LegalDocument;
}

const corePagesData = corePagesRaw as unknown as CorePagesLegalDataset;

type GroupedLegalNode =
  | { kind: 'block'; block: LegalBlock }
  | { kind: 'bulletList'; items: LegalBlock[] };

function getBlockText(block?: LegalBlock): string {
  if (!block || !Array.isArray(block.children)) return '';
  return block.children.map((span) => span.text || '').join('');
}

function renderInlineEmailAwareText(text: string, keyPrefix: string): React.ReactNode {
  const emailRegex = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;
  const parts = text.split(emailRegex);
  if (parts.length === 1) return text;
  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <a
        key={`${keyPrefix}-email-${idx}`}
        href={`mailto:${part}`}
        className="text-[#57772E] underline underline-offset-4 hover:text-[#0C310A] transition-colors"
      >
        {part}
      </a>
    ) : (
      <React.Fragment key={`${keyPrefix}-txt-${idx}`}>{part}</React.Fragment>
    )
  );
}

function renderSpans(block: LegalBlock, blockIdx: number): React.ReactNode {
  const children = block.children || [];
  const markDefs = block.markDefs || [];
  const markMap = new Map<string, LegalMarkDef>();
  for (const def of markDefs) {
    if (def._key) markMap.set(def._key, def);
  }

  return children.map((span, sIdx) => {
    const rawText = span.text || '';
    if (!rawText) return null;

    const marks = span.marks || [];
    const linkDef = marks.map((m) => markMap.get(m)).find(Boolean);
    let node: React.ReactNode = linkDef
      ? rawText
      : renderInlineEmailAwareText(rawText, `b${blockIdx}-s${sIdx}`);

    if (marks.includes('strong')) {
      node = (
        <strong className="font-bold text-[#1E1414]">
          {node}
        </strong>
      );
    }
    if (marks.includes('em')) {
      node = <em>{node}</em>;
    }
    if (linkDef && (linkDef.href || linkDef.url)) {
      const href = linkDef.href || linkDef.url || '#';
      const isExternal = /^https?:\/\//i.test(href);
      node = (
        <a
          href={href}
          target={isExternal ? '_blank' : undefined}
          rel={isExternal ? 'noopener noreferrer' : undefined}
          className="text-[#57772E] underline underline-offset-4 hover:text-[#0C310A] transition-colors"
        >
          {node}
        </a>
      );
    }

    return <React.Fragment key={`b${blockIdx}-s${sIdx}`}>{node}</React.Fragment>;
  });
}

export const LegalPage: React.FC<LegalPageProps> = ({ type }) => {
  const { locale } = useLocale();
  const isVi = locale === 'vi';
  const doc =
    type === 'privacy' ? corePagesData.privacyPolicy : corePagesData.termsOfUse;

  useEffect(() => {
    document.title = isVi
      ? type === 'privacy'
        ? LEGAL_PAGE_VI.privacyDocTitle
        : LEGAL_PAGE_VI.termsDocTitle
      : type === 'privacy'
        ? 'Privacy Policy — TIE'
        : 'Terms of Use — TIE';
  }, [type, isVi]);

  const handleTabNavigate = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, targetPath: string) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }
      e.preventDefault();
      if (typeof window === 'undefined') return;
      const currentClean = window.location.pathname.replace(/\/+$/, '') || '/';
      if (currentClean === targetPath) return;
      window.history.pushState({}, '', targetPath);
      window.dispatchEvent(new PopStateEvent('popstate'));
    },
    []
  );

  const { headingTitle, groupedNodes } = useMemo(() => {
    const rawBlocks = (doc?.legal || []).filter(
      (b) => b && b._type === 'block' && getBlockText(b).trim().length > 0
    );

    const firstH1Index = rawBlocks.findIndex((b) => b.style === 'h1');
    const resolvedTitle =
      firstH1Index >= 0
        ? getBlockText(rawBlocks[firstH1Index]).trim()
        : type === 'privacy'
          ? 'Privacy Policy'
          : 'Terms of Use';

    const bodyBlocks = rawBlocks.filter((_, idx) => idx !== firstH1Index);

    const nodes: GroupedLegalNode[] = [];
    for (const block of bodyBlocks) {
      if (block.listItem === 'bullet') {
        const last = nodes[nodes.length - 1];
        if (last && last.kind === 'bulletList') {
          last.items.push(block);
        } else {
          nodes.push({ kind: 'bulletList', items: [block] });
        }
      } else {
        nodes.push({ kind: 'block', block });
      }
    }

    return {
      headingTitle: resolvedTitle,
      groupedNodes: nodes,
    };
  }, [doc, type]);

  return (
    <div className="bg-[#FAF7ED] text-[#1E1414] min-h-screen font-sans selection:bg-[#CBE282] selection:text-[#0C310A]">
      {/* Phần đầu trang + thanh chuyển nhanh giữa Privacy Policy & Terms of Use */}
      <header className="pt-[clamp(8.5rem,7rem+4vw,11rem)] pb-8 px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] max-w-[880px] mx-auto">
        <nav
          aria-label={isVi ? LEGAL_PAGE_VI.navAriaLabel : 'Legal documents'}
          className="inline-flex items-center p-1 rounded-full bg-[#F1ECE0] border border-[#D0D4C8] gap-1"
        >
          <a
            href="/legal/privacy-policy"
            onClick={(e) => handleTabNavigate(e, '/legal/privacy-policy')}
            aria-current={type === 'privacy' ? 'page' : undefined}
            className={`px-4 py-1.5 rounded-full text-[13.5px] font-sans transition-colors no-underline ${
              type === 'privacy'
                ? 'bg-[#0C310A] text-[#FAF7ED]'
                : 'text-[#664A42] hover:text-[#0C310A]'
            }`}
          >
            {isVi ? LEGAL_PAGE_VI.privacyTabLabel : 'Privacy Policy'}
          </a>
          <a
            href="/legal/terms-of-use"
            onClick={(e) => handleTabNavigate(e, '/legal/terms-of-use')}
            aria-current={type === 'terms' ? 'page' : undefined}
            className={`px-4 py-1.5 rounded-full text-[13.5px] font-sans transition-colors no-underline ${
              type === 'terms'
                ? 'bg-[#0C310A] text-[#FAF7ED]'
                : 'text-[#664A42] hover:text-[#0C310A]'
            }`}
          >
            {isVi ? LEGAL_PAGE_VI.termsTabLabel : 'Terms of Use'}
          </a>
        </nav>

        <h1 className="huts-h2 text-[#0C310A] mt-6">
          {isVi
            ? type === 'privacy'
              ? LEGAL_PAGE_VI.privacyHeading
              : LEGAL_PAGE_VI.termsHeading
            : headingTitle}
        </h1>
      </header>

      {/* Phần thân tài liệu pháp lý */}
      <article className="pb-[clamp(5rem,4rem+4vw,8rem)] px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] max-w-[880px] mx-auto">
        {isVi ? (
          (type === 'privacy'
            ? LEGAL_PAGE_VI.privacySections
            : LEGAL_PAGE_VI.termsSections
          ).map((section, sIdx) => (
            <section key={`vi-sec-${sIdx}`} className="mb-8 last:mb-0">
              <h3 className="huts-h4 mt-10 first:mt-2 mb-4 text-[#0C310A]">
                {section.heading}
              </h3>
              {section.paragraphs.map((para, pIdx) => (
                <p
                  key={`vi-p-${sIdx}-${pIdx}`}
                  className="huts-p mb-4 leading-[1.75] text-[#664A42]"
                >
                  {para}
                </p>
              ))}
              {section.bullets && section.bullets.length > 0 && (
                <ul className="my-5 flex flex-col gap-y-2.5 pl-5 list-none">
                  {section.bullets.map((item, bIdx) => (
                    <li
                      key={`vi-li-${sIdx}-${bIdx}`}
                      className="relative huts-p leading-[1.7] text-[#664A42] pl-1"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute -left-5 top-0 text-[#57772E] select-none font-sans"
                      >
                        →
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))
        ) : (
          groupedNodes.map((node, idx) => {
            if (node.kind === 'bulletList') {
              return (
                <ul
                  key={`ul-${idx}`}
                  className="my-5 flex flex-col gap-y-2.5 pl-5 list-none"
                >
                  {node.items.map((itemBlock, itemIdx) => (
                    <li
                      key={`li-${idx}-${itemIdx}`}
                      className="relative huts-p leading-[1.7] text-[#664A42] pl-1"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute -left-5 top-0 text-[#57772E] select-none font-sans"
                      >
                        →
                      </span>
                      {renderSpans(itemBlock, idx * 100 + itemIdx)}
                    </li>
                  ))}
                </ul>
              );
            }

            const { block } = node;
            if (block.style === 'h3') {
              return (
                <h3
                  key={`h3-${idx}`}
                  className="huts-h4 mt-12 mb-4 text-[#0C310A]"
                >
                  {renderSpans(block, idx)}
                </h3>
              );
            }

            if (block.style === 'h4') {
              return (
                <h4
                  key={`h4-${idx}`}
                  className="huts-h5 mt-10 mb-3 text-[#0C310A]"
                >
                  {renderSpans(block, idx)}
                </h4>
              );
            }

            return (
              <p
                key={`p-${idx}`}
                className="huts-p mb-4 leading-[1.75] text-[#664A42]"
              >
                {renderSpans(block, idx)}
              </p>
            );
          })
        )}
      </article>

      {/* Cuối trang chuẩn HUTS */}
      <div className="relative z-20">
        <PreFooterBanner />
        <Footer hasPreFooter />
      </div>
    </div>
  );
};

export default LegalPage;
