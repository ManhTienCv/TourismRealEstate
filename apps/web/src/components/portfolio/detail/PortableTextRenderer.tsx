import React from 'react';
import type { Locale } from '../../../i18n';
import { HutsButton } from '../../common/HutsButton';
import type {
  PortableTextBlock,
  PortableTextItem,
  PortableTextMarkDef,
} from './types';
import {
  BLOCK_MARGIN_BOTTOM,
  navigateSpa,
  normalizeInternalPath,
  translateStructuralText,
} from './utils';

const STANDARD_PORTABLE_MARKS = new Set([
  'strong',
  'b',
  'em',
  'i',
  'underline',
  'strike-through',
  'code',
]);

function buildBlockMarkDefMap(block: PortableTextBlock): Map<string, PortableTextMarkDef> {
  const map = new Map<string, PortableTextMarkDef>();
  const markDefs = block.markDefs || [];
  if (markDefs.length === 0) return map;

  const customOrder: string[] = [];
  for (const child of block.children || []) {
    for (const mark of child.marks || []) {
      if (!STANDARD_PORTABLE_MARKS.has(mark) && !customOrder.includes(mark)) {
        customOrder.push(mark);
      }
    }
  }

  for (let i = 0; i < customOrder.length; i++) {
    const markKey = customOrder[i];
    const keyed = markDefs.find((d) => d._key && d._key === markKey);
    if (keyed) {
      map.set(markKey, keyed);
    } else if (i < markDefs.length) {
      map.set(markKey, markDefs[i]);
    }
  }

  return map;
}

function renderSpanMarks(block: PortableTextBlock): React.ReactNode {
  const markDefMap = buildBlockMarkDefMap(block);
  const children = block.children || [];

  return children.map((span, idx) => {
    let node: React.ReactNode = span.text || '';
    const marks = span.marks || [];

    for (const mark of marks) {
      if (mark === 'strong' || mark === 'b') {
        node = <strong className="font-bold">{node}</strong>;
        continue;
      }
      if (mark === 'em' || mark === 'i') {
        node = <em className="italic">{node}</em>;
        continue;
      }
      if (mark === 'underline') {
        node = <span className="underline">{node}</span>;
        continue;
      }

      const def = markDefMap.get(mark) as
        | (PortableTextMarkDef & { entry?: { resolved?: { slug?: string } } })
        | undefined;
      const rawHref = def?.href || def?.url || def?.entry?.resolved?.slug;
      if (def && rawHref) {
        const isInternal = rawHref.startsWith('/');
        const isExternalHttp = /^https?:\/\//i.test(rawHref);
        const href = isInternal ? normalizeInternalPath(rawHref) : rawHref;

        node = (
          <a
            href={href}
            target={isExternalHttp ? '_blank' : undefined}
            rel={isExternalHttp ? 'noopener noreferrer' : undefined}
            onClick={
              isInternal
                ? (e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                      return;
                    }
                    e.preventDefault();
                    navigateSpa(href);
                  }
                : undefined
            }
            className="underline underline-offset-2 transition-colors hover:text-[#57772E] hover:no-underline"
          >
            {node}
          </a>
        );
      }
    }

    return <React.Fragment key={span._key || idx}>{node}</React.Fragment>;
  });
}

function getBlockClassName(style: string | undefined): string {
  switch (style) {
    case 'label':
      return `huts-p !text-[#57772E] ${BLOCK_MARGIN_BOTTOM}`;
    case 'h3':
      return `huts-h3 ${BLOCK_MARGIN_BOTTOM}`;
    case 'h4':
      return `huts-h4 ${BLOCK_MARGIN_BOTTOM}`;
    case 'h5':
      return `huts-h5 ${BLOCK_MARGIN_BOTTOM}`;
    case 'largeText':
      return `huts-p-large ${BLOCK_MARGIN_BOTTOM}`;
    case 'normal':
    default:
      return `huts-p ${BLOCK_MARGIN_BOTTOM}`;
  }
}

export interface RenderBlockTextOptions {
  skipDataTable?: boolean;
  paragraphClassName?: string;
  locale?: Locale;
}

export function renderBlockText(
  blocks?: PortableTextItem[],
  options: RenderBlockTextOptions = {}
): React.ReactNode {
  if (!blocks || blocks.length === 0) return null;

  const elements: React.ReactNode[] = [];
  let bulletBuffer: PortableTextBlock[] = [];

  const flushBulletBuffer = (keyPrefix: string) => {
    if (bulletBuffer.length === 0) return;
    const listItems = bulletBuffer;
    bulletBuffer = [];
    elements.push(
      <ul key={keyPrefix} className={`space-y-2.5 ${BLOCK_MARGIN_BOTTOM}`}>
        {listItems.map((item, idx) => (
          <li key={item._key || `${keyPrefix}-li-${idx}`} className="flex items-start gap-2.5">
            <svg
              width="9"
              height="12"
              viewBox="0 0 9 12"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="shrink-0 mt-[0.3em]"
            >
              <path
                d="M0 6H7.5M4.2 2L7.8 6L4.2 10"
                stroke="#57772E"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className={options.paragraphClassName || 'huts-p'}>
              {renderSpanMarks(item)}
            </span>
          </li>
        ))}
      </ul>
    );
  };

  blocks.forEach((item, index) => {
    if (item._type === 'dataTable') {
      if (options.skipDataTable) return;
      flushBulletBuffer(`ul-before-${index}`);
      if (!item.rows || item.rows.length === 0) return;
      elements.push(
        <div key={item._key || `dt-${index}`} className={BLOCK_MARGIN_BOTTOM}>
          {item.rows.map((row, rowIdx) => (
            <div
              key={row._key || rowIdx}
              className="grid grid-cols-2 gap-x-[clamp(1rem,0.751174vw+0.823944rem,1.5rem)] py-4 min-[940px]:py-6 border-t border-[#D0D4C8] last:border-b"
            >
              <span className="huts-p opacity-50">
                {translateStructuralText(row.label, options.locale)}
              </span>
              <span className="huts-p">{translateStructuralText(row.text, options.locale)}</span>
            </div>
          ))}
        </div>
      );
      return;
    }

    if (item._type === 'button') {
      flushBulletBuffer(`ul-before-${index}`);
      const rawUrl = item.url || item.entry?.resolved?.slug || '/portfolio';
      const isInternal = rawUrl.startsWith('/');
      const isExternalHttp = /^https?:\/\//i.test(rawUrl);
      const href = isInternal ? normalizeInternalPath(rawUrl) : rawUrl;

      if (item.textLink) {
        elements.push(
          <div key={item._key || `btn-${index}`} className={`pt-2 ${BLOCK_MARGIN_BOTTOM}`}>
            <a
              href={href}
              target={isExternalHttp ? '_blank' : undefined}
              rel={isExternalHttp ? 'noopener noreferrer' : undefined}
              onClick={
                isInternal
                  ? (e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                        return;
                      }
                      e.preventDefault();
                      navigateSpa(href);
                    }
                  : undefined
              }
              className="group inline-flex items-center gap-2 font-sans text-[14px] leading-[1.4] text-[#0C310A] hover:text-[#57772E] transition-colors cursor-pointer no-underline"
            >
              <span>
                {translateStructuralText(item.text || 'Learn More', options.locale)}
              </span>
              <svg
                width="13"
                height="12"
                viewBox="0 0 19 18"
                fill="none"
                aria-hidden="true"
                className="shrink-0 transition-transform duration-200 group-hover:-rotate-45"
              >
                <path d="M0 8.99805H16.7802" stroke="currentColor" strokeWidth="1.8" />
                <path
                  d="M11.0684 17.7976C11.0684 12.77 14.3032 8.99938 18.0001 8.99938C15.6895 8.41283 11.0684 5.83203 11.0684 0.201172"
                  stroke="currentColor"
                  strokeWidth="1.8"
                />
              </svg>
            </a>
          </div>
        );
        return;
      }

      elements.push(
        <div key={item._key || `btn-${index}`} className={`pt-2 ${BLOCK_MARGIN_BOTTOM}`}>
          <HutsButton
            withArrow
            href={href}
            target={isExternalHttp ? '_blank' : undefined}
            rel={isExternalHttp ? 'noopener noreferrer' : undefined}
            onClick={
              isInternal
                ? (e) => {
                    e.preventDefault();
                    navigateSpa(href);
                  }
                : undefined
            }
          >
            {translateStructuralText(item.text || 'Learn More', options.locale)}
          </HutsButton>
        </div>
      );
      return;
    }

    const rawText = (item.children || []).map((c) => c.text || '').join('');
    if (rawText.trim().length === 0) return;

    if (item.listItem === 'bullet') {
      bulletBuffer.push(item);
      return;
    }

    flushBulletBuffer(`ul-before-${index}`);

    const className =
      item.style === 'normal' && options.paragraphClassName
        ? `${options.paragraphClassName} ${BLOCK_MARGIN_BOTTOM}`
        : getBlockClassName(item.style);
    const key = item._key || `block-${index}`;
    const hasNoCustomMarks =
      (item.children || []).length === 1 &&
      (item.children?.[0]?.marks || []).length === 0 &&
      (item.markDefs || []).length === 0;
    const isStructuralHeading =
      hasNoCustomMarks &&
      (item.style === 'label' || item.style === 'h3' || item.style === 'h4');
    const content = isStructuralHeading
      ? translateStructuralText(rawText, options.locale)
      : renderSpanMarks(item);

    switch (item.style) {
      case 'h3':
        elements.push(
          <h3 key={key} className={className}>
            {content}
          </h3>
        );
        break;
      case 'h4':
        elements.push(
          <h4 key={key} className={className}>
            {content}
          </h4>
        );
        break;
      case 'h5':
        elements.push(
          <h5 key={key} className={className}>
            {content}
          </h5>
        );
        break;
      case 'label':
      case 'largeText':
      case 'normal':
      default:
        elements.push(
          <p key={key} className={className}>
            {content}
          </p>
        );
        break;
    }
  });

  flushBulletBuffer('ul-end');
  return elements;
}
