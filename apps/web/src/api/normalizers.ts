import type { PortfolioCategory, PortfolioProjectItem } from '../components/portfolio/types';

export function normalizePortfolioProjectItem(
  raw: Record<string, any>,
  fallbackBySlug?: Map<string, PortfolioProjectItem>
): PortfolioProjectItem {
  const slug = String(raw.slug || '');
  const fallback = slug && fallbackBySlug ? fallbackBySlug.get(slug) : undefined;

  let locationObj: { lat: number; lng: number } | null = null;
  if (
    raw.coordinates &&
    typeof raw.coordinates.lat === 'number' &&
    typeof raw.coordinates.lng === 'number'
  ) {
    locationObj = { lat: raw.coordinates.lat, lng: raw.coordinates.lng };
  } else if (
    raw.location &&
    typeof raw.location === 'object' &&
    typeof raw.location.lat === 'number' &&
    typeof raw.location.lng === 'number'
  ) {
    locationObj = { lat: raw.location.lat, lng: raw.location.lng };
  } else if (typeof raw.latitude === 'number' && typeof raw.longitude === 'number') {
    locationObj = { lat: raw.latitude, lng: raw.longitude };
  } else if (fallback?.location) {
    locationObj = fallback.location;
  }

  const rawCategories = Array.isArray(raw.categories) ? raw.categories : fallback?.categories || [];
  const categories: PortfolioCategory[] = rawCategories
    .filter((c: any) => c && (c.title || c.id))
    .map((c: any, idx: number) => ({
      id: String(c.id || c.slug || `cat-${idx}`),
      title: String(c.title || ''),
    }));

  const readableLocation =
    typeof raw.readableLocation === 'string' && raw.readableLocation.trim()
      ? raw.readableLocation
      : typeof raw.location === 'string' && raw.location.trim()
        ? raw.location
        : fallback?.readableLocation || '';

  const sqftRaw = raw.sqft ?? raw.actualSqft ?? fallback?.sqft ?? 0;
  const bedroomsRaw = raw.bedroomsNum ?? raw.bedrooms ?? fallback?.bedroomsNum ?? 0;

  const resolvedCountry =
    typeof raw.country === 'string' && raw.country.trim()
      ? raw.country.trim().toUpperCase()
      : fallback?.country || (slug.startsWith('vn-') ? 'VN' : 'US');
  const resolvedRegionCode =
    typeof raw.regionCode === 'string' && raw.regionCode.trim()
      ? raw.regionCode.trim().toUpperCase()
      : fallback?.regionCode ?? null;
  const resolvedSortOrder =
    typeof raw.sortOrder === 'number' && Number.isFinite(raw.sortOrder)
      ? raw.sortOrder
      : typeof fallback?.sortOrder === 'number'
        ? fallback.sortOrder
        : resolvedCountry === 'VN'
          ? 50
          : 999;

  return {
    id: String(raw.id || fallback?.id || slug),
    title: String(raw.title || fallback?.title || ''),
    slug,
    country: resolvedCountry,
    regionCode: resolvedRegionCode,
    isFeatured: Boolean(raw.isFeatured ?? fallback?.isFeatured ?? false),
    sortOrder: resolvedSortOrder,
    readableLocation,
    hidePage: Boolean(raw.hidePage),
    orderRank: String(raw.orderRank || fallback?.orderRank || ''),
    location: locationObj,
    image: String(raw.image || raw.heroImage || raw.heroImageUrl || fallback?.image || ''),
    mobileImage: String(
      raw.mobileImage || raw.mobileImageUrl || fallback?.mobileImage || raw.image || raw.heroImage || ''
    ),
    categories,
    sqft: Number.isFinite(Number(sqftRaw)) ? Number(sqftRaw) : 0,
    bedroomsNum: Number.isFinite(Number(bedroomsRaw)) ? Number(bedroomsRaw) : 0,
    status: String(raw.status || fallback?.status || 'Completed'),
  };
}

export function normalizeEstimatorAddonKey(key: string): string {
  const trimmed = key.trim();
  if (trimmed === 'solarBatteryPack') return 'solarPackage';
  return trimmed;
}
