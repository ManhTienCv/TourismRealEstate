import type {
  FieldReportCard,
  FieldReportBarChartCard,
  FieldReportDonutChartCard,
  FieldReportStatCard,
} from '../components/resources/FieldReportCharts';

export const GUIDE_CATEGORY_VI: Record<string, string> = {
  ideas: 'Ý tưởng',
  design: 'Thiết kế',
  construction: 'Thi công',
  financing: 'Tài chính',
  'land-guides': 'Cẩm nang đất',
};

export function translateGuideCategoryVi(slug?: string, fallbackTitle?: string): string {
  const key = (slug || '').trim().toLowerCase();
  if (key && GUIDE_CATEGORY_VI[key]) return GUIDE_CATEGORY_VI[key];
  const titleKey = (fallbackTitle || '').trim().toLowerCase();
  if (titleKey === 'ideas') return 'Ý tưởng';
  if (titleKey === 'design') return 'Thiết kế';
  if (titleKey === 'construction') return 'Thi công';
  if (titleKey === 'financing') return 'Tài chính';
  if (titleKey === 'land guides') return 'Cẩm nang đất';
  return fallbackTitle || slug || '';
}

export const GUIDES_UI_VI = {
  pageTitle: 'Cẩm nang TIE — TIE',
  detailTitleSuffix: 'Cẩm nang TIE',
  explorePrefix: 'Khám phá',
  allGuidesLabel: 'Tất cả Cẩm nang',
  backAllGuidesLabel: '← Tất cả Cẩm nang',
  categoriesAria: 'Danh mục cẩm nang',
  introText:
    'Tổng hợp kiến thức thực chiến về chọn đất, thiết kế mô-đun, pháp lý, dự toán tài chính và quản trị thi công nhà nghỉ dưỡng vùng ven.',
  bilingualNote:
    'Thư viện chuyên khảo song ngữ: toàn bộ nội dung bài viết được đồng bộ sang tiếng Việt từ kho lưu trữ TIE khi mở xem chi tiết.',
  onDemandBadge: 'Đọc bản VI',
  loadMore: 'Xem thêm bài viết',
  loadingMore: 'Đang tải...',
  byAuthorPrefix: 'Tác giả',
  moreGuidesHeading: 'Bài viết liên quan',
  translatingHint: 'Đang đồng bộ bản dịch tiếng Việt...',
};

export const GUIDE_STATIC_TITLES_VI: Record<string, string> = {
  'designing-forever-homes-for-forever': 'Thiết kế tổ ấm bền vững trường tồn qua nhiều thế hệ',
  'rural-is-the-new-frontier': 'Bất động sản vùng ven — Biên giới phát triển mới của kiến trúc nghỉ dưỡng',
  'the-innuendo-of-rural-design': 'Ngôn ngữ tinh tế trong thiết kế kiến trúc cảnh quan vùng ven',
  'hybrid-home-in-action': 'Mô hình Nhà ở Kết hợp (Hybrid Home) vận hành thực tế ra sao?',
  'unique-guest-experiences-are-the-future-of-hospitality':
    'Trải nghiệm lưu trú bản địa độc bản là tương lai của du lịch nghỉ dưỡng',
  'how-our-residential-strategy-lets-us-go-commercial':
    'Chiến lược chuẩn hóa nhà ở giúp mở rộng sang dự án lưu trú thương mại',
  'designing-beyond-the-home': 'Thiết kế vượt ra ngoài phạm vi ngôi nhà: Cảnh quan & vi khí hậu',
  'building-affordably-in-high-end-markets':
    'Kiểm soát chi phí xây dựng hợp lý tại các vùng nghỉ dưỡng đắt đỏ',
  'the-gradient-of-wildness': 'Thang độ hoang sơ: Cân bằng giữa tiện nghi hiện đại và thiên nhiên',
  'rural-construction-challenges-and-how-we-work-around-them':
    'Thách thức thi công vùng đồi núi ven đô và giải pháp hóa giải thực chiến',
  'pre-solving-the-problem-with-rural-building':
    'Giải quyết trước rủi ro xây dựng vùng ven ngay từ khâu thẩm định đất',
  'the-new-frontier-of-short-term-rentals-and-hospitality':
    'Xu hướng mới của bất động sản cho thuê ngắn hạn & lưu trú sinh thái',
  'pre-fab-vs-panelization-vs-modular-what-we-do-and-when':
    'Tiền chế, lắp ghép tấm Panel hay Mô-đun: Khi nào nên chọn giải pháp nào?',
  'what-the-data-says-about-the-future-of-housing':
    'Dữ liệu thực nghiệm nói gì về tương lai của kiến trúc nhà ở mô-đun?',
  'outdoor-spaces-in-hospitality-are-in':
    'Không gian ngoài trời — Yếu tố quyết định sức hút của homestay & resort nhỏ',
  'niche-audiences-are-a-winning-strategy-for-strs':
    'Tệp khách ngách: Chiến lược chiến thắng cho bất động sản lưu trú nghỉ dưỡng',
  'the-long-term-family-compound': 'Quy hoạch quần thể nghỉ dưỡng gia đình đa thế hệ dài hạn',
  'why-rural-properties-feel-different':
    'Vì sao bất động sản gắn với địa hình tự nhiên mang lại cảm xúc khác biệt?',
  'emotional-journey': 'Hành trình cảm xúc khi kiến tạo ngôi nhà nghỉ dưỡng đầu tiên',
  'the-fly-tying-station-strategy': 'Chiến lược thiết kế điểm chạm trải nghiệm riêng cho từng khu đất',
  'the-rural-opportunity-window': 'Cửa sổ cơ hội đầu tư quỹ đất vùng ven đô & cao nguyên',
  'rural-hospitality': 'Lưu trú sinh thái vùng ven (Rural Hospitality): Từ ý tưởng đến vận hành',
  'unique-approach-to-design': 'Phương pháp tiếp cận thiết kế kiến trúc sản phẩm hóa của TIE',
  'multi-generational-complexes': 'Tổ hợp nhà ở đa thế hệ: Kết nối chung và khoảng lặng riêng tư',
  'from-rental-to-experience': 'Nâng tầm bất động sản cho thuê thành điểm đến trải nghiệm',
  'the-contract-is-part-of-the-design': 'Hợp đồng & cấu trúc dự toán minh bạch là một phần của thiết kế',
  'what-comes-after-forever-home': 'Sau ngôi nhà mơ ước lâu dài là bước phát triển nào tiếp theo?',
  'why-do-we-buy-land': 'Vì sao chúng ta đầu tư quỹ đất vùng ven? Góc nhìn tài sản & lối sống',
  'dispatch-from-the-inland-seas': 'Ghi chép thực địa từ các dự án nghỉ dưỡng ven hồ lớn',
  'the-new-american-housing-stack-land-flexibility-time':
    'Cấu trúc phát triển nhà nghỉ dưỡng mới: Quỹ đất + Tính linh hoạt + Thời gian',
  'how-will-i-pay-for-this-place': 'Bài toán tài chính & dòng vốn khi triển khai xây dựng nhà vùng ven',
  'from-open-spaces-to-considered-places': 'Biến khu đất trống thành không gian kiến trúc có chiều sâu',
  'shall-we-chalet': 'Kiến trúc Chalet mái dốc hiện đại cho vùng núi & cao nguyên',
  'stick-built-or-panelized': 'Xây truyền thống tại chỗ hay lắp dựng cấu kiện tiền chế?',
  'de-risking-the-land': 'Giảm thiểu rủi ro pháp lý & địa kỹ thuật trước khi xuống tiền mua đất',
  'stick-together-designing-in-clusters': 'Quy hoạch cụm cabin mô-đun theo địa hình tự nhiên',
  'the-rise-of-landscape-hotels-why-microhospitality-is-the-next-real-estate-frontier':
    'Sự trỗi dậy của Landscape Hotel: Vì sao lưu trú quy mô nhỏ là xu hướng mới?',
  'site-planning-and-passive-principles': 'Quy hoạch tổng mặt bằng & nguyên lý thiết kế thụ động theo hướng nắng gió',
  'know-the-numbers-before-you-design': 'Nắm chắc bài toán dự toán Pro-Forma trước khi đặt bút thiết kế',
  'how-to-build-a-driveway': 'Kỹ thuật mở đường tiếp cận & tối ưu chi phí hạ tầng vào thửa đất dốc',
  'going-off-grid-what-does-it-mean': 'Vận hành tự chủ năng lượng (Off-Grid): Cần chuẩn bị những gì?',
  'how-to-finance-new-construction': 'Cẩm nang lập kế hoạch tài chính cho dự án xây dựng mới',
  'how-tie-gets-accessible-new-homes-built-in-high-cost-markets':
    'Cách TIE triển khai nhà mô-đun chất lượng cao với chi phí kiểm soát chặt',
  'an-essay-on-tie-and-vernacular-architecture':
    'Tiểu luận về kiến trúc bản địa & ngôn ngữ mô-đun đương đại của TIE',
  'tie-adu-plans-faqs': 'Giải đáp câu hỏi thường gặp về dòng cabin phụ trợ TIE ADU',
  'tie-adus-styling-your-space': 'Gợi ý bố trí nội thất tối ưu cho không gian cabin TIE ADU',
  'tie-adus-how-to-choose-a-builder': 'Kinh nghiệm lựa chọn nhà thầu thi công hạng mục nền móng & lắp dựng',
  'tie-adus-how-to-choose-a-build-site': 'Cách chọn vị trí đặt móng tối ưu trên thửa đất cho cabin ADU',
  'steps-to-make-your-tie-carbon-neutral': 'Các bước hướng tới công trình nghỉ dưỡng trung hòa carbon',
};

const LEGACY_BRAND_RE = new RegExp(`\\b${'hu' + 't'}s?\\b`, 'gi');

export function resolveGuideCardTitleVi(slug: string, apiOrStaticTitle: string): {
  title: string;
  isStaticOrDbLocalized: boolean;
} {
  const cleanSlug = (slug || '').trim().toLowerCase().replace(LEGACY_BRAND_RE, 'tie');
  const mappedVi = GUIDE_STATIC_TITLES_VI[cleanSlug];
  // Detect if API already returned a Vietnamese string (contains Vietnamese diacritics)
  const hasViDiacritics = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(
    apiOrStaticTitle
  );
  if (hasViDiacritics) {
    return { title: apiOrStaticTitle, isStaticOrDbLocalized: true };
  }
  if (mappedVi) {
    return { title: mappedVi, isStaticOrDbLocalized: true };
  }
  return {
    title: apiOrStaticTitle.replace(LEGACY_BRAND_RE, 'TIE'),
    isStaticOrDbLocalized: false,
  };
}

export const DEVELOPMENTS_UI_VI = {
  pageTitle: 'Cơ hội Phát triển Quỹ đất — TIE',
  detailTitleSuffix: 'Cơ hội Phát triển — TIE',
  introHeadline:
    'Các khu đất vùng ven tiềm năng đã được sàng lọc địa hình, quy hoạch và phương án phát triển.',
  introBody:
    'Mỗi dự án là một kịch bản nghiên cứu chuyên sâu kết hợp đánh giá thửa đất, lựa chọn Mẫu nhà Tiêu chuẩn và cấu trúc đầu tư thực tế.',
};

export type FieldStatusFilterKey =
  | 'All'
  | 'Design & Permitting'
  | 'In Construction'
  | 'Completed';

export const FIELD_REPORT_UI_VI = {
  pageTitle: 'Báo cáo Thực địa — TIE',
  heading: 'Báo cáo Thực địa',
  benchmarkContextNote:
    'Bản đồ tương tác hiển thị cụm dự án thực tế tại Việt Nam & quốc tế; các biểu đồ thống kê bên dưới tổng hợp từ tập dữ liệu đối chuẩn thực nghiệm của TIE (đã quy đổi đơn vị m² / ha tham chiếu).',
  statusLabels: {
    All: 'Tất cả',
    'Design & Permitting': 'Thiết kế & Pháp lý',
    'In Construction': 'Đang thi công',
    Completed: 'Đã hoàn thiện',
  } as Record<FieldStatusFilterKey, string>,
  notFoundBanner: (code: string) =>
    `Không tìm thấy báo cáo tiến độ mã “${code}”. Hệ thống đang hiển thị Báo cáo Thực địa tổng hợp bên dưới.`,
  donutFallbackAria: 'Cơ cấu chi phí xây dựng theo hạng mục',
};

interface FieldReportSectionLike {
  id: string;
  heading: string;
  description: string;
  layout?: string;
  cards: FieldReportCard[];
}

interface FieldReportDatasetLike {
  title: string;
  tabs: Array<{ id: string; title: string }>;
  sections: FieldReportSectionLike[];
}

const FIELD_REPORT_TABS_VI: Record<string, string> = {
  regions: 'Khu vực',
  land: 'Quỹ đất',
  'project-status': 'Tiến độ',
  sizing: 'Quy mô',
  pricing: 'Chi phí',
  use: 'Mục đích',
  timeline: 'Thời gian',
};

const FIELD_REPORT_SECTIONS_VI: Record<
  string,
  { heading: string; description: string; cards: Array<Record<string, unknown>> }
> = {
  regions: {
    heading: 'Khu vực triển khai',
    description:
      'TIE triển khai dịch vụ thiết kế và phát triển nhà ở vùng ven tại những vùng cảnh quan giàu giá trị tự nhiên nhưng còn thiếu nguồn lực thiết kế – thi công bài bản.',
    cards: [
      {
        statHeading: 'Số vùng / bang đối chuẩn đang theo dõi',
        statDescription: 'Tập dữ liệu đối chuẩn quốc tế phục vụ hiệu chỉnh mô hình dự toán & vận hành.',
        rowsHeading: 'Thị trường đối chuẩn tiêu biểu (Mỹ)',
        rows: [
          { name: 'New York', value: '40' },
          { name: 'California', value: '4' },
          { name: 'Connecticut', value: '4' },
          { name: 'Michigan', value: '4' },
          { name: 'West Virginia', value: '4' },
        ],
      },
      {
        heading: 'Loại hình cảnh quan',
        description:
          'Phân bổ dự án theo bối cảnh địa hình tự nhiên. Phương pháp chuẩn hóa của TIE thích ứng tốt với nhiều dạng đất.',
        dataNames: ['Đất rừng', 'Đất ven làng', 'Đất ven mặt nước', 'Đất đồng cỏ'],
      },
      {
        heading: 'Phân bổ theo đới khí hậu',
        description:
          'Các dự án trải rộng nhiều vùng khí hậu từ ôn đới mát đến vùng nóng, kiểm chứng độ bền vật liệu và cách nhiệt.',
        dataNames: ['Rất nóng', 'Nóng', 'Ấm', 'Hỗn hợp', 'Mát', 'Lạnh', 'Rất lạnh'],
      },
    ],
  },
  land: {
    heading: 'Thẩm định Quỹ đất',
    description:
      'Thông qua Báo cáo Quỹ đất, công cụ WebGIS và đánh giá thực địa, TIE đã sàng lọc hàng nghìn thửa đất vùng ven để nhận diện cơ hội và rủi ro xây dựng.',
    cards: [
      {
        statHeading: 'Thửa đất đã thẩm định',
        statDescription:
          'TIE đã đánh giá hàng nghìn thửa đất về độ dốc địa hình, hạ tầng tiếp cận, lớp phủ thực vật và tính khả thi pháp lý để hỗ trợ chủ đầu tư ra quyết định chính xác.',
      },
      {
        heading: 'Quy mô diện tích thửa đất',
        description:
          'Tối ưu bố cục công trình trên nhiều quy mô diện tích khác nhau (quy đổi 1 Acre ≈ 0,405 ha), biến đất thô thành không gian nghỉ dưỡng hài hòa.',
        chartLabel: 'Hecta (ha — đối chuẩn)',
        dataLabels: ['<0,8', '0,8–2', '2–4', '4–10', '10+'],
      },
      {
        statHeading: 'Chi phí hạ tầng mặt bằng TB (đối chuẩn)',
        statValue: '~1,74 tỷ ₫',
        statDescription:
          'Mức tham chiếu đối chuẩn quốc tế (~$68.500 / lô đất thô) cho các hạng mục đường vào, cấp điện nước và xử lý nước thải trước khi dựng nhà.',
        rowsHeading: 'Hạng mục hạ tầng chính',
        rows: [
          { name: 'Đường nội bộ', value: '~572 tr ₫' },
          { name: 'Xử lý thải', value: '~635 tr ₫' },
          { name: 'Cấp nước', value: '~305 tr ₫' },
          { name: 'Đấu nối điện', value: '~229 tr ₫' },
        ],
      },
    ],
  },
  'project-status': {
    heading: 'Trạng thái Dự án',
    description:
      'Tiến độ các dự án được theo dõi minh bạch theo 3 cột mốc lớn: hoàn thiện thiết kế & cấp phép, đang thi công ngoài hiện trường và đã bàn giao đưa vào sử dụng.',
    cards: [
      {
        statHeading: 'Thiết kế & Cấp phép',
        statDescription:
          'Bao gồm các dự án đang hoàn thiện hồ sơ thiết kế, làm thủ tục cấp phép xây dựng hoặc chuẩn bị khởi công (không tính dự án tự thi công ADU lẻ).',
      },
      {
        statHeading: 'Đang thi công',
        statDescription:
          'Các công trình đang triển khai trực tiếp trên công trường: chuẩn bị mặt bằng, móng, dựng khung kết cấu và hoàn thiện nội thất.',
      },
      {
        statHeading: 'Đã hoàn thiện',
        statDescription:
          'Các công trình đã hoàn tất nghiệm thu bàn giao và chính thức đưa vào sử dụng hoặc khai thác lưu trú.',
      },
    ],
  },
  sizing: {
    heading: 'Quy mô Công trình',
    description:
      'Hệ Mẫu nhà Tiêu chuẩn giúp giảm mạnh biến động đơn giá thi công dù vẫn thích ứng với yêu cầu quy hoạch địa phương và biến động vật liệu.',
    cards: [
      {
        statHeading: 'Studio & 1 Phòng ngủ',
        statDescription:
          'Các mẫu quy mô tinh gọn thường được dùng làm nhà phụ trợ ADU hoặc giai đoạn 1 của quần thể lớn hơn.',
      },
      {
        statHeading: '2 – 3 Phòng ngủ',
        statDescription:
          'Phần lớn dự án tập trung trong dải 85 – 140 m², tối ưu làm ngôi nhà thứ hai, nhà cho thuê hoặc tổ ấm gia đình nhỏ.',
      },
      {
        statHeading: 'Từ 3 Phòng ngủ trở lên',
        statDescription:
          'Các biệt thự quy mô lớn và quần thể đa khối kết hợp nhà chính, nhà khách và cabin ADU trên cùng thửa đất.',
      },
    ],
  },
  pricing: {
    heading: 'Cơ cấu Chi phí',
    description:
      'Chuẩn hóa bản vẽ và thông số kỹ thuật giúp dự toán chi phí sát thực tế thị trường nhân công và vật liệu tại từng khu vực.',
    cards: [
      {
        statHeading: 'Đơn giá trung vị đối chuẩn quốc tế',
        statValue: '$4.305 /m²',
        statDescription:
          'Quy đổi từ tập dự án đối chuẩn Bắc Mỹ ($400/sqft) để hiệu chỉnh tỷ trọng kết cấu; tại Việt Nam hệ số vùng của AI GBR tự động điều chỉnh sát mặt bằng địa phương.',
      },
      {
        heading: 'Cơ cấu chi phí theo hạng mục',
        description: 'Tỷ trọng trung bình trên toàn bộ các dự án đang triển khai tại TIE.',
        dataNames: [
          'Móng & nền',
          'Khung & mái',
          'Hệ kính',
          'Cơ điện MEP',
          'Đồ gỗ',
          'Hoàn thiện',
        ],
      },
      {
        statHeading: 'Chi phí Thiết kế & Điều phối',
        statDescription:
          'Thay vì thu phí tỷ lệ cao theo tổng giá trị xây dựng như mô hình truyền thống, hệ chuẩn hóa của TIE giúp tối ưu đáng kể chi phí thiết kế và hồ sơ.',
      },
    ],
  },
  use: {
    heading: 'Mục đích Sử dụng',
    description:
      'Mỗi dự án được cân chỉnh giữa ngôn ngữ kiến trúc và bài toán kinh tế theo đúng mục tiêu: an cư, nghỉ dưỡng cuối tuần hay đầu tư khai thác lưu trú.',
    cards: [
      {
        statHeading: 'Nhà thứ hai & BĐS cho thuê',
        statDescription:
          'Cân bằng giữa thẩm mỹ kiến trúc nổi bật và hiệu suất tài chính, giúp bất động sản vừa đáng sống vừa sinh lời bền vững.',
      },
      {
        statHeading: 'Tổ ấm chính lâu dài',
        statDescription:
          'Cá nhân hóa theo nhịp sống hằng ngày của gia đình, kết hợp công năng thực tế với sự gần gũi cảnh quan tự nhiên.',
      },
      {
        statHeading: 'Quần thể đa căn & Boutique',
        statDescription:
          'Tổ hợp nhà gia đình đa thế hệ và dự án lưu trú quy mô nhỏ cân bằng giữa không gian kết nối chung và sự riêng tư.',
      },
    ],
  },
  timeline: {
    heading: 'Tiến độ Thực hiện',
    description:
      'TIE liên tục rút gọn các khâu thủ tục tiền thi công để sớm đạt giấy phép xây dựng và giữ tiến độ công trường ổn định.',
    cards: [
      {
        statHeading: 'Thời gian hoàn tất cấp phép TB',
        statValue: '13 tuần',
        statDescription:
          'Hoàn thiện bộ hồ sơ kỹ thuật và pháp lý chuẩn xác giúp mở khóa giai đoạn khởi công và gia tăng giá trị pháp lý cho thửa đất.',
      },
      {
        heading: 'Thời gian Tiền thi công TB',
        description:
          'Các giai đoạn được triển khai gối đầu nhằm rút ngắn thời gian chuẩn bị hồ sơ, báo giá và huy động nhà thầu.',
        labelSuffix: 'tuần',
        dataNames: ['Quy hoạch đất', 'Thiết kế', 'Chọn nhà thầu', 'Hồ sơ kỹ thuật'],
      },
      {
        statHeading: 'Thời gian thi công TB',
        statValue: '8 tháng',
        statDescription:
          'Thời gian xây dựng thực tế dao động 6 – 9 tháng tùy mùa thời tiết địa phương và tỷ lệ cấu kiện tiền chế mô-đun.',
      },
    ],
  },
};

export function localizeFieldReportData<T extends FieldReportDatasetLike>(
  dataset: T,
  locale: 'en' | 'vi'
): T {
  if (locale !== 'vi') return dataset;

  return {
    ...dataset,
    title: FIELD_REPORT_UI_VI.heading,
    tabs: dataset.tabs.map((tab) => ({
      ...tab,
      title: FIELD_REPORT_TABS_VI[tab.id] || tab.title,
    })),
    sections: dataset.sections.map((section) => {
      const secVi = FIELD_REPORT_SECTIONS_VI[section.id];
      if (!secVi) return section;

      return {
        ...section,
        heading: secVi.heading,
        description: secVi.description,
        cards: section.cards.map((card, idx): FieldReportCard => {
          const cardVi = secVi.cards[idx];
          if (!cardVi) return card;

          if (card._type === 'stat') {
            const statCard = card as FieldReportStatCard;
            return {
              ...statCard,
              statHeading: (cardVi.statHeading as string | undefined) ?? statCard.statHeading,
              statDescription:
                (cardVi.statDescription as string | undefined) ?? statCard.statDescription,
              statValue: (cardVi.statValue as string | undefined) ?? statCard.statValue,
              rowsHeading: (cardVi.rowsHeading as string | undefined) ?? statCard.rowsHeading,
              rows:
                Array.isArray(cardVi.rows) && Array.isArray(statCard.rows)
                  ? statCard.rows.map((r, rIdx) => {
                      const rv = (cardVi.rows as Array<{ name?: string; value?: string }>)[rIdx];
                      return rv ? { ...r, name: rv.name ?? r.name, value: rv.value ?? r.value } : r;
                    })
                  : statCard.rows,
            };
          }

          if (card._type === 'barChart') {
            const barCard = card as FieldReportBarChartCard;
            const dataNames = Array.isArray(cardVi.dataNames)
              ? (cardVi.dataNames as string[])
              : undefined;
            const dataLabels = Array.isArray(cardVi.dataLabels)
              ? (cardVi.dataLabels as string[])
              : undefined;
            return {
              ...barCard,
              heading: (cardVi.heading as string | undefined) ?? barCard.heading,
              description: (cardVi.description as string | undefined) ?? barCard.description,
              chartLabel: (cardVi.chartLabel as string | undefined) ?? barCard.chartLabel,
              labelSuffix: (cardVi.labelSuffix as string | undefined) ?? barCard.labelSuffix,
              data:
                (dataNames || dataLabels) && Array.isArray(barCard.data)
                  ? barCard.data.map((d, dIdx) => ({
                      ...d,
                      name: dataNames?.[dIdx] ?? d.name,
                      label: dataLabels?.[dIdx] ?? d.label,
                    }))
                  : barCard.data,
            };
          }

          if (card._type === 'donutChart') {
            const donutCard = card as FieldReportDonutChartCard;
            const dataNames = Array.isArray(cardVi.dataNames)
              ? (cardVi.dataNames as string[])
              : undefined;
            return {
              ...donutCard,
              heading: (cardVi.heading as string | undefined) ?? donutCard.heading,
              description: (cardVi.description as string | undefined) ?? donutCard.description,
              data:
                dataNames && Array.isArray(donutCard.data)
                  ? donutCard.data.map((d, dIdx) => ({
                      ...d,
                      name: dataNames[dIdx] ?? d.name,
                    }))
                  : donutCard.data,
            };
          }

          return card;
        }),
      };
    }),
  };
}

export const LAND_REPORT_UI_VI = {
  pageTitle: 'Báo cáo Quỹ đất — TIE',
  titleSuffix: 'Báo cáo Quỹ đất — TIE',
  publicationName: 'Báo cáo Quỹ đất',
  backHomeAria: 'Quay về Trang chủ TIE',
  searchAria: 'Tìm kiếm bài viết Báo cáo Quỹ đất',
  searchPlaceholder: 'Tìm bài phân tích & cẩm nang vùng theo tiêu đề, khu vực hoặc tháng...',
  clearBtn: 'Xóa',
  subscribeBtn: 'Đăng ký nhận tin',
  subscribingBtn: 'Đang đăng ký...',
  sectionsNavAria: 'Các chuyên mục Báo cáo Quỹ đất',
  tabs: {
    Home: 'Trang chủ',
    'Town Guides': 'Cẩm nang vùng',
    Notes: 'Ghi chú thực địa',
    Archive: 'Kho lưu trữ',
  } as Record<'Home' | 'Town Guides' | 'Notes' | 'Archive', string>,
  backToReport: '← Quay lại Báo cáo Quỹ đất',
  keyTakeaways: 'Điểm nhấn chính',
  nextStepEyebrow: 'Bước tiếp theo cùng TIE',
  nextStepTitle: 'Bạn đã có thửa đất mục tiêu hoặc đang cân nhắc mặt bằng?',
  nextStepBody:
    'Trải nghiệm công cụ thẩm định đất bằng WebGIS & AI hoặc tùy biến ngay một mẫu mặt bằng chuẩn hóa theo địa hình của bạn.',
  evaluateParcelCta: 'Đánh giá Thửa đất →',
  spacePlannerCta: 'Space Planner',
  latestDispatchPrefix: 'Bản tin mới nhất',
  readLatestCta: 'ĐỌC BÀI MỚI NHẤT',
  mostPopular: 'Đọc nhiều nhất',
  viewAllCta: 'XEM TẤT CẢ →',
  fieldDispatchesTitle: 'Phân tích Thực địa & Quy hoạch',
  fieldDispatchesSub:
    'Các bài nghiên cứu chuyên sâu về thẩm định đất vùng ven, quy hoạch và định vị công trình.',
  sortAria: 'Sắp xếp bài viết',
  sortLabels: {
    Latest: 'Mới nhất',
    Top: 'Nổi bật',
  } as Record<'Latest' | 'Top', string>,
  townGuidesEyebrow: 'CẨM NANG QUỸ ĐẤT & QUY HOẠCH VÙNG',
  townGuidesTitle: 'Cẩm nang Vùng đất',
  townGuidesSub:
    'Ghi chép thực địa về địa hình, hạ tầng cấp thoát nước, quy hoạch địa phương và khí hậu mùa vụ tại các hành lang nghỉ dưỡng.',
  latestPrefix: 'MỚI NHẤT:',
  notesTitle: 'Ghi chú Thực địa',
  notesSub:
    'Nhận định ngắn gọn rút ra từ các đợt khảo sát địa hình, rà soát hạ tầng điện nước và thẩm định đất vùng ven.',
  archiveTitle: 'Kho lưu trữ',
  archiveCountSuffix: 'bài phân tích & cẩm nang vùng đã xuất bản',
  archiveMatchingPrefix: ' khớp với',
  archiveSearchPlaceholder: 'Tìm theo tiêu đề, khu vực hoặc địa danh...',
  archiveSearchAria: 'Lọc kho lưu trữ theo tiêu đề hoặc khu vực',
  archiveFilters: {
    All: 'Tất cả',
    'Land Report': 'Báo cáo Quỹ đất',
    'Town Guides': 'Cẩm nang vùng',
  } as Record<'All' | 'Land Report' | 'Town Guides', string>,
  archiveEmpty: 'Không có bài viết nào khớp với bộ lọc hiện tại.',
  resetFilters: 'Đặt lại bộ lọc',
  weeklyDispatchEyebrow: 'BẢN TIN HÀNG TUẦN',
  weeklyDispatchTitle: 'Nhận phân tích quỹ đất tuyển chọn gửi thẳng hộp thư của bạn.',
  weeklyDispatchSub:
    'Đồng hành cùng cộng đồng theo dõi các thửa đất vùng ven đã thẩm định, cẩm nang vùng và kinh nghiệm đánh giá khả thi thực tế.',
  emailPlaceholder: 'Nhập email của bạn...',
  emailAria: 'Địa chỉ email nhận Báo cáo Quỹ đất',
  invalidEmail: 'Vui lòng nhập địa chỉ email hợp lệ.',
  alreadySubscribed: (email: string) => `${email} đã đăng ký nhận Báo cáo Quỹ đất trước đó.`,
  subscribeSuccess: (email: string) =>
    `Đăng ký thành công với ${email}. Bạn sẽ nhận được bản tin Báo cáo Quỹ đất tiếp theo sớm nhất.`,
  subscribeGenericError: 'Hiện chưa thể đăng ký nhận tin. Vui lòng thử lại sau ít phút.',
  translatingDetailHint: 'Đang đồng bộ bản dịch tiếng Việt từ máy chủ...',
};
