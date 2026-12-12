import type { Currency, Locale } from './types';
import { formatMoney } from './currency';

export const PORTFOLIO_COUNTRY_LABELS_I18N: Record<'VN' | 'ALL' | 'US', Record<Locale, string>> = {
  VN: { en: 'Vietnam', vi: 'Việt Nam' },
  ALL: { en: 'All', vi: 'Tất cả' },
  US: { en: 'US', vi: 'Hoa Kỳ' },
};

export const STANDARDS_VN_REFERENCE_M2: Record<string, { labelVi: string; areaRangeM2: string }> = {
  adu: { labelVi: 'Cabin / ADU đơn lập', areaRangeM2: '28–45 m²' },
  'small-bar': { labelVi: 'Small Bar (Nhà thanh gọn)', areaRangeM2: '55–85 m²' },
  'medium-bar': { labelVi: 'Medium Bar (Nhà thanh tiêu chuẩn)', areaRangeM2: '95–135 m²' },
  'big-bar': { labelVi: 'Big Bar (Biệt thự thanh lớn)', areaRangeM2: '140–185 m²' },
  'small-l': { labelVi: 'Small L (Nhà chữ L gọn)', areaRangeM2: '115–155 m²' },
  'big-l': { labelVi: 'Big L (Biệt thự chữ L)', areaRangeM2: '175–230 m²' },
  dogtrot: { labelVi: 'Dogtrot (Hành lang gió trung tâm)', areaRangeM2: '160–220 m²' },
  village: { labelVi: 'Village (Tổ hợp Pavilion)', areaRangeM2: '220–360+ m²' },
};

export const REGION_LABELS_I18N: Record<string, Record<Locale, string>> = {
  ALL: { en: 'All Regions', vi: 'Tất cả khu vực' },
  'VN-BAVI': { en: 'Ba Vì (VN-BAVI)', vi: 'Ba Vì — Hà Nội' },
  'VN-SOCSON': { en: 'Sóc Sơn (VN-SOCSON)', vi: 'Sóc Sơn — Hà Nội' },
  'VN-LUONGSON': { en: 'Lương Sơn (VN-LUONGSON)', vi: 'Lương Sơn — Hòa Bình' },
  'VN-DALAT': { en: 'Đà Lạt (VN-DALAT)', vi: 'Đà Lạt — Lâm Đồng' },
  'VN-BAOLOC': { en: 'Bảo Lộc (VN-BAOLOC)', vi: 'Bảo Lộc — Lâm Đồng' },
  'US-CATSKILLS': { en: 'Catskills (US-CATSKILLS)', vi: 'Catskills (Mỹ — đối chiếu)' },
  'US-HUDSON': { en: 'Hudson Valley (US-HUDSON)', vi: 'Hudson Valley (Mỹ — đối chiếu)' },
};

export const INTENDED_USE_LABELS_I18N: Record<string, Record<Locale, string>> = {
  'second-home': { en: 'Second Home', vi: 'Nhà nghỉ cuối tuần (Second Home)' },
  'micro-hospitality': { en: 'Micro-Hospitality', vi: 'Lưu trú sinh thái (Micro-Hospitality)' },
  'starter-home': { en: 'Starter Home', vi: 'Nhà khởi đầu (Starter Home)' },
  'forever-home': { en: 'Forever Home', vi: 'Nhà ở lâu dài (Forever Home)' },
  'hybrid-home': { en: 'Hybrid Home', vi: 'Nhà ở kết hợp làm việc (Hybrid)' },
  adu: { en: 'ADU / Guest Cabin', vi: 'Nhà phụ / Cabin khách (ADU)' },
  'investment-property': { en: 'Investment Property', vi: 'BĐS đầu tư khai thác dòng tiền' },
  'multi-gen-compound': { en: 'Multi-Gen Compound', vi: 'Tổ hợp đa thế hệ (Compound)' },
};

export const FINISH_TIER_LABELS_I18N: Record<
  'essential' | 'signature' | 'bespoke',
  { label: Record<Locale, string>; hint: Record<Locale, string> }
> = {
  essential: {
    label: { en: 'Essential', vi: 'Tiêu chuẩn (Essential)' },
    hint: { en: 'Clean Nordic baseline', vi: 'Tối giản bền vững, tối ưu ngân sách' },
  },
  signature: {
    label: { en: 'Signature', vi: 'Đặc trưng (Signature)' },
    hint: { en: 'Balanced craft & millwork', vi: 'Cân bằng hoàn thiện gỗ & cảnh quan' },
  },
  bespoke: {
    label: { en: 'Bespoke', vi: 'Cao cấp (Bespoke)' },
    hint: { en: 'Architectural showcase', vi: 'Hoàn thiện kiến trúc tinh tuyển' },
  },
};

export const GRADE_META_I18N: Record<
  string,
  { short: Record<Locale, string>; label: Record<Locale, string>; badgeClass: string }
> = {
  A_EXCELLENT: {
    short: { en: 'Grade A', vi: 'Hạng A' },
    label: { en: 'Excellent Buildability', vi: 'Rất khả thi xây dựng' },
    badgeClass: 'bg-[#D5E798] text-[#0C310A] border-[#57772E]/40',
  },
  B_GOOD: {
    short: { en: 'Grade B', vi: 'Hạng B' },
    label: { en: 'Good Buildability', vi: 'Khả thi tốt' },
    badgeClass: 'bg-[#EDF4D4] text-[#0C310A] border-[#57772E]/35',
  },
  C_MODERATE_PREP: {
    short: { en: 'Grade C', vi: 'Hạng C' },
    label: { en: 'Moderate Site Prep', vi: 'Cần xử lý mặt bằng vừa' },
    badgeClass: 'bg-[#FEF3C7] text-[#92400E] border-[#D97706]/35',
  },
  D_HIGH_RISK: {
    short: { en: 'Grade D', vi: 'Hạng D' },
    label: { en: 'High Engineering Risk', vi: 'Rủi ro kỹ thuật cao' },
    badgeClass: 'bg-[#FDE8E4] text-[#9B2C1B] border-[#B4432C]/35',
  },
};

export const FOUNDATION_LABELS_I18N: Record<string, Record<Locale, string>> = {
  slab: { en: 'Slab-on-Grade', vi: 'Móng bè trên nền phẳng' },
  slab_on_grade: { en: 'Slab-on-Grade', vi: 'Móng bè trên nền phẳng' },
  crawl_space: { en: 'Engineered Crawl Space', vi: 'Móng nâng thông thoáng (Crawl Space)' },
  pier_and_beam: { en: 'Pier & Beam (Sloped)', vi: 'Móng trụ cột địa hình dốc (Pier & Beam)' },
};

export const ENERGY_PACKAGE_LABELS_I18N: Record<string, Record<Locale, string>> = {
  grid_standard: { en: 'Standard Grid Connection', vi: 'Đấu nối điện lưới tiêu chuẩn' },
  high_efficiency_grid: { en: 'High-Efficiency Grid', vi: 'Điện lưới hiệu suất cao' },
  solar_ready_heatpump: {
    en: 'Solar-Ready + Heat Pump',
    vi: 'Sẵn sàng điện mặt trời + Bơm nhiệt',
  },
  net_zero_passive_battery: {
    en: 'Net-Zero Solar + Battery Microgrid',
    vi: 'Điện mặt trời độc lập + Pin lưu trữ (Off-grid)',
  },
  off_grid_hybrid: {
    en: 'Off-Grid Hybrid Microgrid',
    vi: 'Lưới điện lai độc lập (Off-Grid Hybrid)',
  },
};

export const FEATURE_LABELS_I18N: Record<string, Record<Locale, string>> = {
  slope_deg: { en: 'Terrain Slope (DEM)', vi: 'Độ dốc địa hình (DEM)' },
  dist_road_m: { en: 'Road Access Distance', vi: 'Khoảng cách tới đường bộ' },
  ndvi: { en: 'Vegetation Index (NDVI)', vi: 'Chỉ số thảm thực vật (NDVI)' },
  dist_power_m: { en: 'Power Grid Distance', vi: 'Khoảng cách tới lưới điện' },
  flood_risk_index: { en: 'Flood Risk Index', vi: 'Chỉ số rủi ro ngập lụt' },
  mndwi: { en: 'Surface Water (MNDWI)', vi: 'Chỉ số mặt nước (MNDWI)' },
  elevation_m: { en: 'Elevation (DEM)', vi: 'Cao độ địa hình (DEM)' },
  parcel_area_m2: { en: 'Parcel Area (m²)', vi: 'Diện tích thửa đất (m²)' },
  dist_water_m: { en: 'Water Source Distance', vi: 'Khoảng cách tới mặt nước' },
  dist_tourism_m: { en: 'Tourism Anchor Distance', vi: 'Khoảng cách tới điểm du lịch' },
  amenity_count_1km: { en: 'Amenities within 1 km', vi: 'Tiện ích trong bán kính 1 km' },
  amenity_count_3km: { en: 'Amenities within 3 km', vi: 'Tiện ích trong bán kính 3 km' },
  aspect_deg: { en: 'Solar Aspect Orientation', vi: 'Hướng sườn đón nắng (Aspect)' },
};

export const HOUSING_SOLUTION_LABELS_I18N: Record<string, Record<Locale, string>> = {
  adu: { en: 'ADU / Guest Cabin', vi: 'Nhà phụ / Cabin khách (ADU)' },
  'starter-home': { en: 'The Starter Home', vi: 'Nhà khởi đầu (Starter Home)' },
  'second-home': { en: 'Second Home', vi: 'Nhà nghỉ cuối tuần (Second Home)' },
  'hybrid-home': { en: 'Hybrid Home', vi: 'Nhà ở kết hợp khai thác (Hybrid Home)' },
  'investment-property': { en: 'Investment Property', vi: 'BĐS đầu tư khai thác lưu trú' },
  'forever-home': { en: 'Forever Home', vi: 'Nhà ở lâu dài (Forever Home)' },
  'micro-hospitality': { en: 'Micro-Hospitality', vi: 'Tổ hợp lưu trú sinh thái (Micro-Hospitality)' },
  'multi-gen-compound': { en: 'Multi-Gen Compound', vi: 'Tổ hợp đa thế hệ (Compound)' },
};

export function getHousingSolutionLabelLocalized(slug: string, locale: Locale): string {
  return HOUSING_SOLUTION_LABELS_I18N[slug]?.[locale] || INTENDED_USE_LABELS_I18N[slug]?.[locale] || slug;
}

export const PLAN_RATIONALES_VI: Record<string, string> = {
  adu: 'Diện tích mô-đun đơn gọn nhẹ giúp giảm tối đa san gạt nền, lý tưởng cho thửa đất nhỏ hoặc giai đoạn 1 nghỉ dưỡng.',
  'small-bar':
    'Khối nhà thanh mảnh bám song song đường đồng mức, giảm mạnh khối lượng đào đắp trên các thửa đất sườn đồi.',
  'medium-bar':
    'Bố cục tuyến tính 2 phòng ngủ cân đối, tối ưu tầm nhìn thung lũng hướng Nam trong khi giữ nhịp kết cấu móng tiết kiệm.',
  'big-bar':
    'Khối nhà tuyến tính 3 phòng ngủ rộng rãi mở tầm nhìn toàn cảnh sống đồi, tách bạch khu sinh hoạt chung và phòng ngủ riêng.',
  dogtrot:
    'Hành lang gió trung tâm có mái che giúp thông gió tự nhiên hai khối chức năng trên đất rừng thông hoặc ven hồ.',
  'small-l':
    'Hình khối chữ L hai cánh ôm trọn hiên ngoài trời chắn gió, phù hợp thềm đất cao nguyên thoai thoải.',
  'big-l':
    'Bố cục chữ L quy mô lớn tạo sân trong ấm cúng cho gia đình nghỉ dưỡng 4 mùa trên thửa đất bằng rộng.',
  village:
    'Tổ hợp nhiều pavilion phân tán tải trọng lên các bậc địa hình tự nhiên, tối ưu cho khu nghỉ dưỡng hoặc lưu trú sinh thái.',
};

export function getRegionLabel(code: string, locale: Locale): string {
  return REGION_LABELS_I18N[code]?.[locale] || code;
}

export function getIntendedUseLabel(slug: string, locale: Locale): string {
  return INTENDED_USE_LABELS_I18N[slug]?.[locale] || slug;
}

export function getFinishTierLabel(
  tier: 'essential' | 'signature' | 'bespoke' | string,
  locale: Locale
): string {
  const key = tier as 'essential' | 'signature' | 'bespoke';
  return FINISH_TIER_LABELS_I18N[key]?.label[locale] || tier;
}

export function getGradeMetaLocalized(
  grade: string,
  locale: Locale
): { short: string; label: string; badgeClass: string } {
  const entry = GRADE_META_I18N[grade];
  if (!entry) {
    return {
      short: grade,
      label: locale === 'vi' ? 'Thửa đất đã thẩm định' : 'Evaluated Site',
      badgeClass: 'bg-[#FAF7ED] text-[#0C310A] border-[#D0D4C8]',
    };
  }
  return {
    short: entry.short[locale],
    label: entry.label[locale],
    badgeClass: entry.badgeClass,
  };
}

export function getFoundationLabel(code: string, locale: Locale): string {
  return FOUNDATION_LABELS_I18N[code]?.[locale] || code;
}

export function getEnergyPackageLabel(code: string, locale: Locale): string {
  return ENERGY_PACKAGE_LABELS_I18N[code]?.[locale] || code;
}

export function getFeatureLabelLocalized(rawFeature: string, locale: Locale): string {
  if (FEATURE_LABELS_I18N[rawFeature]) {
    return FEATURE_LABELS_I18N[rawFeature][locale];
  }
  return rawFeature
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function getRiskSeverityLocalized(
  severity: string,
  locale: Locale
): { box: string; label: string } {
  const lower = (severity || '').toLowerCase();
  if (lower === 'high' || lower === 'critical') {
    return {
      box: 'bg-[#FDE8E4] border-[#B4432C]/35 text-[#8A2616]',
      label: locale === 'vi' ? 'Cảnh báo cao' : 'High Priority',
    };
  }
  if (lower === 'medium' || lower === 'warning') {
    return {
      box: 'bg-[#FEF3C7] border-[#D97706]/35 text-[#854D0E]',
      label: locale === 'vi' ? 'Lưu ý kỹ thuật' : 'Moderate Notice',
    };
  }
  return {
    box: 'bg-[#EDF4D4]/70 border-[#57772E]/30 text-[#0C310A]',
    label: locale === 'vi' ? 'Khuyến nghị' : 'Advisory',
  };
}

export function getRiskFlagMessageLocalized(
  flag: { code: string; message: string },
  locale: Locale,
  gis?: { slopeDeg?: number; distRoadM?: number; distPowerM?: number }
): string {
  if (locale === 'en') return flag.message;
  switch (flag.code) {
    case 'STEEP_SLOPE_GEOTECH_REQUIRED': {
      const slope = typeof gis?.slopeDeg === 'number' ? `${gis.slopeDeg.toFixed(1)}°` : 'cao';
      return `Địa hình dốc đứng (${slope}) yêu cầu thiết kế móng cọc xoắn/tường chắn có khảo sát địa chất và đường lên giật cấp.`;
    }
    case 'MODERATE_SLOPE_PIER_RECOMMENDED': {
      const slope = typeof gis?.slopeDeg === 'number' ? `${gis.slopeDeg.toFixed(1)}°` : 'trung bình';
      return `Độ dốc vừa (${slope}) kết hợp rất hiệu quả với móng trụ cột (Pier & Beam), tiết kiệm ~30% khối lượng đào đắp san nền.`;
    }
    case 'HYDROLOGY_FLOOD_SETBACK_ALERT':
      return 'Phát hiện nguy cơ thủy văn/ngập úng cao; cần bố trí khối nhà trên thềm địa hình cao hơn rãnh thoát nước tự nhiên.';
    case 'EXTENDED_DRIVEWAY_CRANE_ACCESS': {
      const road = typeof gis?.distRoadM === 'number' ? `${Math.round(gis.distRoadM)} m` : 'xa';
      return `Khoảng cách ra đường bộ (${road}) làm tăng chi phí làm đường nội khu và cần kiểm tra bán kính quay đầu cho xe cẩu mô-đun.`;
    }
    case 'OFFGRID_SOLAR_BATTERY_RECOMMENDED': {
      const power = typeof gis?.distPowerM === 'number' ? `${Math.round(gis.distPowerM)} m` : 'xa';
      return `Khoảng cách tới lưới điện (${power}) khiến phương án điện mặt trời + pin lưu trữ hiệu quả chi phí hơn kéo đường dây dài.`;
    }
    case 'OPTIMAL_BUILD_BENCH':
      return 'Địa hình thoai thoải, thoát nước tốt và thuận tiện kết nối cả đường giao thông lẫn lưới điện.';
    default:
      return flag.message;
  }
}

export function getPlanRationaleLocalized(
  slug: string,
  fallbackRationale: string,
  locale: Locale
): string {
  if (locale === 'vi' && PLAN_RATIONALES_VI[slug]) {
    return PLAN_RATIONALES_VI[slug];
  }
  return fallbackRationale;
}

// =========================================================================
// Space Planner bilingual content (canonical slugs/IDs stay unchanged for API)
// =========================================================================
export const SPACE_PLANNER_STANDARDS_VI: Record<
  string,
  { bathsLabel: string; tagline: string }
> = {
  adu: {
    bathsLabel: '1 Phòng tắm',
    tagline: 'Studio & cabin khách gọn nhẹ cho sân vườn hoặc giai đoạn 1 nghỉ dưỡng vùng ven.',
  },
  'small-bar': {
    bathsLabel: '1 Phòng tắm',
    tagline: 'Khối nhà tuyến tính tinh gọn với tầm nhìn thoáng và hiệu quả kết cấu cao.',
  },
  'medium-bar': {
    bathsLabel: '1,5 Phòng tắm',
    tagline: 'Mặt bằng 2–2,5 phòng ngủ cân đối cho nhà nghỉ cuối tuần hoặc gia đình trẻ.',
  },
  'big-bar': {
    bathsLabel: '2 Phòng tắm',
    tagline: 'Không gian tuyến tính rộng rãi tách biệt phòng ngủ chính và sảnh sinh hoạt mở.',
  },
  'small-l': {
    bathsLabel: '1,5 Phòng tắm',
    tagline: 'Mặt bằng chữ L hai cánh tạo khoảng hiên sân trong riêng tư và yên tĩnh.',
  },
  'big-l': {
    bathsLabel: '2,5 Phòng tắm',
    tagline: 'Mẫu chữ L cỡ lớn với khu bếp – phòng ăn mở rộng và cánh phòng ngủ chính biệt lập.',
  },
  dogtrot: {
    bathsLabel: '1,5 Phòng tắm',
    tagline: 'Hành lang gió có mái ở trung tâm phân tách khu tiếp khách và khối phòng ngủ.',
  },
  village: {
    bathsLabel: '2,5 Phòng tắm',
    tagline: 'Cụm nhiều khối nhà nhỏ lý tưởng cho tổ hợp đa thế hệ hoặc nghỉ dưỡng boutique.',
  },
};

export const SPACE_PLANNER_ADDONS_VI: Record<
  string,
  { label: string; detail: string }
> = {
  mudroom: {
    label: 'Thêm sảnh đệm (Mudroom)',
    detail: 'Tủ ghế thay giày, khu rửa chân và cửa đệm chắn mưa gió.',
  },
  'screened-porch': {
    label: 'Hiên lưới ngoài trời',
    detail: 'Không gian ăn uống & thư giãn ngoài trời nối liền mái chính.',
  },
  'home-office-loft': {
    label: 'Gác lửng làm việc (Loft)',
    detail: 'Phòng làm việc cách âm nhìn xuống phòng khách thông tầng.',
  },
  'sauna-deck': {
    label: 'Sàn Sauna & Thư giãn',
    detail: 'Phòng xông hơi gỗ tuyết tùng kết nối sân ngâm lạnh ngoài trời.',
  },
  'solar-ready': {
    label: 'Sẵn sàng điện mặt trời',
    detail: 'Đi sẵn ống kỹ thuật, tủ điện sạc xe điện và kết cấu mái lắp pin.',
  },
};

export const BEDROOM_LABELS_VI: Record<string, string> = {
  'Studio / 1 Bed': 'Studio / 1 PN',
  '2 Beds': '2 Phòng ngủ',
  '3 Beds': '3 Phòng ngủ',
  '4+ Beds': '4+ Phòng ngủ',
};

// =========================================================================
// Contact Page bilingual labels (canonical partnership enum preserved)
// =========================================================================
export const PARTNERSHIP_LABELS_I18N: Record<string, Record<Locale, string>> = {
  Realtor: { en: 'Realtor', vi: 'Môi giới BĐS' },
  Contractor: { en: 'Contractor', vi: 'Nhà thầu xây dựng' },
  Landowner: { en: 'Landowner', vi: 'Chủ sở hữu đất' },
  Developer: { en: 'Developer', vi: 'Nhà phát triển dự án' },
  'General Partner': { en: 'General Partner', vi: 'Đối tác chung' },
};

export const CONTACT_FIELD_LABELS_VI: Record<
  string,
  { label: string; placeholder: string }
> = {
  first_name: { label: 'Tên', placeholder: 'Nhập tên của bạn' },
  last_name: { label: 'Họ', placeholder: 'Nhập họ của bạn' },
  email: { label: 'Email', placeholder: 'ban@example.com' },
  phone: { label: 'Số điện thoại', placeholder: '09xx xxx xxx' },
};

// =========================================================================
// Onboarding Quiz (21 steps) Vietnamese translation overlay
// Keeps canonical questionId, fieldId, and option.value untouched for API!
// =========================================================================
export interface QuizQuestionTranslation {
  label?: string;
  headline: string;
  description?: string;
  fields?: Record<string, { label: string; placeholder: string }>;
  options?: Record<string, string>;
  startText?: string;
  endText?: string;
}

export const QUIZ_TRANSLATIONS_VI: Record<string, QuizQuestionTranslation> = {
  personal_details: {
    label: 'Rất vui được đồng hành cùng bạn!',
    headline: 'Tên của bạn là gì?',
    description: 'Thông tin này giúp đội ngũ kiến trúc sư TIE cá nhân hóa hồ sơ dự án cho bạn.',
    fields: {
      first_name: { label: 'Tên', placeholder: 'Tên của bạn' },
      last_name: { label: 'Họ', placeholder: 'Họ của bạn' },
    },
  },
  contact_details: {
    label: 'Kết nối với TIE',
    headline: 'Cách liên hệ thuận tiện nhất với bạn?',
    description: 'Chúng tôi sẽ gửi bản tóm tắt phương án và dự toán sơ bộ qua email của bạn.',
    fields: {
      user_email: { label: 'Email', placeholder: 'ban@example.com' },
      phone: { label: 'Số điện thoại', placeholder: '09xx xxx xxx (tùy chọn)' },
    },
  },
  location: {
    label: 'Khu vực dự kiến xây dựng',
    headline: 'Thửa đất / dự án của bạn nằm ở đâu?',
    description: 'Hỗ trợ cả các cụm nghỉ dưỡng Việt Nam (Ba Vì, Sóc Sơn, Lương Sơn, Đà Lạt, Bảo Lộc) và thị trường quốc tế.',
    fields: {
      state: { label: 'Tỉnh / Thành phố', placeholder: 'Ví dụ: Hà Nội — Ba Vì, Lâm Đồng — Đà Lạt' },
      town: { label: 'Xã / Phường / Khu vực', placeholder: 'Ví dụ: Yên Bài, Trại Mát...' },
    },
  },
  'own-land': {
    label: 'Khởi đầu từ quỹ đất',
    headline: 'Bạn đã sở hữu sẵn thửa đất chưa?',
    options: { yes: 'Đã có đất', no: 'Chưa có — đang tìm đất' },
  },
  use_case: {
    label: 'Nhu cầu xây dựng của bạn',
    headline: 'Giải pháp nhà ở TIE nào gần nhất với nhu cầu của bạn?',
    options: {
      starter_home: 'Nhà khởi đầu (Starter Home)',
      forever_home: 'Nhà ở lâu dài (Forever Home)',
      second_home: 'Nhà nghỉ cuối tuần (Second Home)',
      hybrid_home: 'Nhà ở kết hợp làm việc (Hybrid)',
      adu: 'Nhà phụ / Cabin khách (ADU)',
      investment_property: 'BĐS đầu tư cho thuê',
      microhospitality: 'Lưu trú sinh thái (Micro-Hospitality)',
      multi_generational_compound: 'Tổ hợp đa thế hệ (Compound)',
    },
  },
  budget: {
    label: 'Dự trù ngân sách',
    headline: 'Ngân sách dự kiến cho dự án của bạn là bao nhiêu?',
    description:
      'Các khoảng ngân sách dưới đây phản ánh tổng mức đầu tư thực tế (xây dựng + hoàn thiện + hạ tầng) từ các dự án tương đồng. Khoảng ngân sách nào gần nhất với kế hoạch của bạn?',
    options: {
      under_300k: 'Dưới 7,62 tỷ ₫ (< $300k)',
      '300k_400k': '7,62 – 10,16 tỷ ₫ ($300k – $400k)',
      '400k_500k': '10,16 – 12,70 tỷ ₫ ($400k – $500k)',
      '300k_500k': '7,62 – 12,70 tỷ ₫ ($300k – $500k)',
      '500k_750k': '12,70 – 19,05 tỷ ₫ ($500k – $750k)',
      '750k_1mm': '19,05 – 25,40 tỷ ₫ ($750k – $1M)',
      '1mm_1.5mm': '25,40 – 38,10 tỷ ₫ ($1M – $1.5M)',
      '1.5mm+': 'Từ 38,10 tỷ ₫ trở lên ($1.5M+)',
      doesnt_fit_my_budget: 'Các lựa chọn này chưa phù hợp ngân sách của tôi',
      im_really_not_sure: 'Tôi chưa chắc chắn — cần tư vấn thêm',
    },
  },
  timing: {
    label: 'Tiến độ mong muốn',
    headline: 'Kế hoạch thời gian triển khai dự án của bạn?',
    description: 'Hãy chia sẻ khung thời gian dự kiến để TIE xây dựng lộ trình thiết kế và thi công phù hợp.',
    options: {
      i_wish_it_was_already_done: 'Muốn triển khai càng sớm càng tốt',
      next_couple_months: 'Bắt đầu thiết kế trong 1–2 tháng tới',
      start_design_build_in_the_future: 'Lên thiết kế trước, thi công sau',
      a_year_away: 'Dự kiến khoảng 1 năm nữa mới khởi công',
    },
  },
  bedroom: {
    label: 'Bố cục công năng',
    headline: 'Bạn cần bao nhiêu phòng ngủ?',
    description:
      'TIE theo đuổi kiến trúc tinh gọn và đầy cảm xúc cho từng không gian sống. Hãy chia sẻ quy mô phòng ngủ bạn đang hình dung.',
    options: {
      studio: 'Studio',
      one_bedroom: '1 Phòng ngủ',
      two_bedrooms: '2 Phòng ngủ',
      three_bedrooms: '3 Phòng ngủ',
      '4_bedrooms': '4+ Phòng ngủ',
      multi_unit_development: 'Tổ hợp nhiều căn (Multi-unit)',
    },
  },
  sqft: {
    label: 'Quy mô diện tích',
    headline: 'Ước tính diện tích sàn mong muốn của bạn?',
    options: {
      '<500sqft': '< 46 m² (< 500 sqft)',
      '500-1000sqft': '46 – 93 m² (500 – 1.000 sqft)',
      '1000-1500sqft': '93 – 140 m² (1.000 – 1.500 sqft)',
      '1500-2000sqft': '140 – 186 m² (1.500 – 2.000 sqft)',
      '2000-3000sqft': '186 – 279 m² (2.000 – 3.000 sqft)',
      '3000+sqft': 'Trên 279 m² (3.000+ sqft)',
    },
  },
  standard_base: {
    label: 'Chọn mẫu nhà nền tảng',
    headline: 'Mẫu TIE Standard nào phù hợp để làm điểm khởi đầu?',
    description: 'Bạn có thể tham khảo lại danh mục 8 mẫu nhà mô-đun TIE Standards để dễ hình dung kích thước và bố cục.',
    options: {
      adu: 'ADU',
      small_l: 'Small L',
      big_l: 'Big L',
      dogtrot: 'Dogtrot',
      medium_bar: 'Medium Bar',
      big_bar: 'Big Bar',
      village: 'Village',
      im_looking_for_something_more_custom: 'Tôi muốn phương án tùy biến riêng hơn',
    },
  },
  interior_features: {
    label: 'Chi tiết tạo nên trải nghiệm',
    headline: 'Những hạng mục nội thất nào quan trọng nhất với bạn?',
    options: {
      chefs_kitchen: 'Bếp chuẩn đầu bếp',
      custom_millwork: 'Đồ gỗ đóng đo riêng',
      flexible_layout: 'Mặt bằng linh hoạt đa công năng',
      fireplace: 'Lò sưởi ấm áp',
      high_end_bathroom: 'Phòng tắm nghỉ dưỡng cao cấp',
      closet_space_storage: 'Kho lưu trữ & tủ âm tường rộng',
      large_dining_ability_to_host_a_dinner_party: 'Phòng ăn lớn đón khách / tiệc gia đình',
    },
  },
  inspiration: {
    label: 'Thấu hiểu gu thẩm mỹ',
    headline: 'Bạn đã lưu lại những hình ảnh kiến trúc yêu thích nào chưa?',
    description: 'Bạn có thể dán đường link tham khảo hoặc mô tả phong cách mong muốn (không bắt buộc).',
  },
  perfect_day: {
    label: 'Hình dung không gian sống',
    headline: 'Hãy mô tả một ngày trọn vẹn tại ngôi nhà tương lai của bạn',
    description: 'Sáng ngắm sương đồi, làm việc từ xa, hay tụ họp gia đình cuối tuần...',
  },
  financing: {
    label: 'Phương án tài chính',
    headline: 'Bạn dự định huy động nguồn vốn xây dựng theo cách nào?',
    options: {
      construction_loan: 'Vay vốn xây dựng ngân hàng',
      heloc_other_financing_approach: 'Hạn mức tín dụng / Phương án tài chính khác',
      cash: 'Vốn tự có (Tiền mặt)',
      im_not_sure_could_use_some_guidance: 'Chưa chắc chắn — cần tư vấn thêm',
    },
  },
  'rental-goals': {
    label: 'Khai thác lưu trú',
    headline: 'Bạn có dự định cho thuê khai thác nghỉ dưỡng không?',
    description:
      'Nếu dự định khai thác cho thuê lưu trú, mục tiêu của bạn là tối đa hóa lợi nhuận, kết hợp nghỉ dưỡng gia đình hay chỉ cho thuê định kỳ để bù chi phí vận hành?',
    options: {
      make_as_much_profit_as_possible: 'Tối đa hóa doanh thu & lợi nhuận cho thuê',
      blend_profit_with_some_personal_use: 'Kết hợp nghỉ dưỡng gia đình và cho thuê',
      rent_it_every_once_in_a_while_to_subsidize_carrying_costs:
        'Thi thoảng cho thuê để bù chi phí vận hành',
    },
  },
  coffee_shop: {
    label: 'Kết nối tiện ích xung quanh',
    headline: 'Bạn muốn khoảng cách tới quán cà phê / trung tâm dịch vụ bao xa?',
    options: {
      walking_distance: 'Đi bộ được',
      '5_minute_drive': 'Khoảng 5 phút lái xe',
      within_20_minutes: 'Trong vòng 20 phút lái xe',
      ill_be_self_sufficient_at_home: 'Tự túc hoàn toàn tại nhà',
      who_cares: 'Không quá quan trọng',
      within_an_hour: 'Trong bán kính 1 giờ di chuyển',
    },
  },
  neighbors: {
    label: 'Mức độ riêng tư',
    headline: 'Bạn mong muốn mức độ gần gũi với hàng xóm như thế nào?',
    description: 'Kéo thanh trượt tới vị trí mô tả đúng mức độ riêng tư mà bạn mong muốn cho ngôi nhà.',
    startText: 'Gần gũi, giao lưu hàng ngày',
    endText: 'Riêng tư tuyệt đối giữa thiên nhiên',
  },
  'nature-relationship': {
    label: 'Gắn kết thiên nhiên',
    headline: 'Bạn kết nối với thiên nhiên theo cách nào?',
    description: 'Làm vườn, trekking dạo rừng hay ngắm sao đêm giữa đồi núi?',
    options: {
      id_sleep_outside_everyday_if_i_could: 'Muốn hòa mình hoàn toàn ngoài trời mỗi ngày',
      if_the_weather_permits_im_outside: 'Thời tiết đẹp là ưu tiên sinh hoạt ngoài trời',
      open_the_doors_and_windows_and_feel_the_breeze_inside:
        'Mở rộng cửa kính đón gió trời & ánh sáng vào nhà',
      love_to_look_at_it: 'Thích ngắm cảnh quan từ không gian tiện nghi bên trong',
    },
  },
  concerns: {
    label: 'Ưu tiên kiểm soát rủi ro',
    headline: 'Điều gì khiến bạn băn khoăn nhất khi bắt đầu dự án?',
    options: {
      project_finances: 'Kiểm soát tổng mức đầu tư & phát sinh',
      project_timeline: 'Tiến độ thiết kế & thi công',
      designing_what_i_want: 'Thiết kế đúng nhu cầu sử dụng',
      finding_a_good_builder: 'Tìm nhà thầu thi công uy tín',
    },
  },
  'exicited-about': {
    label: 'Kỳ vọng của bạn',
    headline: 'Điều gì khiến bạn hào hứng nhất trong hành trình xây nhà này?',
  },
  deciding: {
    label: 'Mức độ sẵn sàng',
    headline: 'Bạn đang ở giai đoạn ra quyết định nào?',
    description: 'Bạn đang cân nhắc lựa chọn đơn vị đồng hành thiết kế và phát triển ngôi nhà như thế nào?',
    options: {
      with_huts_or_not_at_all: 'Tôi muốn triển khai trọn gói cùng TIE',
      weighing_options_but_happening: 'Đang cân nhắc phương án nhưng chắc chắn sẽ xây dựng',
      just_researching: 'Hiện tại mới đang tìm hiểu tham khảo',
    },
  },
};

export const QUIZ_BUDGET_VARIANT_DESC_VI: Record<string, string> = {
  'The Starter Home':
    'Khách hàng chọn Nhà khởi đầu (Starter Home) thường giữ diện tích gọn gàng và hoàn thiện tinh giản để tối ưu hiệu quả vốn. Các mức dưới đây phản ánh chi phí thực tế gần đây — mức nào phù hợp nhất với bạn?',
  'Hybrid Home':
    'Khách hàng chọn Nhà ở kết hợp khai thác (Hybrid Home) cân bằng không gian sinh hoạt gia đình với khu vực linh hoạt có thể tạo dòng tiền. Mức ngân sách nào gần nhất với kế hoạch của bạn?',
  Microhospitality:
    'Các dự án Lưu trú sinh thái (Micro-Hospitality) thường gồm từ 4 căn trở lên cùng tiện ích dùng chung bền bỉ. Mức ngân sách nào gần nhất với quy mô bạn dự kiến?',
  'Forever Home':
    'Khách hàng xây Nhà ở lâu dài (Forever Home) ưu tiên diện tích rộng rãi cho sinh hoạt toàn thời gian và gói hoàn thiện cao cấp. Khoảng ngân sách nào gần nhất với dự định của bạn?',
  ADU:
    'Với mô hình Nhà phụ / Cabin khách (ADU), hạ tầng đường vào và đấu nối điện nước ảnh hưởng chi phí đáng kể bên cạnh diện tích xây dựng. Khoảng ngân sách nào gần nhất với kế hoạch của bạn?',
  'Second Home':
    'Với Nhà nghỉ cuối tuần (Second Home), tổng vốn phụ thuộc vào tần suất sử dụng và độ biệt lập của thửa đất vùng ven. Khoảng ngân sách nào gần nhất với kế hoạch của bạn?',
  'Multigenerational Compound':
    'Mô hình Tổ hợp đa thế hệ (Compound) quy hoạch nhiều khối nhà độc lập cho nhiều gia đình trên cùng khu đất. Khoảng ngân sách nào gần nhất với dự định của bạn?',
  'Investment Property':
    'Với BĐS đầu tư khai thác lưu trú, ngân sách cần khớp với bài toán dòng tiền và tỷ suất cho thuê hàng tháng. Khoảng ngân sách nào gần nhất với mục tiêu của bạn?',
};

/**
 * Formats a budget option label dynamically if it contains USD figures while viewing in VND/VI.
 */
export function formatQuizBudgetOptionLabel(
  optionValue: string,
  originalText: string,
  locale: Locale,
  currency: Currency
): string {
  const numericBounds: Record<string, { min?: number; max?: number }> = {
    under_300k: { max: 300_000 },
    '300k_400k': { min: 300_000, max: 400_000 },
    '400k_500k': { min: 400_000, max: 500_000 },
    '300k_500k': { min: 300_000, max: 500_000 },
    '500k_750k': { min: 500_000, max: 750_000 },
    '750k_1mm': { min: 750_000, max: 1_000_000 },
    '1mm_1.5mm': { min: 1_000_000, max: 1_500_000 },
    '1.5mm+': { min: 1_500_000 },
  };

  if (optionValue === 'doesnt_fit_my_budget') {
    return locale === 'vi'
      ? 'Các lựa chọn này chưa phù hợp ngân sách của tôi'
      : originalText;
  }
  if (optionValue === 'im_really_not_sure') {
    return locale === 'vi'
      ? 'Tôi chưa chắc chắn — cần tư vấn thêm'
      : originalText;
  }

  const bounds = numericBounds[optionValue];
  if (bounds) {
    if (currency === 'VND') {
      if (bounds.min !== undefined && bounds.max !== undefined) {
        const minVnd = formatMoney(bounds.min, 'VND', locale, { compact: true });
        const maxVnd = formatMoney(bounds.max, 'VND', locale, { compact: true });
        const usdHint = `${formatMoney(bounds.min, 'USD', locale, { compact: true })} – ${formatMoney(bounds.max, 'USD', locale, { compact: true })}`;
        return `${minVnd} – ${maxVnd} (${usdHint})`;
      }
      if (bounds.max !== undefined) {
        const maxVnd = formatMoney(bounds.max, 'VND', locale, { compact: true });
        const usdHint = formatMoney(bounds.max, 'USD', locale, { compact: true });
        return locale === 'vi'
          ? `Dưới ${maxVnd} (< ${usdHint})`
          : `Under ${maxVnd} (< ${usdHint})`;
      }
      if (bounds.min !== undefined) {
        const minVnd = formatMoney(bounds.min, 'VND', locale, { compact: true });
        const usdHint = formatMoney(bounds.min, 'USD', locale, { compact: true });
        return locale === 'vi'
          ? `Từ ${minVnd} trở lên (${usdHint}+)`
          : `${minVnd}+ (${usdHint}+)`;
      }
    }

    if (locale === 'vi' && currency === 'USD') {
      if (bounds.min !== undefined && bounds.max !== undefined) {
        return `${formatMoney(bounds.min, 'USD', 'vi', { compact: true })} – ${formatMoney(bounds.max, 'USD', 'vi', { compact: true })}`;
      }
      if (bounds.max !== undefined) {
        return `Dưới ${formatMoney(bounds.max, 'USD', 'vi', { compact: true })}`;
      }
      if (bounds.min !== undefined) {
        return `Từ ${formatMoney(bounds.min, 'USD', 'vi', { compact: true })} trở lên`;
      }
    }
  }

  if (locale === 'vi' && QUIZ_TRANSLATIONS_VI.budget.options?.[optionValue]) {
    return QUIZ_TRANSLATIONS_VI.budget.options[optionValue];
  }
  return originalText;
}

// =========================================================================
// Tools Landing Page bilingual structured data
// =========================================================================
export const TOOLS_LANDING_I18N = {
  en: {
    docTitle: 'TIE Tools — TIE',
    navTools: 'The tools',
    navPricing: 'Pricing',
    navFaqs: 'FAQs',
    navLogin: 'Log in',
    navCta: 'Get started',
    heroTitle: 'Know if the numbers work before every step.',
    heroLead: 'The tools behind every TIE project.',
    heroPricePrefix: 'All tools for',
    heroPriceSuffix: 'a month.',
    heroCancel: 'Cancel anytime.',
    toolsKicker: 'The tools',
    toolsTitle: 'Four core workflows for confident rural builds.',
    cards: {
      'land-evaluator': {
        badge: 'WebGIS & AI',
        title: 'AI & GIS Land Evaluator',
        description:
          'Inspect digitized PostGIS parcels or drop a custom map pin to run live DEM topography, Sentinel-2 ecology, Random Forest buildability scores, Standard recommendations, and GBR cost forecasts.',
        cta: 'Open Land Evaluator',
      },
      'space-planner': {
        badge: 'Interactive Layout',
        title: 'Space Planner',
        description:
          'Start from any proven TIE Standard floorplan, toggle mudrooms, screened porches, lofts, or solar prep, and share your exact modifications with our studio.',
        cta: 'Open Space Planner',
      },
      'pro-forma': {
        badge: 'Financial Modeling',
        title: 'Development Pro Forma',
        description:
          'Model land acquisition, site work, hard construction costs, soft fees, and short- or long-term rental yield before signing a contract.',
        cta: 'Unlock with TIE Tools',
      },
      'feasibility-checklist': {
        badge: 'Site Intelligence',
        title: 'Parcel Feasibility Checklist',
        description:
          'Screen rural acreage systematically across terrain slope, power pole distance, well & septic soil suitability, and year-round driveway access.',
        cta: 'Start Site Checklist',
      },
    },
    dossierBadge: 'Account Dossier',
    dossierTitle: 'Saved Dossier & History',
    dossierDesc:
      'Reopen your saved AI land evaluations, compare 2–3 parcels side-by-side, export A4 feasibility PDFs, and review locked Space Plans & Pro-Forma estimates.',
    dossierCta: 'Open My Dossier',
    pricingKicker: 'Simple pricing',
    pricingTitle: 'One membership. Every planning tool included.',
    pricingDesc:
      "No enterprise tiers or surprise add-ons. Start modeling parcels and layouts today, and cancel whenever you've locked in your plan.",
    pricingPlanLabel: 'All TIE Tools Access',
    pricingPerMonth: '/ month',
    pricingPerks: [
      'Full interactive access to TIE Space Planner across all 8 Standards',
      'Dynamic Development Pro Forma with hard/soft cost breakdown & ROI',
      'Parcel Feasibility Checklist for slope, utilities, septic, and road access',
      'Save unlimited layout drafts and carry selections directly into Onboarding',
      'Cancel anytime with one click—no long-term commitment required',
    ],
    faqKicker: 'FAQs',
    faqTitle: 'Common questions.',
    faqs: [
      {
        question: 'What is included in the TIE Tools membership?',
        answer:
          'Your membership unlocks every planning tool we use internally on client builds: Space Planner for customizing TIE Standard layouts, the Development Pro Forma calculator, and our Parcel Feasibility Checklist.',
      },
      {
        question: 'Do I already need to own land before using TIE Tools?',
        answer:
          'Not at all. Most members subscribe while evaluating listings so they can test whether a specific lot, slope, and utility distance fit their all-in budget before making an offer.',
      },
      {
        question: 'How accurate are the Development Pro Forma build estimates?',
        answer:
          'Across our active projects, final build costs stay within 5% of pre-design TIE estimates. Pro Forma baselines update continuously from real general contractor bids in rural markets.',
      },
      {
        question: 'Can I carry my Space Planner layout into a full TIE project?',
        answer:
          'Yes. Your chosen Standard, bedroom count, modular add-ons, and custom layout notes transfer directly into our Project Onboarding flow so your architect starts with your exact brief.',
      },
      {
        question: 'How does cancellation work?',
        answer:
          'You can cancel anytime from your account settings. Your saved drafts remain accessible through the end of your current billing cycle with zero cancellation fees.',
      },
    ],
    footerBack: 'Back to TIE.com',
    footerPrivacy: 'Privacy Policy',
    footerTerms: 'Terms of Use',
  },
  vi: {
    docTitle: 'Bộ công cụ TIE Tools — TIE',
    navTools: 'Công cụ',
    navPricing: 'Bảng giá',
    navFaqs: 'Hỏi đáp',
    navLogin: 'Đăng nhập',
    navCta: 'Bắt đầu ngay',
    heroTitle: 'Kiểm chứng con số khả thi trước mọi quyết định xây dựng.',
    heroLead: 'Bộ công cụ AI, GIS và dự toán đứng sau mỗi dự án TIE.',
    heroPricePrefix: 'Trọn bộ công cụ chỉ',
    heroPriceSuffix: '/ tháng.',
    heroCancel: 'Hủy bất cứ lúc nào.',
    toolsKicker: 'Bộ công cụ cốt lõi',
    toolsTitle: 'Bốn quy trình cốt lõi cho dự án nghỉ dưỡng vùng ven.',
    cards: {
      'land-evaluator': {
        badge: 'WebGIS & AI',
        title: 'Thẩm định Thửa đất AI & GIS',
        description:
          'Khám phá các thửa đất số hóa PostGIS tại Ba Vì, Sóc Sơn, Lương Sơn, Đà Lạt, Bảo Lộc hoặc chấm tọa độ tùy chọn để chấm điểm địa hình DEM, sinh thái NDVI, đề xuất mẫu nhà và dự toán GBR.',
        cta: 'Mở công cụ Thẩm định đất',
      },
      'space-planner': {
        badge: 'Cấu hình Mặt bằng',
        title: 'Thiết kế Mặt bằng (Space Planner)',
        description:
          'Khởi tạo từ 8 mẫu nhà mô-đun TIE Standards, bật/tắt sảnh đệm, hiên lưới, gác lửng làm việc, sauna hoặc gói điện mặt trời và lưu trực tiếp lên tài khoản.',
        cta: 'Mở Space Planner',
      },
      'pro-forma': {
        badge: 'Mô hình Tài chính',
        title: 'Dự toán Chi phí Pro-Forma',
        description:
          'Ước tính đồng bộ chi phí hạ tầng mặt bằng, chi phí xây dựng phần thô/hoàn thiện, chi phí tư vấn và dự phòng với biên sai số mục tiêu dưới 5%.',
        cta: 'Mở khóa với TIE Tools',
      },
      'feasibility-checklist': {
        badge: 'Khảo sát Thực địa',
        title: 'Checklist Khả thi Thửa đất',
        description:
          'Sàng lọc có hệ thống độ dốc địa hình, khoảng cách đường điện/đường bộ, hành lang thoát lũ và khả năng đưa xe cẩu lắp ghép mô-đun.',
        cta: 'Bắt đầu kiểm tra đất',
      },
    },
    dossierBadge: 'Tủ Hồ sơ Cá nhân',
    dossierTitle: 'Hồ sơ Đã lưu & Lịch sử Thẩm định',
    dossierDesc:
      'Mở lại toàn bộ báo cáo thẩm định đất AI, chọn 2–3 thửa đất để so sánh song song, xuất báo cáo PDF khổ A4 và quản lý các bản vẽ Space Plans cùng bảng dự toán Pro-Forma.',
    dossierCta: 'Mở Tủ Hồ sơ',
    pricingKicker: 'Chi phí minh bạch',
    pricingTitle: 'Một gói thành viên. Mở khóa toàn bộ công cụ.',
    pricingDesc:
      'Không phân cấp phức tạp hay phụ phí ẩn. Bắt đầu đánh giá thửa đất và cấu hình mặt bằng ngay hôm nay, linh hoạt hủy bất cứ lúc nào.',
    pricingPlanLabel: 'Trọn bộ TIE Tools',
    pricingPerMonth: '/ tháng',
    pricingPerks: [
      'Truy cập đầy đủ Space Planner cho cả 8 mẫu nhà mô-đun TIE Standards',
      'Bảng dự toán Pro-Forma động phân tách chi phí thi công, hạ tầng và dự phòng',
      'Checklist khảo sát thửa đất theo độ dốc, điện/đường và rủi ro ngập úng',
      'Lưu không giới hạn bản vẽ mặt bằng và đồng bộ thẳng vào quy trình Khởi tạo dự án',
      'Hủy gói một chạm bất cứ lúc nào — không ràng buộc dài hạn',
    ],
    faqKicker: 'Câu hỏi thường gặp',
    faqTitle: 'Giải đáp nhanh.',
    faqs: [
      {
        question: 'Gói thành viên TIE Tools bao gồm những công cụ gì?',
        answer:
          'Tài khoản thành viên mở khóa toàn bộ công cụ nội bộ TIE dùng cho dự án khách hàng: Space Planner tùy biến 8 mẫu TIE Standards, công cụ tính Pro-Forma và Checklist khảo sát khả thi thửa đất.',
      },
      {
        question: 'Tôi chưa sở hữu đất có dùng được TIE Tools không?',
        answer:
          'Hoàn toàn được. Phần lớn người dùng sử dụng công cụ AI & GIS ngay trong giai đoạn đi xem đất vùng ven (Ba Vì, Sóc Sơn, Đà Lạt, Bảo Lộc...) để kiểm tra độ dốc, hạ tầng và tổng vốn trước khi đặt cọc.',
      },
      {
        question: 'Độ chính xác của mô hình dự toán Pro-Forma đạt mức nào?',
        answer:
          'Mô hình Gradient Boosting kết hợp dữ liệu không gian PostGIS đạt sai số thực nghiệm MAPE = 2,65% (dưới mục tiêu 5%), giúp chi phí thi công thực tế bám sát bảng dự toán tiền thiết kế.',
      },
      {
        question: 'Tôi có thể chuyển bản vẽ Space Planner sang hồ sơ thiết kế chính thức không?',
        answer:
          'Có. Mẫu TIE Standard, số phòng ngủ, danh sách mô-đun mở rộng và ghi chú tùy biến sẽ được chuyển thẳng sang luồng Khởi tạo dự án để kiến trúc sư triển khai ngay.',
      },
      {
        question: 'Chính sách hủy gói hoạt động như thế nào?',
        answer:
          'Bạn có thể hủy bất cứ lúc nào trong phần tài khoản. Các bản vẽ và báo cáo thẩm định đã lưu vẫn được bảo toàn đến hết chu kỳ hiện tại với 0 phí hủy.',
      },
    ],
    footerBack: 'Quay lại TIE.com',
    footerPrivacy: 'Chính sách bảo mật',
    footerTerms: 'Điều khoản sử dụng',
  },
} as const;
