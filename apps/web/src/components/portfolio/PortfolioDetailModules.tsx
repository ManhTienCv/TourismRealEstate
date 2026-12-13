import React from 'react';
import { useLocale } from '../../i18n';
import { AccordionSection } from './detail/AccordionSection';
import { ImageSliderSection } from './detail/ImageSliderSection';
import {
  BackAndForthSection,
  CardsAcrossSection,
  StatsSection,
} from './detail/InteractiveModules';
import {
  FullWidthMediaSection,
  ImageGridSection,
  TextBlockSection,
} from './detail/MediaModules';
import type { AdjacentSpacingMode, PortfolioPageModule } from './detail/types';

export * from './detail/types';
export {
  AutoPauseVideo,
  buildSanityImageUrl,
  hasNonEmptyBlockText,
  navigateSpa,
  normalizeInternalPath,
  translateStructuralText,
  type AutoPauseVideoProps,
} from './detail/utils';
export { renderBlockText, type RenderBlockTextOptions } from './detail/PortableTextRenderer';

export interface PortfolioDetailModulesProps {
  modules?: PortfolioPageModule[];
  moduleIds?: Record<number, string>;
}

export const PortfolioDetailModules: React.FC<PortfolioDetailModulesProps> = ({
  modules = [],
  moduleIds,
}) => {
  const { locale } = useLocale();

  return (
    <>
      {modules.map((mod, idx) => {
        const prev = idx > 0 ? modules[idx - 1] : undefined;
        let spacing: AdjacentSpacingMode = 'default';
        if (prev && prev._type === 'textBlock') {
          spacing = prev.isHeadline ? 'afterHeadlineTextBlock' : 'afterTextBlock';
        }

        const key = `${mod._type}-${idx}`;

        switch (mod._type) {
          case 'textBlock':
            return (
              <TextBlockSection
                key={key}
                module={mod}
                spacing={spacing}
                sectionId={moduleIds?.[idx]}
                locale={locale}
              />
            );
          case 'fullWidthMedia':
            return <FullWidthMediaSection key={key} module={mod} spacing={spacing} />;
          case 'imageGrid':
            return <ImageGridSection key={key} module={mod} spacing={spacing} />;
          case 'imageSlider':
            return <ImageSliderSection key={key} module={mod} spacing={spacing} locale={locale} />;
          case 'backAndForth':
            return <BackAndForthSection key={key} module={mod} spacing={spacing} locale={locale} />;
          case 'accordion':
            return <AccordionSection key={key} module={mod} spacing={spacing} locale={locale} />;
          case 'stats':
            return <StatsSection key={key} module={mod} spacing={spacing} locale={locale} />;
          case 'cardsAcross':
            return <CardsAcrossSection key={key} module={mod} spacing={spacing} locale={locale} />;
          default:
            return null;
        }
      })}
    </>
  );
};

export default PortfolioDetailModules;
