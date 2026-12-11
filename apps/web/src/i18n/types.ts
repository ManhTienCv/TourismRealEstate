export type Locale = 'en' | 'vi';

export type Currency = 'USD' | 'VND';

export interface DossierRenderOptions {
  locale?: Locale;
  currency?: Currency;
}

export interface RegionalFieldContext {
  code: string;
  country: 'VN' | 'US';
  name: Record<Locale, string>;
  province: Record<Locale, string>;
  distanceFromHub: Record<Locale, string>;
  elevationBand: Record<Locale, string>;
  terrainAndClimate: Record<Locale, string>;
  geotechAndFoundation: Record<Locale, string>;
  recommendedUseCases: Record<Locale, string>;
  recommendedStandards: string[];
  costMultiplierNote: Record<Locale, string>;
}
