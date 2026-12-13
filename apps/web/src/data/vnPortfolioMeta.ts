import type { Locale } from '../i18n';

export interface LocalizedVnPortfolioMeta {
  title: string;
  readableLocation: string;
}

const VN_PORTFOLIO_META: Record<string, { title: Record<Locale, string>; location: Record<Locale, string> }> = {
  'vn-quin-pavilion-ba-vi': {
    title: { vi: 'Quin Pavilion', en: 'Quin Pavilion' },
    location: { vi: 'Ba Vì, Hà Nội', en: 'Ba Vi, Hanoi' },
  },
  'vn-up-house-soc-son': {
    title: { vi: 'Up House', en: 'Up House' },
    location: { vi: 'Sóc Sơn, Hà Nội', en: 'Soc Son, Hanoi' },
  },
  'vn-bao-loc-house-lam-dong': {
    title: { vi: 'Bao Loc House', en: 'Bao Loc House' },
    location: { vi: 'Bảo Lộc, Lâm Đồng', en: 'Bao Loc, Lam Dong' },
  },
  'vn-mian-farm-cottage-ba-vi': {
    title: { vi: 'Mian Farm Cottage', en: 'Mian Farm Cottage' },
    location: { vi: 'Sơn Tây – Ba Vì, Hà Nội', en: 'Son Tay – Ba Vi, Hanoi' },
  },
  'vn-folded-roof-house-ba-vi': {
    title: { vi: 'Folded Roof House', en: 'Folded Roof House' },
    location: { vi: 'Yên Bài, Ba Vì, Hà Nội', en: 'Yen Bai, Ba Vi, Hanoi' },
  },
  'vn-hillside-house-hoa-binh': {
    title: { vi: 'Hillside House', en: 'Hillside House' },
    location: { vi: 'Kỳ Sơn – Lương Sơn, Hòa Bình', en: 'Ky Son – Luong Son, Hoa Binh' },
  },
  'vn-komorebi-homestay-da-lat': {
    title: { vi: 'Komorebi Homestay', en: 'Komorebi Homestay' },
    location: { vi: 'Đà Lạt, Lâm Đồng', en: 'Da Lat, Lam Dong' },
  },
  'vn-the-note-dalat-homestay': {
    title: { vi: 'The Note Dalat Homestay', en: 'The Note Dalat Homestay' },
    location: { vi: 'Đà Lạt, Lâm Đồng', en: 'Da Lat, Lam Dong' },
  },
  'vn-nap-am-homestay-da-lat': {
    title: { vi: 'Nap Am Homestay', en: 'Nap Am Homestay' },
    location: { vi: 'Đà Lạt, Lâm Đồng', en: 'Da Lat, Lam Dong' },
  },
  'vn-tam-dao-retreat-house': {
    title: { vi: 'Tam Dao Retreat House', en: 'Tam Dao Retreat House' },
    location: { vi: 'Tam Đảo, Vĩnh Phúc', en: 'Tam Dao, Vinh Phuc' },
  },
  'vn-tam-dao-villa-vinh-phuc': {
    title: { vi: 'Tam Đảo Villa', en: 'Tam Dao Villa' },
    location: { vi: 'Tam Đảo, Vĩnh Phúc', en: 'Tam Dao, Vinh Phuc' },
  },
  'vn-mang-diang-hotel-mang-den': {
    title: { vi: 'Măng Diang Hotel', en: 'Mang Diang Hotel' },
    location: { vi: 'Măng Đen, Kon Tum', en: 'Mang Den, Kon Tum' },
  },
  'vn-wyndham-garden-phu-quoc': {
    title: { vi: 'Wyndham Garden Phú Quốc Villa', en: 'Wyndham Garden Phu Quoc Villa' },
    location: { vi: 'Phú Quốc, Kiên Giang', en: 'Phu Quoc, Kien Giang' },
  },
};

export function getLocalizedVnPortfolioMeta(
  slug: string,
  locale: Locale
): LocalizedVnPortfolioMeta | null {
  const entry = VN_PORTFOLIO_META[slug];
  if (!entry) return null;
  return {
    title: entry.title[locale],
    readableLocation: entry.location[locale],
  };
}
