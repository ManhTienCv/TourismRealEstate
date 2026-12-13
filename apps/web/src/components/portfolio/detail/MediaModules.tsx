import React, { useMemo, useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import type { Locale } from '../../../i18n';
import { renderBlockText } from './PortableTextRenderer';
import type {
  AdjacentSpacingMode,
  FullWidthMediaModule,
  ImageGridItem,
  ImageGridModule,
  PortableTextDataTable,
  TextBlockModule,
} from './types';
import {
  AutoPauseVideo,
  buildSanityImageUrl,
  getMediaPosterUrl,
  hasNonEmptyBlockText,
  MEDIA_RADIUS_CLASS,
  SECTION_PADDING_BOTTOM,
  SECTION_PADDING_X,
  SECTION_TOP_PADDING,
  translateStructuralText,
} from './utils';

export const TextBlockSection: React.FC<{
  module: TextBlockModule;
  spacing: AdjacentSpacingMode;
  sectionId?: string;
  locale: Locale;
}> = ({ module, spacing, sectionId, locale }) => {
  const blocks = module.blockText || [];
  const dataTableItem = blocks.find(
    (b): b is PortableTextDataTable =>
      b._type === 'dataTable' && Boolean(b.rows && b.rows.length > 0)
  );
  const leftBlocks = blocks.filter((b) => b._type !== 'dataTable');

  if (!hasNonEmptyBlockText(leftBlocks) && !dataTableItem) return null;

  if (dataTableItem && dataTableItem.rows) {
    const firstNonEmpty = leftBlocks.find(
      (b) =>
        b._type !== 'block' ||
        (b.children || []).map((c) => c.text || '').join('').trim().length > 0
    );
    const startsWithLabel =
      firstNonEmpty?._type === 'block' && firstNonEmpty.style === 'label';

    return (
      <section
        id={sectionId}
        className={`text-block w-data-table py-12 min-[940px]:py-[4.5rem] ${SECTION_PADDING_X}`}
      >
        <div className="grid grid-cols-1 min-[940px]:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] gap-y-10 min-[940px]:gap-x-[clamp(4rem,9vw,8rem)] items-start">
          <div className="min-w-0">
            {renderBlockText(leftBlocks, { skipDataTable: true, locale })}
          </div>
          <div className={`data-table ${startsWithLabel ? 'min-[940px]:mt-12' : ''}`}>
            {dataTableItem.rows.map((row, idx) => (
              <div
                key={row._key || idx}
                className="row grid grid-cols-2 gap-x-[clamp(1rem,0.751174vw+0.823944rem,1.5rem)] py-4 min-[940px]:py-6 border-t border-[#D0D4C8] last:border-b"
              >
                <span className="huts-p opacity-50">
                  {translateStructuralText(row.label, locale)}
                </span>
                <span className="huts-p">{translateStructuralText(row.text, locale)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (module.isHeadline) {
    return (
      <section
        id={sectionId}
        className={`text-block pt-12 min-[940px]:pt-[4.5rem] pb-0 ${SECTION_PADDING_X}`}
      >
        <div className="grid grid-cols-1 min-[940px]:grid-cols-2">
          <div>{renderBlockText(leftBlocks, { locale })}</div>
        </div>
      </section>
    );
  }

  const topPad =
    spacing === 'default'
      ? 'pt-12 min-[940px]:pt-[4.5rem]'
      : SECTION_TOP_PADDING[spacing];

  return (
    <section
      id={sectionId}
      className={`text-block ${topPad} pb-12 min-[940px]:pb-[4.5rem] ${SECTION_PADDING_X}`}
    >
      <div className="min-[940px]:ml-[8.33%] max-w-[780px]">
        {renderBlockText(leftBlocks, { locale })}
      </div>
    </section>
  );
};

const ParallaxFullWidthImage: React.FC<{ url: string; caption?: string }> = ({ url, caption }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], ['-8%', '8%']);

  return (
    <div
      ref={containerRef}
      className={`relative h-[52vh] md:h-[78vh] w-full ${MEDIA_RADIUS_CLASS} bg-[#E9E4D4]`}
    >
      <motion.div
        style={{ y }}
        className="absolute -top-[9%] left-0 w-full h-[118%] will-change-transform"
      >
        <img
          src={buildSanityImageUrl(url, 1800, 85)}
          alt={caption || ''}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover block"
        />
      </motion.div>
    </div>
  );
};

export const FullWidthMediaSection: React.FC<{
  module: FullWidthMediaModule;
  spacing: AdjacentSpacingMode;
}> = ({ module, spacing }) => {
  const media = module.media;
  if (!media) return null;

  const isVideo = media.mediaType === 'video' && Boolean(media.video?.asset?.url);
  const imageUrl = media.image?.asset?.url;
  if (!isVideo && !imageUrl) return null;
  const isSvg = Boolean(imageUrl && /\.svg(?:\?.*)?$/i.test(imageUrl));

  return (
    <section
      className={`full-width-media ${SECTION_TOP_PADDING[spacing]} ${SECTION_PADDING_BOTTOM} ${SECTION_PADDING_X}`}
    >
      {isVideo && media.video?.asset?.url ? (
        <div className={`${MEDIA_RADIUS_CLASS} bg-[#E9E4D4]`}>
          <AutoPauseVideo
            src={media.video.asset.url}
            poster={getMediaPosterUrl(media, 1800)}
            ariaLabel={media.caption || 'Project video'}
            className="w-full aspect-video object-cover block"
          />
        </div>
      ) : imageUrl && isSvg ? (
        <div className="w-full bg-transparent">
          <img
            src={imageUrl}
            alt={media.caption || ''}
            loading="lazy"
            decoding="async"
            className="w-full h-auto block object-contain"
          />
        </div>
      ) : imageUrl && module.parallax ? (
        <ParallaxFullWidthImage url={imageUrl} caption={media.caption} />
      ) : (
        <div className={`${MEDIA_RADIUS_CLASS} bg-[#E9E4D4]`}>
          <img
            src={buildSanityImageUrl(imageUrl, 1800, 85)}
            alt={media.caption || ''}
            loading="lazy"
            decoding="async"
            className="w-full h-auto block"
          />
        </div>
      )}

      {media.caption && <p className="mt-4 huts-p">{media.caption}</p>}
    </section>
  );
};

export const ImageGridSection: React.FC<{
  module: ImageGridModule;
  spacing: AdjacentSpacingMode;
}> = ({ module, spacing }) => {
  const validItems = useMemo(
    () => (module.items || []).filter((item) => Boolean(item.image?.asset?.url)),
    [module.items]
  );

  if (validItems.length === 0) return null;

  const evenItems = validItems.filter((_, idx) => idx % 2 === 0);
  const oddItems = validItems.filter((_, idx) => idx % 2 === 1);

  const renderGridFigure = (item: ImageGridItem, key: string) => {
    const url = item.image?.asset?.url;
    if (!url) return null;
    return (
      <div key={key}>
        <figure className={`${MEDIA_RADIUS_CLASS} bg-[#E9E4D4] m-0`}>
          <img
            src={buildSanityImageUrl(url, 1100, 82)}
            alt={item.caption || ''}
            loading="lazy"
            decoding="async"
            className="w-full h-auto block object-cover"
          />
        </figure>
        {item.caption && <p className="mt-4 huts-p">{item.caption}</p>}
      </div>
    );
  };

  return (
    <section
      className={`image-grid ${SECTION_TOP_PADDING[spacing]} ${SECTION_PADDING_BOTTOM} ${SECTION_PADDING_X}`}
    >
      <div className="hidden md:flex items-start gap-x-[clamp(1rem,0.751174vw+0.823944rem,1.5rem)]">
        <div className="flex-1 min-w-0 flex flex-col gap-y-8">
          {evenItems.map((item, idx) => renderGridFigure(item, `even-${idx}`))}
        </div>
        <div className="flex-1 min-w-0 flex flex-col gap-y-8">
          {oddItems.map((item, idx) => renderGridFigure(item, `odd-${idx}`))}
        </div>
      </div>

      <div className="flex md:hidden flex-col gap-y-6">
        {validItems.map((item, idx) => renderGridFigure(item, `mob-${idx}`))}
      </div>
    </section>
  );
};
