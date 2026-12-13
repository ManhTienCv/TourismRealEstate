import type { PortfolioCategory, PortfolioLocation } from '../types';

export interface SanityAssetRef {
  url?: string;
  _ref?: string;
  _type?: string;
}

export interface SanityMedia {
  _type?: string;
  mediaType?: 'image' | 'video' | string;
  caption?: string;
  image?: {
    _type?: string;
    asset?: SanityAssetRef;
  };
  video?: {
    _type?: string;
    asset?: SanityAssetRef;
  };
}

export interface PortableTextSpan {
  _type?: string;
  _key?: string;
  marks?: string[];
  text?: string;
}

export interface PortableTextMarkDef {
  _key: string;
  _type?: string;
  href?: string;
  url?: string;
}

export interface PortableTextBlock {
  _type: 'block';
  _key?: string;
  style?: 'label' | 'h3' | 'h4' | 'h5' | 'largeText' | 'normal' | string;
  listItem?: 'bullet' | 'number' | string;
  children?: PortableTextSpan[];
  markDefs?: PortableTextMarkDef[];
}

export interface DataTableRow {
  _type?: string;
  _key?: string;
  label?: string;
  text?: string;
}

export interface PortableTextDataTable {
  _type: 'dataTable';
  _key?: string;
  rows?: DataTableRow[];
}

export interface PortableTextButton {
  _type: 'button';
  _key?: string;
  text?: string;
  url?: string;
  textLink?: boolean;
  entry?: {
    resolved?: {
      slug?: string;
      title?: string | null;
    };
  };
}

export type PortableTextItem = PortableTextBlock | PortableTextDataTable | PortableTextButton;

export interface TextBlockModule {
  _type: 'textBlock';
  isHeadline?: boolean;
  blockText?: PortableTextItem[];
}

export interface FullWidthMediaModule {
  _type: 'fullWidthMedia';
  parallax?: boolean;
  media?: SanityMedia;
}

export interface ImageGridItem {
  _type?: string;
  caption?: string;
  image?: {
    _type?: string;
    asset?: SanityAssetRef;
  };
}

export interface ImageGridModule {
  _type: 'imageGrid';
  items?: ImageGridItem[];
}

export interface ImageSliderModule {
  _type: 'imageSlider';
  blockText?: PortableTextItem[];
  items?: ImageGridItem[];
}

export interface BackAndForthModule {
  _type: 'backAndForth';
  mediaSide?: 'left' | 'right' | string;
  multimedia?: boolean;
  element?: SanityMedia;
  elements?: SanityMedia[];
  blockText?: PortableTextItem[];
}

export interface AccordionRow {
  _type?: string;
  headline?: string;
  blockText?: PortableTextItem[];
  rowMedia?: SanityMedia;
}

export interface AccordionModule {
  _type: 'accordion';
  blockText?: PortableTextItem[];
  wMedia?: boolean;
  multiMedia?: boolean;
  mainMedia?: SanityMedia;
  rows?: AccordionRow[];
}

export interface StatEntry {
  _type?: string;
  headline?: string;
  text?: string;
  flourish?: 'shine' | 'stars' | string;
}

export interface StatsModule {
  _type: 'stats';
  label?: string;
  layout?: 'inline' | 'offset' | string;
  stats?: StatEntry[];
}

export interface CardsAcrossItem {
  _type?: string;
  _ref?: string;
  resolved?: {
    _type?: string;
    title?: string;
    slug?: string;
  };
}

export interface CardsAcrossModule {
  _type: 'cardsAcross';
  blockText?: PortableTextItem[];
  cards?: CardsAcrossItem[];
  cta?: PortableTextButton;
  number?: string;
}

export type PortfolioPageModule =
  | TextBlockModule
  | FullWidthMediaModule
  | ImageGridModule
  | ImageSliderModule
  | BackAndForthModule
  | AccordionModule
  | StatsModule
  | CardsAcrossModule;

export interface PortfolioDetailData {
  id: string;
  title: string;
  slug: string;
  readableLocation?: string;
  image: string;
  mobileImage?: string;
  categories?: PortfolioCategory[];
  location?: PortfolioLocation | null;
  seo?: {
    _type?: string;
    noindex?: boolean;
    title?: string;
  };
  pageModules?: PortfolioPageModule[];
}

export type AdjacentSpacingMode = 'default' | 'afterTextBlock' | 'afterHeadlineTextBlock';
