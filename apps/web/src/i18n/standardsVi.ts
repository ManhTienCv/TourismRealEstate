import type {
  GraphicCard,
  StandardDetailData,
  WhatIsAStandardData,
} from '../components/solutions/standardsData';
import { translateCatalogTagVi } from './solutionsVi';

export const STANDARDS_UI_VI = {
  whatIsAStandardPageTitle: 'Mẫu nhà Tiêu chuẩn là gì? — TIE',
  standardPageTitleSuffix: 'Mẫu nhà Tiêu chuẩn — TIE',
  overviewLabel: 'Tổng quan',
  stepByStepSubtitle:
    'Quy trình chìa khóa trao tay minh bạch giúp bàn giao công trình đúng tiến độ và sát ngân sách dự toán.',
  ourStandardsCatalogTitle: 'Danh mục Mẫu nhà Tiêu chuẩn',
  moreStandardsTitle: 'Khám phá thêm Mẫu nhà Tiêu chuẩn',
  designedWithYouTitle: 'Thiết kế hướng đến trải nghiệm sống của bạn',
  heroHighlightText: 'Cân bằng hoàn hảo',
  heroRestText: ' giữa thẩm mỹ kiến trúc và tính dễ thi công',
  goToSlideAria: (idx: number) => `Chuyển tới ảnh số ${idx + 1}`,
};

export const COMMON_GRAPHIC_CARDS_VI: Array<{ headline: string; points: string[] }> = [
  {
    headline: 'Hệ thống Cơ điện (MEP)',
    points: [
      'Hệ điều hòa hai chiều phân vùng tiết kiệm điện năng cho từng không gian chức năng.',
      'Hệ thống cấp nguồn bếp nấu và hút mùi chuẩn mực tối ưu cho trải nghiệm nấu nướng.',
      'Máy nước nóng tức thời hiệu suất cao kết hợp hệ chiếu sáng LED chuẩn chỉ số hoàn màu.',
      'Tích hợp hạ tầng nhà thông minh giúp điều khiển và vận hành công trình từ xa thuận tiện.',
    ],
  },
  {
    headline: 'Vật liệu Hoàn thiện',
    points: [
      'Sàn gỗ kỹ thuật bản rộng 215 mm bề mặt hoàn thiện cao cấp, dễ phối hợp nhiều phong cách nội thất.',
      'Mặt bàn bếp và ốp tường sử dụng đá thạch anh nhân tạo bền chắc, chống thấm ố và dễ vệ sinh.',
      'Hệ tủ bếp và tủ âm tường gỗ tự nhiên bán tùy biến với nhiều lựa chọn bề mặt hoàn thiện.',
      'Hệ cửa đi và vách kính cách âm, cách nhiệt chuẩn hiệu suất năng lượng cao.',
    ],
  },
  {
    headline: 'Thiết bị Tiêu chuẩn',
    points: [
      'Thiết bị bếp tiết kiệm năng lượng từ các thương hiệu uy tín như Bosch, Blomberg và Miele.',
      'Hệ sinh thái thiết bị nhà thông minh đồng bộ khóa cửa, điều hòa và kiểm soát an ninh.',
      'Thiết bị vệ sinh và phụ kiện bếp cao cấp từ Kohler cùng các thương hiệu chuẩn kiến trúc.',
    ],
  },
];

export const WHAT_IS_A_STANDARD_VI = {
  label: 'Mẫu nhà Tiêu chuẩn là gì?',
  ctaText: 'Tìm ngôi nhà của bạn',
  overview:
    'Mẫu nhà Tiêu chuẩn (Standards) là bộ sưu tập thiết kế mô-đun trao quyền chủ động cho chính bạn. Phát triển trên lưới kết cấu mô-đun chuẩn hóa, mọi bản vẽ đều tương thích cao với quy chuẩn vật liệu phổ thông — giảm hao hụt thi công và giúp các đội thầu địa phương triển khai chính xác.',
  backAndForth: [
    {
      title: 'Dễ dàng Thi công Thực tế',
      text: 'Chúng tôi tinh gọn toàn bộ cấu tạo tường, nút liên kết và bảng thông số kỹ thuật. Mọi chi tiết đều được kỹ sư và nhà thầu rà soát, kiểm nghiệm thực tế để triển khai linh hoạt theo cả phương pháp xây tại chỗ lẫn sản xuất mô-đun tiền chế.',
    },
    {
      title: 'Tương thích Quy chuẩn Vật liệu',
      text: 'Các mẫu nhà được tính toán theo bước lưới và khổ vật liệu chuẩn của ngành xây dựng (khung vách, tấm ốp, hệ kính). Làm việc thuận theo kích thước chuẩn giúp hạn chế cắt bỏ lãng phí và mở rộng khả năng thi công tại nhiều vùng địa hình.',
    },
    {
      title: 'Xây dựng Phân kỳ Linh hoạt',
      text: 'Nhiều chủ đầu tư có tầm nhìn lớn nhưng muốn tối ưu dòng vốn ban đầu. Hệ kết cấu mô-đun của TIE cho phép dễ dàng ghép thêm phòng ngủ hoặc đặt thêm một cabin khách khi nhu cầu và ngân sách mở rộng trong tương lai.',
    },
    {
      title: 'Tùy biến Không phá Kết cấu',
      text: 'Mỗi mẫu tiêu chuẩn đều sẵn sàng tùy chỉnh vị trí cửa kính, chiều dài nhịp, mặt bằng nội thất hay hiên ngoài trời mà không làm xáo trộn hệ kết cấu chính — giữ trọn cá tính riêng cùng lợi thế chi phí chuẩn hóa.',
    },
  ],
  stepByStepTitle: 'Quy trình 6 bước Triển khai',
  stepByStepRows: [
    {
      title: 'Thấu hiểu hiện trạng thửa đất',
      text: 'Khởi đầu bằng công cụ Đánh giá Đất WebGIS & AI của TIE để phân tích địa hình, độ dốc, cảnh quan và khả năng tiếp cận hạ tầng.',
    },
    {
      title: 'Xác định ngân sách & công năng',
      text: 'Lập bảng dự toán Pro-Forma chi tiết để đảm bảo phương án xây dựng phù hợp mục tiêu tài chính ngắn hạn lẫn giá trị dài hạn.',
    },
    {
      title: 'Chọn Mẫu nhà Tiêu chuẩn phù hợp',
      text: 'Đối chiếu nhu cầu sử dụng, địa hình thửa đất và mục tiêu khai thác để chọn mẫu nhà nền tảng tối ưu nhất.',
    },
    {
      title: 'Tùy biến theo địa hình & nếp sống',
      text: 'Tinh chỉnh hướng nhìn, cửa kính, hiên gỗ và nội thất để ngôi nhà thực sự mang dấu ấn riêng trên thửa đất của bạn.',
    },
    {
      title: 'Hoàn thiện pháp lý & cấp phép',
      text: 'Phối hợp đội ngũ kỹ sư và tư vấn địa phương hoàn thiện đầy đủ hồ sơ thẩm định và xin phép xây dựng theo quy định.',
    },
    {
      title: 'Hồ sơ kỹ thuật thi công & mời thầu',
      text: 'Ban hành trọn bộ bản vẽ kỹ thuật và bảng khối lượng chi tiết giúp nhà thầu báo giá chuẩn xác và thi công đúng tiến độ.',
    },
  ],
};

interface StandardDetailViOverride {
  overview: string;
  specs: Array<{ label: string; text: string }>;
  accordion?: {
    title: string;
    description: string;
    rowTitles: string[];
  };
  sliderTitle: string;
  sliderCaptions: string[];
  exteriorBackAndForth: Array<{
    label?: string;
    title: string;
    text: string;
    bullets?: string[];
  }>;
  imageGridCaptions?: string[];
  interiorBackAndForth: Array<{
    label?: string;
    title: string;
    text: string;
  }>;
  projectsTitle: string;
}

const SHARED_EXTERIOR_CONTEXT_VI = {
  label: 'Bối cảnh',
  title: 'Cabin hiện đại hòa nhịp cảnh quan',
  text: 'Phương pháp thiết kế của TIE luôn bắt đầu từ bối cảnh địa hình. Công trình mới không áp đặt lên thiên nhiên mà nương tựa vào đồi cây, mang lại cảm giác như đã thuộc về cảnh quan từ lâu.',
};

const SHARED_EXTERIOR_COMPOSITION_VI = (modelName: string) => ({
  label: 'Bố cục',
  title: 'Đẹp trọn vẹn mọi góc nhìn',
  text: `Nhịp cửa kính của mẫu ${modelName} được cân chỉnh hài hòa ở cả bốn mặt đứng — mặt trước, mặt bên lẫn mặt sau. Với nhà nghỉ dưỡng vùng ven, trải nghiệm 360° giữa thiên nhiên luôn quan trọng hơn một mặt tiền phố thông thường.`,
});

const SHARED_EXTERIOR_OUTDOOR_VI = (modelName: string) => ({
  label: 'Sống ngoài trời',
  title: 'Không gian sinh hoạt mở',
  text: `Không ai xây nhà giữa thiên nhiên chỉ để ở trong bốn bức tường. Hiên gỗ và sân ngoài trời giúp mở rộng đáng kể diện tích sử dụng mà không tốn chi phí tường mái khép kín. Mẫu TIE ${modelName} kết nối mượt mà trong – ngoài với suất đầu tư tối ưu.`,
});

const SHARED_INTERIOR_GREAT_ROOM_VI = {
  label: 'Nội thất tinh tế',
  title: 'Không gian Sinh hoạt Chung',
  text: 'Tổ chức xoay quanh gian bếp gọn gàng chuẩn đầu bếp, khu sinh hoạt chung kết nối liền mạch phòng khách – bàn ăn – bếp, tạo nên khoảng không gian đón khách rộng thoáng trong diện tích tinh gọn.',
};

const SHARED_INTERIOR_MILLWORK_VI = {
  label: 'Chi tiết tạo khác biệt',
  title: 'Hệ gỗ Nội thất Chỉn chu',
  text: 'Các mảng ốp gỗ soi rãnh tinh tế định hình bản sắc không gian và dễ dàng tùy chọn bề mặt sơn mờ, phủ bóng hay giữ nguyên vân gỗ tự nhiên.',
};

const STANDARDS_DETAIL_VI: Record<string, StandardDetailViOverride> = {
  adus: {
    overview:
      'Chúng tôi thiết kế dòng cabin nhỏ gọn này cho mọi nhu cầu linh hoạt của khu đất nghỉ dưỡng — tinh gọn diện tích nhưng đủ đầy cảm xúc cho cuộc sống trọn vẹn.',
    specs: [
      { label: 'Diện tích sàn', text: '9 – 19 m² (100–200 sf)' },
      { label: 'Công năng nổi bật', text: 'Nhà khách / Cho thuê / Studio' },
    ],
    sliderTitle: 'Tổng quan 4 biến thể ADU',
    sliderCaptions: [
      'The Little Cottage — Cabin tối giản cho cặp đôi',
      'The Cottage — Cabin 2 khu ngủ có gác lửng',
      'The Entertainer — Cabin tối ưu không gian tiếp khách',
      'The Bunkhouse — Cabin tối đa sức chứa nhóm bạn',
    ],
    exteriorBackAndForth: [
      {
        title: 'The Little Cottage',
        text: 'Nhỏ gọn, hiệu quả, chi phí đầu tư nhẹ nhàng nhưng đủ đầy tiện nghi. The Little Cottage phù hợp làm cabin độc lập giữa thiên nhiên hoặc nhà phụ trợ ngay trong khuôn viên sẵn có.',
        bullets: [
          '1 khu vực ngủ ấm cúng',
          'Phòng tắm khép kín đầy đủ tiện nghi',
          '9 m² sàn chính + 9 m² gác lửng',
          'Lý tưởng cho cặp đôi hoặc nghỉ dưỡng cá nhân',
        ],
      },
      {
        title: 'The Cottage',
        text: 'Mẫu ADU kích thước chuẩn 3 m × 6 m tối ưu công năng vượt trội: bố trí chỗ ngủ cho 4 người, bếp thẳng đầy đủ thiết bị, khu bàn ăn – tiếp khách, lò sưởi và phòng vệ sinh tách biệt.',
        bullets: [
          '2 khu vực ngủ linh hoạt',
          'Phòng tắm khép kín đầy đủ tiện nghi',
          '19 m² sàn chính + 9 m² gác lửng',
          'Phù hợp gia đình nhỏ hoặc khai thác homestay',
        ],
      },
      {
        title: 'The Entertainer',
        text: 'Loại bỏ khu ngủ cố định ở tầng trệt để tối đa hóa không gian sinh hoạt chung. Lựa chọn hoàn hảo cho tiệc tối thân mật, phòng trà vườn hoặc không gian kết nối trong – ngoài trời.',
        bullets: [
          '1 khu ngủ riêng trên gác lửng',
          'Phòng tắm khép kín đầy đủ tiện nghi',
          '19 m² sàn chính + 6 m² gác lửng',
          'Tối đa hóa không gian tiếp khách & sinh hoạt',
        ],
      },
      {
        title: 'The Bunkhouse',
        text: 'Được thiết kế để tối ưu số lượng chỗ nghỉ cho nhóm bạn và gia đình đông người — lý tưởng khi trọng tâm kỳ nghỉ nằm ở các hoạt động khám phá ngoài trời.',
        bullets: [
          '2 khu ngủ rộng tối đa sức chứa',
          'Phòng tắm khép kín đầy đủ tiện nghi',
          '19 m² sàn chính + 19 m² gác lửng',
          'Lý tưởng cho nhóm bạn & gia đình nghỉ cuối tuần',
        ],
      },
    ],
    interiorBackAndForth: [],
    projectsTitle: 'Công trình sử dụng mẫu ADUs',
  },

  'small-bar': {
    overview:
      'Mẫu nhà đa năng tinh gọn nhất trong bộ sưu tập TIE Standards: vừa phù hợp làm chốn nghỉ cuối tuần cho cặp đôi, cabin cho thuê sinh lời cao hoặc ngôi nhà đầu tiên gọn nhẹ, tối ưu chi phí.',
    specs: [
      { label: 'Diện tích sàn', text: '48 m² (512 sf)' },
      { label: 'Điểm nhấn', text: 'Lý tưởng cho cặp đôi' },
    ],
    accordion: {
      title: 'Khởi đầu hoàn hảo hoặc chốn nghỉ cuối tuần',
      description:
        'Được đúc kết từ nhu cầu thực tế của hàng nghìn khách hàng mong muốn một ngôi nhà đủ đầy, dễ vận hành cho thuê tự trang trải chi phí và hòa hợp với mọi địa hình thiên nhiên.',
      rowTitles: [
        'Hốc lưu trữ củi & vật dụng riêng biệt',
        'Phòng khách ấm cúng với lò sưởi gỗ',
        'Gian bếp thẳng tích hợp bàn ăn gọn gàng',
        'Kho kỹ thuật & hệ cơ điện tập trung',
        'Phòng tắm đủ chuẩn với vòi sen & lavabo',
        'Phòng ngủ rộng mở cửa kính ngắm cảnh',
      ],
    },
    sliderTitle: 'Mặt bằng & Mặt đứng',
    sliderCaptions: [
      'Mặt trước TIE Small Bar với hốc chứa đồ và hiên đón có mái che.',
      'Mặt sau TIE Small Bar sử dụng hệ kính kịch trần xuyên suốt phòng khách, bếp và phòng ngủ.',
      'Mặt đứng kiến trúc mẫu Small Bar.',
      'Mặt bằng bố trí tổng thể mẫu Small Bar.',
    ],
    exteriorBackAndForth: [
      SHARED_EXTERIOR_CONTEXT_VI,
      SHARED_EXTERIOR_COMPOSITION_VI('Small Bar'),
      SHARED_EXTERIOR_OUTDOOR_VI('Small Bar'),
    ],
    imageGridCaptions: [
      'Mẫu Small Bar sắc nét đặt nhẹ nhàng giữa thảm thực vật tự nhiên.',
      'Mặt đứng mẫu TIE Small Bar dưới ánh nắng chiều.',
      'Lối vào chính TIE Small Bar với hiên đón và khu lưu trữ gọn gàng.',
      'Khoảnh khắc hoàng hôn trên sàn gỗ hiên sau của TIE Small Bar.',
    ],
    interiorBackAndForth: [
      SHARED_INTERIOR_GREAT_ROOM_VI,
      {
        label: 'Hoàn thiện nội thất',
        title: 'Chi tiết tạo khác biệt',
        text: 'Các mảng ốp gỗ soi rãnh tinh tế định hình bản sắc không gian và dễ dàng tùy chọn bề mặt sơn mờ, phủ bóng hay giữ nguyên vân gỗ tự nhiên.',
      },
    ],
    projectsTitle: 'Công trình sử dụng mẫu Small Bar',
  },

  'small-l': {
    overview:
      'Tổ hợp thanh lịch từ hai khối mái dốc ghép chữ L, Small L kết hợp công năng linh hoạt cùng cảm giác rộng thoáng. Công trình mở tối đa tầm nhìn ra cảnh quan xung quanh, tích hợp sẵn phòng làm việc riêng, khu giặt phơi và không gian ấm cúng cho gia đình nhỏ.',
    specs: [
      { label: 'Diện tích sàn', text: '130 m² (1.400 sf)' },
      { label: 'Điểm nhấn', text: 'Có phòng làm việc riêng' },
    ],
    accordion: {
      title: 'Sống & Làm việc hài hòa',
      description:
        'Small L nổi bật nhờ tính linh hoạt và tiện nghi trọn vẹn với phòng làm việc độc lập, khu giặt sấy, kho kỹ thuật và phòng đệm cửa vào — phù hợp cả nghỉ cuối tuần, an cư lâu dài lẫn khai thác lưu trú cao cấp.',
      rowTitles: [
        'Sảnh đón tinh gọn',
        'Phòng đệm, kho lưu trữ & khu giặt sấy',
        'Phòng làm việc linh hoạt chuyển đổi',
        'Khu phòng ngủ & phòng tắm đầy đủ',
        'Bếp tiêu chuẩn kết hợp quầy ăn sáng',
        'Phòng khách lớn với trần dốc cao thoáng',
      ],
    },
    sliderTitle: 'Mặt bằng & Mặt đứng',
    sliderCaptions: [
      'Lối vào chính dẫn vào mẫu Small L.',
      'Sân hiên phía sau và khoảng vườn ôm trọn bởi hai cánh chữ L.',
      'Mặt đứng kiến trúc mẫu Small L.',
      'Mặt bằng bố trí chi tiết mẫu Small L.',
    ],
    exteriorBackAndForth: [
      SHARED_EXTERIOR_CONTEXT_VI,
      SHARED_EXTERIOR_COMPOSITION_VI('Small L'),
      SHARED_EXTERIOR_OUTDOOR_VI('Small L'),
    ],
    imageGridCaptions: [
      'Góc nhìn từ phía sau hành lang lối vào chính.',
      'Cửa vào mẫu Small L với chi tiết ốp gỗ sắc nét.',
      'Mảng tường ống khói ngoài trời lúc hoàng hôn.',
      'Lối vào chính TIE Small L kết hợp hốc gỗ và hiên đón.',
    ],
    interiorBackAndForth: [
      {
        label: 'Nội thất tinh tế',
        title: 'Hai mặt thoáng đón sáng',
        text: 'Với hệ cửa kính mở rộng ở cả hai phía phòng khách lớn, không gian trần cao dốc mang lại cảm giác hòa quyện trọn vẹn giữa trong nhà và thiên nhiên.',
      },
      {
        label: 'Chi tiết tạo khác biệt',
        title: 'Vật liệu chân thực',
        text: 'Hình khối kiến trúc tinh khiết được tôn lên bởi bảng vật liệu tự nhiên gồm gỗ, kính lớn và kết cấu thép gọn mảnh.',
      },
    ],
    projectsTitle: 'Công trình sử dụng mẫu Small L',
  },

  'medium-bar': {
    overview:
      'Mẫu nhà 2,5 phòng ngủ tối ưu công năng vượt trội trong diện tích gọn gàng. Khu khách – bếp – ăn mở hoàn toàn với vách kính lớn, kết hợp tầng lửng phía trên các phòng ngủ khách bố trí phòng ngủ chính và góc làm việc nhìn xuống khoảng thông tầng.',
    specs: [
      { label: 'Diện tích sàn', text: '79 m² (850 sf)' },
      { label: 'Điểm nhấn', text: 'Tầng lửng đa năng' },
    ],
    accordion: {
      title: 'Rộng thoáng bất ngờ',
      description:
        'TIE Medium Bar tối đa hóa trải nghiệm sống trong diện tích tinh gọn — đáp ứng tốt cho gia đình nhỏ, nhóm bạn nghỉ cuối tuần và đạt hiệu suất sinh lời cao khi khai thác cho thuê.',
      rowTitles: [
        'Cầu thang tiêu chuẩn lên gác lửng ngủ / làm việc',
        'Phòng ngủ giường đôi & hệ tủ âm tường đầy đủ',
        'Phòng tắm chuẩn có tùy chọn mở rộng bồn tắm',
        'Hệ bếp thẳng dọc tường đủ thiết bị',
        'Phòng khách thông tầng trần dốc cao thoáng',
        'Tủ áo sảnh vào & kho kỹ thuật gọn gàng',
      ],
    },
    sliderTitle: 'Mặt bằng & Mặt đứng',
    sliderCaptions: [
      'Hình khối thanh thoát với hệ cửa kính kịch trần ở các hướng mở.',
      'Góc nhìn mặt sau mẫu Medium Bar.',
      'Mặt đứng đầy đủ mẫu Medium Bar.',
      'Mặt bằng bố trí chi tiết mẫu Medium Bar.',
    ],
    exteriorBackAndForth: [
      SHARED_EXTERIOR_CONTEXT_VI,
      {
        label: 'Bố cục',
        title: 'Đẹp trọn vẹn mọi góc nhìn',
        text: 'Nhịp cửa kính trên mẫu Medium Bar được cân chỉnh kỹ lưỡng để tạo bố cục hài hòa từ mọi góc tiếp cận — mặt trước, mặt bên lẫn mặt sau.',
      },
      {
        label: 'Sống ngoài trời',
        title: 'Cảm giác đặt chân trở về',
        text: 'Điều tuyệt vời nhất khi sống giữa thiên nhiên là cảm giác nhẹ nhõm ngay khoảnh khắc bước tới hiên nhà. Thiết kế của TIE dàn dựng trọn vẹn sự cân bằng và thư thái đó.',
      },
    ],
    imageGridCaptions: [
      'Mặt đứng mẫu Medium Bar trong ánh sáng bình minh.',
      'Mẫu Medium Bar nép mình yên bình bên bờ suối.',
      'Hiên gỗ chạy dọc chiều dài nhà tích hợp bàn ăn ngoài trời, ghế thư giãn và khu bồn ngâm.',
      'Phiên bản ốp ván gỗ tuyết tùng — bảng vật liệu dễ dàng điều chỉnh theo khí hậu vùng miền.',
    ],
    interiorBackAndForth: [
      {
        label: 'Hòa mình vào thiên nhiên',
        title: 'Không gian Sinh hoạt Chung',
        text: 'Hệ cửa trượt kính và cửa sổ cao kịch trần bao quanh giúp phòng khách dù gọn gàng vẫn tràn ngập ánh sáng và cảm giác rộng mở.',
      },
      {
        label: 'Chi tiết tạo khác biệt',
        title: 'Tầng lửng tích hợp thông minh',
        text: 'Không gian tầng lửng rộng gần 37 m² có thể mở thoáng nhìn xuống phòng khách hoặc dựng vách riêng tư, đủ chỗ bố trí tủ quần áo, phòng tắm phụ hoặc góc làm việc.',
      },
    ],
    projectsTitle: 'Công trình sử dụng mẫu Medium Bar',
  },

  dogtrot: {
    overview:
      'Mẫu nhà 2 phòng ngủ nổi bật với sự phân tách rõ ràng giữa khu sinh hoạt chung và khu nghỉ ngơi riêng tư. Hai khối mái dốc cân xứng nối nhau qua sảnh đệm trung tâm mở thẳng ra sàn hiên hướng về tầm nhìn đẹp nhất thửa đất.',
    specs: [
      { label: 'Diện tích sàn', text: '95 m² (1.022 sf)' },
      { label: 'Điểm nhấn', text: 'Tách biệt khu chung – riêng' },
    ],
    accordion: {
      title: 'Hình khối kiến trúc độc đáo',
      description:
        'Bước qua sảnh trung tâm của Dogtrot là hành lang kết nối hai cánh nhà: rẽ trái là khu khách – bếp – ăn trần cao thoáng rộng; rẽ phải là khu riêng tư gồm hai phòng ngủ cân bằng và phòng tắm rộng rãi.',
      rowTitles: [
        'Tủ sảnh vào & kho kỹ thuật',
        'Phòng vệ sinh khách dùng chung',
        'Cánh riêng tư: 2 phòng ngủ & phòng tắm chính',
        'Khu bếp & bàn ăn dưới mái trần dốc cao',
        'Khoảng hiên ngoài trời định hình rõ nét',
        'Phòng khách trung tâm kết hợp lò sưởi',
      ],
    },
    sliderTitle: 'Mặt bằng & Mặt đứng',
    sliderCaptions: [
      'Lối vào trung tâm giữa hai khối nhà mẫu Dogtrot.',
      'Khoảng sân hiên riêng tư phía sau được bao bọc bởi hai khối mái dốc.',
      'Mặt đứng kiến trúc mẫu Dogtrot.',
      'Mặt bằng bố trí chi tiết mẫu Dogtrot.',
    ],
    exteriorBackAndForth: [
      SHARED_EXTERIOR_CONTEXT_VI,
      SHARED_EXTERIOR_COMPOSITION_VI('Dogtrot'),
      {
        label: 'Tỷ lệ hợp lý',
        title: 'Quy mô vừa vặn, không thừa thãi',
        text: 'Nhiều công trình mới thường bị xây quá lớn, gây lãng phí chi phí thi công, bảo trì và điện năng làm mát. Với diện tích khoảng 95 m², mẫu Dogtrot có đủ mọi tiện nghi cần thiết trong một hình khối tinh gọn.',
      },
    ],
    interiorBackAndForth: [
      { ...SHARED_INTERIOR_GREAT_ROOM_VI, label: 'Nội thất' },
      SHARED_INTERIOR_MILLWORK_VI,
    ],
    projectsTitle: 'Công trình sử dụng mẫu Dogtrot',
  },

  'big-bar': {
    overview:
      'Với một đường mái dài liền mạch và sắc nét, TIE Big Bar tạo dấu ấn kiến trúc thanh lịch trải dài theo sườn dốc hoặc tầm nhìn chính. Bố cục hai cánh phòng ngủ hai đầu khu sinh hoạt chung cực kỳ thuận lợi cho nghỉ dưỡng kết hợp cho thuê khi có thể khóa riêng phòng ngủ chính.',
    specs: [
      { label: 'Diện tích sàn', text: '119 m² (1.284 sf)' },
      { label: 'Điểm nhấn', text: 'Sảnh đón tách biệt' },
    ],
    accordion: {
      title: 'Sự tinh giản có chiều sâu',
      description:
        'Big Bar được cân nhắc cho mọi kịch bản sử dụng trong suốt vòng đời công trình: tổ ấm toàn thời gian, nhà nghỉ dưỡng gia đình hay khai thác cho thuê linh hoạt mà vẫn hài hòa cùng địa hình.',
      rowTitles: [
        'Sảnh vào tích hợp hệ tủ lưu trữ âm tường',
        'Phòng ngủ chính mở vách kính góc toàn cảnh',
        'Phòng tắm chính gồm vòi sen đôi & bồn tắm',
        'Phòng khách trung tâm trần dốc kịch mái',
        'Phòng tắm đầy đủ cho khu phòng khách',
        'Khu giặt sấy & phòng kỹ thuật khép kín',
      ],
    },
    sliderTitle: 'Mặt bằng & Mặt đứng',
    sliderCaptions: [
      'Lối vào tinh tế của mẫu Big Bar.',
      'Sàn hiên lớn phía sau mở trọn tầm nhìn của Big Bar.',
      'Mặt bằng bố trí chi tiết mẫu Big Bar.',
    ],
    exteriorBackAndForth: [
      SHARED_EXTERIOR_CONTEXT_VI,
      SHARED_EXTERIOR_COMPOSITION_VI('Big Bar'),
      SHARED_EXTERIOR_OUTDOOR_VI('Big Bar'),
    ],
    imageGridCaptions: [
      'Mẫu Big Bar đặt khéo léo giữa khu đất rừng thông thoáng.',
      'TIE Big Bar đón ánh nắng sớm mùa hè.',
      'Lối đi lát gỗ mộc mạc dẫn vào TIE Big Bar.',
      'Lối vào tối giản, tinh gọn của TIE Big Bar.',
      'Sự giao hòa của các vật liệu tự nhiên ở mặt sau TIE Big Bar.',
      'Trục tiếp cận dọc theo không gian khách – bếp – ăn.',
    ],
    interiorBackAndForth: [
      { ...SHARED_INTERIOR_GREAT_ROOM_VI, label: 'Hòa mình vào thiên nhiên' },
      SHARED_INTERIOR_MILLWORK_VI,
    ],
    projectsTitle: 'Công trình sử dụng mẫu Big Bar',
  },

  'big-l': {
    overview:
      'Mẫu nhà tiêu chuẩn có quy mô rộng nhất trong bộ sưu tập TIE, kết hợp sự hiệu quả của Small L cùng phòng ngủ chính bề thế. Vách kính lớn và kính góc mở ra tầm nhìn toàn cảnh, lý tưởng làm tổ ấm chính, biệt thự nghỉ dưỡng đồi núi hoặc villa cho thuê cao cấp.',
    specs: [
      { label: 'Diện tích sàn', text: '167 m² (1.800 sf)' },
      { label: 'Điểm nhấn', text: 'Phòng ngủ chính (Suite) rộng lớn' },
    ],
    accordion: {
      title: 'Không gian trọn vẹn cho mọi thành viên',
      description:
        'Big L dành riêng những khoảng không gian chuẩn mực cho gia chủ, con nhỏ lẫn khách lưu trú — rộng rãi nhưng luôn ấm cúng và khoa học cho nhịp sống hiện đại.',
      rowTitles: [
        'Sảnh đón trung tâm',
        'Phòng làm việc riêng & hệ lưu trữ',
        'Phòng khách lớn trần dốc cao thoáng',
        'Phòng tắm chính & phòng thay đồ riêng',
        'Phòng ngủ chính tầm nhìn mở rộng',
        'Cánh phòng ngủ riêng cho trẻ em / khách',
      ],
    },
    sliderTitle: 'Mặt bằng & Mặt đứng',
    sliderCaptions: [
      'Lối vào chính mẫu TIE Big L.',
      'Sân hiên phía sau và khoảng sân trong của TIE Big L.',
      'Phối cảnh mặt đứng 360°.',
    ],
    exteriorBackAndForth: [
      SHARED_EXTERIOR_CONTEXT_VI,
      SHARED_EXTERIOR_COMPOSITION_VI('Big L'),
      SHARED_EXTERIOR_OUTDOOR_VI('Big L'),
    ],
    imageGridCaptions: [
      'Góc nhìn mặt đứng cánh phòng ngủ khách.',
      'Lối đi lát gỗ dẫn vào lối chính mẫu Big L.',
      'Sảnh kính đón sáng tại trung tâm mẫu Big L.',
      'Mặt sau phòng ngủ chính nối liền không gian khách – bếp – ăn.',
      'Góc nhìn từ cánh phòng khách băng qua sân trong tới khối sinh hoạt chung.',
    ],
    interiorBackAndForth: [
      {
        label: 'Đón trọn ánh sáng tự nhiên',
        title: 'Hai mặt thoáng mở rộng',
        text: 'Hai mặt kính đối xứng giúp không gian phòng khách trần dốc mang lại cảm giác thoáng đãng như hòa làm một với cảnh quan bên ngoài.',
      },
      {
        label: 'Ấm cúng & riêng tư',
        title: 'Tầm nhìn mở rộng đa hướng',
        text: 'Big L cân bằng tinh tế giữa độ mở và sự kín đáo: bố trí cửa trượt kịch trần ở các hướng cảnh đẹp, đồng thời giữ những mảng tường kín hợp lý cho nội thất và tranh nghệ thuật.',
      },
    ],
    projectsTitle: 'Công trình sử dụng mẫu Big L',
  },

  village: {
    overview:
      'Mẫu nhà 3 phòng ngủ dành cho những thửa đất sở hữu nhiều hướng cảnh quan đẹp. Khối phòng ngủ chính, cánh khách và khu sinh hoạt chung xoay quanh sảnh kính trung tâm — mỗi khối đón một góc nhìn riêng và tạo nên nhiều khoảng sân vườn phong phú.',
    specs: [
      { label: 'Diện tích sàn', text: '145 m² (1.560 sf)' },
      { label: 'Điểm nhấn', text: 'Đa dạng sân hiên & vườn ngoài trời' },
    ],
    accordion: {
      title: 'Cấu trúc cụm khối sáng tạo',
      description:
        'Thoạt nhìn Village như một cụm các khối nhà tách biệt giữa thiên nhiên, nhưng thực chất liên kết chặt chẽ thành một tổng thể thống nhất với nhiều khoảng sân vườn kín đáo và riêng tư.',
      rowTitles: [
        'Cánh phòng ngủ khách / trẻ em & phòng tắm',
        'Hành lang kính kết nối trung tâm',
        'Phòng ngủ chính kèm phòng thay đồ riêng',
        'Phòng vệ sinh khách & kho kỹ thuật',
        'Không gian sinh hoạt chung mở rộng',
        'Hệ sân hiên ngoài trời đa chức năng',
      ],
    },
    sliderTitle: 'Mặt bằng & Mặt đứng',
    sliderCaptions: [
      'Mặt lối vào của mẫu TIE Village thiết kế 360°.',
      'Mặt sau TIE Village với chuỗi sân hiên kết nối cảnh quan.',
      'Phối cảnh mặt đứng 360°.',
    ],
    exteriorBackAndForth: [
      SHARED_EXTERIOR_CONTEXT_VI,
      SHARED_EXTERIOR_COMPOSITION_VI('Village'),
      SHARED_EXTERIOR_OUTDOOR_VI('Village'),
    ],
    imageGridCaptions: [
      'Góc nhìn hướng ra mặt sau mẫu TIE Village.',
      'Mặt đứng ốp gỗ tự nhiên nối liền sàn hiên gỗ ngoài trời.',
      'Lối vào với bậc đá tự nhiên và sàn hiên đón khách.',
      'Sàn hiên ngoài trời mở tầm nhìn xuống lối tiếp cận khu đất.',
    ],
    interiorBackAndForth: [
      {
        label: 'Không gian bề thế',
        title: 'Phòng Sinh hoạt Chung',
        text: 'Khu khách – bếp – ăn rộng rãi cho từng hoạt động, kết hợp khoảng gác lửng lớn và tách biệt hoàn toàn khỏi phòng ngủ chính.',
      },
      SHARED_INTERIOR_MILLWORK_VI,
    ],
    projectsTitle: 'Công trình sử dụng mẫu Village',
  },
};

export function localizeGraphicCards(
  cards: GraphicCard[],
  locale: 'en' | 'vi'
): GraphicCard[] {
  if (locale !== 'vi') return cards;
  return cards.map((card, idx) => ({
    ...card,
    headline: COMMON_GRAPHIC_CARDS_VI[idx]?.headline ?? card.headline,
    points: COMMON_GRAPHIC_CARDS_VI[idx]?.points ?? card.points,
  }));
}

export function localizeWhatIsAStandard(
  data: WhatIsAStandardData,
  locale: 'en' | 'vi'
): WhatIsAStandardData {
  if (locale !== 'vi') return data;
  return {
    ...data,
    label: WHAT_IS_A_STANDARD_VI.label,
    ctaText: WHAT_IS_A_STANDARD_VI.ctaText,
    overview: WHAT_IS_A_STANDARD_VI.overview,
    backAndForth: data.backAndForth.map((item, idx) => ({
      ...item,
      title: WHAT_IS_A_STANDARD_VI.backAndForth[idx]?.title ?? item.title,
      text: WHAT_IS_A_STANDARD_VI.backAndForth[idx]?.text ?? item.text,
    })),
    stepByStepAccordion: {
      title: WHAT_IS_A_STANDARD_VI.stepByStepTitle,
      rows: data.stepByStepAccordion.rows.map((row, idx) => ({
        ...row,
        title: WHAT_IS_A_STANDARD_VI.stepByStepRows[idx]?.title ?? row.title,
        text: WHAT_IS_A_STANDARD_VI.stepByStepRows[idx]?.text ?? row.text,
      })),
    },
  };
}

export function localizeStandardDetail(
  data: StandardDetailData,
  locale: 'en' | 'vi'
): StandardDetailData {
  if (locale !== 'vi') return data;
  const key = data.slug === 'adu' ? 'adus' : data.slug;
  const vi = STANDARDS_DETAIL_VI[key];
  if (!vi) return data;

  return {
    ...data,
    tags: data.tags.map(translateCatalogTagVi),
    overview: vi.overview,
    specs: vi.specs,
    accordion:
      data.accordion && vi.accordion
        ? {
            ...data.accordion,
            title: vi.accordion.title,
            description: vi.accordion.description,
            rows: data.accordion.rows.map((row, idx) => ({
              ...row,
              title: vi.accordion?.rowTitles[idx] ?? row.title,
            })),
          }
        : data.accordion,
    sliderTitle: vi.sliderTitle,
    sliderItems: data.sliderItems.map((item, idx) => ({
      ...item,
      title: vi.sliderCaptions[idx] ?? item.title,
    })),
    exteriorBackAndForth: data.exteriorBackAndForth.map((item, idx) => ({
      ...item,
      label: vi.exteriorBackAndForth[idx]?.label ?? item.label,
      title: vi.exteriorBackAndForth[idx]?.title ?? item.title,
      text: vi.exteriorBackAndForth[idx]?.text ?? item.text,
      bullets: vi.exteriorBackAndForth[idx]?.bullets ?? item.bullets,
    })),
    imageGrid: data.imageGrid.map((item, idx) => ({
      ...item,
      caption: vi.imageGridCaptions?.[idx] ?? item.caption,
    })),
    interiorBackAndForth: data.interiorBackAndForth.map((item, idx) => ({
      ...item,
      label: vi.interiorBackAndForth[idx]?.label ?? item.label,
      title: vi.interiorBackAndForth[idx]?.title ?? item.title,
      text: vi.interiorBackAndForth[idx]?.text ?? item.text,
    })),
    projectsTitle: vi.projectsTitle,
    projects: data.projects.map((p) => ({
      ...p,
      tags: p.tags.map(translateCatalogTagVi),
    })),
  };
}

export const PLAN_MODAL_UI_VI = {
  viewportLabel: 'Khung nhìn Kiến trúc',
  exteriorTab: 'Phối cảnh Ngoại thất',
  axon3dTab: 'Trục đo 3D',
  floorplanTab: 'Mặt bằng Kỹ thuật',
  axonCaption: 'Mô hình Trục đo 3D · Đường phân ranh mô-đun kết cấu',
  floorplanCaption: 'Tỷ lệ bản vẽ chuẩn · Mặt bằng bố trí công năng',
  conditionedArea: 'Diện tích sử dụng',
  dimensionsFootprint: 'Kích thước bao ngoài',
  ceilingVolume: 'Chiều cao trần',
  ceilingSuffix: 'Trần dốc',
  baseFabrication: 'Chi phí chế tạo nền',
  designIntentTitle: 'Ý đồ Thiết kế & Tổ chức Không gian',
  engineeringNoteLabel: 'Ghi chú Kỹ thuật Kiến trúc:',
  standardInclusionsTitle: 'Hạng mục Mô-đun Tiêu chuẩn đi kèm',
  timelinePrefix: 'Thời gian chế tạo & lắp dựng dự kiến:',
  weeksSuffix: 'tuần',
  closeBtn: 'Đóng',
  configureBtn: 'Cấu hình mẫu này',
  bedsShort: 'PN',
  bathsShort: 'PT',
};

export const PLAN_MODAL_COPY_VI: Record<
  string,
  { description: string; architecturalNotes: string; features: string[] }
> = {
  adu: {
    description:
      'Cabin phụ trợ mô-đun nhỏ gọn nhưng đầy đủ công năng cho phòng khách độc lập, studio sáng tạo hoặc lưu trú ngắn hạn sinh lời cao.',
    architecturalNotes:
      'Kết cấu mô-đun gọn nhẹ hạn chế đào đắp địa hình, dễ lắp dựng trên đất đồi dốc hoặc vườn sẵn có.',
    features: [
      'Không gian ngủ & phòng tắm khép kín tiện nghi',
      'Vách kính lớn cách nhiệt đón trọn cảnh quan',
      'Hệ tủ lưu trữ âm tường tối ưu từng mét vuông',
      'Tương thích mở rộng sàn hiên gỗ ngoài trời',
    ],
  },
  'small-bar': {
    description:
      'Mẫu nhà thanh ngang 1 phòng ngủ tinh giản, lý tưởng làm chốn nghỉ cuối tuần cho cặp đôi hoặc khởi đầu dòng sản phẩm nghỉ dưỡng cho thuê.',
    architecturalNotes:
      'Mặt bằng tuyến tính dễ bố trí theo đường đồng mức trên thửa đất hẹp ngang hoặc sườn đồi.',
    features: [
      'Phòng khách – bếp – ăn liên thông trần cao thoáng',
      'Phòng ngủ lớn mở cửa kính ngắm cảnh',
      'Hiên đón có mái che và kho kỹ thuật tập trung',
      'Tối ưu chi phí đầu tư và vận hành dài hạn',
    ],
  },
  'medium-bar': {
    description:
      'Mẫu nhà 2,5 phòng ngủ tích hợp tầng lửng linh hoạt, cân bằng hoàn hảo giữa không gian gia đình và hiệu suất khai thác lưu trú.',
    architecturalNotes:
      'Khoảng thông tầng kết hợp cửa trượt kính lớn tạo cảm giác rộng thoáng vượt xa diện tích sàn thực tế.',
    features: [
      'Tầng lửng đa năng cho phòng ngủ chính hoặc góc làm việc',
      'Gian bếp thẳng chuẩn đầu bếp kết nối phòng khách',
      'Sàn hiên gỗ chạy dọc chiều dài công trình',
      'Hiệu suất năng lượng và cách âm chuẩn nghỉ dưỡng',
    ],
  },
  'big-bar': {
    description:
      'Thiết kế mái dài sắc nét với hai cánh phòng ngủ tách biệt hai đầu khu sinh hoạt chung, phù hợp cả tổ ấm lâu dài lẫn cho thuê theo cụm.',
    architecturalNotes:
      'Cánh phòng ngủ chính có thể khóa riêng độc lập khi khai thác cho thuê phần không gian còn lại.',
    features: [
      '3 phòng ngủ phân cánh đảm bảo sự riêng tư tối đa',
      'Phòng ngủ chính mở kính góc 2 mặt hướng cảnh quan',
      'Phòng khách trung tâm trần dốc kịch mái',
      'Phù hợp địa hình dốc có một trục tầm nhìn chủ đạo',
    ],
  },
  dogtrot: {
    description:
      'Hai khối mái dốc cân đối nối qua sảnh đệm trung tâm, tách bạch hoàn toàn khu sinh hoạt chung sôi nổi và khu phòng ngủ yên tĩnh.',
    architecturalNotes:
      'Sảnh trung tâm đón gió tự nhiên và mở thẳng ra sân hiên trung tâm hướng tầm nhìn chính.',
    features: [
      'Phân khu công cộng – riêng tư mạch lạc tuyệt đối',
      '2 phòng ngủ rộng cân xứng cùng phòng tắm tiện nghi',
      'Sân hiên giữa hai khối nhà tạo góc tụ họp ngoài trời',
      'Diện tích gọn gàng giúp tối ưu chi phí vận hành',
    ],
  },
  'small-l': {
    description:
      'Hai khối mái dốc ghép góc chữ L tạo khoảng sân trong ấm cúng, tích hợp phòng làm việc riêng cho nhu cầu vừa sống vừa làm việc từ xa.',
    architecturalNotes:
      'Bố cục chữ L chắn gió hiệu quả và mở hai mặt thoáng cho phòng khách trung tâm.',
    features: [
      'Phòng làm việc độc lập dễ chuyển đổi thành phòng ngủ phụ',
      'Phòng đệm cửa vào, khu giặt sấy và kho đồ bài bản',
      'Gian bếp rộng có quầy bar ăn sáng liên thông phòng khách',
      'Khoảng sân vườn riêng tư ôm trọn góc chữ L',
    ],
  },
  'big-l': {
    description:
      'Mẫu nhà tiêu chuẩn quy mô rộng lớn nhất của TIE với phòng ngủ chính bề thế và cánh khách tách biệt cho trải nghiệm biệt thự nghỉ dưỡng trọn vẹn.',
    architecturalNotes:
      'Vách kính lớn toàn cảnh kết hợp các mảng tường đặc bố trí khoa học để cân bằng tầm nhìn và sự riêng tư.',
    features: [
      'Phòng ngủ chính rộng kèm phòng thay đồ & phòng tắm đôi',
      'Cánh phòng ngủ riêng biệt cho gia đình và khách',
      'Phòng khách trần cao hai mặt kính đón nắng gió',
      'Sân trong kết nối mượt mà toàn bộ không gian sinh hoạt',
    ],
  },
  village: {
    description:
      'Tổ hợp 3 khối chức năng xoay quanh sảnh kính trung tâm, lý tưởng cho thửa đất rộng có nhiều hướng cảnh quan cần khai thác đồng thời.',
    architecturalNotes:
      'Mỗi khối nhà định hướng về một tầm nhìn riêng biệt và tạo nên chuỗi sân vườn đa dạng xung quanh.',
    features: [
      '3 phòng ngủ phân bổ thành các khối độc lập kết nối bằng sảnh kính',
      'Nhiều sân hiên và khoảng vườn ngoài trời cho từng thời điểm trong ngày',
      'Không gian sinh hoạt chung lớn có gác lửng mở rộng',
      'Phù hợp tổ ấm đa thế hệ hoặc cụm lưu trú boutique',
    ],
  },
};
