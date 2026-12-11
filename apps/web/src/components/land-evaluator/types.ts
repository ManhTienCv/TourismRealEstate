import type { LandParcelDto } from '../../api/types';

export interface RegionOption {
  code: string;
  label: string;
  group: 'all' | 'vietnam' | 'international';
  center: [number, number]; // [lng, lat]
  zoom: number;
}

export const REGION_OPTIONS: RegionOption[] = [
  {
    code: 'ALL',
    label: 'All Regions',
    group: 'all',
    center: [106.5, 16.5],
    zoom: 5.2,
  },
  {
    code: 'VN-BAVI',
    label: 'Ba Vì (VN-BAVI)',
    group: 'vietnam',
    center: [105.382, 21.078],
    zoom: 12.2,
  },
  {
    code: 'VN-SOCSON',
    label: 'Sóc Sơn (VN-SOCSON)',
    group: 'vietnam',
    center: [105.818, 21.292],
    zoom: 12.2,
  },
  {
    code: 'VN-LUONGSON',
    label: 'Lương Sơn (VN-LUONGSON)',
    group: 'vietnam',
    center: [105.518, 20.862],
    zoom: 12.2,
  },
  {
    code: 'VN-DALAT',
    label: 'Đà Lạt (VN-DALAT)',
    group: 'vietnam',
    center: [108.458, 11.918],
    zoom: 11.8,
  },
  {
    code: 'VN-BAOLOC',
    label: 'Bảo Lộc (VN-BAOLOC)',
    group: 'vietnam',
    center: [107.805, 11.552],
    zoom: 12.0,
  },
  {
    code: 'US-CATSKILLS',
    label: 'Catskills (US-CATSKILLS)',
    group: 'international',
    center: [-74.65, 41.92],
    zoom: 9.2,
  },
  {
    code: 'US-HUDSON',
    label: 'Hudson Valley (US-HUDSON)',
    group: 'international',
    center: [-73.92, 41.98],
    zoom: 9.5,
  },
];

export const INTENDED_USE_OPTIONS: Array<{ slug: string; label: string }> = [
  { slug: 'second-home', label: 'Second Home' },
  { slug: 'micro-hospitality', label: 'Micro-Hospitality' },
  { slug: 'starter-home', label: 'Starter Home' },
  { slug: 'forever-home', label: 'Forever Home' },
  { slug: 'hybrid-home', label: 'Hybrid Home' },
  { slug: 'adu', label: 'ADU / Guest Cabin' },
  { slug: 'investment-property', label: 'Investment Property' },
  { slug: 'multi-gen-compound', label: 'Multi-Gen Compound' },
];

export const FINISH_TIER_OPTIONS: Array<{
  value: 'essential' | 'signature' | 'bespoke';
  label: string;
  hint: string;
}> = [
  { value: 'essential', label: 'Essential', hint: 'Clean Nordic baseline' },
  { value: 'signature', label: 'Signature', hint: 'Balanced craft & millwork' },
  { value: 'bespoke', label: 'Bespoke', hint: 'Architectural showcase' },
];

export const STANDARD_PLAN_LABELS: Record<string, string> = {
  adu: 'ADU',
  'small-bar': 'Small Bar',
  'medium-bar': 'Medium Bar',
  'big-bar': 'Big Bar',
  'small-l': 'Small L',
  'big-l': 'Big L',
  dogtrot: 'Dogtrot',
  village: 'Village',
};

export const FEATURE_LABELS: Record<string, string> = {
  slope_deg: 'Terrain Slope (DEM)',
  dist_road_m: 'Road Access Distance',
  ndvi: 'Vegetation Index (NDVI)',
  dist_power_m: 'Power Grid Distance',
  flood_risk_index: 'Flood Risk Index',
  mndwi: 'Surface Water (MNDWI)',
  elevation_m: 'Elevation (DEM)',
  parcel_area_m2: 'Parcel Area (m²)',
  dist_water_m: 'Water Source Distance',
  aspect_deg: 'Solar Aspect Orientation',
};

export const FOUNDATION_LABELS: Record<string, string> = {
  slab: 'Slab-on-Grade',
  crawl_space: 'Engineered Crawl Space',
  pier_and_beam: 'Pier & Beam (Sloped)',
};

export const ENERGY_PACKAGE_LABELS: Record<string, string> = {
  grid_standard: 'Standard Grid Connection',
  high_efficiency_grid: 'High-Efficiency Grid',
  solar_ready_heatpump: 'Solar-Ready + Heat Pump',
  off_grid_hybrid: 'Off-Grid Hybrid Microgrid',
};

export const GRADE_META: Record<
  string,
  { short: string; label: string; badgeClass: string }
> = {
  A_EXCELLENT: {
    short: 'Grade A',
    label: 'Excellent Buildability',
    badgeClass: 'bg-[#D5E798] text-[#0C310A] border-[#57772E]/40',
  },
  B_GOOD: {
    short: 'Grade B',
    label: 'Good Buildability',
    badgeClass: 'bg-[#EDF4D4] text-[#0C310A] border-[#57772E]/35',
  },
  C_MODERATE_PREP: {
    short: 'Grade C',
    label: 'Moderate Site Prep',
    badgeClass: 'bg-[#FEF3C7] text-[#92400E] border-[#D97706]/35',
  },
  D_HIGH_RISK: {
    short: 'Grade D',
    label: 'High Engineering Risk',
    badgeClass: 'bg-[#FDE8E4] text-[#9B2C1B] border-[#B4432C]/35',
  },
};

export type EvaluationInputMode = 'catalog' | 'custom';

export interface GisOverrideValues {
  slopeDeg: number;
  ndvi: number;
  distRoadM: number;
  distPowerM: number;
  floodRiskIndex: number;
  areaM2: number;
}

export function formatStandardHref(slug: string): string {
  const clean = (slug || '').trim().toLowerCase();
  if (clean === 'adu') return '/standards/adus';
  return `/standards/${encodeURIComponent(clean)}`;
}

export function formatFeatureLabel(rawFeature: string): string {
  if (FEATURE_LABELS[rawFeature]) return FEATURE_LABELS[rawFeature];
  return rawFeature
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function formatCurrencyUsd(value: number): string {
  return `$${Math.round(value).toLocaleString('en-US')}`;
}

export function extractOverridesFromParcel(parcel?: LandParcelDto | null): GisOverrideValues {
  return {
    slopeDeg: parcel ? Number(parcel.slopeDeg.toFixed(1)) : 8.8,
    ndvi: parcel ? Number(parcel.ndvi.toFixed(2)) : 0.68,
    distRoadM: parcel ? Math.round(parcel.distRoadM) : 75,
    distPowerM: parcel ? Math.round(parcel.distPowerM) : 95,
    floodRiskIndex: parcel ? Number(parcel.floodRiskIndex.toFixed(2)) : 0.06,
    areaM2: parcel ? Math.round(parcel.areaM2) : 1850,
  };
}
