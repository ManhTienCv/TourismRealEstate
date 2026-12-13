import type { HousingSolutionDetailData } from '../components/solutions/housingSolutionsData';

export interface HousingSolutionViOverride {
  label: string;
  h1: string;
  cta: string;
  intro: string;
  backAndForth: Array<{ title: string; desc: string }>;
  designConsiderations: Array<{ title: string; desc: string }>;
  financialConditions: Array<{ title: string; desc: string }>;
  whyTie: { title: string; desc: string };
  standardsSlider: { title: string; desc: string } | null;
  projectFeatureHeading: string;
}

export const HOUSING_SOLUTION_UI_VI = {
  pageTitleSuffix: 'Giải pháp nhà ở — TIE',
  introEyebrow: 'Chúng tôi thấu hiểu.',
  designConsiderationsHeading: 'Yếu tố Thiết kế Cốt lõi',
  financialConditionsHeading: 'Điều kiện Tài chính & Hiệu quả',
  checkmarkAlt: 'Dấu kiểm hoàn thiện',
};

const EXACT_TAG_MAP_VI: Record<string, string> = {
  'Sleeping Areas': 'Khu ngủ linh hoạt',
  'Wet Room': 'Phòng tắm khép kín',
  'Starter Home': 'Ngôi nhà đầu tiên',
  'Forever Home': 'Tổ ấm trọn đời',
  'Second Home': 'Ngôi nhà thứ hai',
  'Secondary Home': 'Ngôi nhà thứ hai',
  'Hybrid Home': 'Nhà ở kết hợp',
  'Investment Property': 'BĐS Đầu tư',
  'Micro Hospitality': 'Lưu trú Boutique',
  'Micro-Hospitality': 'Lưu trú Boutique',
  'Multi-Generational Compound': 'Quần thể đa thế hệ',
  'Multi-Generational Family Compound': 'Quần thể đa thế hệ',
  Custom: 'Thiết kế riêng',
  Studio: 'Studio',
  '<500 Sqft': '< 46 m²',
  '500 - 1,000 Sqft': '46 – 93 m²',
  '500-1,000 Sqft': '46 – 93 m²',
  '1,000-1,500 Sqft': '93 – 139 m²',
  '1,500-2,000 Sqft': '139 – 186 m²',
  '2,000-3,000 Sqft': '186 – 279 m²',
  '3,000+ Sqft': '279+ m²',
};

/**
 * Translates catalog/project badge tags into Vietnamese while keeping proper
 * modular standard names (ADU, Small Bar, Medium Bar, Big Bar, Small L, Big L, Dogtrot, Village) intact.
 */
export function translateCatalogTagVi(tag: string): string {
  const trimmed = tag.trim();
  if (!trimmed) return trimmed;
  if (EXACT_TAG_MAP_VI[trimmed]) return EXACT_TAG_MAP_VI[trimmed];

  const bedMatch = trimmed.match(/^(\d+(?:\.\d+)?\+?)\s*Beds?$/i);
  if (bedMatch) {
    return `${bedMatch[1].replace('.', ',')} Phòng ngủ`;
  }
  const bathMatch = trimmed.match(/^(\d+(?:\.\d+)?\+?)\s*Baths?$/i);
  if (bathMatch) {
    return `${bathMatch[1].replace('.', ',')} Phòng tắm`;
  }
  return trimmed;
}

export const HOUSING_SOLUTIONS_VI: Record<string, HousingSolutionViOverride> = {
  'starter-home': {
    label: 'Ngôi nhà đầu tiên',
    h1: 'Khởi đầu gọn nhẹ. [Tầm nhìn dài lâu].',
    cta: 'Tạo Ngôi nhà đầu tiên',
    intro:
      'Bạn đã mệt mỏi với cảnh thuê nhà, nhưng bước ngoặt sở hữu ngôi nhà đầu tiên lại đầy áp lực — nhất là khi những căn nhà “vừa túi tiền” trên thị trường thường xuống cấp, chật chội hoặc mang dấu ấn lỗi thời. Bạn không cần dốc sạch toàn bộ tích lũy ngay ngày đầu tiên. Điều bạn cần là một lựa chọn thông minh: vừa tầm tài chính hiện tại, đủ tiện nghi hôm nay và sẵn sàng mở rộng cùng tương lai. Giấc mơ khởi đầu không phải sự hoàn hảo ngay lập tức, mà là một nền móng vững chắc để phát triển.',
    backAndForth: [
      {
        title: 'Xây thông minh ngay từ đầu.',
        desc: 'Quy mô vừa vặn, công năng tối ưu, khớp ngân sách và phong cách sống mà không đánh đổi chất lượng thi công.',
      },
      {
        title: 'Tính trước cho chặng đường kế tiếp.',
        desc: 'Các mẫu Ngôi nhà đầu tiên được quy hoạch sẵn phương án mở rộng không gian hoặc nâng cấp khi gia đình phát triển.',
      },
      {
        title: 'Đồng hành trọn vẹn mọi bước.',
        desc: 'Từ tìm đất, xin phép xây dựng đến lập kế hoạch tài chính, chúng tôi giúp người mua nhà lần đầu tháo gỡ mọi vướng mắc.',
      },
    ],
    designConsiderations: [
      {
        title: 'Mặt bằng linh hoạt.',
        desc: 'Không gian chuyển đổi công năng theo từng giai đoạn — phòng làm việc hôm nay, phòng em bé hay phòng khách mai sau.',
      },
      {
        title: 'Lưu trữ đúng chỗ cần.',
        desc: 'Hệ tủ âm tường, tiền sảnh và kho bếp tối ưu giúp căn nhà nhỏ luôn gọn gàng, thoáng đãng.',
      },
      {
        title: 'Dư địa để mở rộng.',
        desc: 'Công trình được định vị trên thửa đất để dễ dàng ghép thêm phòng ngủ hoặc studio sân vườn về sau.',
      },
      {
        title: 'Hệ kỹ thuật tiết kiệm năng lượng.',
        desc: 'Cấu hình điều hòa, thông gió và cách nhiệt bền bỉ, tối ưu chi phí vận hành thực tế lâu dài.',
      },
      {
        title: 'Tối ưu từng mét vuông.',
        desc: 'Không diện tích chết, không chi tiết rườm rà — chỉ còn sự tinh gọn thiết thực cho đời sống hằng ngày.',
      },
    ],
    financialConditions: [
      {
        title: 'Thiết kế bám sát ngân sách.',
        desc: 'Tổng mức đầu tư được kiểm soát chặt trong ngưỡng hợp lý so với khả năng tài chính của gia đình trẻ.',
      },
      {
        title: 'Sở hữu thay vì đi thuê.',
        desc: 'Chuyển dòng tiền chi phí thuê nhà hằng tháng thành tài sản tích lũy bền vững thuộc về chính bạn.',
      },
      {
        title: 'Chủ động như nhà phát triển.',
        desc: 'Cùng TIE quản trị quy trình minh bạch giúp cắt giảm chi phí trung gian và giữ trọn giá trị vào công trình.',
      },
      {
        title: 'Đầu tư theo từng giai đoạn.',
        desc: 'Xây đúng những gì cần ở hiện tại, sau đó nâng cấp dần khi nhu cầu và nguồn lực tài chính cho phép.',
      },
      {
        title: 'Hỗ trợ bài toán vốn.',
        desc: 'Minh bạch bảng dự toán Pro-Forma giúp bạn chủ động làm việc với ngân hàng hoặc phân bổ dòng tiền hợp lý.',
      },
    ],
    whyTie: {
      title: 'Vì sao TIE phù hợp cho Ngôi nhà đầu tiên',
      desc: 'Ngôi nhà đầu tiên không chỉ là một công trình nhỏ gọn — đó là một chiến lược dài hạn. Các mẫu nhà của TIE cân bằng giữa khả năng tiếp cận tài chính, trải nghiệm sống giàu cảm xúc và kết cấu sẵn sàng mở rộng. Chúng tôi đồng hành cùng người xây nhà lần đầu bằng lộ trình rõ ràng và con số minh bạch, để ngôi nhà lớn lên cùng chính cuộc sống của bạn.',
    },
    standardsSlider: {
      title: 'Khởi đầu dễ dàng với Mẫu nhà Tiêu chuẩn',
      desc: 'Hệ Mẫu nhà Tiêu chuẩn của TIE gánh vác phần việc kỹ thuật phức tạp nhất để hiện thực hóa ngôi nhà đầu tiên của bạn.',
    },
    projectFeatureHeading: '...và chúng tôi đồng hành để ngôi nhà bền vững cùng thời gian.',
  },

  'forever-home': {
    label: 'Tổ ấm trọn đời',
    h1: 'Xây dựng [ngôi nhà đích thực] cho cả hành trình.',
    cta: 'Tạo Tổ ấm trọn đời',
    intro:
      'Đây là câu chuyện về cội rễ. Bạn mong muốn một không gian đủ rộng để sum họp, làm việc, nghỉ ngơi, đón những dịp lễ tết và truyền lại cho thế hệ sau. Hành trình ấy chưa bao giờ đơn giản: bạn cần một ngôi nhà có chiều sâu, mang dấu ấn cá nhân và trường tồn — chứ không chạy theo trào lưu nhất thời. Bạn đang kiến tạo phông nền cho cả cuộc đời mình, và nó xứng đáng được làm thật trọn vẹn.',
    backAndForth: [
      {
        title: 'Thiết kế cho trọn vòng đời sử dụng.',
        desc: 'Công việc, gia đình, tuổi già, bạn bè và bốn mùa thiên nhiên — tất cả đều được tính toán để ngôi nhà thích nghi cùng bạn.',
      },
      {
        title: 'Định hình điều thực sự quan trọng.',
        desc: 'Quy trình làm việc tinh gọn giúp bạn tập trung ngân sách vào những giá trị mang lại ý nghĩa lâu dài.',
      },
      {
        title: 'Thi công chuẩn mực ngay từ đầu.',
        desc: 'Hệ tiêu chuẩn kiến trúc tối ưu hóa quá trình xây dựng mà vẫn giữ nguyên cá tính riêng và độ hoàn thiện cao.',
      },
    ],
    designConsiderations: [
      {
        title: 'Phân khu không gian hợp lý.',
        desc: 'Tách biệt hài hòa giữa góc riêng tư yên tĩnh và khu sinh hoạt chung gắn kết cho gia đình nhiều thế hệ.',
      },
      {
        title: 'Mỗi căn phòng đều có mục đích.',
        desc: 'Phòng làm việc đủ ánh sáng tự nhiên, phòng khách linh hoạt chuyển đổi thành studio và hệ lưu trữ bài bản.',
      },
      {
        title: 'Thân thiện cho mọi lứa tuổi.',
        desc: 'Mặt bằng ít bậc cấp, lối đi rộng thoáng và tùy chọn sinh hoạt một tầng được tích hợp sẵn ngay từ bản vẽ.',
      },
      {
        title: 'Vật liệu bền đẹp theo năm tháng.',
        desc: 'Lựa chọn vật liệu tự nhiên có độ bền hàng chục năm, càng sử dụng càng mang lại chiều sâu thẩm mỹ.',
      },
      {
        title: 'Gắn kết chặt chẽ với sân vườn.',
        desc: 'Hiên rộng, sân hiên, phòng đệm và khu vườn được bố trí hòa nhịp với đời sống nghỉ dưỡng ngoại ô.',
      },
    ],
    financialConditions: [
      {
        title: 'Đầu tư đúng trọng tâm.',
        desc: 'Phân bổ ngân sách hợp lý vào kết cấu, cách nhiệt và không gian sống cốt lõi thay vì chi tiết trang trí ngắn hạn.',
      },
      {
        title: 'Xây một lần, an cư dài lâu.',
        desc: 'Quy hoạch bài bản ngay từ đầu giúp tránh những đợt cải tạo tốn kém và bất tiện về sau.',
      },
      {
        title: 'Tích lũy tài sản thực.',
        desc: 'Không chỉ nắm giữ quỹ đất — bạn đang gia tăng giá trị bất động sản thông qua chất lượng kiến trúc và công năng.',
      },
      {
        title: 'Linh hoạt cho gia đình.',
        desc: 'Ngôi nhà dễ dàng đón thêm cha mẹ lớn tuổi, con cái trở về hay những thay đổi trong nhịp sống.',
      },
      {
        title: 'Không qua trung gian đội giá.',
        desc: 'Làm chủ quy trình phát triển cùng TIE giúp phần lớn ngân sách đổ trực tiếp vào chất lượng ngôi nhà.',
      },
    ],
    whyTie: {
      title: 'Vì sao TIE phù hợp cho Tổ ấm trọn đời',
      desc: 'Tổ ấm trọn đời không đo bằng quy mô đồ sộ mà bằng sự vừa vặn. Chúng tôi không chỉ thiết kế một ngôi nhà đẹp ngày bàn giao, mà tạo nên không gian vẫn vận hành êm ái sau hàng chục năm. Quy trình của TIE làm rõ mọi quyết định lớn, bảo vệ ngân sách và mang đến một tổ ấm sâu sắc như chính cuộc sống của gia đình bạn.',
    },
    standardsSlider: {
      title: 'Khởi nguồn Tổ ấm từ Mẫu nhà Tiêu chuẩn',
      desc: 'Danh mục Mẫu nhà Tiêu chuẩn của TIE sở hữu nhiều cấu hình phù hợp làm tổ ấm trọn đời, từ gia đình nhỏ đến quần thể đa thế hệ.',
    },
    projectFeatureHeading: '...và chúng tôi đồng hành để ngôi nhà bền vững cùng thời gian.',
  },

  'second-home': {
    label: 'Ngôi nhà thứ hai',
    h1: 'Ưu tiên [hàng đầu] cho những ngày rời phố.',
    cta: 'Tạo Ngôi nhà thứ hai',
    intro:
      'Bạn làm việc hết mình, và khi rời thành phố, bạn muốn thực sự được nghỉ ngơi. Bạn không tìm kiếm một bất động sản chạy theo doanh thu hay một căn nhà cũ tốn công sửa chữa. Bạn cần một ngôi nhà thứ hai đúng nghĩa — nơi nhịp sống chậm lại ngay khi bạn bước vào, đủ gần để đi về cuối tuần và đủ tách biệt để tái tạo năng lượng.',
    backAndForth: [
      {
        title: 'Thiết kế đúng nhịp nghỉ dưỡng thật.',
        desc: 'Những buổi sáng thong thả, lối đi dạo giữa đồi cây, bữa tối ấm cúng bên bạn bè — mọi chi tiết đều phục vụ sự thư thái.',
      },
      {
        title: 'Đơn giản hóa phần việc phức tạp.',
        desc: 'Từ chọn đất, hạ tầng điện nước đến pháp lý xây dựng, TIE xử lý gọn gàng để bạn tận hưởng hành trình kiến tạo.',
      },
      {
        title: 'Không lãng phí thời gian hay chi phí.',
        desc: 'Không thiết kế dư thừa, không thi công chắp vá — chỉ là ngôi nhà đúng tỷ lệ đặt trên đúng thửa đất.',
      },
    ],
    designConsiderations: [
      {
        title: 'Đến nơi là thấy nhẹ lòng.',
        desc: 'Khu đệm cửa vào, tủ cất đồ dã ngoại và bố cục gọn gàng giúp mỗi chuyến nghỉ cuối tuần diễn ra mượt mà.',
      },
      {
        title: 'Không gian mở, gần gũi.',
        desc: 'Mặt bằng liên thông bếp – ăn – khách khuyến khích trò chuyện, nấu nướng và tận hưởng trọn vẹn sự thư giãn.',
      },
      {
        title: 'Dễ bảo trì khi ít sử dụng.',
        desc: 'Vật liệu và hệ thiết bị chịu được biến đổi thời tiết, dọn dẹp nhanh và bền bỉ giữa các kỳ nghỉ.',
      },
      {
        title: 'Thoải mái đón khách mà vẫn riêng tư.',
        desc: 'Đủ chỗ nghỉ cho người thân và bạn bè nhưng luôn đặt sự tiện nghi của gia chủ làm trung tâm.',
      },
      {
        title: 'Không gian ngoài trời đáng giá.',
        desc: 'Hiên có mái che, khu đốt lửa trại, lối dạo vườn hay bồn ngâm ngoài trời được thiết kế để sử dụng thực sự.',
      },
    ],
    financialConditions: [
      {
        title: 'Chi tiêu đúng giá trị sống.',
        desc: 'Tập trung ngân sách vào những hạng mục mang lại trải nghiệm bền vững thay vì chạy theo xu hướng nhất thời.',
      },
      {
        title: 'Không áp lực vận hành cho thuê.',
        desc: 'Khi ưu tiên là nghỉ dưỡng gia đình, mọi quyết định đều xoay quanh sự tiện nghi và cảm xúc thay vì KPI cho thuê.',
      },
      {
        title: 'Dự toán chi phí minh bạch.',
        desc: 'Ước tính sát thực tế thi công theo đặc thù địa hình vùng ven, hạn chế tối đa phát sinh bất ngờ.',
      },
      {
        title: 'Bền bỉ dài hạn.',
        desc: 'Vật liệu chuẩn mực và chi tiết kiến trúc tinh gọn giúp giảm mạnh chi phí bảo trì về sau.',
      },
      {
        title: 'Giá trị cảm xúc song hành tài sản.',
        desc: 'Một ngôi nhà được làm chỉn chu luôn giữ vững cả giá trị tinh thần lẫn thanh khoản bất động sản.',
      },
    ],
    whyTie: {
      title: 'Vì sao TIE phù hợp cho Ngôi nhà thứ hai',
      desc: 'Ngôi nhà thứ hai nên mang lại cảm giác nhẹ nhàng, cá nhân và gắn bó — không phải thêm một gánh nặng quản lý. TIE loại bỏ mọi phỏng đoán từ khâu đánh giá đất, xin phép đến thiết kế phù hợp nếp sống. Bạn chỉ cần chuẩn bị lịch nghỉ cuối tuần, phần còn lại hãy để chúng tôi đồng hành.',
    },
    standardsSlider: {
      title: 'Kiến tạo Ngôi nhà thứ hai từ Mẫu nhà Tiêu chuẩn',
      desc: 'Tùy theo quy mô gia đình và địa hình thửa đất, hệ Mẫu nhà Tiêu chuẩn giúp bạn tạo nên chốn nghỉ dưỡng lý tưởng.',
    },
    projectFeatureHeading: '...và chúng tôi cùng bạn biến mọi kỳ vọng thành hiện thực.',
  },

  'hybrid-home': {
    label: 'Nhà ở kết hợp',
    h1: 'Sống ở phố, nghỉ ngoại ô, [tích lũy tài sản] bền vững.',
    cta: 'Tạo Nhà ở kết hợp',
    intro:
      'Bạn đang sinh sống tại đô thị nhưng muốn sở hữu bất động sản nghỉ dưỡng vùng ven. Bạn chưa sẵn sàng rời hẳn thành phố, nhưng đã sẵn sàng xây dựng tài sản tương lai. Thay vì chấp nhận những phương án chắp vá, bạn cần một kế hoạch bài bản: vừa có chốn về mỗi cuối tuần, vừa khai thác cho thuê thông minh trong những ngày trống lịch.',
    backAndForth: [
      {
        title: 'Thiết kế ngay từ đầu cho công năng kép.',
        desc: 'Dù bạn ở bán thời gian, cho thuê cuối tuần hay chuyển sang an cư lâu dài, ngôi nhà luôn thích ứng linh hoạt.',
      },
      {
        title: 'Lộ trình sở hữu rõ ràng từ ngày đầu.',
        desc: 'Giúp bạn xây dựng giá trị tài sản bền vững mà không phải đánh đổi chất lượng trải nghiệm sống.',
      },
      {
        title: 'Gỡ rối mọi bài toán thực tế.',
        desc: 'Từ quản trị lịch sử dụng, tài chính, pháp lý đến vận hành lưu trú — chúng tôi đồng hành qua từng quyết định.',
      },
    ],
    designConsiderations: [
      {
        title: 'Gian bếp đủ chuẩn cho cả gia chủ và khách.',
        desc: 'Bếp đầy đủ công năng với bề mặt bền chắc và tủ lưu trữ khoa học cho cả bữa ăn gia đình lẫn khách lưu trú.',
      },
      {
        title: 'Kho chứa riêng có khóa cho chủ nhà.',
        desc: 'Tủ đồ, kho cá nhân hoặc phòng khóa riêng giúp bạn để lại đồ đạc cá nhân an toàn khi cho thuê.',
      },
      {
        title: 'Chuyển đổi trạng thái nhanh gọn.',
        desc: 'Bố cục nội thất ấm cúng khi gia đình sử dụng và chuẩn mực, gọn gàng khi bàn giao đón khách.',
      },
      {
        title: 'Vật liệu bền đẹp, dễ vệ sinh.',
        desc: 'Bề mặt chịu hao mòn tốt, dễ dọn dẹp giữa các lượt khách mà vẫn giữ vẻ tinh tế trên ảnh truyền thông.',
      },
      {
        title: 'Phân khu cách âm thông minh.',
        desc: 'Tách biệt hợp lý khu ngủ và khu sinh hoạt cùng lối ra sân vườn để ngôi nhà vận hành mượt ở hai chế độ.',
      },
    ],
    financialConditions: [
      {
        title: 'Sẵn sàng khai thác từ ngày bàn giao.',
        desc: 'Thiết kế đáp ứng tiêu chuẩn thẩm mỹ và mức giá phòng kỳ vọng của phân khúc nghỉ dưỡng chất lượng cao.',
      },
      {
        title: 'Bù đắp chi phí sở hữu.',
        desc: 'Với phương án hợp lý, dòng tiền cho thuê giúp trang trải phần lớn chi phí vận hành và lãi vay.',
      },
      {
        title: 'Cấu trúc vốn linh hoạt.',
        desc: 'Dễ dàng hoạch định bài toán vốn tự có kết hợp đòn bẩy tài chính dựa trên dự toán Pro-Forma minh bạch.',
      },
      {
        title: 'Tối ưu vận hành theo mùa.',
        desc: 'Sắp xếp hợp lý khâu dọn phòng, bảo trì và lịch sử dụng cá nhân để bài toán tài chính luôn dương.',
      },
      {
        title: 'Tầm nhìn tài sản dài hạn.',
        desc: 'Bạn không chỉ mua một kỳ nghỉ — bạn đang tạo dựng một bất động sản có giá trị tăng trưởng lâu dài.',
      },
    ],
    whyTie: {
      title: 'Vì sao TIE phù hợp cho Nhà ở kết hợp',
      desc: 'Đa số đơn vị xây dựng chỉ nghĩ đến nhà ở thuần túy, ít nơi thiết kế cho một ngôi nhà mang hai vai trò song song. Nhà ở kết hợp đòi hỏi sự cân bằng tinh tế giữa cảm xúc cá nhân và bài toán kinh tế. TIE giúp bạn xây dựng phương án trọn vẹn từ bản vẽ, dự toán đến ngày bàn giao chìa khóa.',
    },
    standardsSlider: {
      title: 'Khởi đầu Nhà ở kết hợp với Mẫu nhà Tiêu chuẩn...',
      desc: 'Các Mẫu nhà Tiêu chuẩn của TIE dễ dàng tùy biến để trở thành ngôi nhà kết hợp mang dấu ấn riêng của bạn.',
    },
    projectFeatureHeading: '...và chúng tôi đồng hành để ngôi nhà vận hành hiệu quả cho bạn.',
  },

  adu: {
    label: 'Nhà phụ trợ ADU',
    h1: 'Bổ sung đúng mảnh ghép [còn thiếu].',
    cta: 'Tạo Nhà phụ trợ ADU',
    intro:
      'Bạn đã có quỹ đất hoặc khu vườn rộng — giờ là lúc khai thác hiệu quả hơn. Dù là không gian yên tĩnh cho cha mẹ, một căn studio cho thuê tăng thu nhập hay nhà khách độc lập, mô hình ADU là lời giải gọn gàng. Thay vì loay hoay với quy định mật độ xây dựng hay những căn nhà phụ thiếu chăm chút, TIE giúp bạn bổ sung thêm giá trị thực cho toàn bộ bất động sản.',
    backAndForth: [
      {
        title: 'Bắt đầu từ quy hoạch và tính khả thi.',
        desc: 'Trước khi lên bản vẽ, chúng tôi kiểm tra chỉ giới, hạ tầng và khả năng cấp phép để bạn triển khai chắc chắn.',
      },
      {
        title: 'Thiết kế đa mục đích sử dụng.',
        desc: 'Hôm nay là phòng làm việc hay nhà cho người thân, mai sau có thể chuyển thành cabin lưu trú sinh lời.',
      },
      {
        title: 'Bài toán tài chính gọn nhẹ.',
        desc: 'Chi phí rõ ràng, thi công nhanh và gia tăng trực tiếp giá trị sử dụng cho toàn khu đất.',
      },
    ],
    designConsiderations: [
      {
        title: 'Nhỏ gọn nhưng đủ công năng.',
        desc: 'Tích hợp trọn vẹn khu ngủ, bếp gọn, phòng tắm khép kín và lối vào độc lập trong diện tích tối ưu.',
      },
      {
        title: 'Tách biệt mà vẫn kết nối.',
        desc: 'Định vị hướng nhìn, lối dạo và cây xanh khéo léo để giữ sự riêng tư cho cả nhà chính lẫn nhà phụ.',
      },
      {
        title: 'Mở rộng ra không gian ngoài trời.',
        desc: 'Hiên gỗ, sân nhỏ và cửa kính lớn nhân đôi cảm giác rộng rãi mà không làm tăng diện tích xây dựng.',
      },
      {
        title: 'Hoàn thiện trung tính, bền vững.',
        desc: 'Bảng vật liệu tinh tế, bền đẹp theo thời gian và dễ phù hợp cho khách ở ngắn hạn lẫn người thân.',
      },
      {
        title: 'Mặt bằng chuyển đổi linh hoạt.',
        desc: 'Sẵn sàng đáp ứng lưu trú cuối tuần, làm việc từ xa hoặc không gian nghỉ dưỡng dài ngày.',
      },
    ],
    financialConditions: [
      {
        title: 'Chi phí vừa tầm, hiệu suất cao.',
        desc: 'ADU là một trong những giải pháp tiết kiệm nhất để mở rộng diện tích sử dụng và giá trị khu đất.',
      },
      {
        title: 'Tạo dòng tiền bổ sung.',
        desc: 'Khai thác cho thuê ngắn hạn hoặc theo mùa giúp giảm đáng kể chi phí duy trì bất động sản chính.',
      },
      {
        title: 'Dễ tiếp cận nguồn vốn.',
        desc: 'Tổng mức đầu tư gọn nhẹ giúp bạn chủ động sử dụng vốn sẵn có hoặc các gói vay cải tạo linh hoạt.',
      },
      {
        title: 'Tránh chi phí trung gian.',
        desc: 'Quy trình chuẩn hóa giúp kiểm soát đơn giá rõ ràng và tối ưu hiệu suất sinh lời trên vốn đầu tư.',
      },
      {
        title: 'Gia tăng giá trị thẩm định.',
        desc: 'Một căn ADU thiết kế bài bản, đầy đủ pháp lý giúp nâng cao sức hấp dẫn và giá trị chuyển nhượng.',
      },
    ],
    whyTie: {
      title: 'Vì sao TIE phù hợp cho Nhà phụ trợ ADU',
      desc: 'ADU tuy có quy mô nhỏ nhưng vẫn đòi hỏi sự chuẩn xác về đấu nối hạ tầng, khoảng lùi và tối ưu từng mét vuông. TIE kết hợp kiến thức quy hoạch, thiết kế chuyên biệt và quy trình thi công kiểm soát chặt để giúp bạn bổ sung mảnh ghép còn thiếu một cách nhẹ nhàng và đồng bộ.',
    },
    standardsSlider: null,
    projectFeatureHeading: 'Chúng tôi giúp bạn kiến tạo một không gian nhỏ mang đậm dấu ấn riêng.',
  },

  'investment-property': {
    label: 'BĐS Đầu tư',
    h1: 'Thiết kế như tổ ấm. Vận hành như [một doanh nghiệp].',
    cta: 'Tạo dự án BĐS Đầu tư',
    intro:
      'Bạn không tìm một dự án làm theo cảm hứng. Bạn cần một bất động sản mang lại hiệu quả thực sự — được khách lưu trú yêu thích, giữ vững giá trị tài sản và dễ dàng vận hành. Bất động sản đầu tư thành công là sự giao thoa giữa kiến trúc có bản sắc, chi phí xây dựng kiểm soát chặt và khả năng khai thác dòng tiền bền vững.',
    backAndForth: [
      {
        title: 'Xem ROI là một tham số thiết kế.',
        desc: 'Mỗi mẫu nhà đều được định hình song song giữa thẩm mỹ kiến trúc, tổng mức đầu tư, doanh thu phòng và giá trị thanh khoản.',
      },
      {
        title: 'Giảm thiểu rủi ro phát triển.',
        desc: 'Đánh giá đất bằng GIS & AI, rà soát quy hoạch, hạ tầng và phân kỳ đầu tư ngay từ giai đoạn tiền khả thi.',
      },
      {
        title: 'Xây dựng hệ thống có thể nhân rộng.',
        desc: 'Dù khởi đầu với một căn hay mười căn, bạn đều sở hữu một quy chuẩn đồng nhất để mở rộng danh mục.',
      },
    ],
    designConsiderations: [
      {
        title: 'Tối ưu diện tích khai thác.',
        desc: 'Mặt bằng khoa học tối đa hóa sức chứa và trải nghiệm khách mà không gây cảm giác chật chội.',
      },
      {
        title: 'Nội thất bền bỉ với tần suất cao.',
        desc: 'Vật liệu chọn lọc tạo ấn tượng mạnh về thị giác nhưng vẫn chịu được cường độ đón khách liên tục.',
      },
      {
        title: 'Trải nghiệm khách hàng là trung tâm.',
        desc: 'Lối tiếp cận, ánh sáng, sự riêng tư và tiện ích điểm nhấn giúp đạt đánh giá 5 sao và mức giá đêm tốt hơn.',
      },
      {
        title: 'Nhất quán nhận diện thương hiệu.',
        desc: 'Mỗi công trình có nét riêng theo địa hình nhưng vẫn giữ ngôn ngữ đồng nhất cho toàn danh mục đầu tư.',
      },
      {
        title: 'Tối ưu công tác bảo trì.',
        desc: 'Bố trí hệ kỹ thuật, kho đồ vải và bề mặt hoàn thiện thuận tiện cho đội ngũ dọn phòng và vận hành.',
      },
    ],
    financialConditions: [
      {
        title: 'Thiết kế hướng tới dòng tiền.',
        desc: 'Đối chiếu trực tiếp chi phí xây dựng với công suất khai thác mục tiêu ngay từ bước dự toán sơ bộ.',
      },
      {
        title: 'Dự toán CapEx sát thực tế.',
        desc: 'Mô hình dự toán dựa trên dữ liệu thi công thực nghiệm giúp hạn chế trượt giá ngoài kế hoạch.',
      },
      {
        title: 'Hồ sơ bài bản cho nhà đầu tư & ngân hàng.',
        desc: 'Bản vẽ, thông số kỹ thuật và bảng Pro-Forma rõ ràng phục vụ thẩm định tín dụng hoặc gọi vốn.',
      },
      {
        title: 'Chi phí quản trị tinh gọn.',
        desc: 'Giảm khâu trung gian giúp phần lớn vốn đầu tư trực tiếp tạo ra giá trị hữu hình trên công trình.',
      },
      {
        title: 'Linh hoạt chiến lược thoái vốn.',
        desc: 'Bất động sản có thiết kế bài bản luôn giữ lợi thế khi chuyển nhượng, tái cấp vốn hoặc nâng cấp thương hiệu.',
      },
    ],
    whyTie: {
      title: 'Vì sao TIE phù hợp cho BĐS Đầu tư',
      desc: 'Thiết kế đẹp và hiệu quả đầu tư không hề mâu thuẫn. Chúng tôi tạo ra những công trình khiến du khách muốn đặt phòng, đồng thời giữ chặt kỷ luật ngân sách và tiến độ. Dù là căn đầu tiên hay mở rộng chuỗi, TIE mang lại bộ khung vừa sáng tạo vừa bám sát hiệu suất sinh lời.',
    },
    standardsSlider: {
      title: 'Đầu tư thông minh bắt đầu từ Mẫu nhà Tiêu chuẩn',
      desc: 'Hệ Mẫu nhà Tiêu chuẩn giúp bạn nhanh chóng hiện thực hóa bất động sản cho thuê sinh lời ổn định.',
    },
    projectFeatureHeading: '...và chúng tôi giúp dự án của bạn nổi bật vượt trội trên thị trường.',
  },

  'micro-hospitality': {
    label: 'Lưu trú Boutique',
    h1: 'Quy mô tinh gọn. [Hiệu suất vượt trội].',
    cta: 'Tạo điểm đến Lưu trú Boutique',
    intro:
      'Bạn không chỉ bán một đêm nghỉ — bạn đang kiến tạo một điểm đến, một khung cảnh và một trải nghiệm khiến du khách muốn chụp ảnh, ghi nhớ và kể lại cho bạn bè. Dù đó là một cụm cabin ẩn giữa rừng thông hay một biệt thự nghỉ dưỡng độc bản, TIE giúp bạn biến tầm nhìn thành dự án vận hành thực tế.',
    backAndForth: [
      {
        title: 'Đặt trải nghiệm lưu trú lên hàng đầu.',
        desc: 'Mọi không gian đều được dàn dựng theo mạch cảm xúc của du khách, từ khoảnh khắc đặt chân tới lúc rời đi.',
      },
      {
        title: 'Chặt chẽ ở bài toán tài chính.',
        desc: 'Kết hợp mô hình chi phí, bảng Pro-Forma và tính mùa vụ du lịch vào cùng một phương án thiết kế – phát triển.',
      },
      {
        title: 'Đồng bộ trọn quy trình triển khai.',
        desc: 'Từ chọn đất, quy hoạch phân khu, hạ tầng kỹ thuật đến phân kỳ đầu tư — chúng tôi hiện thực hóa đến bước hoàn thiện.',
      },
    ],
    designConsiderations: [
      {
        title: 'Bố cục kể câu chuyện cảnh quan.',
        desc: 'Trục tiếp cận, khung cửa đón tầm nhìn và ánh sáng được tính toán để tạo nên ấn tượng khó quên.',
      },
      {
        title: 'Hạ tầng chuẩn khách sạn.',
        desc: 'Áp lực nước ổn định, kết nối Wi-Fi mạnh, vật liệu bền bỉ và hệ thống kỹ thuật dễ bảo dưỡng.',
      },
      {
        title: 'Nội thất nâng tầm giá phòng.',
        desc: 'Không gian nội thất tinh tế không chỉ dễ chịu mà còn trực tiếp gia tăng giá đêm (ADR) và đánh giá 5 sao.',
      },
      {
        title: 'Mô-đun chuẩn hóa, cảm xúc độc bản.',
        desc: 'Mỗi căn giữ được cá tính theo vị trí địa hình nhưng vẫn tối ưu hiệu quả sản xuất và nhân bản hàng loạt.',
      },
      {
        title: 'Sắp đặt tiện ích đồng bộ.',
        desc: 'Từ bồn ngâm nước nóng, sân lửa trại đến đường dạo thiên nhiên đều được quy hoạch như một tổng thể hài hòa.',
      },
    ],
    financialConditions: [
      {
        title: 'Tối đa doanh thu trên mỗi mét vuông.',
        desc: 'Diện tích xây dựng tinh gọn nhưng mang lại doanh thu vượt trội nhờ thiết kế thông minh.',
      },
      {
        title: 'Minh bạch tổng mức đầu tư CapEx.',
        desc: 'Ước tính chi phí gắn liền điều kiện địa hình và hạ tầng vùng ven thực tế.',
      },
      {
        title: 'Phân kỳ đầu tư an toàn.',
        desc: 'Khởi chạy từ vài căn đầu tiên, kiểm chứng thị trường rồi mở rộng trên cùng nền hạ tầng đã quy hoạch sẵn.',
      },
      {
        title: 'Vượt xa giải pháp nhà lắp ghép đơn thuần.',
        desc: 'Thay vì chỉ cung cấp phần vỏ nhà, chúng tôi giúp bạn tạo ra một sản phẩm lưu trú có khả năng sinh lời.',
      },
      {
        title: 'ROI bền vững dài hạn.',
        desc: 'Thiết kế bài bản tạo lợi thế đồng thời ở tỷ lệ lấp đầy, giá phòng, lượng khách quay lại và giá trị tài sản.',
      },
    ],
    whyTie: {
      title: 'Vì sao TIE phù hợp cho Lưu trú Boutique',
      desc: 'Mô hình lưu trú quy mô nhỏ nằm đúng giao điểm giữa thiết kế trải nghiệm, phát triển bất động sản và vận hành dịch vụ. TIE hội tụ cả ba yếu tố đó để đồng hành cùng bạn kiến tạo điểm đến khiến du khách say mê và một mô hình kinh doanh bền vững.',
    },
    standardsSlider: {
      title: 'Kiến tạo điểm đến đáng nhớ với Mẫu nhà Tiêu chuẩn',
      desc: 'Các Mẫu nhà Tiêu chuẩn của TIE là nền tảng hoàn hảo để phát triển cụm nghỉ dưỡng boutique giàu bản sắc.',
    },
    projectFeatureHeading: '...và chúng tôi giúp bạn tạo nên hơn cả một nơi dừng chân.',
  },

  'multi-generational': {
    label: 'Quần thể đa thế hệ',
    h1: 'Cùng nhau kiến tạo. [Gắn kết bền lâu].',
    cta: 'Tạo Quần thể đa thế hệ',
    intro:
      'Bạn không chỉ lập kế hoạch cho riêng mình mà còn nghĩ tới cha mẹ, anh chị em, con cái và các thế hệ tương lai. Mục tiêu không đơn thuần là xây vài ngôi nhà, mà là dựng xây sự tiếp nối — một khu đất hài hòa giữa gắn kết gia đình và tôn trọng không gian riêng tư qua nhiều thập kỷ.',
    backAndForth: [
      {
        title: 'Am hiểu bài toán quy hoạch đất.',
        desc: 'Từ phân lô chức năng, nhà phụ trợ đến hạ tầng dùng chung, chúng tôi mở khóa tối đa tiềm năng thửa đất.',
      },
      {
        title: 'Thiết kế cho sự hòa hợp.',
        desc: 'Không gian sum họp rộng mở kết hợp những khoảng lặng riêng tư — may đo theo nhịp sống từng gia đình.',
      },
      {
        title: 'Tư duy quy hoạch dài hạn.',
        desc: 'Cân bằng giữa nhu cầu hiện tại, phân kỳ xây dựng theo giai đoạn và kế hoạch kế thừa tài sản về sau.',
      },
    ],
    designConsiderations: [
      {
        title: 'Cụm công trình hài hòa, không rập khuôn.',
        desc: 'Các khối nhà đối thoại với nhau và với địa hình tự nhiên thay vì xếp hàng đơn điệu.',
      },
      {
        title: 'Hạ tầng kỹ thuật dùng chung.',
        desc: 'Đường nội bộ, điện, cấp thoát nước được quy hoạch tổng thể giúp tiết kiệm chi phí và dễ quản lý.',
      },
      {
        title: 'Kết hợp linh hoạt nhiều quy mô.',
        desc: 'Phối hợp nhà chính, nhà phụ trợ ADU và studio trong cùng một khuôn viên thống nhất.',
      },
      {
        title: 'Không gian chung gắn kết tự nhiên.',
        desc: 'Sân vườn, nhà chòi, bếp ngoài trời và lối dạo tạo sự kết nối nhẹ nhàng, không gò bó.',
      },
      {
        title: 'Bảo toàn sự riêng tư cho từng hộ.',
        desc: 'Tính toán hướng nhìn và khoảng cách đệm để các thế hệ luôn gần gũi mà vẫn hoàn toàn thoải mái.',
      },
    ],
    financialConditions: [
      {
        title: 'Đánh giá pháp lý ngay từ bước đầu.',
        desc: 'Rà soát mật độ xây dựng và quy định sử dụng đất sớm để tránh vướng mắc khi mở rộng giai đoạn sau.',
      },
      {
        title: 'Tối ưu chi phí hạ tầng.',
        desc: 'Dùng chung đường vào, trạm điện và xử lý nước giúp giảm đáng kể suất đầu tư trên từng căn.',
      },
      {
        title: 'Phù hợp nhiều hình thức sở hữu.',
        desc: 'Quy hoạch rõ ranh giới sử dụng hỗ trợ thuận lợi cho đồng sở hữu gia đình hoặc chuyển giao thế hệ.',
      },
      {
        title: 'Triển khai theo từng giai đoạn.',
        desc: 'Khởi đầu từ 1–2 công trình cốt lõi rồi bổ sung dần các khối nhà tiếp theo khi gia đình sẵn sàng.',
      },
      {
        title: 'Bảo toàn di sản gia đình.',
        desc: 'Một quần thể được quy hoạch tốt giúp gia tăng giá trị tài sản chung và mang lại lựa chọn cho thế hệ sau.',
      },
    ],
    whyTie: {
      title: 'Vì sao TIE phù hợp cho Quần thể đa thế hệ',
      desc: 'Quần thể gia đình đòi hỏi nhiều hơn một bản vẽ đẹp — đó là sự kết hợp giữa quy hoạch sử dụng đất, hạ tầng dùng chung và tư duy dài hạn. TIE giúp gia đình bạn định hình khu đất và xây dựng những ngôi nhà đồng hành bền vững qua nhiều thế hệ.',
    },
    standardsSlider: {
      title: 'Kiến tạo tương lai với Mẫu nhà Tiêu chuẩn',
      desc: 'Danh mục Mẫu nhà Tiêu chuẩn dễ dàng kết hợp thành một quần thể đa thế hệ đồng nhất và tiết kiệm chi phí.',
    },
    projectFeatureHeading: '...và chúng tôi đồng hành để quần thể bền vững cùng thời gian.',
  },
};

HOUSING_SOLUTIONS_VI['multi-generation-compound'] = HOUSING_SOLUTIONS_VI['multi-generational'];
HOUSING_SOLUTIONS_VI['multi-gen-compound'] = HOUSING_SOLUTIONS_VI['multi-generational'];

export function localizeHousingSolution(
  data: HousingSolutionDetailData,
  locale: 'en' | 'vi'
): HousingSolutionDetailData {
  if (locale !== 'vi') return data;
  const vi = HOUSING_SOLUTIONS_VI[data.slug] || HOUSING_SOLUTIONS_VI['starter-home'];
  if (!vi) return data;

  return {
    ...data,
    label: vi.label,
    h1: vi.h1,
    cta: vi.cta,
    intro: vi.intro,
    backAndForth: data.backAndForth.map((item, idx) => ({
      ...item,
      title: vi.backAndForth[idx]?.title ?? item.title,
      desc: vi.backAndForth[idx]?.desc ?? item.desc,
    })),
    designConsiderations: data.designConsiderations.map((item, idx) => ({
      ...item,
      title: vi.designConsiderations[idx]?.title ?? item.title,
      desc: vi.designConsiderations[idx]?.desc ?? item.desc,
    })),
    financialConditions: data.financialConditions.map((item, idx) => ({
      ...item,
      title: vi.financialConditions[idx]?.title ?? item.title,
      desc: vi.financialConditions[idx]?.desc ?? item.desc,
    })),
    whyHuts: {
      ...data.whyHuts,
      title: vi.whyTie.title,
      desc: vi.whyTie.desc,
    },
    standardsSlider:
      data.standardsSlider && vi.standardsSlider
        ? {
            ...data.standardsSlider,
            title: vi.standardsSlider.title,
            desc: vi.standardsSlider.desc,
          }
        : data.standardsSlider,
    projectFeature: {
      ...data.projectFeature,
      heading: vi.projectFeatureHeading,
      projects: data.projectFeature.projects.map((p) => ({
        ...p,
        tags: p.tags.map(translateCatalogTagVi),
      })),
    },
  };
}
