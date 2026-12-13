import type {
  ApproachPageData,
  PrincipleTestimonial,
  ServicesPageData,
} from '../components/how-it-works/howItWorksData';

export const HOW_IT_WORKS_UI_VI = {
  approachPageTitle: 'Phương pháp TIE — TIE',
  servicesPageTitle: 'Dịch vụ của chúng tôi — TIE',
  keyDeliverablesLabel: 'Hạng mục bàn giao chính:',
  ourStandardsCatalogTitle: 'Danh mục Mẫu nhà Tiêu chuẩn',
  approachHeroLine1: 'Chuẩn hóa nghệ thuật',
  approachHeroLine2: 'thiết kế và phát triển',
  approachHeroLine3: 'bất động sản nghỉ dưỡng.',
  whatWeDontDoLine1: 'Điều chúng tôi',
  whatWeDontDoLine2: 'không làm',
};

export const APPROACH_TESTIMONIALS_VI: Record<'Lauren W.' | 'Dan S.', PrincipleTestimonial> = {
  'Lauren W.': {
    author: 'Lauren W.',
    quote:
      'Là cặp đôi chưa từng có kinh nghiệm xây dựng và không biết bắt đầu từ đâu, TIE đã biến việc dựng xây ngôi nhà mơ ước thành hiện thực. Chúng tôi học hỏi được rất nhiều và luôn an tâm ở từng bước vì biết dự án đang nằm trong tay đội ngũ tận tâm.',
    location: 'Chủ đầu tư Ngôi nhà thứ hai',
  },
  'Dan S.': {
    author: 'Dan S.',
    quote:
      'Đội ngũ TIE xử lý thẳng thắn mọi bài toán phức tạp bằng quy trình bài bản, kinh nghiệm thực chiến và trao đổi minh bạch. Họ gánh trọn phần việc nặng nhất để tôi toàn tâm kiến tạo chốn nghỉ dưỡng lý tưởng của mình.',
    location: 'Chủ đầu tư BĐS nghỉ dưỡng',
  },
};

const APPROACH_VI: {
  introParagraphs: string[];
  principleCards: Array<{
    title: string;
    description: string;
    accordions: Array<{ title: string; body: string }>;
  }>;
  whatWeDoTitle: string;
  whatWeDoItems: Array<{ title: string; description: string }>;
  whatWeDontDoTitle: string;
  whatWeDontDoItems: Array<{ title: string; description: string }>;
} = {
  introParagraphs: [
    'Studio của chúng tôi quy tụ kiến trúc sư, quản lý thi công, quản lý dự án, chuyên gia dữ liệu địa lý – quy hoạch và các cố vấn chuyên ngành.',
    'Mọi bản vẽ thiết kế và dự án triển khai tại TIE đều xoay quanh 5 nguyên lý cốt lõi dưới đây.',
  ],
  principleCards: [
    {
      title: 'Bài toán Tài chính Phải Hợp lý',
      description:
        'Một ngôi nhà đẹp là chưa đủ — nó phải khả thi về tài chính. Tại TIE, chúng tôi thiết kế gắn liền với dự toán ngay từ ngày đầu tiên: từ quỹ đất, san lấp hạ tầng, pháp lý, chi phí thi công đến giá trị tài sản dài hạn. Không bất ngờ, không ước lượng cảm tính — mọi con số đều minh bạch để bản thiết kế thực sự xây được.',
      accordions: [
        {
          title: 'Khả thi trước khi đặt bút vẽ',
          body: 'Chúng tôi đánh giá đồng thời khả năng tài chính và điều kiện pháp lý thửa đất trước khi lên phương án thiết kế, đảm bảo mục tiêu, ngân sách và hiện trạng hoàn toàn ăn khớp.',
        },
        {
          title: 'Thiết kế bám sát ngân sách mục tiêu',
          body: 'Dù bạn xây ngôi nhà khởi đầu tinh gọn hay khu nghỉ dưỡng cao cấp, từng lựa chọn kiến trúc đều gắn với mục tiêu vốn mà không đánh đổi chất lượng cốt lõi.',
        },
        {
          title: 'Minh bạch thay cho phỏng đoán',
          body: 'Quy trình làm rõ bức tranh toàn cảnh: địa hình, pháp lý, hạ tầng điện nước và đơn giá thi công thực tế để bạn ra quyết định đầu tư chính xác.',
        },
      ],
    },
    {
      title: 'Thiết kế Tốt Tạo Khác biệt',
      description:
        'Chúng tôi không coi thiết kế là phần trang trí xa xỉ — đó là nền tảng của mọi công trình. Kiến trúc tốt không chỉ đẹp mắt mà còn mang lại trải nghiệm sống êm ái mỗi ngày và giá trị bền vững cho tài sản. Dù bạn xây để ở hay khai thác lưu trú, thiết kế bài bản luôn thu hút khách hàng và giữ giá theo năm tháng.',
      accordions: [
        {
          title: 'Thiết kế cho niềm vui mỗi ngày',
          body: 'Tỷ lệ không gian, ánh sáng tự nhiên và dòng di chuyển hợp lý biến công trình thành tổ ấm thực thụ — thư thái, gắn kết và đậm dấu ấn cá nhân.',
        },
        {
          title: 'Tích lũy giá trị dài hạn',
          body: 'Kiến trúc chuẩn mực không lỗi thời theo xu hướng. Công trình giữ vững giá trị sử dụng và sức hút thị trường nếu bạn quyết định chuyển nhượng.',
        },
        {
          title: 'Lợi thế rõ rệt khi khai thác lưu trú',
          body: 'Trong thị trường cạnh tranh, công trình có ngôn ngữ thiết kế nổi bật luôn thu hút tệp khách chất lượng, tỷ lệ lấp đầy cao và giá đêm tốt hơn.',
        },
      ],
    },
    {
      title: 'Lắng nghe Từ Chính Thửa đất',
      description:
        'Trên một thửa đất rộng nhiều nghìn mét vuông, khối nhà chỉ chiếm một phần nhỏ — phần còn lại là cảnh quan, địa hình và hệ sinh thái. Tại TIE, chúng tôi không áp đặt kiến trúc lên mặt đất mà để độ dốc, thảm thực vật, hướng nắng gió và tầm nhìn dẫn lối, tạo nên công trình hòa quyện tự nhiên.',
      accordions: [
        {
          title: 'Chọn đất có chủ đích',
          body: 'Đánh giá từng thửa đất bằng dữ liệu không gian GIS không chỉ về tính khả thi xây dựng mà cả tiềm năng cảnh quan và bố cục kiến trúc.',
        },
        {
          title: 'Thiết kế nương theo địa hình',
          body: 'Tổ chức khối nhà phù hợp độ dốc, cây xanh và hướng nhìn sẵn có thay vì san ủi phẳng toàn bộ mặt bằng tự nhiên.',
        },
        {
          title: 'Tối ưu hướng nắng và thông gió',
          body: 'Định hướng mặt đứng và mái hiên để đón sáng tự nhiên, thông gió chéo và mở rộng tối đa trải nghiệm sinh hoạt ngoài trời.',
        },
        {
          title: 'Chạm nhẹ lên mặt đất',
          body: 'Giảm thiểu đào đắp, bảo tồn cây bản địa và kết nối mượt mà giữa không gian bên trong với thiên nhiên xung quanh.',
        },
        {
          title: 'Cảnh quan là một phần của ngôi nhà',
          body: 'Lối dạo, khoảng sân, khu vườn và điểm ngắm cảnh được quy hoạch đồng bộ ngay từ ngày đầu cùng khối nhà chính.',
        },
      ],
    },
    {
      title: 'Quyết định Đúng, Không Quá tải Lựa chọn',
      description:
        'Xây dựng một ngôi nhà không nên biến thành công việc toàn thời gian đầy mệt mỏi giữa hàng trăm bảng mẫu vật liệu. TIE tinh gọn quy trình bằng các lộ trình được tuyển chọn kỹ lưỡng, sắp xếp quyết định theo đúng trình tự và phân tích rõ được – mất để bạn chọn nhanh và tự tin.',
      accordions: [
        {
          title: 'Sàng lọc quỹ đất',
          body: 'Tập trung ngay vào những thửa đất đạt chuẩn tiếp cận giao thông, pháp lý, hạ tầng và độ dốc khả thi thay vì mất thời gian với đất lỗi.',
        },
        {
          title: 'Khung thiết kế thông minh',
          body: 'Khởi đầu từ hệ Mẫu nhà Tiêu chuẩn đã kiểm chứng thay vì trang giấy trắng — bạn vẫn có tự do cá nhân hóa mà không rơi vào bế tắc lựa chọn.',
        },
        {
          title: 'Nội thất tinh chọn',
          body: 'Đề xuất sẵn bảng vật liệu, thiết bị và cấu hình hoàn thiện hài hòa cả thẩm mỹ lẫn độ bền để bạn không phải tự phỏng đoán.',
        },
        {
          title: 'Gắn kết tài chính',
          body: 'Mọi điều chỉnh thiết kế đều cập nhật trực tiếp vào dự toán giúp bạn kiểm soát dòng tiền và hiệu suất ROI ở từng mốc.',
        },
        {
          title: 'Kỷ luật thi công',
          body: 'Từ chuẩn bị vật tư đến giám sát tiến độ, quy trình giữ mọi quyết định đi đúng trọng tâm và tránh phát sinh tốn kém.',
        },
      ],
    },
    {
      title: 'Đồng hành Cùng Những Con người Đúng',
      description:
        'Xây dựng công trình là một hành trình phối hợp chặt chẽ nhiều tháng liền. Vì thế, làm việc cùng ai quan trọng không kém làm cái gì. TIE trân trọng sự cởi mở, chuyên nghiệp và tinh thần hợp tác giữa chủ đầu tư, kiến trúc sư, kỹ sư và nhà thầu — cùng hướng về mục tiêu chung là một công trình xuất sắc.',
      accordions: [
        {
          title: 'Chủ đầu tư là đối tác sáng tạo',
          body: 'Bạn không cần biết hết về xây dựng — chỉ cần tầm nhìn và sự cởi mở, chúng tôi sẽ chuyển hóa ý tưởng thành phương án kỹ thuật rõ ràng.',
        },
        {
          title: 'Đề cao năng lực nhà thầu',
          body: 'Chúng tôi ưu tiên đơn vị thi công coi trọng chất lượng, tiến độ và giao tiếp minh bạch thay vì chỉ chạy theo giá chào thấp nhất.',
        },
        {
          title: 'Đội ngũ tinh gọn và tận tâm',
          body: 'Quy tụ những chuyên gia chú trọng từng chi tiết kỹ thuật, làm việc có trách nhiệm và đặt trải nghiệm người dùng lên trên hết.',
        },
        {
          title: 'Mạng lưới chuyên gia đồng bộ',
          body: 'Kỹ sư kết cấu, khảo sát địa hình và chuyên gia môi trường cùng tham gia ngay khi cần để nâng chuẩn chất lượng dự án.',
        },
        {
          title: 'Quy trình trên cái tôi cá nhân',
          body: 'Công trình bền đẹp ra đời khi cả tập thể tôn trọng quy trình chung và tập trung phục vụ mục tiêu thực tế của chủ nhà.',
        },
      ],
    },
  ],
  whatWeDoTitle: 'Điều chúng tôi làm',
  whatWeDoItems: [
    {
      title: 'Có quan điểm thiết kế rõ ràng',
      description:
        'Chúng tôi không chỉ điều phối — chúng tôi là đội ngũ kiến trúc sư có nền tảng chuyên sâu và chuẩn mực thẩm mỹ nhất quán để định hướng điều tốt nhất cho công trình.',
    },
    {
      title: 'Để Mẫu Tiêu chuẩn thích nghi với thửa đất',
      description:
        'Mọi dự án bắt đầu từ bộ khung đã kiểm chứng, rồi được tinh chỉnh theo địa hình, khí hậu bản địa và nếp sống riêng để trở thành công trình độc bản của bạn.',
    },
    {
      title: 'Giữ toàn bộ quy trình minh bạch',
      description:
        'Từ tiến độ, hạng mục bàn giao đến chi phí đều hiển thị rõ ràng ở từng bước. Bạn luôn biết chính xác dự án đang ở đâu và bước tiếp theo là gì.',
    },
  ],
  whatWeDontDoTitle: 'Điều chúng tôi không làm',
  whatWeDontDoItems: [
    {
      title: 'Không bán bản vẽ rời thiếu đồng hành',
      description:
        'Một bộ bản vẽ đẹp nằm trên giấy không tự biến thành ngôi nhà hoàn thiện. TIE tập trung vào toàn bộ hành trình từ khảo sát khả thi đến lúc bàn giao chìa khóa.',
    },
    {
      title: 'Không làm kiến trúc chỉ để ngắm trên giấy',
      description:
        'Chúng tôi chỉ nhận triển khai những phương án có lộ trình thi công thực tế — coi trọng tài chính, pháp lý và kỹ thuật ngang bằng thẩm mỹ.',
    },
    {
      title: 'Không chấp nhận tư duy “giá xây đắt là chuyện đương nhiên”',
      description:
        'Chi phí cao ở vùng ven không phải lý do để bỏ cuộc mà là bài toán thiết kế và chuẩn hóa. Chúng tôi tối ưu cấu trúc để dự án khả thi nhất có thể.',
    },
  ],
};

const SERVICES_VI: {
  hero: {
    label: string;
    titlePrefix: string;
    titleHighlight: string;
    ctaText: string;
  };
  leadStatement: string;
  phases: Array<{
    phaseLabel: string;
    title: string;
    description: string;
    rows: Array<{ headline: string; summary: string; deliverables: string[] }>;
  }>;
  testimonials: Array<{ location: string; tag: string; quote: string }>;
} = {
  hero: {
    label: 'Dịch vụ',
    titlePrefix: 'Người dẫn đường ',
    titleHighlight: 'thiết kế & phát triển nhà ở',
    ctaText: 'Bắt đầu dự án của bạn',
  },
  leadStatement:
    'Thiết kế và xây dựng một ngôi nhà mới vốn nhiều thử thách — chúng tôi làm cho hành trình ấy trở nên nhẹ nhàng và rõ ràng hơn. Bạn muốn một không gian phản ánh gu thẩm mỹ, nếp sống và tôn trọng ngân sách, nhưng không muốn mất hàng trăm giờ tự bơi giữa các danh mục vật liệu. TIE tinh gọn toàn bộ quy trình để bạn kiến tạo nên một công trình thực sự đáng sống.',
  phases: [
    {
      phaseLabel: 'Giai đoạn 01',
      title: 'Tìm kiếm & Thẩm định Đất',
      description:
        'Nếu bạn chưa có quỹ đất, hãy bắt đầu ngay với công cụ Đánh giá Đất WebGIS & AI của TIE. Khi cần hỗ trợ chuyên sâu hơn, đội ngũ chuyên gia luôn sẵn sàng tìm kiếm, sàng lọc và thẩm định thửa đất lý tưởng.',
      rows: [
        {
          headline: 'Săn tìm Quỹ đất Theo Yêu cầu',
          summary:
            'Đội ngũ phân tích địa lý của TIE sàng lọc những thửa đất tốt nhất trong khu vực và khung ngân sách mục tiêu, ưu tiên khả năng xây dựng thuận lợi và cảnh quan tự nhiên đẹp.',
          deliverables: [
            'Buổi khảo sát ban đầu để làm rõ mục tiêu sử dụng và đầu tư.',
            'Hồ sơ đánh giá chi tiết GIS & AI cho từng thửa đất đề xuất.',
            'Bảng so sánh đa tiêu chí kèm khuyến nghị phương án tối ưu.',
          ],
        },
        {
          headline: 'Tư vấn Thẩm định Thửa đất',
          summary:
            'Đánh giá chuyên sâu danh sách 2–3 thửa đất bạn đang cân nhắc về độ dốc địa hình, khả năng tiếp cận hạ tầng, công năng tối ưu và chi phí chuẩn bị mặt bằng.',
          deliverables: [
            'Rà soát toàn diện tối đa 3 thửa đất ứng viên.',
            'Báo cáo thẩm định kỹ thuật & rủi ro cho từng vị trí.',
            'Khuyến nghị rõ ràng về thửa đất phù hợp nhất.',
          ],
        },
      ],
    },
    {
      phaseLabel: 'Giai đoạn 02',
      title: 'Điều phối Tiền thi công',
      description:
        'Trước khi triển khai thiết kế chi tiết và xây dựng, cần xác định chính xác điều gì khả thi trên thửa đất và chuẩn bị nền tảng hạ tầng. Đây là bước cốt lõi quyết định thành công của mọi dự án vùng ven.',
      rows: [
        {
          headline: 'Rà soát Quy hoạch & Yêu cầu Khu đất',
          summary:
            'Kiểm tra quy định quy hoạch địa phương, mật độ xây dựng, chỉ giới và các điều kiện kỹ thuật đặc thù của thửa đất.',
          deliverables: [
            'Báo cáo rà soát pháp lý và chỉ tiêu quy hoạch tổng thể.',
            'Nghiên cứu phương án sử dụng đất kết hợp khảo sát thực địa.',
            'Danh mục đầy đủ hồ sơ thủ tục địa phương cần chuẩn bị.',
          ],
        },
        {
          headline: 'Quy hoạch Tổng mặt bằng',
          summary:
            'Lập mặt bằng định vị công trình tối ưu theo hướng nắng, tầm nhìn, hướng gió, lối giao thông nội bộ và vị trí đấu nối điện nước.',
          deliverables: [
            'Bản vẽ tổng mặt bằng định vị công trình hoàn chỉnh.',
            'Khảo sát thực địa trực tiếp tại thửa đất khi cần thiết.',
            'Hồ sơ kỹ thuật bàn giao cho đơn vị san lấp và hạ tầng.',
          ],
        },
        {
          headline: 'Lập Dự toán Pro-Forma Sơ bộ',
          summary:
            'Xây dựng bảng dự toán tài chính đánh giá tính khả thi đầu tư: tổng mức đầu tư xây dựng, chi phí vận hành định kỳ và dự phóng doanh thu.',
          deliverables: [
            'Xác định kịch bản khai thác và công năng phù hợp.',
            'Dự toán chi tiết chi phí xây dựng, hạ tầng và quản lý.',
            'Dự phóng dòng tiền và hiệu suất hoàn vốn theo từng kịch bản.',
          ],
        },
        {
          headline: 'Điều phối Chuẩn bị Mặt bằng',
          summary:
            'Tìm kiếm, mời chào giá và kết nối các nhà thầu hạ tầng thiết yếu: đo đạc địa chính, san lấp, cấp điện, cấp nước và xử lý nước thải.',
          deliverables: [
            'Quản lý quy trình chào giá và lựa chọn đội ngũ hạ tầng.',
            'Hoàn thiện thủ tục cấp phép thi công hạ tầng cần thiết.',
            'Đại diện chủ đầu tư theo sát hiện trường khi triển khai.',
          ],
        },
      ],
    },
    {
      phaseLabel: 'Giai đoạn 03',
      title: 'Thiết kế Kiến trúc & Nội thất',
      description:
        'Đội ngũ kiến trúc sư TIE cùng mạng lưới đối tác giàu kinh nghiệm mang đến thiết kế hiện đại, tỷ lệ chuẩn mực, chi tiết tinh gọn và hòa hợp sâu sắc với cảnh quan bản địa.',
      rows: [
        {
          headline: 'Sử dụng Hồ sơ Mẫu nhà Tiêu chuẩn',
          summary:
            'Lựa chọn một trong 8 Mẫu nhà Tiêu chuẩn của TIE — sử dụng nguyên bản để rút ngắn tiến độ hoặc tinh chỉnh nhẹ theo nhu cầu.',
          deliverables: [
            'Bộ bản vẽ kiến trúc chuẩn hóa đã kiểm chứng thực tế.',
            'Bảng thông số vật liệu hoàn thiện nội thất đầy đủ.',
            'Hồ sơ kỹ thuật hệ thống cơ điện và cấp thoát nước.',
          ],
        },
        {
          headline: 'Tùy biến Thiết kế & Diễn họa 3D',
          summary:
            'Phối hợp cùng đội ngũ thiết kế để điều chỉnh mặt bằng, mở rộng hiên, thay đổi vị trí cửa kính phù hợp hướng nhìn thửa đất.',
          deliverables: [
            'Phương án điều chỉnh mặt bằng theo mục tiêu cá nhân.',
            'Mô hình 3D trực quan và phối cảnh ánh sáng thực tế.',
            'Bộ hồ sơ thiết kế cập nhật theo phương án đã chốt.',
          ],
        },
        {
          headline: 'Lựa chọn Vật liệu & Thiết bị Nội thất',
          summary:
            'Bắt đầu từ bảng vật liệu chuẩn của TIE, sau đó cá nhân hóa bề mặt gỗ, đá, đèn và thiết bị theo phong cách mong muốn.',
          deliverables: [
            'Bảng định hướng phong cách nội thất (Lookbook).',
            'Danh mục thông số vật liệu và thiết bị hoàn thiện.',
            'Hỗ trợ điều phối đặt hàng và cung ứng vật tư.',
          ],
        },
        {
          headline: 'Thiết kế Riêng (Custom Design)',
          summary:
            'Nếu bạn có ý tưởng kiến trúc đặc thù cho địa hình phức tạp, Studio TIE phối hợp đối tác chuyên môn để phát triển giải pháp riêng biệt.',
          deliverables: [
            'Thiết kế ý tưởng và phương án sơ bộ.',
            'Phát triển thiết kế chi tiết kèm diễn họa 3D.',
            'Tập hợp đầy đủ các bộ môn kỹ sư chuyên ngành.',
          ],
        },
      ],
    },
    {
      phaseLabel: 'Giai đoạn 04',
      title: 'Pháp lý & Cấp phép Xây dựng',
      description:
        'Mỗi địa phương có quy trình và yêu cầu hồ sơ riêng. TIE hỗ trợ chuẩn hóa bản vẽ xin phép và điều phối thủ tục để dự án được phê duyệt đúng quy định.',
      rows: [
        {
          headline: 'Hồ sơ Bản vẽ Xin phép',
          summary:
            'Hoàn thiện bộ bản vẽ và thuyết minh kỹ thuật đáp ứng đầy đủ tiêu chuẩn quy hoạch, môi trường và an toàn xây dựng địa phương.',
          deliverables: [
            'Điều phối bộ hồ sơ pháp lý có xác nhận của đơn vị tư vấn đủ năng lực.',
            'Các thuyết minh kỹ thuật năng lượng và môi trường cần thiết.',
            'Phối hợp kỹ sư kết cấu và kiến trúc sư chủ trì theo yêu cầu.',
          ],
        },
        {
          headline: 'Nộp Hồ sơ & Theo dõi Phê duyệt',
          summary:
            'Chuẩn bị hồ sơ nộp cơ quan chức năng, tiếp nhận phản hồi và thực hiện các chỉnh sửa kỹ thuật cho đến khi có giấy phép.',
          deliverables: [
            'Đại diện hỗ trợ chủ đầu tư xuyên suốt quá trình giải trình.',
            'Bổ sung hồ sơ kỹ thuật theo yêu cầu thẩm định.',
            'Bàn giao giấy phép và hồ sơ pháp lý cho nhà thầu thi công.',
          ],
        },
      ],
    },
    {
      phaseLabel: 'Giai đoạn 05',
      title: 'Điều phối & Giám sát Thi công',
      description:
        'Từ hồ sơ bản vẽ thi công chi tiết đến lựa chọn nhà thầu uy tín, TIE ghép nối toàn bộ các mắt xích để biến bản thiết kế thành công trình hoàn thiện sắc nét.',
      rows: [
        {
          headline: 'Hồ sơ Bản vẽ Thi công & Mời thầu',
          summary:
            'Lập bộ bản vẽ kỹ thuật thi công và bảng khối lượng chi tiết phục vụ nhà thầu báo giá minh bạch và thi công chính xác.',
          deliverables: [
            'Bộ hồ sơ mời thầu và bảng bóc tách khối lượng rõ ràng.',
            'Hồ sơ bản vẽ kỹ thuật thi công đầy đủ các bộ môn.',
            'Phối hợp đồng bộ giữa kỹ sư kết cấu, cơ điện và kiến trúc.',
          ],
        },
        {
          headline: 'Tuyển chọn Nhà thầu Thi công',
          summary:
            'Mời chào giá từ mạng lưới nhà thầu đã thẩm định, đối chiếu đơn giá và tối ưu kỹ thuật (Value Engineering) để khớp ngân sách.',
          deliverables: [
            'Đề xuất tối thiểu 3 nhà thầu đủ năng lực tại khu vực dự án.',
            'Giải đáp kỹ thuật và chuẩn hóa phạm vi báo giá giữa các bên.',
            'Đánh giá so sánh và khuyến nghị đối tác thi công phù hợp nhất.',
          ],
        },
        {
          headline: 'Giám sát & Đại diện Chủ đầu tư',
          summary:
            'Trong suốt quá trình xây dựng, TIE đồng hành kiểm soát chất lượng hoàn thiện, tiến độ và độ trung thực với bản vẽ thiết kế.',
          deliverables: [
            'Họp giao ban tiến độ định kỳ cùng nhà thầu chính.',
            'Nghiệm thu chất lượng tại các mốc quan trọng của công trình.',
          ],
        },
      ],
    },
  ],
  testimonials: [
    {
      location: 'Chủ đầu tư BĐS nghỉ dưỡng',
      tag: 'BĐS Đầu tư',
      quote:
        'Đội ngũ TIE xử lý thẳng thắn mọi bài toán phức tạp bằng quy trình bài bản, kinh nghiệm thực chiến và trao đổi minh bạch. Họ gánh trọn phần việc nặng nhất để tôi toàn tâm kiến tạo chốn nghỉ dưỡng lý tưởng của mình.',
    },
    {
      location: 'Chủ đầu tư Ngôi nhà thứ hai',
      tag: 'Ngôi nhà thứ hai',
      quote:
        'Là cặp đôi chưa từng có kinh nghiệm xây dựng và không biết bắt đầu từ đâu, TIE đã biến việc dựng xây ngôi nhà mơ ước thành hiện thực. Chúng tôi học hỏi được rất nhiều và luôn an tâm ở từng bước vì biết dự án đang nằm trong tay đội ngũ tận tâm.',
    },
    {
      location: 'Chủ đầu tư Biệt thự cuối tuần',
      tag: 'Ngôi nhà thứ hai',
      quote:
        'Tôi thực sự đánh giá rất cao đội ngũ TIE — chuyên nghiệp, rõ ràng và tận tâm từ ngày đầu đến lúc bàn giao. Tôi đã giới thiệu nền tảng này tới nhiều người bạn cũng đang tìm giải pháp xây nhà nghỉ dưỡng.',
    },
  ],
};

export function localizeApproachData(
  data: ApproachPageData,
  locale: 'en' | 'vi'
): ApproachPageData {
  if (locale !== 'vi') return data;
  return {
    ...data,
    intro: {
      ...data.intro,
      title: `${HOW_IT_WORKS_UI_VI.approachHeroLine1} ${HOW_IT_WORKS_UI_VI.approachHeroLine2} ${HOW_IT_WORKS_UI_VI.approachHeroLine3}`,
      paragraphs: APPROACH_VI.introParagraphs,
    },
    principleCards: data.principleCards.map((card, idx) => {
      const vi = APPROACH_VI.principleCards[idx];
      if (!vi) return card;
      return {
        ...card,
        title: vi.title,
        description: vi.description,
        accordions: card.accordions.map((acc, aIdx) => ({
          title: vi.accordions[aIdx]?.title ?? acc.title,
          body: vi.accordions[aIdx]?.body ?? acc.body,
        })),
      };
    }),
    whatWeDo: {
      ...data.whatWeDo,
      title: APPROACH_VI.whatWeDoTitle,
      items: data.whatWeDo.items.map((item, idx) => ({
        title: APPROACH_VI.whatWeDoItems[idx]?.title ?? item.title,
        description: APPROACH_VI.whatWeDoItems[idx]?.description ?? item.description,
      })),
    },
    whatWeDontDo: {
      ...data.whatWeDontDo,
      title: APPROACH_VI.whatWeDontDoTitle,
      items: data.whatWeDontDo.items.map((item, idx) => ({
        title: APPROACH_VI.whatWeDontDoItems[idx]?.title ?? item.title,
        description: APPROACH_VI.whatWeDontDoItems[idx]?.description ?? item.description,
      })),
    },
  };
}

export function localizeServicesData(
  data: ServicesPageData,
  locale: 'en' | 'vi'
): ServicesPageData {
  if (locale !== 'vi') return data;
  return {
    ...data,
    hero: {
      ...data.hero,
      label: SERVICES_VI.hero.label,
      titlePrefix: SERVICES_VI.hero.titlePrefix,
      titleHighlight: SERVICES_VI.hero.titleHighlight,
      ctaText: SERVICES_VI.hero.ctaText,
    },
    leadStatement: SERVICES_VI.leadStatement,
    phases: data.phases.map((phase, idx) => {
      const vi = SERVICES_VI.phases[idx];
      if (!vi) return phase;
      return {
        ...phase,
        phaseLabel: vi.phaseLabel,
        title: vi.title,
        description: vi.description,
        rows: phase.rows.map((row, rIdx) => ({
          headline: vi.rows[rIdx]?.headline ?? row.headline,
          summary: vi.rows[rIdx]?.summary ?? row.summary,
          deliverables: vi.rows[rIdx]?.deliverables ?? row.deliverables,
        })),
      };
    }),
    testimonials: data.testimonials.map((t, idx) => ({
      ...t,
      location: SERVICES_VI.testimonials[idx]?.location ?? t.location,
      tag: SERVICES_VI.testimonials[idx]?.tag ?? t.tag,
      quote: SERVICES_VI.testimonials[idx]?.quote ?? t.quote,
    })),
  };
}
