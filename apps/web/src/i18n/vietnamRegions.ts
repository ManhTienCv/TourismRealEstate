import type { RegionalFieldContext } from './types';

export const REGIONAL_FIELD_CONTEXTS: Record<string, RegionalFieldContext> = {
  'VN-BAVI': {
    code: 'VN-BAVI',
    country: 'VN',
    name: {
      en: 'Ba Vì Foothills',
      vi: 'Vùng chân núi Ba Vì',
    },
    province: {
      en: 'Hanoi (Western Highland)',
      vi: 'Hà Nội (Khu vực đồi gò phía Tây)',
    },
    distanceFromHub: {
      en: '~50–60 km west of central Hanoi (65–80 min via Thăng Long Blvd)',
      vi: 'Cách trung tâm Hà Nội ~50–60 km (65–80 phút qua Đại lộ Thăng Long)',
    },
    elevationBand: {
      en: '120–380 m ASL · Gentle to moderate hill contours',
      vi: 'Cao độ 120–380 m · Địa hình đồi gò thoai thoải đến dốc vừa',
    },
    terrainAndClimate: {
      en: 'Cool microclimate around Mount Tản Viên with tea hills, eucalyptus canopy, and wide valley corridors toward the Đà River.',
      vi: 'Vi khí hậu mát dịu quanh chân núi Tản Viên, xen kẽ đồi chè, rừng keo và tầm nhìn thung lũng hướng sông Đà.',
    },
    geotechAndFoundation: {
      en: 'Lateritic hill soils perform well with contour-aligned linear footprints; moderate slopes (8°–16°) save ~30% earthwork using pier-and-beam foundations.',
      vi: 'Đất đồi feralit ổn định, ưu tiên nhà tuyến tính bám đường đồng mức; độ dốc 8°–16° dùng móng trụ cột (Pier & Beam) giảm ~30% khối lượng san gạt.',
    },
    recommendedUseCases: {
      en: 'Weekend Second Home, Boutique Micro-Hospitality, Family Retreat',
      vi: 'Nhà nghỉ cuối tuần (Second Home), Lưu trú sinh thái quy mô nhỏ, Khu nghỉ dưỡng gia đình',
    },
    recommendedStandards: ['medium-bar', 'dogtrot', 'small-l'],
    costMultiplierNote: {
      en: 'Regional hard-cost index ×0.92 · Strong contractor supply from Hanoi',
      vi: 'Hệ số chi phí khu vực ×0.92 · Nguồn nhà thầu & vật tư dồi dào từ Hà Nội',
    },
  },
  'VN-SOCSON': {
    code: 'VN-SOCSON',
    country: 'VN',
    name: {
      en: 'Sóc Sơn Pine Forest & Lakes',
      vi: 'Rừng thông & Hồ Sóc Sơn',
    },
    province: {
      en: 'Hanoi (Northern Pine Belt)',
      vi: 'Hà Nội (Vành đai rừng thông phía Bắc)',
    },
    distanceFromHub: {
      en: '~35–45 km north of central Hanoi (45–55 min; ~20 min to Nội Bài Airport)',
      vi: 'Cách trung tâm Hà Nội ~35–45 km (45–55 phút; ~20 phút tới sân bay Nội Bài)',
    },
    elevationBand: {
      en: '60–240 m ASL · Forested slopes & lakefront shelves (Đồng Đò, Hàm Lợn)',
      vi: 'Cao độ 60–240 m · Sườn đồi thông và thềm ven hồ (Đồng Đò, Hàm Lợn)',
    },
    terrainAndClimate: {
      en: 'High NDVI pine canopy and lakeside breeze create prime weekend getaway demand with strict tree-preservation priorities.',
      vi: 'Chỉ số thảm thực vật NDVI rừng thông cao cùng gió hồ tự nhiên tạo nhu cầu nghỉ dưỡng cuối tuần mạnh, đòi hỏi giữ tối đa tán cây bản địa.',
    },
    geotechAndFoundation: {
      en: 'Low-impact elevated piers protect pine root zones and lake drainage buffers while keeping crane mobilization short.',
      vi: 'Móng nâng nhẹ ít đào đắp giúp bảo vệ rễ rừng thông và hành lang thoát nước hồ, rút ngắn cự ly vận chuyển cẩu lắp mô-đun.',
    },
    recommendedUseCases: {
      en: 'High-Occupancy Weekend Rental, Hybrid Work Cabin, Forest Second Home',
      vi: 'Biệt thự rừng thông cho thuê cuối tuần, Nhà ở kết hợp làm việc từ xa, Second Home cận đô',
    },
    recommendedStandards: ['small-bar', 'dogtrot', 'medium-bar'],
    costMultiplierNote: {
      en: 'Regional hard-cost index ×0.90 · Fast material logistics near Hanoi ring road',
      vi: 'Hệ số chi phí khu vực ×0.90 · Logistics vật liệu thuận lợi gần vành đai Hà Nội',
    },
  },
  'VN-LUONGSON': {
    code: 'VN-LUONGSON',
    country: 'VN',
    name: {
      en: 'Lương Sơn Valley & Streams',
      vi: 'Thung lũng & Suối Lương Sơn',
    },
    province: {
      en: 'Hòa Bình (Northwest Gateway)',
      vi: 'Hòa Bình (Cửa ngõ Tây Bắc)',
    },
    distanceFromHub: {
      en: '~40–50 km southwest of central Hanoi (55–70 min via National Route 6)',
      vi: 'Cách trung tâm Hà Nội ~40–50 km (55–70 phút qua Quốc lộ 6)',
    },
    elevationBand: {
      en: '80–260 m ASL · Broad valley floors, natural streams & limestone backdrop',
      vi: 'Cao độ 80–260 m · Thung lũng thoáng rộng, suối tự nhiên và dãy núi đá vôi',
    },
    terrainAndClimate: {
      en: 'Expansive rural parcels with gentle benches and scenic karst ridges offer generous build envelopes for multi-pavilion compounds.',
      vi: 'Quỹ đất vùng ven diện tích lớn, nhiều bãi bằng tự nhiên lưng tựa núi đá vôi, rất phù hợp quy hoạch tổ hợp nhiều khối nhà.',
    },
    geotechAndFoundation: {
      en: 'Gentle lower benches suit slab-on-grade or crawl-space foundations; verify stream setback (MNDWI / flood index) during wet season.',
      vi: 'Thềm đất thấp thoai thoải phù hợp móng bè hoặc móng nâng; cần kiểm tra hành lang thoát lũ suối (MNDWI / chỉ số ngập) vào mùa mưa.',
    },
    recommendedUseCases: {
      en: 'Multi-Generational Compound, Eco-Farmstay Village, Large Courtyard Estate',
      vi: 'Tổ hợp đại gia đình (Multi-Gen), Làng nghỉ dưỡng sinh thái (Village), Biệt thự sân vườn lớn',
    },
    recommendedStandards: ['village', 'big-l', 'big-bar'],
    costMultiplierNote: {
      en: 'Regional hard-cost index ×0.89 · Most competitive rural land & build basis in Northern VN',
      vi: 'Hệ số chi phí khu vực ×0.89 · Mặt bằng chi phí đất và thi công cạnh tranh nhất khu vực phía Bắc',
    },
  },
  'VN-DALAT': {
    code: 'VN-DALAT',
    country: 'VN',
    name: {
      en: 'Đà Lạt Highland Ridges',
      vi: 'Cao nguyên sườn đồi Đà Lạt',
    },
    province: {
      en: 'Lâm Đồng (Langbiang Plateau)',
      vi: 'Lâm Đồng (Cao nguyên Langbiang)',
    },
    distanceFromHub: {
      en: '~300 km from HCMC (~50 min flight to Liên Khương + 30–40 min transfer)',
      vi: 'Cách TP.HCM ~300 km (~50 phút bay tới Liên Khương + 30–40 phút di chuyển)',
    },
    elevationBand: {
      en: '1,400–1,600 m ASL · Steep pine valleys & cloud-hunting ridgelines',
      vi: 'Cao độ 1.400–1.600 m · Sườn thung lũng thông dốc cao và sống đồi săn mây',
    },
    terrainAndClimate: {
      en: 'Temperate 15–24°C climate year-round with morning mist and dramatic elevation views; high seasonal rainfall on hillside slopes.',
      vi: 'Khí hậu ôn đới 15–24°C quanh năm, nhiều sương mù sáng và tầm nhìn thung lũng sâu; lượng mưa sườn đồi lớn vào mùa mưa.',
    },
    geotechAndFoundation: {
      en: 'High DEM slopes (> 14°) require engineered pier-and-beam or helical piers, stepped stormwater drainage, and moisture-resistant cladding.',
      vi: 'Độ dốc DEM cao (> 14°) đòi hỏi móng trụ cột / cọc khoan sâu, rãnh thu thoát nước bậc thang chống trượt lở và lớp vỏ bao che chống ẩm tốt.',
    },
    recommendedUseCases: {
      en: 'Premium Highland Villa, Cloud-View Boutique Homestay, Wellness Retreat',
      vi: 'Biệt thự nghỉ dưỡng cao nguyên cao cấp, Homestay săn mây boutique, Retreat chăm sóc sức khỏe',
    },
    recommendedStandards: ['small-bar', 'medium-bar', 'big-bar'],
    costMultiplierNote: {
      en: 'Regional hard-cost index ×1.04 · Reflects highland grading, drainage & haulage',
      vi: 'Hệ số chi phí khu vực ×1.04 · Phản ánh chi phí vận chuyển đèo dốc, móng trụ và thoát nước sườn đồi',
    },
  },
  'VN-BAOLOC': {
    code: 'VN-BAOLOC',
    country: 'VN',
    name: {
      en: 'Bảo Lộc Tea & Waterfall Plateau',
      vi: 'Cao nguyên trà & Thác Bảo Lộc',
    },
    province: {
      en: 'Lâm Đồng (Southern Central Highlands)',
      vi: 'Lâm Đồng (Nam Tây Nguyên)',
    },
    distanceFromHub: {
      en: '~190 km from HCMC (3.5–4 hrs via Dầu Giây – Liên Khương expressway corridor)',
      vi: 'Cách TP.HCM ~190 km (3,5–4 giờ qua trục cao tốc Dầu Giây – Liên Khương)',
    },
    elevationBand: {
      en: '750–900 m ASL · Rolling basalt tea hills, lakes & cascading streams',
      vi: 'Cao độ 750–900 m · Đồi đất đỏ bazan trồng trà uốn lượn, hồ và suối thác',
    },
    terrainAndClimate: {
      en: 'Pleasant 18–26°C plateau weather with lower land acquisition cost than Đà Lạt and ample sun exposure for hybrid solar packages.',
      vi: 'Khí hậu cao nguyên dễ chịu 18–26°C, giá đất mềm hơn Đà Lạt cùng số giờ nắng ổn định, thuận lợi tích hợp năng lượng mặt trời.',
    },
    geotechAndFoundation: {
      en: 'Fertile basalt red soil on rolling slopes (6°–14°); pairs efficiently with crawl-space or pier foundations and solar-ready heat-pump systems.',
      vi: 'Đất đỏ bazan trên triền đồi 6°–14° phù hợp móng nâng (Crawl Space) hoặc móng trụ cột, kết hợp hiệu quả gói Solar-Ready + bơm nhiệt.',
    },
    recommendedUseCases: {
      en: 'Eco-Resort Micro-Hospitality, Tea-Hill Second Home, Off-Grid Hybrid Retreat',
      vi: 'Cụm lưu trú sinh thái đồi trà, Second Home nghỉ dưỡng dài ngày, Retreat tích hợp điện mặt trời',
    },
    recommendedStandards: ['dogtrot', 'village', 'small-l'],
    costMultiplierNote: {
      en: 'Regional hard-cost index ×0.95 · Balanced highland build cost & high acreage value',
      vi: 'Hệ số chi phí khu vực ×0.95 · Cân bằng tốt giữa chi phí xây dựng và diện tích quỹ đất rộng',
    },
  },
  'US-CATSKILLS': {
    code: 'US-CATSKILLS',
    country: 'US',
    name: {
      en: 'Catskills Mountains (US Benchmark)',
      vi: 'Vùng núi Catskills (Đối chiếu Quốc tế)',
    },
    province: {
      en: 'New York State, USA',
      vi: 'Bang New York, Hoa Kỳ',
    },
    distanceFromHub: {
      en: '~2–2.5 hrs north of New York City',
      vi: 'Cách thành phố New York ~2–2,5 giờ lái xe',
    },
    elevationBand: {
      en: '450–850 m ASL · Forested mountain ridges',
      vi: 'Cao độ 450–850 m · Rừng núi ôn đới 4 mùa',
    },
    terrainAndClimate: {
      en: 'Four-season rural benchmark dataset used to cross-calibrate TIE modular cold-climate insulation and sloped driveway models.',
      vi: 'Tập mẫu vùng ven quốc tế dùng để hiệu chuẩn chéo mô hình cách nhiệt 4 mùa và đường dẫn xe vùng dốc.',
    },
    geotechAndFoundation: {
      en: 'Frost-depth piers and snow-load roofs calibrate structural baseline across international regions.',
      vi: 'Móng sâu chống băng giá và kết cấu chịu tải tuyết giúp kiểm chứng độ bền mô hình ở vùng địa hình khắc nghiệt.',
    },
    recommendedUseCases: {
      en: 'International Benchmark Comparison · Weekend Retreat',
      vi: 'Đối chiếu học thuật Quốc tế · Nhà nghỉ dưỡng vùng núi',
    },
    recommendedStandards: ['medium-bar', 'big-bar', 'dogtrot'],
    costMultiplierNote: {
      en: 'Regional hard-cost index ×1.08 · Northeast US rural labor baseline',
      vi: 'Hệ số chi phí khu vực ×1.08 · Mặt bằng nhân công xây dựng vùng Đông Bắc Hoa Kỳ',
    },
  },
  'US-HUDSON': {
    code: 'US-HUDSON',
    country: 'US',
    name: {
      en: 'Hudson Valley (US Benchmark)',
      vi: 'Thung lũng Hudson (Đối chiếu Quốc tế)',
    },
    province: {
      en: 'New York State, USA',
      vi: 'Bang New York, Hoa Kỳ',
    },
    distanceFromHub: {
      en: '~1.5–2 hrs north of New York City',
      vi: 'Cách thành phố New York ~1,5–2 giờ lái xe',
    },
    elevationBand: {
      en: '90–320 m ASL · River meadows & wooded bluffs',
      vi: 'Cao độ 90–320 m · Thảo nguyên ven sông và vách đồi rừng',
    },
    terrainAndClimate: {
      en: 'Reference rural market featuring gentle rolling clearings, mature deciduous woods, and high architectural hospitality demand.',
      vi: 'Thị trường nghỉ dưỡng vùng ven tham chiếu với địa hình đồi cỏ nhẹ, rừng cây lâu năm và nhu cầu kiến trúc lưu trú cao.',
    },
    geotechAndFoundation: {
      en: 'Gentle grades and good highway access provide upper-tier buildability reference benchmarks.',
      vi: 'Độ dốc nhẹ và kết nối đường bộ tốt đóng vai trò mốc chuẩn so sánh độ khả thi xây dựng cao.',
    },
    recommendedUseCases: {
      en: 'International Benchmark Comparison · Forever Home / Compound',
      vi: 'Đối chiếu học thuật Quốc tế · Biệt thự ngoại ô / Tổ hợp gia đình',
    },
    recommendedStandards: ['big-l', 'small-l', 'village'],
    costMultiplierNote: {
      en: 'Regional hard-cost index ×1.12 · Hudson Valley construction index',
      vi: 'Hệ số chi phí khu vực ×1.12 · Chỉ số chi phí thi công khu vực Hudson Valley',
    },
  },
};

export function getRegionalFieldContext(regionCode?: string | null): RegionalFieldContext | null {
  if (!regionCode) return null;
  const key = regionCode.trim().toUpperCase();
  return REGIONAL_FIELD_CONTEXTS[key] || null;
}

export const VN_LOCATION_SUGGESTIONS: string[] = [
  'Hà Nội — Ba Vì',
  'Hà Nội — Sóc Sơn',
  'Hòa Bình — Lương Sơn',
  'Lâm Đồng — Đà Lạt',
  'Lâm Đồng — Bảo Lộc',
  'Vĩnh Phúc — Tam Đảo',
  'Quảng Ninh — Hạ Long / Vân Đồn',
  'Khánh Hòa — Nha Trang / Cam Lâm',
  'Bà Rịa – Vũng Tàu — Hồ Tràm',
  'Kiên Giang — Phú Quốc',
  'Đà Nẵng — Sơn Trà / Hòa Vang',
  'Thừa Thiên Huế — Lăng Cô',
];
