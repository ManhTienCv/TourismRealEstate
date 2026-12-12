export interface PortfolioCategory {
  id: string;
  title: string;
}

export interface PortfolioLocation {
  lat: number;
  lng: number;
}

export type ProjectStatusType = 'Design & Permitting' | 'In Construction' | 'Completed';

export type PortfolioCountryFilter = 'VN' | 'ALL' | 'US';

export interface PortfolioProjectItem {
  id: string;
  title: string;
  slug: string;
  country?: 'VN' | 'US' | string;
  regionCode?: string | null;
  isFeatured?: boolean;
  sortOrder?: number;
  readableLocation: string;
  hidePage: boolean;
  orderRank: string;
  location: PortfolioLocation | null;
  image: string;
  mobileImage: string;
  categories: PortfolioCategory[];
  sqft: number;
  bedroomsNum: number;
  status: ProjectStatusType | string;
}

export type FilterGroupKey =
  | 'housingSolution'
  | 'bedrooms'
  | 'bathrooms'
  | 'standards'
  | 'area'
  | 'status';

export interface FilterOption {
  id: string;
  label: string;
}

export interface FilterGroup {
  key: FilterGroupKey;
  title: string;
  options: FilterOption[];
}

export interface PortfolioIndexData {
  introText: string;
  filterGroups: FilterGroup[];
  projects: PortfolioProjectItem[];
}

export type SortOption = 'featured' | 'sqft-asc' | 'sqft-desc' | 'bed-asc' | 'bed-desc';
export type PortfolioViewMode = 'grid' | 'map';
