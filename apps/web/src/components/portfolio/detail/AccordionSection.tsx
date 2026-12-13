import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Locale } from '../../../i18n';
import { renderBlockText } from './PortableTextRenderer';
import type { AccordionModule, AdjacentSpacingMode } from './types';
import {
  AutoPauseVideo,
  buildSanityImageUrl,
  getMediaPosterUrl,
  hasNonEmptyBlockText,
  MEDIA_RADIUS_CLASS,
  resolveMediaHasContent,
  SECTION_PADDING_BOTTOM,
  SECTION_PADDING_X,
  SECTION_TOP_PADDING,
  SingleMediaElement,
} from './utils';

export const AccordionSection: React.FC<{
  module: AccordionModule;
  spacing: AdjacentSpacingMode;
  locale: Locale;
}> = ({ module, spacing, locale }) => {
  const rows = module.rows || [];
  const hasMedia = module.wMedia !== false;
  const [activeIndex, setActiveIndex] = useState<number>(() => (hasMedia ? 0 : -1));
  const [lastMediaIndex, setLastMediaIndex] = useState<number>(0);

  if (rows.length === 0) return null;

  const isMultiMedia = Boolean(module.multiMedia);

  const handleToggle = (idx: number) => {
    setLastMediaIndex(idx);
    setActiveIndex((prev) => (prev === idx ? -1 : idx));
  };

  const renderDesktopMedia = () => {
    if (!hasMedia) return null;
    if (isMultiMedia) {
      const rowMedias = rows.map((row) =>
        resolveMediaHasContent(row.rowMedia) ? row.rowMedia : module.mainMedia
      );
      const validIndex = rowMedias.findIndex(resolveMediaHasContent);
      if (validIndex === -1) return null;

      return (
        <div
          className={`hidden min-[940px]:block aspect-[1670/1096] ${MEDIA_RADIUS_CLASS} relative bg-[#E9E4D4]`}
        >
          {rowMedias.map((media, idx) => {
            if (!media || !resolveMediaHasContent(media)) return null;
            const visibleIdx =
              activeIndex >= 0
                ? activeIndex
                : lastMediaIndex >= 0
                  ? lastMediaIndex
                  : validIndex;
            const isVisibleMedia = visibleIdx === idx;
            const isPlayingVideo = activeIndex === idx;

            return (
              <div
                key={idx}
                className={`absolute inset-0 w-full h-full transition-opacity duration-350 ${
                  isVisibleMedia ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                }`}
              >
                {media.mediaType === 'video' && media.video?.asset?.url ? (
                  <AutoPauseVideo
                    src={media.video.asset.url}
                    poster={getMediaPosterUrl(media, 1200)}
                    ariaLabel={media.caption || rows[idx]?.headline || ''}
                    active={isPlayingVideo}
                    className="w-full h-full object-cover block"
                  />
                ) : media.image?.asset?.url ? (
                  <img
                    src={buildSanityImageUrl(media.image.asset.url, 1200, 85)}
                    alt={media.caption || rows[idx]?.headline || ''}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover block"
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      );
    }

    const mainMedia =
      module.mainMedia || rows.find((r) => resolveMediaHasContent(r.rowMedia))?.rowMedia;
    if (!mainMedia || !resolveMediaHasContent(mainMedia)) return null;

    const isVideoMain = mainMedia.mediaType === 'video' && Boolean(mainMedia.video?.asset?.url);

    return (
      <div
        className={`${MEDIA_RADIUS_CLASS} relative bg-[#E9E4D4] ${
          isVideoMain ? 'aspect-video' : ''
        }`}
      >
        {isVideoMain && mainMedia.video?.asset?.url ? (
          <AutoPauseVideo
            src={mainMedia.video.asset.url}
            poster={getMediaPosterUrl(mainMedia, 1200)}
            ariaLabel={mainMedia.caption || 'Project feature video'}
            className="w-full h-full object-cover block"
          />
        ) : mainMedia.image?.asset?.url ? (
          <img
            src={buildSanityImageUrl(mainMedia.image.asset.url, 1200, 85)}
            alt={mainMedia.caption || ''}
            loading="lazy"
            decoding="async"
            className="w-full h-auto block object-cover"
          />
        ) : null}
      </div>
    );
  };

  const accordionRowsList = (
    <div className="accordion-wrapper">
      {rows.map((row, idx) => {
        const isActive = activeIndex === idx;
        const mobileMedia =
          hasMedia && isMultiMedia
            ? resolveMediaHasContent(row.rowMedia)
              ? row.rowMedia
              : module.mainMedia
            : undefined;

        return (
          <div
            key={idx}
            className={`row border-t border-[#D0D4C8] last:border-b transition-colors ${
              isActive ? 'border-b border-b-[#57772E]' : ''
            }`}
          >
            <button
              type="button"
              onClick={() => handleToggle(idx)}
              aria-expanded={isActive}
              className="accordion-tab w-full flex items-center justify-between gap-4 py-[clamp(1rem,0.823944rem+0.751174vw,1.5rem)] text-left cursor-pointer"
            >
              <h6
                className={`huts-p transition-colors duration-200 ${
                  isActive ? '!text-[#57772E]' : '!text-[#0C310A]'
                }`}
              >
                {row.headline}
              </h6>
              <svg
                width="13"
                height="14"
                viewBox="0 0 13 14"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                className={`shrink-0 transition-transform duration-200 ${
                  isActive ? 'rotate-45 text-[#57772E]' : 'rotate-0 text-[#1E1414]'
                }`}
              >
                <path
                  d="M7.62657 6.0558L12.9996 6.0558V7.9728L7.62657 7.9728L7.62657 13.5348H5.68257L5.68257 7.9728H0.30957L0.30957 6.0558H5.68257V0.466797L7.62657 0.466797V6.0558Z"
                  fill="currentColor"
                />
              </svg>
            </button>

            <AnimatePresence initial={false}>
              {isActive && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: [0.33, 1, 0.68, 1] }}
                  className="overflow-hidden"
                >
                  <div className="pb-[clamp(1rem,0.823944rem+0.751174vw,1.5rem)]">
                    {mobileMedia && resolveMediaHasContent(mobileMedia) && (
                      <div
                        className={`min-[940px]:hidden mb-4 aspect-[16/10] ${MEDIA_RADIUS_CLASS} bg-[#E9E4D4]`}
                      >
                        <SingleMediaElement
                          media={mobileMedia}
                          altFallback={row.headline || ''}
                        />
                      </div>
                    )}
                    {renderBlockText(row.blockText, { locale })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );

  if (!hasMedia) {
    return (
      <section
        className={`accordion ${SECTION_TOP_PADDING[spacing]} ${SECTION_PADDING_BOTTOM} ${SECTION_PADDING_X}`}
      >
        <div className="min-[940px]:flex justify-between items-start gap-12">
          <div className="header w-full min-[940px]:w-[34%] shrink-0 mb-8 min-[940px]:mb-0">
            {hasNonEmptyBlockText(module.blockText) &&
              renderBlockText(module.blockText, { locale })}
          </div>
          <div className="w-full min-[940px]:w-[58%]">{accordionRowsList}</div>
        </div>
      </section>
    );
  }

  return (
    <section
      className={`accordion w-media ${isMultiMedia ? 'w-multi-media' : ''} ${SECTION_TOP_PADDING[spacing]} ${SECTION_PADDING_BOTTOM} ${SECTION_PADDING_X}`}
    >
      {hasNonEmptyBlockText(module.blockText) && (
        <div className="mb-12 md:mb-16 max-w-[460px]">
          {renderBlockText(module.blockText, { locale })}
        </div>
      )}

      <div className="grid grid-cols-1 min-[940px]:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] gap-y-10 min-[940px]:gap-x-[clamp(3rem,7.5vw,6rem)] items-start">
        {renderDesktopMedia()}
        {accordionRowsList}
      </div>
    </section>
  );
};
