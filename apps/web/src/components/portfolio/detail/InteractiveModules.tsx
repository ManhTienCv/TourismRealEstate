import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import portfolioIndexRaw from '../../../data/portfolioIndex.json';
import type { Locale } from '../../../i18n';
import { HutsButton } from '../../common/HutsButton';
import { PortfolioProjectCard } from '../PortfolioProjectCard';
import type { PortfolioIndexData, PortfolioProjectItem } from '../types';
import { renderBlockText } from './PortableTextRenderer';
import type {
  AdjacentSpacingMode,
  BackAndForthModule,
  CardsAcrossItem,
  CardsAcrossModule,
  SanityMedia,
  StatsModule,
} from './types';
import {
  hasNonEmptyBlockText,
  MEDIA_RADIUS_CLASS,
  navigateSpa,
  normalizeInternalPath,
  resolveMediaHasContent,
  SECTION_PADDING_BOTTOM,
  SECTION_PADDING_X,
  SECTION_TOP_PADDING,
  SingleMediaElement,
  translateStructuralText,
} from './utils';

const PORTFOLIO_INDEX = portfolioIndexRaw as PortfolioIndexData;

const BackAndForthMultimediaDeck: React.FC<{ elements: SanityMedia[] }> = ({ elements }) => {
  const [activeIndex, setActiveIndex] = useState(0);

  const cycleNext = () => {
    setActiveIndex((prev) => (prev + 1) % elements.length);
  };

  return (
    <button
      type="button"
      onClick={cycleNext}
      aria-label={`Cycle photo (${activeIndex + 1} of ${elements.length})`}
      className="relative w-full h-full block cursor-pointer text-left focus:outline-none group"
    >
      {elements.map((el, idx) => {
        const isCurrent = idx === activeIndex;
        return (
          <motion.div
            key={idx}
            initial={false}
            animate={{
              opacity: isCurrent ? 1 : 0,
              scale: isCurrent ? 1 : 1.03,
            }}
            transition={{ duration: 0.4, ease: [0.33, 1, 0.68, 1] }}
            className={`absolute inset-0 w-full h-full ${isCurrent ? 'z-10' : 'z-0 pointer-events-none'}`}
          >
            <SingleMediaElement media={el} />
          </motion.div>
        );
      })}
      <span className="pointer-events-none absolute bottom-4 right-4 z-20 px-3 py-1 rounded-full bg-[#1E1414]/65 backdrop-blur-md text-[#FFFDF6] text-xs font-sans tracking-wide transition-transform duration-200 group-hover:scale-105">
        {activeIndex + 1} / {elements.length}
      </span>
    </button>
  );
};

export const BackAndForthSection: React.FC<{
  module: BackAndForthModule;
  spacing: AdjacentSpacingMode;
  locale: Locale;
}> = ({ module, spacing, locale }) => {
  const isMediaRight = module.mediaSide === 'right';
  const multimediaElements = (module.elements || []).filter(resolveMediaHasContent);
  const singleElement = resolveMediaHasContent(module.element)
    ? module.element
    : multimediaElements[0];

  const hasMultimediaDeck = Boolean(module.multimedia && multimediaElements.length > 1);

  return (
    <section
      className={`back-and-forth ${SECTION_TOP_PADDING[spacing]} ${SECTION_PADDING_BOTTOM} ${SECTION_PADDING_X}`}
    >
      <div className="grid grid-cols-1 min-[940px]:grid-cols-2 items-center gap-10 min-[940px]:gap-[clamp(6rem,-5.28rem+19.2vw,12rem)]">
        <div
          className={`${isMediaRight ? 'min-[940px]:order-2' : 'min-[940px]:order-1'} aspect-square w-full ${MEDIA_RADIUS_CLASS} bg-[#E9E4D4] relative`}
        >
          {hasMultimediaDeck ? (
            <BackAndForthMultimediaDeck elements={multimediaElements} />
          ) : singleElement ? (
            <SingleMediaElement media={singleElement} />
          ) : null}
        </div>

        <div
          className={`${
            isMediaRight ? 'min-[940px]:order-1 min-[940px]:ml-[8.33%]' : 'min-[940px]:order-2'
          } max-w-[33.75rem]`}
        >
          {renderBlockText(module.blockText, { locale })}
        </div>
      </div>
    </section>
  );
};

export const StatsSection: React.FC<{
  module: StatsModule;
  spacing: AdjacentSpacingMode;
  locale: Locale;
}> = ({ module, spacing, locale }) => {
  const stats = module.stats || [];
  if (stats.length === 0) return null;

  const isOffset = module.layout === 'offset';
  const translatedLabel = translateStructuralText(module.label, locale);

  return (
    <section
      className={`stats ${SECTION_TOP_PADDING[spacing]} ${SECTION_PADDING_BOTTOM} ${SECTION_PADDING_X}`}
    >
      {isOffset ? (
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,3fr)_minmax(0,9fr)] gap-y-6 gap-x-12 items-start">
          <div>
            {translatedLabel && <p className="label huts-p !text-[#57772E]">{translatedLabel}</p>}
          </div>
          <div className="stats-wrapper relative grid grid-cols-1 md:grid-cols-2 gap-x-12 pt-6">
            <span
              aria-hidden="true"
              className="hidden md:block absolute top-6 left-1/2 -translate-x-1/2 w-[1px] h-[calc(100%-1.5rem)] bg-[#D0D4C8]"
            />
            {stats.map((stat, idx) => (
              <div
                key={idx}
                className="stat min-h-[24dvh] md:min-h-[35dvh] py-[clamp(2.75rem,2.22183rem+2.25352vw,4.25rem)] flex flex-col justify-end items-start border-b border-[#D0D4C8] md:border-b-0 last:border-b-0"
              >
                <p className="font-serif font-normal text-[#0C310A] text-[clamp(4.75rem,3.16549rem+6.76056vw,9.25rem)] leading-none whitespace-nowrap mb-4">
                  {stat.headline}
                </p>
                <p className="huts-p">{stat.text}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          {translatedLabel && (
            <p className="label huts-p !text-[#57772E] border-b border-[#D0D4C8] pb-8">
              {translatedLabel}
            </p>
          )}
          <div className="stats-wrapper relative grid grid-cols-1 md:grid-cols-2 gap-x-12 pt-6">
            <span
              aria-hidden="true"
              className="hidden md:block absolute top-6 left-1/2 -translate-x-1/2 w-[1px] h-[calc(100%-1.5rem)] bg-[#D0D4C8]"
            />
            {stats.map((stat, idx) => (
              <div
                key={idx}
                className="stat min-h-[24dvh] md:min-h-[35dvh] py-[clamp(2.75rem,2.22183rem+2.25352vw,4.25rem)] flex flex-col justify-end items-start border-b border-[#D0D4C8] md:border-b-0 last:border-b-0"
              >
                <p className="font-serif font-normal text-[#0C310A] text-[clamp(4.75rem,3.16549rem+6.76056vw,9.25rem)] leading-none whitespace-nowrap mb-4">
                  {stat.headline}
                </p>
                <p className="huts-p">{stat.text}</p>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
};

function resolveCardProject(card: CardsAcrossItem): PortfolioProjectItem | undefined {
  const refId = card._ref;
  const resolvedSlug = card.resolved?.slug
    ?.replace(/^\/portfolio\//, '')
    .replace(/^\/+|\/+$/g, '');

  return PORTFOLIO_INDEX.projects.find((proj) => {
    if (refId && proj.id === refId) return true;
    if (resolvedSlug && proj.slug === resolvedSlug) return true;
    return false;
  });
}

export const CardsAcrossSection: React.FC<{
  module: CardsAcrossModule;
  spacing: AdjacentSpacingMode;
  locale: Locale;
}> = ({ module, spacing, locale }) => {
  const matchedProjects = useMemo(() => {
    const seenIds = new Set<string>();
    const results: PortfolioProjectItem[] = [];
    for (const card of module.cards || []) {
      const proj = resolveCardProject(card);
      if (proj && !seenIds.has(proj.id)) {
        seenIds.add(proj.id);
        results.push(proj);
      }
    }
    return results;
  }, [module.cards]);

  if (matchedProjects.length === 0) return null;

  const ctaUrl = normalizeInternalPath(
    module.cta?.url || module.cta?.entry?.resolved?.slug || '/portfolio'
  );
  const ctaLabel = translateStructuralText(module.cta?.text || 'All Projects', locale);

  return (
    <section
      className={`cards-across ${SECTION_TOP_PADDING[spacing]} ${SECTION_PADDING_BOTTOM} ${SECTION_PADDING_X}`}
    >
      <div className="flex flex-col gap-y-[clamp(2.5rem,2rem+2vw,3.5rem)]">
        {hasNonEmptyBlockText(module.blockText) && (
          <div>{renderBlockText(module.blockText, { locale })}</div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-[clamp(1rem,0.751174vw+0.823944rem,1.5rem)]">
          {matchedProjects.map((project) => (
            <PortfolioProjectCard key={project.id} project={project} />
          ))}
        </div>

        <div className="flex justify-center">
          <HutsButton
            variant="primary"
            withArrow
            href={ctaUrl}
            className="mx-auto"
            onClick={(e) => {
              if (ctaUrl.startsWith('/')) {
                e.preventDefault();
                navigateSpa(ctaUrl);
              }
            }}
          >
            {ctaLabel}
          </HutsButton>
        </div>
      </div>
    </section>
  );
};
