export interface LegalSectionVi {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export const ABOUT_PAGE_VI = {
  pageTitle: 'Về chúng tôi — TIE',
  heroHeadline:
    'Tập hợp những kiến trúc sư, nhà thiết kế, kỹ sư xây dựng và chuyên gia công nghệ không gian cùng chung mục tiêu biến hành trình kiến tạo ngôi nhà nghỉ dưỡng trở nên rõ ràng và nhẹ nhàng hơn.',
  whyTitle: 'Vì sao TIE ra đời?',
  whyParagraphs: [
    'Hành trình sở hữu và xây dựng một ngôi nhà nghỉ dưỡng vùng ven hiện nay vẫn tồn tại nhiều điểm nghẽn: quỹ đất tốt khó kiểm chứng, thông tin quy hoạch rời rạc, chi phí xây dựng thiếu minh bạch và các bước triển khai truyền thống tiềm ẩn nhiều rủi ro phát sinh.',
    'Thuê thiết kế đơn lẻ từ đầu có thể mang lại dấu ấn cá nhân nhưng thời gian kéo dài và dễ đội ngân sách; trong khi mua nhà xây sẵn hàng loạt lại khó hòa hợp với đặc thù địa hình, cảnh quan tự nhiên và nhu cầu sử dụng thực tế của từng gia đình.',
    'TIE ra đời để thay đổi bài toán đó. Chúng tôi đặt bạn — cùng thửa đất, phong cách sống và ngân sách thực tế — vào trung tâm của một nền tảng kết hợp giữa dữ liệu không gian (GIS), học máy (AI) và kiến trúc mô-đun chuẩn hóa.',
    'Nền tảng TIE hội tụ hai trụ cột cốt lõi. Thứ nhất là hệ Mẫu nhà Tiêu chuẩn (Standards): các thiết kế kiến trúc hiện đại, dễ tùy biến theo địa hình và tối ưu thi công. Thứ hai là Quy trình Phát triển & Thẩm định Đất tích hợp AI/GIS: giúp trả lời ngay những câu hỏi quan trọng nhất — Thửa đất này có khả thi để xây không? Độ dốc, cây xanh và hạ tầng ra sao? Chọn mẫu nhà nào và tổng chi phí dự kiến bao nhiêu?',
    'Sứ mệnh của chúng tôi rất rõ ràng: giúp nhiều người hơn tiếp cận những không gian sống đẹp, đúng tỷ lệ và bền vững tại các vùng đất nghỉ dưỡng giàu bản sắc — từ ngôi nhà đầu tiên, nhà cuối tuần, cabin ADU đến cụm lưu trú boutique.',
    'Đó là lý do TIE tồn tại: trở thành phương thức minh bạch và đáng tin cậy nhất để đánh giá đất, thiết kế và phát triển bất động sản nghỉ dưỡng.',
  ],
  teamHeadline: 'Đội ngũ Chủ chốt',
  readBioLabel: 'Xem tiểu sử',
  closeBioAria: 'Đóng tiểu sử',
  teamById: {
    '2f588fb2-ea8a-496c-b774-e6660e7bca65': {
      position: 'Đồng sáng lập & Giám đốc điều hành (CEO)',
      bio: [
        'Tốt nghiệp Thạc sĩ Kiến trúc loại xuất sắc tại Đại học Columbia. Từng tham gia thiết kế nhiều công trình nhà ở và văn hóa quy mô lớn tại các văn phòng kiến trúc hàng đầu ở Copenhagen và Rotterdam, trước khi đảm nhiệm vai trò điều hành biên tập xuất bản kiến trúc.',
        'Trước khi sáng lập TIE, ông sáng lập và dẫn dắt một studio sáng tạo sản phẩm số với hơn 40 nhân sự phục vụ nhiều tập đoàn toàn cầu.',
        'Tại TIE, ông tập trung kết hợp tư duy sản phẩm, trải nghiệm người dùng và tiêu chuẩn hóa kiến trúc để tháo gỡ những bất cập lâu năm của ngành xây dựng nhà ở vùng ven.',
      ],
    },
    '5a641ace-58ea-4979-93e9-e69c2fd86518': {
      position: 'Đồng sáng lập & Giám đốc vận hành (COO)',
      bio: [
        'Đồng sáng lập nền tảng TIE với nền tảng dày dạn về quản trị vận hành và phát triển dịch vụ trong lĩnh vực lưu trú – khách sạn quy mô lớn.',
        'Bà phụ trách kết nối mạng lưới đối tác thi công, chuẩn hóa trải nghiệm khách hàng và xây dựng văn hóa vận hành minh bạch tại TIE.',
      ],
    },
    '905bf6d6-1421-4362-90d7-664fe03496f2': {
      position: 'Giám đốc Studio Kiến trúc',
      bio: [
        'Với vai trò Giám đốc Studio tại TIE, ông áp dụng tư duy hệ thống để chuẩn hóa quy trình phát triển bất động sản vùng ven, kết nối chặt chẽ giữa đội ngũ thiết kế, chuyên gia kỹ thuật, chủ đầu tư và nhà thầu thi công.',
        'Ông đồng thời là tác giả và biên tập viên của nhiều ấn phẩm nghiên cứu về đổi mới kiến trúc gắn với bối cảnh cảnh quan bản địa.',
      ],
    },
    'c7d440ed-a095-4981-8499-db83b61ff5fd': {
      position: 'Kiến trúc sư Chủ trì',
      bio: [
        'Tốt nghiệp Thạc sĩ Kiến trúc tại Đại học Virginia, ông là kiến trúc sư chủ trì nhiều công trình nhà ở nghỉ dưỡng tại TIE — đồng hành xuyên suốt từ ý tưởng ban đầu, hồ sơ bản vẽ kỹ thuật đến phối hợp thi công ngoài hiện trường.',
        'Trước khi gia nhập TIE, ông tích lũy nhiều năm kinh nghiệm thiết kế biệt thự nghỉ dưỡng cao cấp và các công trình giáo dục đạt giải thưởng kiến trúc.',
      ],
    },
  } as Record<string, { position: string; bio: string[] }>,
  beliefsHeadline: 'Giá trị Chúng tôi Tin tưởng',
  beliefsItems: [
    {
      title: 'Đồng hành như người dẫn đường.',
      body: 'Ngay cả khi đã được tinh gọn tối đa, hành trình thiết kế và xây dựng vẫn có rất nhiều cột mốc kỹ thuật. Chúng tôi luôn đi cạnh để dẫn dắt rõ ràng từng bước.',
    },
    {
      title: 'Xóa bỏ nỗi lo bắt đầu từ trang trắng.',
      body: 'Khởi đầu từ bộ Mẫu nhà Tiêu chuẩn và dữ liệu thẩm định đất giúp bạn tiết kiệm hàng tháng loay hoay mà vẫn giữ trọn cá tính cho ngôi nhà.',
    },
    {
      title: 'Nhà thầu giỏi quyết định thành phẩm.',
      body: 'Bản vẽ đẹp chỉ thực sự có giá trị khi được thi công chuẩn xác. Chúng tôi dành nhiều tâm huyết tuyển chọn và phối hợp cùng các đội thầu uy tín tại địa phương.',
    },
    {
      title: 'Chạm nhẹ lên mặt đất.',
      body: 'Chúng tôi không san phẳng đồi cây để đặt lên một khối bê tông cứng nhắc. TIE lắng nghe địa hình, tôn trọng cây xanh bản địa và phát triển bền vững cùng cảnh quan.',
    },
    {
      title: 'Bài toán tài chính phải khả thi.',
      body: 'Xây dựng bất động sản là một quyết định đầu tư lớn. Chúng tôi đảm bảo dự toán đầu tư, chi phí vận hành và hiệu suất khai thác luôn minh bạch và hợp lý ngay từ đầu.',
    },
  ],
};

export const LEGAL_PAGE_VI = {
  privacyTabLabel: 'Chính sách bảo mật',
  termsTabLabel: 'Điều khoản sử dụng',
  navAriaLabel: 'Tài liệu pháp lý',
  privacyDocTitle: 'Chính sách bảo mật — TIE',
  termsDocTitle: 'Điều khoản sử dụng — TIE',
  privacyHeading: 'Chính sách Bảo mật',
  termsHeading: 'Điều khoản Sử dụng',
  privacySections: [
    {
      heading: '1. Phạm vi áp dụng & Mục đích',
      paragraphs: [
        'Chính sách Bảo mật này mô tả cách Nền tảng PropTech TIE thu thập, lưu trữ, xử lý và bảo vệ thông tin cá nhân cùng dữ liệu thửa đất khi bạn truy cập website, sử dụng công cụ Đánh giá Đất WebGIS & AI, Thiết kế Mặt bằng (Space Planner), khảo sát dự án hoặc tạo Tủ hồ sơ cá nhân.',
      ],
    },
    {
      heading: '2. Dữ liệu chúng tôi thu thập',
      paragraphs: [
        'Tùy theo chức năng bạn sử dụng trên nền tảng TIE, hệ thống có thể lưu trữ các nhóm thông tin sau:',
      ],
      bullets: [
        'Thông tin tài khoản & liên hệ: họ tên, địa chỉ email, số điện thoại và mật khẩu đã được mã hóa an toàn (bcrypt) khi bạn đăng ký hoặc gửi yêu cầu tư vấn.',
        'Dữ liệu không gian & dự án: tọa độ, ranh giới đa giác thửa đất (GeoJSON), tham số địa hình – cảnh quan, cấu hình mặt bằng Space Planner và hồ sơ đánh giá AI (mã TIE-LSE-*).',
        'Dữ liệu kỹ thuật & tùy chọn hiển thị: lựa chọn ngôn ngữ (VI / EN), đơn vị tiền tệ (VNĐ / USD) lưu cục bộ trên trình duyệt để duy trì trải nghiệm nhất quán.',
      ],
    },
    {
      heading: '3. Mục đích sử dụng dữ liệu',
      paragraphs: [
        'Dữ liệu của bạn chỉ được sử dụng cho các mục đích minh bạch sau:',
      ],
      bullets: [
        'Trích xuất đặc trưng không gian PostGIS, chấm điểm độ khả thi thửa đất bằng mô hình Học máy, giải thích SHAP và lập bảng dự toán Pro-Forma.',
        'Lưu trữ Tủ hồ sơ cá nhân để bạn mở lại, so sánh 2–3 thửa đất song song hoặc xuất báo cáo PDF A4.',
        'Liên hệ phản hồi yêu cầu tư vấn khi bạn chủ động gửi biểu mẫu khảo sát hoặc biểu mẫu liên hệ.',
      ],
    },
    {
      heading: '4. Bảo mật, lưu trữ & quyền của người dùng',
      paragraphs: [
        'Mọi phiên đăng nhập được bảo vệ bằng cơ chế xác thực JWT kết hợp kiểm soát phân quyền theo vai trò (RBAC). Chúng tôi không bán hoặc chia sẻ thông tin cá nhân của bạn cho bên thứ ba vì mục đích thương mại.',
        'Bạn có toàn quyền xem lại, xóa các bản vẽ mặt bằng đã lưu trong Tủ hồ sơ cá nhân hoặc gửi yêu cầu chỉnh sửa/xóa dữ liệu tài khoản qua kênh liên hệ chính thức tại mục Liên hệ của nền tảng TIE.',
      ],
    },
  ] as LegalSectionVi[],
  termsSections: [
    {
      heading: '1. Chấp nhận điều khoản',
      paragraphs: [
        'Khi truy cập và sử dụng Nền tảng PropTech TIE (bao gồm Danh mục Mẫu nhà Tiêu chuẩn, Kho Dự án Thực tế, Công cụ Đánh giá Đất WebGIS & AI, Space Planner và Tủ hồ sơ cá nhân), bạn đồng ý tuân thủ các Điều khoản Sử dụng này.',
      ],
    },
    {
      heading: '2. Tính chất tham khảo của kết quả AI, GIS & Dự toán',
      paragraphs: [
        'Điểm đánh giá độ khả thi thửa đất, giải thích đóng góp đặc trưng SHAP, đề xuất mẫu nhà mô-đun và bảng dự toán chi phí Pro-Forma trên nền tảng TIE được tính toán dựa trên dữ liệu không gian tham chiếu và mô hình học máy phục vụ mục đích sàng lọc tiền khả thi.',
        'Các kết quả này không thay thế hồ sơ khảo sát địa chất – trắc đạc thực địa, văn bản kiểm tra quy hoạch pháp lý của cơ quan nhà nước có thẩm quyền hoặc hợp đồng thi công chính thức với nhà thầu.',
      ],
    },
    {
      heading: '3. Trách nhiệm tài khoản & dữ liệu người dùng',
      paragraphs: [
        'Người dùng chịu trách nhiệm bảo mật thông tin đăng nhập tài khoản cá nhân và đảm bảo tính chính xác của tọa độ, ranh giới thửa đất cũng như thông tin liên hệ cung cấp cho hệ thống.',
      ],
      bullets: [
        'Không sử dụng công cụ tự động gửi yêu cầu quá tải hoặc can thiệp trái phép vào hệ thống API, cơ sở dữ liệu PostGIS và dịch vụ suy luận AI.',
        'Không nhập dữ liệu giả mạo hoặc vi phạm quyền riêng tư, quyền sở hữu trí tuệ của tổ chức, cá nhân khác.',
      ],
    },
    {
      heading: '4. Quyền sở hữu trí tuệ & Trích nguồn học thuật',
      paragraphs: [
        'Cấu trúc phần mềm, mô hình đánh giá, giao diện người dùng và bộ tài liệu hướng dẫn thuộc phạm vi xây dựng của Nền tảng TIE. Các công trình kiến trúc thực tế tại Việt Nam được giới thiệu kèm trích dẫn nguồn thiết kế minh bạch phục vụ mục đích tham khảo và nghiên cứu học thuật.',
      ],
    },
    {
      heading: '5. Cập nhật điều khoản & Liên hệ',
      paragraphs: [
        'TIE có thể cập nhật nội dung Điều khoản Sử dụng định kỳ để phù hợp với các tính năng mới của nền tảng. Mọi câu hỏi liên quan đến điều khoản hoặc quyền riêng tư vui lòng gửi qua trang Liên hệ (/contact).',
      ],
    },
  ] as LegalSectionVi[],
};

export const NOT_FOUND_UI_VI = {
  pageTitle: '404 — Không tìm thấy trang — TIE',
  eyebrow: 'LỖI 404',
  heading: 'Không tìm thấy trang',
  cta: 'Quay về Trang chủ',
  catAlt: 'Minh họa chú mèo ngủ trên thùng carton',
};
