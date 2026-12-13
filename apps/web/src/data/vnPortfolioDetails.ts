import type { PortfolioPageModule, PortableTextItem } from '../components/portfolio/PortfolioDetailModules';
import type { Locale } from '../i18n';

interface LocalizedPair<T = string> {
  vi: T;
  en: T;
}

interface VnPortfolioSpec {
  slug: string;
  title: LocalizedPair;
  location: LocalizedPair;
  regionCode: string;
  architect: string;
  photographer: LocalizedPair;
  completedYear: number;
  areaDisplay: LocalizedPair;
  terrainContext: LocalizedPair;
  standardLabel: string;
  solutionLabel: LocalizedPair;
  sourceUrl: string;
  hasGallery2?: boolean;
  overview: LocalizedPair<[string, string]>;
  stats: LocalizedPair<[{ headline: string; text: string }, { headline: string; text: string }]>;
  climateAnalysis: {
    headline: LocalizedPair;
    paragraphs: LocalizedPair<[string, string]>;
    bullets: LocalizedPair<[string, string, string]>;
  };
  accordion: {
    terrainBody: LocalizedPair;
    proptechBody: LocalizedPair;
    attributionNote: LocalizedPair;
  };
  captions: {
    interior: LocalizedPair;
    gridPrimary: LocalizedPair;
    gridSecondary: LocalizedPair;
  };
  relatedSlugs: [string, string];
}

const VN_PORTFOLIO_SPECS: VnPortfolioSpec[] = [
  {
    slug: 'vn-quin-pavilion-ba-vi',
    title: { vi: 'Quin Pavilion', en: 'Quin Pavilion' },
    location: { vi: 'Ba Vì, Hà Nội', en: 'Ba Vi, Hanoi' },
    regionCode: 'VN-BAVI',
    architect: 'Idee architects',
    photographer: { vi: 'Triệu Chiến', en: 'Trieu Chien' },
    completedYear: 2023,
    areaDisplay: { vi: '300 m²', en: '300 m² (approx. 3,230 sq ft)' },
    terrainContext: {
      vi: 'Rừng cây xen sườn đồi hướng dãy núi Ba Vì (VN-BAVI)',
      en: 'Wooded hillside clearing facing the Ba Vi mountain range (VN-BAVI)',
    },
    standardLabel: 'Dogtrot',
    solutionLabel: { vi: 'Lưu trú sinh thái', en: 'Micro Hospitality' },
    sourceUrl: 'https://www.archdaily.com/1016762/quin-pavilion-idee-architects',
    hasGallery2: true,
    overview: {
      vi: [
        'Quin Pavilion (Idee architects, 2023) là tổ hợp pavilion nghỉ dưỡng sinh thái rộng 300 m² nằm ẩn mình giữa khoảng rừng nhỏ hướng thẳng ra dãy núi Ba Vì, Hà Nội. Công trình tổ chức mái hiên vươn rộng và khoảng thông gió tự nhiên xuyên tâm tương đồng cấu trúc Dogtrot.',
        'Sử dụng hệ kết cấu thép nhẹ kết hợp gỗ tự nhiên và vách kính lớn, dự án bảo tồn tối đa tán cây bản địa trên địa hình đồi thoai thoải — là hình mẫu tham chiếu tiêu biểu cho bài toán đánh giá thửa đất nghỉ dưỡng cụm Ba Vì trên nền tảng TIE.',
      ],
      en: [
        'Quin Pavilion (Idee architects, 2023) is a 300 m² ecological retreat pavilion tucked inside a wooded grove looking directly toward the Ba Vi mountain range west of Hanoi. Its generous overhanging eaves and breezeway circulation mirror the spatial logic of a contemporary Dogtrot.',
        'Built with a lightweight steel frame, natural timber, and expansive glazing, the pavilion preserves mature native canopy across the gentle hillside — serving as a flagship architectural benchmark for TIE parcel evaluations across the Ba Vi cluster.',
      ],
    },
    stats: {
      vi: [
        { headline: '300 m²', text: 'Tổng diện tích sàn công trình công bố trên ArchDaily' },
        { headline: '2023', text: 'Năm hoàn thiện tại khu vực sườn núi Ba Vì, Hà Nội' },
      ],
      en: [
        { headline: '300 m²', text: 'Total built floor area published on ArchDaily' },
        { headline: '2023', text: 'Year completed in the Ba Vi foothill corridor, Hanoi' },
      ],
    },
    climateAnalysis: {
      headline: {
        vi: 'Mái hiên sâu và hành lang gió xuyên tâm dưới tán rừng Ba Vì',
        en: 'Deep overhanging eaves and cross-ventilated breezeway beneath native canopy',
      },
      paragraphs: {
        vi: [
          'Khu vực chân núi Ba Vì có độ ẩm cao về mùa mưa và bức xạ mặt trời gắt vào buổi trưa mùa hè. Thay vì san gạt toàn bộ mặt bằng, khối công trình đặt nhẹ giữa khoảng trống tự nhiên của khu vườn rừng, mở các khoảng hiên chuyển tiếp sâu giúp giảm trực xạ lên vách kính.',
          'Kết cấu khung thép thanh mảnh kết hợp ốp gỗ giúp rút ngắn thời gian thi công tại hiện trường, giảm tải trọng lên nền đất đồi và hạn chế tối đa tác động đến hệ rễ cây trưởng thành xung quanh.',
        ],
        en: [
          'The Ba Vi foothills experience high monsoon humidity alongside intense midday summer solar gain. Rather than clearing and leveling the entire lot, the pavilion settles delicately within natural canopy clearings, deploying deep perimeter verandas to shade the glazed envelope.',
          'A slender steel frame paired with timber infill accelerates on-site assembly, trims dead loads on sloping soil, and protects the root zones of surrounding mature trees.',
        ],
      },
      bullets: {
        vi: [
          'Bảo tồn lớp phủ thực vật hiện hữu (chỉ số NDVI cao) giúp giảm nhiệt độ vi khí hậu quanh nhà.',
          'Cấu trúc chia khối hai cánh cùng khoảng đệm thông gió tương thích trực tiếp với dòng mẫu TIE Dogtrot.',
          'Hệ kết cấu nhẹ tạo tiền đề thi công sạch trên các thửa đất sườn đồi hạn chế xe cơ giới cỡ lớn.',
        ],
        en: [
          'Preserves existing woodland canopy (high NDVI) to passively cool the immediate microclimate.',
          'Split-volume pavilion layout with a shaded central breezeway aligns directly with the TIE Dogtrot typology.',
          'Lightweight structural framing supports low-impact construction on sloped lots with narrow rural road access.',
        ],
      },
    },
    accordion: {
      terrainBody: {
        vi: 'Cụm đất Ba Vì (VN-BAVI) đặc trưng bởi địa hình bán sơn địa thoải đến dốc vừa, nhiều tán cây lâu năm và tầm nhìn hướng núi Tản Viên. Khi đánh giá trên công cụ WebGIS TIE, các thửa đất có độ dốc kiểm soát, độ phủ xanh tốt và khoảng cách hợp lý tới trục đường tỉnh lộ thường đạt điểm địa hình & sinh thái rất cao.',
        en: 'The Ba Vi cluster (VN-BAVI) is defined by rolling foothill topography, mature vegetation cover, and dramatic views toward Mount Tan Vien. Within the TIE WebGIS evaluator, parcels combining manageable slope, high vegetation index, and practical provincial road connectivity score strongly on topography and ecology.',
      },
      proptechBody: {
        vi: 'Quin Pavilion được ánh xạ vào dòng TIE Dogtrot (phân khúc Lưu trú sinh thái). Cấu trúc gồm hai phân khu chức năng tách biệt qua khoảng hiên trung tâm rất phù hợp với các thửa đất nghỉ dưỡng có chiều ngang thoáng, cho phép vừa khai thác lưu trú nhóm nhỏ vừa duy trì sự riêng tư.',
        en: 'Quin Pavilion maps to the TIE Dogtrot standard (Micro Hospitality use case). Separating living and private wings across a covered breezeway works exceptionally well on wider rural parcels intended for boutique short-stay retreats or weekend hosting.',
      },
      attributionNote: {
        vi: 'Thông số kiến trúc và hình ảnh công trình Quin Pavilion được dẫn nguồn học thuật từ ArchDaily (Thiết kế: Idee architects · Nhiếp ảnh: Triệu Chiến, 2023) phục vụ minh họa nghiên cứu khóa luận PropTech TIE.',
        en: 'Architectural specifications and photography for Quin Pavilion are academically cited from ArchDaily (Architect: Idee architects · Photography: Trieu Chien, 2023) for the TIE PropTech thesis case study archive.',
      },
    },
    captions: {
      interior: {
        vi: 'Quin Pavilion (Idee architects, 2023) — Không gian sinh hoạt mở rộng tầm nhìn xuyên qua tán rừng Ba Vì',
        en: 'Quin Pavilion (Idee architects, 2023) — Open living volume framing wooded views across Ba Vi',
      },
      gridPrimary: {
        vi: 'Hệ kết cấu thép nhẹ và vật liệu gỗ hòa quyện cùng cảnh quan vườn rừng bản địa',
        en: 'Lightweight steel structure and warm timber finishes blending into the woodland clearing',
      },
      gridSecondary: {
        vi: 'Khoảng hiên chuyển tiếp và tổ chức mặt đứng che nắng tự nhiên',
        en: 'Transitional veranda edge and passive solar shading along the facade',
      },
    },
    relatedSlugs: ['vn-mian-farm-cottage-ba-vi', 'vn-tam-dao-retreat-house'],
  },
  {
    slug: 'vn-up-house-soc-son',
    title: { vi: 'Up House', en: 'Up House' },
    location: { vi: 'Sóc Sơn, Hà Nội', en: 'Soc Son, Hanoi' },
    regionCode: 'VN-SOCSON',
    architect: 'MAS Architects',
    photographer: { vi: 'Hoàng Lê Photography', en: 'Hoang Le Photography' },
    completedYear: 2022,
    areaDisplay: { vi: '343 m²', en: '343 m² (approx. 3,690 sq ft)' },
    terrainContext: {
      vi: 'Vùng đồi nông nghiệp và rừng thông ven đô Sóc Sơn (VN-SOCSON)',
      en: 'Peri-urban pine hills and agricultural fringe of Soc Son (VN-SOCSON)',
    },
    standardLabel: 'Big L',
    solutionLabel: { vi: 'Nhà ở kết hợp', en: 'Hybrid Home' },
    sourceUrl: 'https://www.archdaily.com/1020630/up-house-mas-architecture',
    hasGallery2: true,
    overview: {
      vi: [
        'Up House (MAS Architects, 2022) tọa lạc tại huyện Sóc Sơn, ngoại thành Hà Nội, với diện tích sàn 343 m² trên quỹ đất vùng ven đang chuyển dịch mạnh sang mô hình nghỉ dưỡng cuối tuần và ở kết hợp làm việc từ xa (Hybrid Home).',
        'Hình khối chữ L mở rộng đón gió Đông Nam và che nắng Tây Bắc, tích hợp sân hiên đa tầng giúp giảm tải nhiệt mùa hè đồng bằng Bắc Bộ. Đây là tham chiếu trực tiếp cho cụm dữ liệu GIS Sóc Sơn và cấu hình Big L của TIE.',
      ],
      en: [
        'Up House (MAS Architects, 2022) stands in Soc Son District on the northern edge of Hanoi, offering 343 m² of floor area within a rural-urban transition belt increasingly favored for weekend retreats and remote-work Hybrid Homes.',
        'Its expansive L-shaped footprint opens toward southeast breezes while buffering harsh northwest sun, layering planted terraces to cut northern summer heat gain. It serves as a direct reference for TIE Big L configurations in the Soc Son GIS cluster.',
      ],
    },
    stats: {
      vi: [
        { headline: '343 m²', text: 'Tổng diện tích sàn thiết kế theo hồ sơ ArchDaily' },
        { headline: '2022', text: 'Năm hoàn thiện tại vùng đồi ven đô Sóc Sơn, Hà Nội' },
      ],
      en: [
        { headline: '343 m²', text: 'Total built floor area documented on ArchDaily' },
        { headline: '2022', text: 'Year completed in the Soc Son peri-urban hills, Hanoi' },
      ],
    },
    climateAnalysis: {
      headline: {
        vi: 'Tổ chức hình khối chữ L ôm trọn sân vườn và điều tiết nắng gió Bắc Bộ',
        en: 'L-shaped massing framing a sheltered garden court against northern heat',
      },
      paragraphs: {
        vi: [
          'Nằm cách trung tâm Hà Nội và sân bay Nội Bài trong tầm di chuyển thuận tiện, Sóc Sơn có đặc thù khí hậu chuyển tiếp rõ giữa mùa hè oi bức và mùa đông gió Bắc. Bố cục hai cánh vuông góc tạo nên một lõi sân trong êm dịu, bảo vệ không gian sinh hoạt khỏi bụi đường và nắng hướng Tây.',
          'Sự đan xen giữa mái xanh, sân hiên nâng tầng và các khoảng mở kính theo chiều đứng mang lại trải nghiệm sống rộng rãi cho gia đình nhiều thế hệ mà vẫn giữ cảm giác gần gũi thiên nhiên.',
        ],
        en: [
          'Situated within an easy commute of central Hanoi and Noi Bai Airport, Soc Son experiences sharp contrasts between humid summers and chilly winter monsoons. Arranging the home into two perpendicular wings creates a sheltered courtyard that buffers road noise and western glare.',
          'Layered terraces, generous openings, and stepped floor plates give multi-person households flexible living and remote-working zones while maintaining constant visual contact with surrounding greenery.',
        ],
      },
      bullets: {
        vi: [
          'Khối chữ L tối ưu hướng đón gió mát Đông Nam và tạo lõi sân riêng tư trung tâm.',
          'Diện tích sàn lớn (343 m²) phù hợp phân khúc Hybrid Home — ở kết hợp làm việc và nghỉ dưỡng cuối tuần.',
          'Hạ tầng kết nối thuận lợi cụm Sóc Sơn giúp tối ưu điểm tiếp cận giao thông trong mô hình GIS TIE.',
        ],
        en: [
          'L-shaped wing geometry captures cooling southeast breezes while carving a private garden courtyard.',
          'Generous 343 m² floor area suits Hybrid Home living that blends daily remote work with weekend hospitality.',
          'Strong arterial road access in Soc Son elevates infrastructure scoring inside the TIE GIS suitability engine.',
        ],
      },
    },
    accordion: {
      terrainBody: {
        vi: 'Cụm Sóc Sơn (VN-SOCSON) sở hữu địa hình đồi thấp xen hồ và rừng thông, gần trục cao tốc Nhật Tân – Nội Bài. Đặc điểm đất đồi sỏi cơm tương đối ổn định giúp kiểm soát tốt chi phí móng so với vùng núi dốc cao.',
        en: 'The Soc Son cluster (VN-SOCSON) combines gentle pine hills, small reservoirs, and quick links to the Nhat Tan – Noi Bai corridor. Relatively stable lateritic hill soils help keep foundation engineering costs predictable compared to steep mountain terrains.',
      },
      proptechBody: {
        vi: 'Ánh xạ sang dòng TIE Big L (4 phòng ngủ, giải pháp Hybrid Home). Mặt bằng chữ L của TIE cho phép tách biệt dứt khoát cánh phòng ngủ yên tĩnh với cánh bếp – phòng khách mở ra hồ bơi hoặc vườn cây, dễ tùy chỉnh thêm phòng làm việc trong Space Planner.',
        en: 'Mapped to the TIE Big L standard (4-bedroom Hybrid Home layout). The L-plan cleanly separates quiet sleeping quarters from the social kitchen-living pavilion overlooking the garden, and adapts effortlessly to studio or office add-ons inside TIE Space Planner.',
      },
      attributionNote: {
        vi: 'Thông số và hình ảnh Up House được dẫn nguồn học thuật từ ArchDaily (Thiết kế: MAS Architects · Nhiếp ảnh: Hoàng Lê Photography, 2022) cho thư viện đối chiếu dự án Việt Nam trên TIE.',
        en: 'Specifications and images for Up House are academically cited from ArchDaily (Architect: MAS Architects · Photography: Hoang Le Photography, 2022) for the TIE Vietnam reference archive.',
      },
    },
    captions: {
      interior: {
        vi: 'Up House (MAS Architects, 2022) — Không gian nội thất ngập tràn ánh sáng tự nhiên hướng sân vườn',
        en: 'Up House (MAS Architects, 2022) — Sunlit interior spaces oriented toward the sheltered garden',
      },
      gridPrimary: {
        vi: 'Mặt đứng hình khối đa tầng kết nối mượt mà giữa hiên nhà và thảm xanh ngoại thất',
        en: 'Stepped architectural massing connecting outdoor terraces with surrounding greenery',
      },
      gridSecondary: {
        vi: 'Chi tiết khoảng mở thông tầng và xử lý vật liệu chống nóng vùng ven Hà Nội',
        en: 'Double-height spatial transitions and heat-mitigating facade detailing',
      },
    },
    relatedSlugs: ['vn-quin-pavilion-ba-vi', 'vn-tam-dao-villa-vinh-phuc'],
  },
  {
    slug: 'vn-bao-loc-house-lam-dong',
    title: { vi: 'Bao Loc House', en: 'Bao Loc House' },
    location: { vi: 'Bảo Lộc, Lâm Đồng', en: 'Bao Loc, Lam Dong' },
    regionCode: 'VN-BAOLOC',
    architect: 'Tad.atelier',
    photographer: { vi: 'Tad.atelier / ArchDaily', en: 'Tad.atelier / ArchDaily' },
    completedYear: 2024,
    areaDisplay: { vi: '96 m²', en: '96 m² (approx. 1,033 sq ft)' },
    terrainContext: {
      vi: 'Cao nguyên đất đỏ bazan và đồi chè ngoại ô Bảo Lộc (VN-BAOLOC)',
      en: 'Basalt highland plateau and tea hills around Bao Loc (VN-BAOLOC)',
    },
    standardLabel: 'ADU',
    solutionLabel: { vi: 'Nhà khởi đầu', en: 'Starter Home' },
    sourceUrl: 'https://www.archdaily.com/1037673/bao-loc-house-tatelier',
    hasGallery2: true,
    overview: {
      vi: [
        'Bao Loc House (Tad.atelier, 2024) là ngôi nhà nghỉ dưỡng quy mô gọn gàng 96 m² nằm giữa cảnh quan nông nghiệp cao nguyên vùng ven thành phố Bảo Lộc, tỉnh Lâm Đồng — nơi có khí hậu mát mẻ quanh năm và mật độ mưa cao.',
        'Thiết kế mái dốc thoát nước nhanh, mặt bằng tối giản hạn chế đào đắp trên nền đất đỏ bazan và kết nối mượt mà với vườn cây bản địa, minh họa rõ nhóm nhà khởi đầu / cabin nhỏ gọn ứng dụng trên các lô đất cụm Bảo Lộc.',
      ],
      en: [
        'Bao Loc House (Tad.atelier, 2024) is a compact 96 m² highland residence nestled amid the agricultural hills outside Bao Loc, Lam Dong — a plateau known for year-round cool temperatures and heavy seasonal rainfall.',
        'Featuring a steeply pitched rain-shedding roof and a tight footprint that minimizes excavation on red basalt soil, the home seamlessly opens into its surrounding garden, exemplifying compact starter homes and cabins suited to the Bao Loc cluster.',
      ],
    },
    stats: {
      vi: [
        { headline: '96 m²', text: 'Diện tích sàn nhỏ gọn tối ưu chi phí đầu tư ban đầu' },
        { headline: '2024', text: 'Năm hoàn thiện tại cao nguyên Bảo Lộc, Lâm Đồng' },
      ],
      en: [
        { headline: '96 m²', text: 'Compact floor footprint optimizing initial build cost' },
        { headline: '2024', text: 'Year completed on the Bao Loc plateau, Lam Dong' },
      ],
    },
    climateAnalysis: {
      headline: {
        vi: 'Mái dốc thoát mưa nhanh và giải pháp nền gọn trên đất đỏ bazan',
        en: 'Fast-draining pitched roof and minimal footprint on red basalt earth',
      },
      paragraphs: {
        vi: [
          'Bảo Lộc nằm ở độ cao trung bình khoảng 800 m với lượng mưa hàng năm lớn và sương mù dày vào sáng sớm. Công trình lựa chọn hình khối mái dốc rõ nét có độ vươn hợp lý, bảo vệ toàn bộ tường bao khỏi thấm dột và rêu mốc dài hạn.',
          'Thay vì xây dựng khối tích lớn gây tốn kém chi phí gia cố taluy, mặt bằng 96 m² cô đọng trọn vẹn không gian ở tiện nghi, dành phần lớn diện tích thửa đất cho vườn cây và thoát nước mặt tự nhiên.',
        ],
        en: [
          'Sitting at roughly 800 m elevation, Bao Loc experiences intense monsoon rainfall and misty mornings. The house responds with a clean pitched roofline and protective eaves that shield exterior walls from prolonged moisture and weathering.',
          'Rather than over-building and triggering costly retaining walls, the disciplined 96 m² plan concentrates every domestic essential while leaving the majority of the parcel permeable for gardens and natural stormwater drainage.',
        ],
      },
      bullets: {
        vi: [
          'Quy mô 96 m² tối ưu ngân sách khởi đầu, giảm mạnh rủi ro đội vốn san nền trên đất bazan dốc.',
          'Hệ mái dốc thoát nước nhanh thích ứng đặc thù khí hậu mưa nhiều của cao nguyên Di Linh – Bảo Lộc.',
          'Dễ dàng mở rộng theo giai đoạn (từ cabin đầu tiên sang tổ hợp nghỉ dưỡng) khi nguồn vốn tăng trưởng.',
        ],
        en: [
          'Compact 96 m² footprint protects early-stage budgets and reduces earthwork on sloping basalt soils.',
          'Rapid-shedding roof pitch addresses the heavy rainfall profile of the Di Linh – Bao Loc highlands.',
          'Supports phased property development — start with a refined cabin and add modules later as needs grow.',
        ],
      },
    },
    accordion: {
      terrainBody: {
        vi: 'Cụm Bảo Lộc (VN-BAOLOC) có cảnh quan đồi chè, cà phê xanh mướt và nhiệt độ trung bình 21–23°C. Yếu tố kỹ thuật then chốt khi thẩm định đất tại đây là kiểm soát độ dốc taluy, khả năng thoát nước mùa mưa và đường vào cho xe vật liệu.',
        en: 'The Bao Loc cluster (VN-BAOLOC) offers lush tea and coffee hills with mild 21–23°C average temperatures. Key technical criteria during TIE GIS screening include slope stability, seasonal stormwater drainage, and construction vehicle access.',
      },
      proptechBody: {
        vi: 'Công trình tương ứng nhóm TIE ADU / Starter Home. Khi mô hình ML của TIE phát hiện thửa đất có ngân sách tinh gọn hoặc cần triển khai nhanh bước 1, hệ thống sẽ ưu tiên đề xuất các mẫu footprint gọn như ADU hoặc Small Bar để giữ sai số dự toán dưới 5%.',
        en: 'Mapped to TIE ADU / Starter Home configurations. When TIE machine learning models evaluate tighter budgets or phased-build strategies, compact footprints such as ADU or Small Bar are prioritized to keep pre-design cost estimates within 5%.',
      },
      attributionNote: {
        vi: 'Thông số và hình ảnh Bao Loc House được trích dẫn học thuật từ ArchDaily (Thiết kế & Hình ảnh: Tad.atelier / ArchDaily, 2024) phục vụ nghiên cứu đối chiếu kiến trúc cao nguyên Việt Nam.',
        en: 'Specifications and imagery for Bao Loc House are academically referenced from ArchDaily (Architect & Media: Tad.atelier / ArchDaily, 2024) for TIE Vietnam highland research.',
      },
    },
    captions: {
      interior: {
        vi: 'Bao Loc House (Tad.atelier, 2024) — Nội thất ấm cúng mở trọn tầm nhìn ra vườn cao nguyên',
        en: 'Bao Loc House (Tad.atelier, 2024) — Warm timber-accented interior framing highland garden views',
      },
      gridPrimary: {
        vi: 'Hình khối mái dốc thanh thoát hòa hợp cùng thảm thực vật bản địa Bảo Lộc',
        en: 'Crisp pitched roof silhouette nestled within Bao Loc highland foliage',
      },
      gridSecondary: {
        vi: 'Khoảng đệm hiên nhà tối ưu thông gió tự nhiên trong điều kiện khí hậu mát ẩm',
        en: 'Shaded veranda threshold promoting cross-ventilation in a cool humid climate',
      },
    },
    relatedSlugs: ['vn-komorebi-homestay-da-lat', 'vn-the-note-dalat-homestay'],
  },
  {
    slug: 'vn-mian-farm-cottage-ba-vi',
    title: { vi: 'Mian Farm Cottage', en: 'Mian Farm Cottage' },
    location: { vi: 'Sơn Tây – Ba Vì, Hà Nội', en: 'Son Tay – Ba Vi, Hanoi' },
    regionCode: 'VN-BAVI',
    architect: 'Idee architects',
    photographer: { vi: 'Triệu Chiến', en: 'Trieu Chien' },
    completedYear: 2016,
    areaDisplay: { vi: '140 m²', en: '140 m² (approx. 1,507 sq ft)' },
    terrainContext: {
      vi: 'Vườn bưởi nông trại hướng dãy núi Ba Vì (VN-BAVI)',
      en: 'Mature pomelo orchard oriented toward the Ba Vi mountain range (VN-BAVI)',
    },
    standardLabel: 'Medium Bar',
    solutionLabel: { vi: 'Nhà nghỉ cuối tuần', en: 'Second Home' },
    sourceUrl: 'https://www.archdaily.com/804680/mian-farm-cottage-idee-architects',
    overview: {
      vi: [
        'Mian Farm Cottage (Idee architects, 2016) rộng 140 m² nằm giữa vườn bưởi lâu năm tại thị xã Sơn Tây, mở trọn tầm nhìn hướng về dãy núi Ba Vì. Công trình được xây dựng làm nhà nghỉ cuối tuần cho gia đình theo mô hình farmstay sinh thái.',
        'Bố cục khối thanh ngang (Medium Bar) cùng hiên dài che mưa nắng và vật liệu gạch mộc – gỗ bản địa mang lại hiệu suất cách nhiệt tự nhiên cao và chi phí bảo trì tối ưu trong điều kiện nhiệt đới ẩm.',
      ],
      en: [
        'Mian Farm Cottage (Idee architects, 2016) spans 140 m² inside a mature pomelo orchard in Son Tay, opening panoramic sightlines toward the Ba Vi mountains. Conceived as a family weekend retreat, it embodies low-impact rural farmstay architecture.',
        'Its linear Medium Bar massing, deep weather-sheltered veranda, and palette of raw brick and local timber deliver strong passive thermal performance with modest long-term upkeep in northern Vietnam’s humid climate.',
      ],
    },
    stats: {
      vi: [
        { headline: '140 m²', text: 'Diện tích sàn khối thanh ngang giữa vườn nông trại' },
        { headline: '2016', text: 'Năm hoàn thiện tại hành lang Sơn Tây – Ba Vì, Hà Nội' },
      ],
      en: [
        { headline: '140 m²', text: 'Linear floor area nestled within an orchard farmstead' },
        { headline: '2016', text: 'Year completed in the Son Tay – Ba Vi corridor, Hanoi' },
      ],
    },
    climateAnalysis: {
      headline: {
        vi: 'Khối thanh ngang tuyến tính với tường gạch mộc và hành lang hiên dài',
        en: 'Linear bar massing with raw brick thermal mass and a full-length veranda',
      },
      paragraphs: {
        vi: [
          'Bố cục trải dài theo phương ngang giúp mọi không gian từ phòng khách đến phòng ngủ đều tiếp xúc đồng thời hai mặt thoáng với vườn bưởi, tạo dòng đối lưu gió tự nhiên liên tục mà hạn chế phụ thuộc điều hòa.',
          'Hệ tường gạch mộc dày kết hợp mái lớn giúp hạ nhiệt độ bức xạ mùa hè vùng trung du, đồng thời tạo nên vẻ đẹp mộc mạc bền bỉ theo thời gian trước mưa nắng nhiệt đới.',
        ],
        en: [
          'Stretching the floor plan along a single linear axis gives every living and sleeping room dual exposure to the surrounding pomelo orchard, encouraging continuous cross-ventilation and lowering cooling demand.',
          'Substantial unplastered brick walls combined with a protective pitched roof dampen summer solar heat while aging gracefully under tropical sun and monsoon rains.',
        ],
      },
      bullets: {
        vi: [
          'Tỷ lệ khối thanh ngang (140 m²) khớp chặt với dòng TIE Medium Bar cho gia đình 2 phòng ngủ.',
          'Hiên dài chạy suốt mặt tiền đóng vai trò vùng đệm che mưa tạt và giảm nhiệt bức xạ trực tiếp.',
          'Tận dụng vật liệu địa phương (gạch, gỗ, đá) giúp tối ưu chi phí vận chuyển tại khu vực Sơn Tây – Ba Vì.',
        ],
        en: [
          'Linear 140 m² geometry mirrors the TIE Medium Bar plan tailored for a comfortable 2-bedroom retreat.',
          'A continuous front veranda acts as a climatic buffer against driving rain and direct solar radiation.',
          'Locally sourced brick and timber trim logistics costs across the Son Tay – Ba Vi countryside.',
        ],
      },
    },
    accordion: {
      terrainBody: {
        vi: 'Khu vực chuyển tiếp Sơn Tây – Ba Vì có nền địa hình khá bằng phẳng đến gợn sóng nhẹ, đất vườn nông nghiệp màu mỡ và hạ tầng đường trục Đại lộ Thăng Long – QL32 rất thuận tiện cho các chuyến nghỉ cuối tuần 45–60 phút từ nội đô.',
        en: 'The Son Tay – Ba Vi transition belt combines gentle undulating orchard land with rapid 45–60 minute weekend access from central Hanoi via Thang Long Boulevard and National Highway 32.',
      },
      proptechBody: {
        vi: 'Tương thích trực tiếp với cấu hình TIE Medium Bar (Second Home). Trên công cụ Space Planner của TIE, chủ đầu tư có thể lấy Medium Bar làm nền, bổ sung hiên gỗ rộng hoặc khu bếp ngoài trời phù hợp các thửa đất vườn cây ăn trái.',
        en: 'Maps directly to the TIE Medium Bar standard (Second Home). Within TIE Space Planner, owners can start from Medium Bar and layer an expanded covered deck or outdoor dining porch ideal for orchard parcels.',
      },
      attributionNote: {
        vi: 'Dữ liệu và hình ảnh Mian Farm Cottage được trích dẫn học thuật từ ArchDaily (Thiết kế: Idee architects · Nhiếp ảnh: Triệu Chiến, 2016).',
        en: 'Data and photographs for Mian Farm Cottage are academically cited from ArchDaily (Architect: Idee architects · Photography: Trieu Chien, 2016).',
      },
    },
    captions: {
      interior: {
        vi: 'Mian Farm Cottage (Idee architects, 2016) — Không gian sinh hoạt liên thông mở ra vườn bưởi xanh mát',
        en: 'Mian Farm Cottage (Idee architects, 2016) — Connected living area opening onto the pomelo garden',
      },
      gridPrimary: {
        vi: 'Phối cảnh ngoại thất gạch mộc và mái lớn hòa quyện giữa tán cây nông trại',
        en: 'Raw brick facade and sheltering roof nestled beneath mature orchard trees',
      },
      gridSecondary: {
        vi: 'Hành lang hiên dài tạo khoảng đệm sinh hoạt ngoài trời chống nắng mưa',
        en: 'Full-length shaded veranda providing an all-weather outdoor living edge',
      },
    },
    relatedSlugs: ['vn-quin-pavilion-ba-vi', 'vn-folded-roof-house-ba-vi'],
  },
  {
    slug: 'vn-folded-roof-house-ba-vi',
    title: { vi: 'Folded Roof House', en: 'Folded Roof House' },
    location: { vi: 'Yên Bài, Ba Vì, Hà Nội', en: 'Yen Bai, Ba Vi, Hanoi' },
    regionCode: 'VN-BAVI',
    architect: 'TOOB STUDIO',
    photographer: { vi: 'Lê Anh Đức', en: 'Le Anh Duc' },
    completedYear: 2015,
    areaDisplay: { vi: '120 m²', en: '120 m² (approx. 1,292 sq ft)' },
    terrainContext: {
      vi: 'Vùng đồi bán sơn địa xã Yên Bài, Ba Vì (VN-BAVI)',
      en: 'Semi-mountainous hills of Yen Bai commune, Ba Vi (VN-BAVI)',
    },
    standardLabel: 'Small Bar',
    solutionLabel: { vi: 'Nhà nghỉ cuối tuần', en: 'Second Home' },
    sourceUrl: 'https://www.archdaily.com/782558/foldel-roof-house-toob-studio',
    overview: {
      vi: [
        'Folded Roof House (TOOB STUDIO, 2015) có diện tích xây dựng 120 m² tại xã Yên Bài, huyện Ba Vì — cửa ngõ du lịch nghỉ dưỡng phía Tây Hà Nội. Thiết kế mái gấp đa hướng giải quyết trực tiếp biên độ nhiệt mùa hè khắc nghiệt trên 38°C của miền Bắc.',
        'Cấu trúc tuyến tính gọn gàng tương đồng mẫu Small Bar giúp công trình bám sát đường đồng mức sườn đồi, giữ trọn khoảng xanh tự nhiên và giảm thiểu khối lượng san nền.',
      ],
      en: [
        'Folded Roof House (TOOB STUDIO, 2015) occupies a disciplined 120 m² footprint in Yen Bai commune, Ba Vi — Hanoi’s western weekend-retreat gateway. Its multifaceted folded roof directly mitigates northern Vietnam’s intense summer temperatures exceeding 38°C.',
        'A compact linear Small Bar footprint follows the hillside contour naturally, preserving open green lawns while keeping excavation and site grading to a minimum.',
      ],
    },
    stats: {
      vi: [
        { headline: '120 m²', text: 'Diện tích xây dựng gọn gàng bám theo địa hình đồi' },
        { headline: '2015', text: 'Năm hoàn thiện tại xã Yên Bài, huyện Ba Vì, Hà Nội' },
      ],
      en: [
        { headline: '120 m²', text: 'Disciplined footprint aligned with natural hill contours' },
        { headline: '2015', text: 'Year completed in Yen Bai commune, Ba Vi, Hanoi' },
      ],
    },
    climateAnalysis: {
      headline: {
        vi: 'Biến tấu mái gấp tạo bóng đổ sâu và thông gió đối lưu mái',
        en: 'Folded roof geometry delivering deep shade and convective roof cooling',
      },
      paragraphs: {
        vi: [
          'Các nếp gấp mái có độ dốc và cao độ thay đổi linh hoạt vừa phản chiếu nhịp điệu dãy núi Ba Vì phía xa, vừa tạo nên lớp đệm không khí dưới mái giúp giảm mạnh truyền nhiệt vào không gian ở bên dưới.',
          'Với chiều sâu nhà vừa phải, mọi phòng chức năng đều nhận sáng tự nhiên dịu nhẹ từ các khe cửa dưới mái hiên mà không bị chói gắt.',
        ],
        en: [
          'Alternating roof folds echo the distant Ba Vi ridgeline while generating a generous ventilated roof cavity that markedly reduces heat transfer into the living spaces below.',
          'Keeping the structural depth modest ensures every room draws diffused daylight beneath protective overhangs without suffering direct afternoon glare.',
        ],
      },
      bullets: {
        vi: [
          'Diện tích 120 m² bám sát đường đồng mức, hạn chế tối đa san ủi taluy trên đồi Yên Bài.',
          'Hình học mái gấp tăng cường bóng đổ chủ động cho mặt đứng trong mùa hè Bắc Bộ.',
          'Phù hợp định hướng mẫu TIE Small Bar cho nhu cầu Second Home gọn gàng, dễ quản trị chi phí.',
        ],
        en: [
          'Contour-hugging 120 m² plan avoids aggressive cut-and-fill earthworks across Yen Bai slopes.',
          'Faceted roof overhangs increase passive facade shading during peak northern summers.',
          'Aligns closely with TIE Small Bar for cost-disciplined weekend Second Homes.',
        ],
      },
    },
    accordion: {
      terrainBody: {
        vi: 'Xã Yên Bài là một trong những điểm nóng quy hoạch nghỉ dưỡng của cụm Ba Vì (VN-BAVI), đặc trưng bởi địa hình đồi cỏ xen hồ nhỏ và trục kết nối thẳng từ Láng – Hòa Lạc.',
        en: 'Yen Bai is one of the primary retreat corridors within the Ba Vi cluster (VN-BAVI), characterized by grassy rolling hills, small lakes, and direct highway access via Lang – Hoa Lac.',
      },
      proptechBody: {
        vi: 'Tương ứng mẫu TIE Small Bar (2 phòng ngủ, Second Home). Trong mô hình dự toán ML của TIE, nhóm footprint ~100–130 m² trên địa hình dốc nhẹ mang lại tỷ lệ hiệu quả chi phí trên m² sử dụng thuộc nhóm tối ưu nhất.',
        en: 'Mapped to TIE Small Bar (2-bedroom Second Home). Within the TIE ML cost engine, footprints around 100–130 m² on mild slopes achieve some of the strongest cost-efficiency ratios per usable square meter.',
      },
      attributionNote: {
        vi: 'Thông số và hình ảnh Folded Roof House được trích dẫn học thuật từ ArchDaily (Thiết kế: TOOB STUDIO · Nhiếp ảnh: Lê Anh Đức, 2015).',
        en: 'Specifications and photographs for Folded Roof House are academically cited from ArchDaily (Architect: TOOB STUDIO · Photography: Le Anh Duc, 2015).',
      },
    },
    captions: {
      interior: {
        vi: 'Folded Roof House (TOOB STUDIO, 2015) — Trần mái gấp tạo cao độ thông thoáng cho phòng sinh hoạt chung',
        en: 'Folded Roof House (TOOB STUDIO, 2015) — Sculptural folded ceiling expanding the main living volume',
      },
      gridPrimary: {
        vi: 'Tổng thể ngôi nhà nằm gọn trên thảm cỏ đồi Yên Bài, Ba Vì',
        en: 'Full architectural profile resting lightly on the Yen Bai hillside lawn',
      },
      gridSecondary: {
        vi: 'Chi tiết mặt đứng kết hợp hiên che nắng sâu hướng vườn đồi',
        en: 'Facade detail with deep shaded eaves oriented toward the hillside garden',
      },
    },
    relatedSlugs: ['vn-hillside-house-hoa-binh', 'vn-mian-farm-cottage-ba-vi'],
  },
  {
    slug: 'vn-hillside-house-hoa-binh',
    title: { vi: 'Hillside House', en: 'Hillside House' },
    location: { vi: 'Kỳ Sơn – Lương Sơn, Hòa Bình', en: 'Ky Son – Luong Son, Hoa Binh' },
    regionCode: 'VN-LUONGSON',
    architect: 'TOOB STUDIO',
    photographer: { vi: 'Lê Anh Đức – Vũ Ngọc Hà', en: 'Le Anh Duc – Vu Ngoc Ha' },
    completedYear: 2014,
    areaDisplay: {
      vi: '120 m² (khuôn viên 1.000 m²)',
      en: '120 m² built (1,000 m² hillside lot)',
    },
    terrainContext: {
      vi: 'Sườn đồi ven suối Bùi, trục Quốc lộ 6 Hòa Bình (VN-LUONGSON)',
      en: 'Hillside bordering Bui Stream along the Highway 6 corridor, Hoa Binh (VN-LUONGSON)',
    },
    standardLabel: 'Small L',
    solutionLabel: { vi: 'Nhà nghỉ cuối tuần', en: 'Second Home' },
    sourceUrl: 'https://www.archdaily.com/599848/hillside-house-toob-studio',
    overview: {
      vi: [
        'Hillside House (TOOB STUDIO, 2014) là ngôi nhà nghỉ dưỡng 120 m² nằm trên khu đất sườn đồi rộng 1.000 m² cạnh suối Bùi, khu vực Kỳ Sơn – Lương Sơn, Hòa Bình (cách trung tâm Hà Nội khoảng 55 km theo trục Quốc lộ 6).',
        'Mặt bằng chữ L bám theo độ dốc tự nhiên, tận dụng nền móng nâng cục bộ và tường đá chẻ địa phương — ví dụ điển hình cho bài toán đề xuất móng Pier & Beam / Crawl Space trên địa hình trung du Hòa Bình.',
      ],
      en: [
        'Hillside House (TOOB STUDIO, 2014) is a 120 m² weekend residence set on a 1,000 m² sloping parcel beside Bui Stream in Ky Son – Luong Son, Hoa Binh, roughly 55 km southwest of Hanoi along National Highway 6.',
        'Its L-shaped plan steps lightly along the natural incline using elevated footings and local split stone — a textbook architectural precedent for TIE Pier & Beam / Crawl Space foundation recommendations across Hoa Binh’s midland hills.',
      ],
    },
    stats: {
      vi: [
        { headline: '120 m²', text: 'Diện tích xây dựng trên khuôn viên đồi rộng 1.000 m²' },
        { headline: '2014', text: 'Năm hoàn thiện tại hành lang Kỳ Sơn – Lương Sơn, Hòa Bình' },
      ],
      en: [
        { headline: '120 m²', text: 'Built floor area across a 1,000 m² hillside lot' },
        { headline: '2014', text: 'Year completed in Ky Son – Luong Son, Hoa Binh' },
      ],
    },
    climateAnalysis: {
      headline: {
        vi: 'Kiến trúc giật cấp bám sườn dốc và vật liệu đá địa phương ven suối',
        en: 'Stepped hillside siting and local split stone beside a mountain stream',
      },
      paragraphs: {
        vi: [
          'Khai thác triệt để thế đất dốc tự nhiên hướng xuống suối Bùi, công trình sử dụng chân đế đá bản địa để cân bằng cao độ thay vì đào phá toàn bộ sườn đồi — vừa chống xói mòn mùa mưa vừa giữ được dòng chảy mặt tự nhiên.',
          'Hai nhánh nhà đặt vuông góc ôm lấy khoảng sân hiên nhìn ra thung lũng, tận dụng hơi mát từ mặt nước suối gần đó để làm dịu không khí trong những ngày hè.',
        ],
        en: [
          'Embracing the slope descending toward Bui Stream, the house employs a local stone plinth to reconcile grade changes without flattening the hillside — curbing monsoon erosion while preserving natural runoff paths.',
          'Two perpendicular wings cradle a terrace facing the valley, drawing cool air currents from the nearby watercourse during warm northern summers.',
        ],
      },
      bullets: {
        vi: [
          'Giữ nguyên độ dốc tự nhiên nhờ giải pháp móng giật cấp/nâng nền, giảm chi phí tường chắn đất.',
          'Khoảng cách gần suối Bùi thể hiện rõ vai trò chỉ số mặt nước MNDWI và ranh giới an toàn ngập lụt.',
          'Hình khối chữ L 120 m² tương đồng trực tiếp với dòng mẫu TIE Small L trên quỹ đất trung du.',
        ],
        en: [
          'Preserves natural hill slope through stepped footings, reducing heavy retaining-wall expenditure.',
          'Proximity to Bui Stream highlights the balance between water-view amenity (MNDWI) and flood setback.',
          'Compact 120 m² L-plan corresponds directly to TIE Small L for midland sloped parcels.',
        ],
      },
    },
    accordion: {
      terrainBody: {
        vi: 'Cụm Lương Sơn – Hòa Bình (VN-LUONGSON) nổi bật với địa hình thung lũng đá vôi, đồi đất pha đá và nhiều suối tự nhiên. Dữ liệu DEM tại cụm này thường ghi nhận độ dốc cao hơn vùng ven đồng bằng, đòi hỏi sàng lọc kỹ hệ số móng và thoát nước.',
        en: 'The Luong Son – Hoa Binh cluster (VN-LUONGSON) features limestone valley backdrops, rocky hills, and natural streams. Elevation DEM layers here often show steeper slopes than lowland suburbs, making foundation and drainage screening essential.',
      },
      proptechBody: {
        vi: 'Hillside House đại diện cho dòng TIE Small L. Khi độ dốc đo được trên PostGIS DEM vượt ngưỡng trung bình, công cụ TIE AI tự động đề xuất hệ móng Pier & Beam hoặc Crawl Space nhằm tránh cắt xẻ địa hình quá sâu và kiểm soát biến động chi phí thi công.',
        en: 'Hillside House exemplifies the TIE Small L standard. Whenever PostGIS DEM slope exceeds moderate thresholds, the TIE AI engine recommends Pier & Beam or Crawl Space foundations to minimize deep excavation and stabilize build budgets.',
      },
      attributionNote: {
        vi: 'Thông số và hình ảnh Hillside House được trích dẫn học thuật từ ArchDaily (Thiết kế: TOOB STUDIO · Nhiếp ảnh: Lê Anh Đức – Vũ Ngọc Hà, 2014).',
        en: 'Specifications and images for Hillside House are academically cited from ArchDaily (Architect: TOOB STUDIO · Photography: Le Anh Duc – Vu Ngoc Ha, 2014).',
      },
    },
    captions: {
      interior: {
        vi: 'Hillside House (TOOB STUDIO, 2014) — Không gian bên trong mở tầm nhìn xuống thung lũng và vườn cây',
        en: 'Hillside House (TOOB STUDIO, 2014) — Interior space framed toward the surrounding valley greenery',
      },
      gridPrimary: {
        vi: 'Khối nhà nâng nhẹ trên nền đá chẻ địa phương bám theo độ dốc sườn đồi Hòa Bình',
        en: 'House volume poised on a local stone base along the Hoa Binh slope',
      },
      gridSecondary: {
        vi: 'Sân hiên ngoài trời kết nối trực tiếp hai cánh mặt bằng chữ L',
        en: 'Outdoor deck uniting the two perpendicular wings of the L-shaped layout',
      },
    },
    relatedSlugs: ['vn-folded-roof-house-ba-vi', 'vn-quin-pavilion-ba-vi'],
  },
  {
    slug: 'vn-komorebi-homestay-da-lat',
    title: { vi: 'Komorebi Homestay', en: 'Komorebi Homestay' },
    location: { vi: 'Đà Lạt, Lâm Đồng', en: 'Da Lat, Lam Dong' },
    regionCode: 'VN-DALAT',
    architect: 'AD9 Architects',
    photographer: { vi: 'Quang Trần', en: 'Quang Tran' },
    completedYear: 2019,
    areaDisplay: { vi: '150 m²', en: '150 m² (approx. 1,615 sq ft)' },
    terrainContext: {
      vi: 'Sườn đồi thông và khí hậu ôn đới cao nguyên Đà Lạt (VN-DALAT)',
      en: 'Pine-clad hillside in the temperate Da Lat highlands (VN-DALAT)',
    },
    standardLabel: 'Medium Bar',
    solutionLabel: { vi: 'Lưu trú sinh thái', en: 'Micro Hospitality' },
    sourceUrl: 'https://www.archdaily.com/936588/komorebi-homestay-ad9-architects',
    overview: {
      vi: [
        'Komorebi Homestay (AD9 Architects, 2019) rộng 150 m² tại Đà Lạt lấy cảm hứng từ ánh nắng xuyên qua tán lá rừng thông. Dự án khai thác hiệu quả mô hình lưu trú quy mô nhỏ (Micro-Hospitality) với kết cấu khung thép – gỗ ấm áp.',
        'Tỷ lệ khối nhà thanh mảnh giúp công trình thích nghi tốt với lô đất hẹp có độ dốc đặc trưng của Đà Lạt, đồng thời tối ưu tỷ suất khai thác phòng lưu trú quanh năm.',
      ],
      en: [
        'Komorebi Homestay (AD9 Architects, 2019) is a 150 m² Da Lat retreat inspired by sunlight filtering through pine foliage. Built with a warm steel-and-timber structure, it demonstrates a high-performing boutique Micro-Hospitality model.',
        'Its slender proportions adapt gracefully to Da Lat’s characteristic narrow, sloping lots while maximizing year-round guest room occupancy and natural daylight.',
      ],
    },
    stats: {
      vi: [
        { headline: '150 m²', text: 'Diện tích sàn tối ưu cho tổ hợp lưu trú 4 phòng nghỉ' },
        { headline: '2019', text: 'Năm hoàn thiện giữa cảnh quan đồi thông Đà Lạt' },
      ],
      en: [
        { headline: '150 m²', text: 'Efficient built area supporting 4 boutique guest rooms' },
        { headline: '2019', text: 'Year completed amid the pine slopes of Da Lat' },
      ],
    },
    climateAnalysis: {
      headline: {
        vi: 'Khung thép nhẹ, vật liệu gỗ ấm và đón nắng cao nguyên ôn đới',
        en: 'Lightweight steel framing, warm timber interiors, and highland solar capture',
      },
      paragraphs: {
        vi: [
          'Khác với vùng đồng bằng cần tránh nắng tối đa, khí hậu se lạnh quanh năm tại Đà Lạt (độ cao ~1.500 m) đòi hỏi kiến trúc chủ động đón ánh nắng sáng và giữ nhiệt ấm áp về đêm. Các mảng kính lớn kết hợp bề mặt gỗ tự nhiên tạo cảm giác thư giãn ngay cả trong mùa sương mù.',
          'Việc ứng dụng kết cấu khung thép lắp ghép giúp giảm trọng lượng công trình trên sườn dốc Đà Lạt, rút ngắn thời gian thi công giữa mùa mưa cao nguyên và dễ bảo trì từng mô-đun.',
        ],
        en: [
          'Unlike Vietnam’s hot lowlands, Da Lat’s cool ~1,500 m highland climate rewards architecture that welcomes morning sunlight and retains evening warmth. Expansive glazing paired with timber-lined interiors keeps guest rooms inviting even during misty weather.',
          'Prefabricated steel framing trims structural weight on sloping Da Lat soils, compresses construction timelines between highland rains, and simplifies future modular upkeep.',
        ],
      },
      bullets: {
        vi: [
          'Cấu trúc khung thép – gỗ lắp ghép là minh họa sát thực tế nhất cho kiến trúc mô-đun TIE tại Đà Lạt.',
          'Mặt bằng thanh mảnh 150 m² tận dụng hiệu quả các lô đất hẹp và dốc phổ biến ở khu vực trung tâm – ven đô.',
          'Nhu cầu du lịch 4 mùa tại Đà Lạt tạo điểm cộng mạnh về mật độ điểm du lịch trong dữ liệu GIS TIE.',
        ],
        en: [
          'Steel-and-timber modular assembly mirrors TIE’s productized construction philosophy on highland lots.',
          'Slender 150 m² footprint unlocks narrow, sloped urban-fringe plots common across Da Lat.',
          'Four-season tourism demand boosts nearby tourism-cluster scoring in TIE PostGIS analysis.',
        ],
      },
    },
    accordion: {
      terrainBody: {
        vi: 'Cụm Đà Lạt (VN-DALAT) có độ cao lớn, địa hình dốc phân tầng và rừng thông bản địa. Khi chấm điểm thửa đất tại Đà Lạt, hai yếu tố ảnh hưởng mạnh nhất trên biểu đồ SHAP thường là độ dốc DEM và khoảng cách tới trục kết nối du lịch.',
        en: 'The Da Lat cluster (VN-DALAT) features high elevation, terraced slopes, and iconic pine forests. On TIE SHAP explainability charts for Da Lat parcels, DEM slope and proximity to tourism corridors routinely emerge as top drivers.',
      },
      proptechBody: {
        vi: 'Komorebi Homestay ánh xạ sang dòng TIE Medium Bar (Micro-Hospitality). Dạng khối thanh dài cho phép xếp chuỗi phòng nghỉ cùng hướng nhìn ra thung lũng thông, tối đa hóa số lượng phòng có view đẹp trên cùng một diện tích sàn.',
        en: 'Komorebi Homestay maps to TIE Medium Bar (Micro-Hospitality). A linear bar arrangement lets every guest suite share the primary pine-valley orientation, maximizing premium-view keys per square meter.',
      },
      attributionNote: {
        vi: 'Thông số và hình ảnh Komorebi Homestay được trích dẫn học thuật từ ArchDaily (Thiết kế: AD9 Architects · Nhiếp ảnh: Quang Trần, 2019).',
        en: 'Specifications and images for Komorebi Homestay are academically cited from ArchDaily (Architect: AD9 Architects · Photography: Quang Tran, 2019).',
      },
    },
    captions: {
      interior: {
        vi: 'Komorebi Homestay (AD9 Architects, 2019) — Ánh sáng cao nguyên len qua vách kính và nội thất gỗ ấm',
        en: 'Komorebi Homestay (AD9 Architects, 2019) — Highland daylight filtering into warm timber guest interiors',
      },
      gridPrimary: {
        vi: 'Phối cảnh khối nhà khung thép – gỗ thanh mảnh giữa sườn đồi Đà Lạt',
        en: 'Slender steel-and-timber elevation set against a Da Lat hillside',
      },
      gridSecondary: {
        vi: 'Chi tiết mặt đứng đón sáng và không gian kết nối thiên nhiên rừng thông',
        en: 'Daylight-oriented facade detailing connecting rooms to the surrounding pines',
      },
    },
    relatedSlugs: ['vn-the-note-dalat-homestay', 'vn-nap-am-homestay-da-lat'],
  },
  {
    slug: 'vn-the-note-dalat-homestay',
    title: { vi: 'The Note Dalat Homestay', en: 'The Note Dalat Homestay' },
    location: { vi: 'Đà Lạt, Lâm Đồng', en: 'Da Lat, Lam Dong' },
    regionCode: 'VN-DALAT',
    architect: 'H.a',
    photographer: { vi: 'Quang Đàm', en: 'Quang Dam' },
    completedYear: 2020,
    areaDisplay: { vi: '106 m²', en: '106 m² (approx. 1,141 sq ft)' },
    terrainContext: {
      vi: 'Khu dân cư ven đồi rừng thông nội đô Đà Lạt (VN-DALAT)',
      en: 'Hillside residential fringe near pine woods in Da Lat (VN-DALAT)',
    },
    standardLabel: 'Small Bar',
    solutionLabel: { vi: 'Lưu trú sinh thái', en: 'Micro Hospitality' },
    sourceUrl: 'https://www.archdaily.com/977224/the-note-dalat-homestay-ha',
    overview: {
      vi: [
        'The Note Dalat Homestay (H.a, 2020) có diện tích 106 m² tại thành phố Đà Lạt, tỉnh Lâm Đồng. Công trình kết hợp tinh tế giữa vật liệu gỗ, kính lớn và giếng trời để đưa ánh sáng tự nhiên cùng cảnh quan sương mù vào mọi phòng nghỉ.',
        'Quy mô sàn nhỏ gọn trên nền đất đồi dốc khiến dự án trở thành minh chứng thực tiễn cho khả năng thi công nhà nghỉ dưỡng tiền chế/bán tiền chế hiệu quả tại cao nguyên Lang Biang.',
      ],
      en: [
        'The Note Dalat Homestay (H.a, 2020) covers a compact 106 m² site in Da Lat, Lam Dong. Thoughtfully combining timber, generous glazing, and skylight wells, it draws natural daylight and highland mist views into every guest room.',
        'Its compact footprint on sloping ground illustrates how prefabricated and hybrid modular architecture can unlock constrained highland lots across the Lang Biang plateau.',
      ],
    },
    stats: {
      vi: [
        { headline: '106 m²', text: 'Diện tích sàn nhỏ gọn nhưng tối ưu công năng lưu trú' },
        { headline: '2020', text: 'Năm hoàn thiện tại thành phố Đà Lạt, Lâm Đồng' },
      ],
      en: [
        { headline: '106 m²', text: 'Compact built area maximizing boutique hospitality yield' },
        { headline: '2020', text: 'Year completed in Da Lat, Lam Dong Province' },
      ],
    },
    climateAnalysis: {
      headline: {
        vi: 'Khai thác giếng trời, kính lấy sáng và tối ưu diện tích trên đất hẹp Đà Lạt',
        en: 'Skylight daylighting and compact vertical planning for narrow Da Lat lots',
      },
      paragraphs: {
        vi: [
          'Trên diện tích xây dựng chỉ 106 m², kiến trúc sư tổ chức các khoảng thông tầng và cửa kính hướng tầm nhìn rộng để xóa cảm giác chật hẹp, đồng thời đón ánh nắng sưởi ấm không gian vào buổi sáng cao nguyên.',
          'Hệ vật liệu gỗ ấm, tông màu trung tính và chi tiết hoàn thiện gọn gàng giúp giảm khối lượng thi công ướt tại chỗ — đặc biệt phù hợp với các con hẻm dốc đặc trưng của Đà Lạt.',
        ],
        en: [
          'Within a tight 106 m² envelope, carefully placed lightwells and wide picture windows dissolve any sense of confinement while capturing morning solar warmth at high elevation.',
          'Warm timber linings, restrained finishes, and dry-assembly components cut down wet-trade complexity — a major practical advantage along Da Lat’s steep neighborhood lanes.',
        ],
      },
      bullets: {
        vi: [
          'Chứng minh lô đất quy mô nhỏ (~100 m²) vẫn có thể vận hành homestay boutique thẩm mỹ cao.',
          'Tận dụng giếng trời và trục kính để cân bằng chiếu sáng tự nhiên trong khí hậu nhiều sương mù.',
          'Ánh xạ trực tiếp sang mẫu TIE Small Bar cho phân khúc lưu trú khởi đầu chi phí vừa phải.',
        ],
        en: [
          'Proves that modest ~100 m² parcels can deliver refined boutique hospitality experiences.',
          'Deploys lightwells and generous glazing to maintain bright interiors during overcast highland days.',
          'Maps cleanly to TIE Small Bar for entry-level, budget-disciplined hospitality investments.',
        ],
      },
    },
    accordion: {
      terrainBody: {
        vi: 'Nhiều quỹ đất tại nội đô và ven đồi Đà Lạt có bề ngang nhỏ, tiếp giáp đường dốc hẹp. Hệ thống GIS TIE ghi nhận khoảng cách ngắn tới tiện ích và điểm du lịch (mật độ buffer 1 km – 3 km cao), bù đắp cho giới hạn diện tích đất.',
        en: 'Many urban-fringe parcels in Da Lat have modest widths along steep lanes. TIE PostGIS buffering captures their high 1 km–3 km amenity and tourism density, balancing tighter lot dimensions.',
      },
      proptechBody: {
        vi: 'Ánh xạ dòng TIE Small Bar (Micro-Hospitality). Thiết kế mô-đun gọn gàng giúp chủ đầu tư cá nhân dễ dự trù tổng mức đầu tư bằng công cụ Pro-Forma của TIE và triển khai vận hành sớm.',
        en: 'Mapped to TIE Small Bar (Micro-Hospitality). A streamlined modular shell allows individual investors to lock predictable Pro-Forma budgets and accelerate time to market.',
      },
      attributionNote: {
        vi: 'Thông số và hình ảnh The Note Dalat Homestay được trích dẫn học thuật từ ArchDaily (Thiết kế: H.a · Nhiếp ảnh: Quang Đàm, 2020).',
        en: 'Specifications and images for The Note Dalat Homestay are academically cited from ArchDaily (Architect: H.a · Photography: Quang Dam, 2020).',
      },
    },
    captions: {
      interior: {
        vi: 'The Note Dalat Homestay (H.a, 2020) — Nội thất gỗ sáng và khung cửa sổ đón cảnh quan phố núi',
        en: 'The Note Dalat Homestay (H.a, 2020) — Bright timber guest interiors framing mountain town views',
      },
      gridPrimary: {
        vi: 'Mặt đứng nhỏ gọn tinh tế hòa nhập bối cảnh khu dân cư đồi dốc Đà Lạt',
        en: 'Refined compact facade integrated into Da Lat’s sloped residential fabric',
      },
      gridSecondary: {
        vi: 'Chi tiết giếng trời và tổ chức vật liệu giữ ấm không gian lưu trú',
        en: 'Lightwell detailing and warm material palette tailored for cool evenings',
      },
    },
    relatedSlugs: ['vn-komorebi-homestay-da-lat', 'vn-bao-loc-house-lam-dong'],
  },
  {
    slug: 'vn-nap-am-homestay-da-lat',
    title: { vi: 'Nap Am Homestay', en: 'Nap Am Homestay' },
    location: { vi: 'Đà Lạt, Lâm Đồng', en: 'Da Lat, Lam Dong' },
    regionCode: 'VN-DALAT',
    architect: 'Le House',
    photographer: { vi: 'Triệu Chiến', en: 'Trieu Chien' },
    completedYear: 2020,
    areaDisplay: { vi: '790 m²', en: '790 m² (approx. 8,503 sq ft)' },
    terrainContext: {
      vi: 'Thung lũng và sườn đồi lưu trú du lịch Đà Lạt (VN-DALAT)',
      en: 'Tourist valley and hillside enclave in Da Lat (VN-DALAT)',
    },
    standardLabel: 'Village',
    solutionLabel: { vi: 'Lưu trú sinh thái', en: 'Micro Hospitality' },
    sourceUrl: 'https://www.archdaily.com/951463/nap-am-homestay-le-house',
    overview: {
      vi: [
        'Nap Am Homestay (Le House, 2020) có tổng diện tích 790 m² tại thành phố Đà Lạt, được phát triển như một tổ hợp lưu trú boutique ấm cúng kết hợp không gian sinh hoạt chung, sân vườn và nhiều cụm phòng nghỉ riêng tư.',
        'Cách phân tách khối chức năng thành nhiều mô-đun liên hoàn tương đồng dòng Village của TIE giúp cân bằng giữa mật độ khai thác phòng và trải nghiệm cảnh quan thư thái.',
      ],
      en: [
        'Nap Am Homestay (Le House, 2020) totals 790 m² in Da Lat, conceived as an intimate boutique hospitality cluster uniting shared social lounges, planted courts, and multiple private guest suites.',
        'Breaking down the 790 m² program into interconnected human-scale volumes closely parallels the TIE Village standard, balancing room-count yield with a calm, garden-immersed guest atmosphere.',
      ],
    },
    stats: {
      vi: [
        { headline: '790 m²', text: 'Tổng diện tích sàn tổ hợp lưu trú boutique liên hoàn' },
        { headline: '2020', text: 'Năm hoàn thiện tại khu vực du lịch Đà Lạt, Lâm Đồng' },
      ],
      en: [
        { headline: '790 m²', text: 'Total floor area across the interconnected hospitality cluster' },
        { headline: '2020', text: 'Year completed in Da Lat’s boutique tourism corridor' },
      ],
    },
    climateAnalysis: {
      headline: {
        vi: 'Phân rã khối tích 790 m² thành cụm mô-đun giàu tính kết nối cộng đồng',
        en: 'Decomposing a 790 m² program into human-scale, garden-linked modules',
      },
      paragraphs: {
        vi: [
          'Thay vì dồn toàn bộ 790 m² vào một khối khách sạn bê tông đơn điệu gây nặng nề cho cảnh quan thung lũng Đà Lạt, công trình chia tách thành các cụm mái dốc vừa vặn xen kẽ lối dạo sân vườn và khu cà phê – sinh hoạt chung ấm cúng.',
          'Bố cục dạng làng nghỉ dưỡng (Village) giúp khách lưu trú dễ dàng tương tác ở khu trung tâm nhưng vẫn giữ sự yên tĩnh tuyệt đối trong từng phòng nghỉ riêng.',
        ],
        en: [
          'Instead of stacking 790 m² into a monolithic hotel block that overwhelms the Da Lat valley, the design distributes pitched volumes around landscaped walkways and welcoming communal lounges.',
          'This village-like master plan lets travelers mingle effortlessly in shared social hubs while preserving acoustic and visual privacy inside individual suites.',
        ],
      },
      bullets: {
        vi: [
          'Phân tách đa khối mô-đun giúp công trình hòa quyện địa hình dốc thay vì san phẳng đại trà.',
          'Kết hợp khu sinh hoạt chung và nhiều cụm phòng ngủ nâng cao doanh thu lưu trú trên cùng thửa đất.',
          'Hình mẫu tiêu biểu cho dòng TIE Village dành cho các thửa đất rộng trên 1.000 m².',
        ],
        en: [
          'Clustering smaller volumes respects hillside topography rather than demanding massive flat pads.',
          'Pairing communal hospitality lounges with grouped suites maximizes revenue per parcel.',
          'Signature benchmark for TIE Village configurations on larger hospitality plots.',
        ],
      },
    },
    accordion: {
      terrainBody: {
        vi: 'Những lô đất quy mô lớn tại Đà Lạt cho phép triển khai mô hình cụm lưu trú 6+ phòng ngủ thường có địa hình giật cấp nhẹ. Việc đánh giá sớm đường tiếp cận xe du lịch và khoảng cách tới trung tâm giúp định vị rõ phân khúc khách hàng.',
        en: 'Larger Da Lat parcels capable of hosting 6+ bedroom clusters typically exhibit gentle grade transitions. Screening tourist vehicle access and center proximity early in GIS helps calibrate hospitality positioning.',
      },
      proptechBody: {
        vi: 'Ánh xạ dòng TIE Village (Micro-Hospitality). Khi diện tích thửa đất PostGIS đủ lớn và mục tiêu là kinh doanh lưu trú, bộ phân loại ML của TIE ưu tiên đề xuất cấu trúc Village gồm khối nhà chính kết hợp cụm phòng vệ tinh.',
        en: 'Mapped to TIE Village (Micro-Hospitality). When PostGIS parcel area is generous and commercial hospitality is prioritized, TIE’s ML classifier highlights Village layouts combining a central lodge with satellite guest units.',
      },
      attributionNote: {
        vi: 'Thông số và hình ảnh Nap Am Homestay được trích dẫn học thuật từ ArchDaily (Thiết kế: Le House · Nhiếp ảnh: Triệu Chiến, 2020).',
        en: 'Specifications and images for Nap Am Homestay are academically cited from ArchDaily (Architect: Le House · Photography: Trieu Chien, 2020).',
      },
    },
    captions: {
      interior: {
        vi: 'Nap Am Homestay (Le House, 2020) — Không gian sinh hoạt chung ấm cúng kết nối các cụm phòng nghỉ',
        en: 'Nap Am Homestay (Le House, 2020) — Warm communal lounge connecting clustered guest rooms',
      },
      gridPrimary: {
        vi: 'Cụm khối nhà mái dốc xen kẽ sân vườn theo bố cục làng nghỉ dưỡng (Village)',
        en: 'Clustered pitched-roof volumes woven around garden courtyards',
      },
      gridSecondary: {
        vi: 'Chất liệu mộc mạc và ánh sáng tự nhiên tạo dấu ấn lưu trú đặc trưng Đà Lạt',
        en: 'Tactile finishes and soft daylight crafting an authentic Da Lat retreat feel',
      },
    },
    relatedSlugs: ['vn-komorebi-homestay-da-lat', 'vn-mang-diang-hotel-mang-den'],
  },
  {
    slug: 'vn-tam-dao-retreat-house',
    title: { vi: 'Tam Dao Retreat House', en: 'Tam Dao Retreat House' },
    location: { vi: 'Tam Đảo, Vĩnh Phúc', en: 'Tam Dao, Vinh Phuc' },
    regionCode: 'VN-OTHER',
    architect: 'Idee architects',
    photographer: { vi: 'Triệu Chiến', en: 'Trieu Chien' },
    completedYear: 2023,
    areaDisplay: {
      vi: 'Khuôn viên 2.000 m²',
      en: '2,000 m² pine-forest lot (built floor area unpublished)',
    },
    terrainContext: {
      vi: 'Sườn núi rừng thông trưởng thành vi khí hậu mát Tam Đảo',
      en: 'Mature mountain pine slope in cool-climate Tam Dao',
    },
    standardLabel: 'Big Bar',
    solutionLabel: { vi: 'Nhà nghỉ cuối tuần', en: 'Second Home' },
    sourceUrl: 'https://www.archdaily.com/1036322/tam-dao-retreat-house-idee-architects',
    overview: {
      vi: [
        'Tam Dao Retreat House (Idee architects, 2023) được xây dựng trên khu đất sườn đồi rộng 2.000 m² giữa rừng thông trưởng thành tại Tam Đảo, Vĩnh Phúc — khu nghỉ dưỡng núi cách Hà Nội khoảng 80 km.',
        'Bố cục trải dài theo đường đồng mức với hàng hiên kính mở trọn tầm nhìn xuống thung lũng sương mù, minh họa điển hình cho dòng nhà Big Bar trên địa hình núi cao miền Bắc.',
      ],
      en: [
        'Tam Dao Retreat House (Idee architects, 2023) sits on a 2,000 m² sloping site nestled amid mature pine forest in Tam Dao, Vinh Phuc — a cool mountain retreat roughly 80 km north of Hanoi.',
        'Running linearly along the mountain contour with an expansive glazed veranda overlooking misty valleys, the house is a compelling northern mountain benchmark for the TIE Big Bar typology.',
      ],
    },
    stats: {
      vi: [
        { headline: '0,2 ha', text: 'Khuôn viên đất đồi 2.000 m² giữa rừng thông trưởng thành' },
        { headline: '2023', text: 'Năm hoàn thiện tại khu nghỉ dưỡng núi Tam Đảo, Vĩnh Phúc' },
      ],
      en: [
        { headline: '0.2 ha', text: '2,000 m² mountain parcel framed by mature pine woodland' },
        { headline: '2023', text: 'Year completed in the Tam Dao highlands, Vinh Phuc' },
      ],
    },
    climateAnalysis: {
      headline: {
        vi: 'Trải dài theo đường đồng mức giữa rừng thông sương mù Tam Đảo',
        en: 'Contour-aligned bar framing misty pine canopies in Tam Dao',
      },
      paragraphs: {
        vi: [
          'Tam Đảo có bốn mùa rõ rệt trong ngày cùng độ ẩm không khí cao và sương mù thường xuyên bao phủ sườn núi. Công trình đặt khối nhà tuyến tính ôm gọn theo đường đồng mức, hạn chế tối đa chặt hạ thông cổ thụ và tạo mặt đứng kính rộng mở trọn tầm nhìn thung lũng.',
          'Hệ kết cấu và vật liệu chống ẩm kỹ lưỡng kết hợp sàn nâng thoáng giúp không gian bên trong luôn khô ráo, dễ chịu ngay cả trong những ngày mây mù kéo dài.',
        ],
        en: [
          'Tam Dao experiences shifting mountain weather, high ambient humidity, and drifting valley fog. Aligning the linear home along the natural contour avoids clearing mature pines while opening an uninterrupted glazed panorama toward the forested slope.',
          'Moisture-resilient envelope detailing and elevated floor decks keep interior living spaces dry and comfortable even through prolonged cloudy mountain spells.',
        ],
      },
      bullets: {
        vi: [
          'Đặt khối nhà theo đường đồng mức giảm mạnh khối lượng đào đắp trên sườn núi dốc.',
          'Mặt tiền trải dài tối ưu góc nhìn panorama ra rừng thông và thung lũng Tam Đảo.',
          'Tương đồng trực tiếp với dòng TIE Big Bar (3 phòng ngủ) trên các lô đất đồi rộng ~2.000 m².',
        ],
        en: [
          'Contour-parallel siting significantly limits cut-and-fill grading on mountain slopes.',
          'Long glazed elevation captures panoramic views across pine trees and valley mist.',
          'Corresponds closely to TIE Big Bar (3-bedroom layout) on generous ~2,000 m² hillside lots.',
        ],
      },
    },
    accordion: {
      terrainBody: {
        vi: 'Vùng núi Tam Đảo có độ cao lớn, đường đèo dốc và độ ẩm cao hơn hẳn đồng bằng sông Hồng. Khi đánh giá bất kỳ lô đất sườn núi tương tự trên WebGIS TIE, hệ thống luôn cân nhắc đồng thời cảnh quan rừng thông (NDVI) với rủi ro trượt lở và chi phí vận chuyển vật tư.',
        en: 'Tam Dao’s elevated terrain combines steep access roads with high mountain humidity. On the TIE WebGIS platform, comparable hillside plots are evaluated by balancing pine canopy quality (NDVI) against slope stabilization and material-delivery logistics.',
      },
      proptechBody: {
        vi: 'Ánh xạ dòng TIE Big Bar (Second Home). Chiều dài mặt bằng của Big Bar tận dụng tối đa hướng view duy nhất trên sườn dốc, cho phép cả phòng khách, bếp lẫn 3 phòng ngủ cùng hướng ra khoảng rừng phía trước.',
        en: 'Mapped to TIE Big Bar (Second Home). Big Bar’s single-loaded linear width exploits unilateral hillside views so living rooms, dining spaces, and all three bedrooms face directly into the forest.',
      },
      attributionNote: {
        vi: 'Thông số và hình ảnh Tam Dao Retreat House được trích dẫn học thuật từ ArchDaily (Thiết kế: Idee architects · Nhiếp ảnh: Triệu Chiến, 2023).',
        en: 'Specifications and images for Tam Dao Retreat House are academically cited from ArchDaily (Architect: Idee architects · Photography: Trieu Chien, 2023).',
      },
    },
    captions: {
      interior: {
        vi: 'Tam Dao Retreat House (Idee architects, 2023) — Không gian phòng khách kính mở thẳng ra rừng thông Tam Đảo',
        en: 'Tam Dao Retreat House (Idee architects, 2023) — Glazed living space opening directly into Tam Dao’s pine forest',
      },
      gridPrimary: {
        vi: 'Khối nhà trải dài ẩn mình giữa tán thông trưởng thành trên khuôn viên 2.000 m²',
        en: 'Linear house tucked quietly beneath mature pines on its 2,000 m² lot',
      },
      gridSecondary: {
        vi: 'Hàng hiên gỗ và mặt đứng kính đón ánh sáng sương núi dịu nhẹ',
        en: 'Timber deck and glazed elevation welcoming diffused mountain light',
      },
    },
    relatedSlugs: ['vn-tam-dao-villa-vinh-phuc', 'vn-quin-pavilion-ba-vi'],
  },
  {
    slug: 'vn-tam-dao-villa-vinh-phuc',
    title: { vi: 'Tam Đảo Villa', en: 'Tam Dao Villa' },
    location: { vi: 'Tam Đảo, Vĩnh Phúc', en: 'Tam Dao, Vinh Phuc' },
    regionCode: 'VN-OTHER',
    architect: 'Tropical Space',
    photographer: { vi: 'Triệu Chiến', en: 'Trieu Chien' },
    completedYear: 2020,
    areaDisplay: { vi: '484 m²', en: '484 m² (approx. 5,210 sq ft)' },
    terrainContext: {
      vi: 'Thung lũng chân dãy núi Tam Đảo, tỉnh Vĩnh Phúc',
      en: 'Quiet foothill valley beneath the Tam Dao mountains, Vinh Phuc',
    },
    standardLabel: 'Big L',
    solutionLabel: { vi: 'Nhà ở lâu dài', en: 'Forever Home' },
    sourceUrl: 'https://www.archdaily.com/956098/tam-dao-villa-tropical-space',
    overview: {
      vi: [
        'Tam Đảo Villa (Tropical Space, 2020) có diện tích 484 m² nằm trong thung lũng yên tĩnh dưới chân núi Tam Đảo. Công trình nổi bật với hệ tường gạch nung truyền thống tạo bóng đổ sinh khí hậu và điều hòa độ ẩm tự nhiên.',
        'Mặt bằng sân trong đa thế hệ ôm trọn cảnh quan thung lũng là tham chiếu giàu giá trị bản địa cho phân khúc biệt thự nghỉ dưỡng cao cấp tại vùng trung du Bắc Bộ.',
      ],
      en: [
        'Tam Dao Villa (Tropical Space, 2020) spans 484 m² inside a tranquil foothill valley beneath the Tam Dao range. It stands out for its perforated fired-brick masonry envelope that casts dynamic shading while naturally moderating indoor humidity.',
        'Its generous multi-generational courtyard plan embracing valley views offers an iconic regional precedent for long-term Forever Homes across northern Vietnam’s midlands.',
      ],
    },
    stats: {
      vi: [
        { headline: '484 m²', text: 'Diện tích sàn biệt thự sân trong đa thế hệ' },
        { headline: '2020', text: 'Năm hoàn thiện tại thung lũng chân núi Tam Đảo' },
      ],
      en: [
        { headline: '484 m²', text: 'Total floor area of the multi-generational courtyard villa' },
        { headline: '2020', text: 'Year completed in the Tam Dao foothill valley' },
      ],
    },
    climateAnalysis: {
      headline: {
        vi: 'Lớp vỏ gạch nung sinh khí hậu điều hòa ẩm và nắng vùng trung du',
        en: 'Bioclimatic fired-brick envelope moderating northern humidity and glare',
      },
      paragraphs: {
        vi: [
          'Sử dụng vật liệu gạch nung bản địa kết hợp các khoảng rỗng xếp lớp, lớp vỏ kép của biệt thự lọc bớt bức xạ mặt trời mùa hè nhưng vẫn cho phép gió thung lũng lưu thông nhẹ nhàng xuyên qua các phòng sinh hoạt và sân trong.',
          'Bố cục rộng 484 m² phân tách tinh tế không gian tiếp khách chung với các phòng ngủ riêng tư, phục vụ trọn vẹn nhu cầu định cư lâu dài hoặc nghỉ dưỡng gia đình nhiều thế hệ.',
        ],
        en: [
          'Constructed from local fired clay brick laid in breathable geometric screens, the double-layered facade filters harsh summer sunlight while inviting gentle valley breezes through interior courts and living rooms.',
          'Spanning 484 m², the layout gracefully separates shared family gathering zones from private bedroom wings suited to year-round Forever Home living.',
        ],
      },
      bullets: {
        vi: [
          'Tường gạch nung bản địa đóng vai trò đệm nhiệt – hút ẩm tự nhiên trong mùa nồm Bắc Bộ.',
          'Sân trong kết nối thiên nhiên giúp biệt thự quy mô lớn (484 m²) vẫn tràn ngập ánh sáng tự nhiên.',
          'Tham chiếu cao cấp cho nhóm mẫu TIE Big L phân khúc Forever Home.',
        ],
        en: [
          'Local clay brick acts as a passive thermal and moisture buffer through humid northern seasons.',
          'Internal planted courts flood the generous 484 m² plan with natural light and cross-breezes.',
          'High-craft benchmark for TIE Big L configurations serving Forever Home owners.',
        ],
      },
    },
    accordion: {
      terrainBody: {
        vi: 'Thung lũng chân núi Tam Đảo sở hữu nền đất ổn định và không gian thoáng rộng hơn so với đỉnh núi, rất thích hợp cho các biệt thự quy mô lớn trên 400 m² kèm vườn cảnh quan riêng.',
        en: 'The Tam Dao foothill valleys provide broader, more stable buildable pads than high ridgelines, accommodating larger 400+ m² villas paired with mature private gardens.',
      },
      proptechBody: {
        vi: 'Ánh xạ dòng TIE Big L (Forever Home, 4 phòng ngủ). Cấu hình chữ L cỡ lớn trên TIE cho phép chủ đầu tư tùy chọn mở rộng diện tích sinh hoạt chung và sân vườn khép kín ngay trong Space Planner.',
        en: 'Mapped to TIE Big L (4-bedroom Forever Home). TIE’s largest L-shaped footprint supports expansive living wings and sheltered gardens that can be customized directly inside Space Planner.',
      },
      attributionNote: {
        vi: 'Thông số và hình ảnh Tam Đảo Villa được trích dẫn học thuật từ ArchDaily (Thiết kế: Tropical Space · Nhiếp ảnh: Triệu Chiến, 2020).',
        en: 'Specifications and images for Tam Dao Villa are academically cited from ArchDaily (Architect: Tropical Space · Photography: Trieu Chien, 2020).',
      },
    },
    captions: {
      interior: {
        vi: 'Tam Đảo Villa (Tropical Space, 2020) — Hiệu ứng ánh sáng qua hệ tường gạch nung sinh khí hậu',
        en: 'Tam Dao Villa (Tropical Space, 2020) — Filtered daylight playing across bioclimatic brick masonry',
      },
      gridPrimary: {
        vi: 'Tổng thể biệt thự gạch mộc nổi bật giữa thung lũng xanh dưới chân núi Tam Đảo',
        en: 'Fired-brick villa emerging quietly from the green foothill valley of Tam Dao',
      },
      gridSecondary: {
        vi: 'Sân trong và hành lang đệm kết nối không gian gia đình đa thế hệ',
        en: 'Sheltered courtyard and shaded gallery linking multi-generational living zones',
      },
    },
    relatedSlugs: ['vn-tam-dao-retreat-house', 'vn-up-house-soc-son'],
  },
  {
    slug: 'vn-mang-diang-hotel-mang-den',
    title: { vi: 'Măng Diang Hotel', en: 'Mang Diang Hotel' },
    location: { vi: 'Măng Đen, Kon Tum', en: 'Mang Den, Kon Tum' },
    regionCode: 'VN-OTHER',
    architect: 'Tad.atelier',
    photographer: { vi: 'Tad.atelier / ArchDaily', en: 'Tad.atelier / ArchDaily' },
    completedYear: 2023,
    areaDisplay: {
      vi: 'Khách sạn boutique (ArchDaily không công bố m² sàn)',
      en: 'Boutique hotel (exact floor area unpublished on ArchDaily)',
    },
    terrainContext: {
      vi: 'Cao nguyên Măng Đen, dãy Trường Sơn, huyện Kon Plông, Kon Tum',
      en: 'Mang Den plateau along the Truong Son range, Kon Plong, Kon Tum',
    },
    standardLabel: 'Village',
    solutionLabel: { vi: 'BĐS đầu tư', en: 'Investment Property' },
    sourceUrl: 'https://www.archdaily.com/1013979/mang-diang-hotel-tatelier',
    overview: {
      vi: [
        'Măng Diang Hotel (Tad.atelier, 2023) nằm giữa thị trấn Măng Đen trên dãy Trường Sơn (Kon Plông, Kon Tum) — điểm đến nghỉ dưỡng sinh thái mới nổi có rừng thông nguyên sinh và khí hậu ôn hòa quanh năm.',
        'Công trình áp dụng ngôn ngữ kiến trúc gỗ – mái dốc hài hòa với văn hóa Tây Nguyên, thể hiện hướng tiếp cận đầu tư bất động sản lưu trú bền vững trên vùng đất cao nguyên miền Trung.',
      ],
      en: [
        'Mang Diang Hotel (Tad.atelier, 2023) is located in Mang Den along the Truong Son mountain range (Kon Plong, Kon Tum) — an emerging eco-retreat highland famed for old-growth pine forests and cool year-round weather.',
        'Employing a warm timber and pitched-roof architectural language rooted in Central Highlands vernacular, the hotel illustrates a sustainable hospitality investment approach for Vietnam’s central plateaus.',
      ],
    },
    stats: {
      vi: [
        { headline: '2023', text: 'Năm hoàn thiện tại cao nguyên Măng Đen, Kon Tum' },
        {
          headline: 'Village',
          text: 'Dòng mẫu TIE đối chiếu · Tổ hợp lưu trú sinh thái (ArchDaily không công bố m² sàn)',
        },
      ],
      en: [
        { headline: '2023', text: 'Year completed on the Mang Den plateau, Kon Tum' },
        {
          headline: 'Village',
          text: 'Mapped TIE typology · Eco-hospitality cluster (floor area unpublished on ArchDaily)',
        },
      ],
    },
    climateAnalysis: {
      headline: {
        vi: 'Ngôn ngữ gỗ – mái dốc Tây Nguyên giữa rừng thông ôn đới Măng Đen',
        en: 'Central Highlands timber and pitched-roof vocabulary amid Mang Den pines',
      },
      paragraphs: {
        vi: [
          'Nằm ở độ cao khoảng 1.200 m trên dãy Trường Sơn, Măng Đen sở hữu khí hậu mát mẻ quanh năm cùng lượng mưa rừng dồi dào. Hệ mái dốc lớn vươn sâu kết hợp vật liệu gỗ và màu sắc trầm ấm giúp công trình chống chịu tốt điều kiện thời tiết vùng cao mà vẫn hòa quyện với rừng thông bản địa.',
          'Cách tổ chức sảnh đón, hành lang mở và các khối phòng lưu trú tạo nên bản sắc địa phương rõ nét — yếu tố cốt lõi giúp gia tăng công suất khai thác và giá trị thương hiệu cho bất động sản đầu tư nghỉ dưỡng.',
        ],
        en: [
          'Perched at roughly 1,200 m along the Truong Son mountains, Mang Den pairs cool year-round temperatures with abundant highland rain. Generous overhanging pitched roofs and earthy timber finishes weather highland moisture reliably while blending naturally with native pine groves.',
          'Thoughtfully proportioned reception lobbies, open galleries, and warm guest wings forge a strong sense of place — a critical value driver for boutique hospitality investment properties.',
        ],
      },
      bullets: {
        vi: [
          'Hệ mái dốc sâu thoát nước mưa nhanh và tạo cảm hứng kiến trúc nhà dài/nhà rông Tây Nguyên hiện đại.',
          'Vật liệu gỗ và ánh sáng ấm tạo trải nghiệm lưu trú cao cấp phù hợp khí hậu se lạnh về đêm.',
          'Minh chứng tiềm năng khai thác mô hình TIE Village tại các vùng cao nguyên sinh thái mới nổi.',
        ],
        en: [
          'Deeply pitched rooflines shed highland rain quickly while echoing Central Highlands vernacular forms.',
          'Warm timber palettes and atmospheric lighting elevate guest comfort during cool plateau nights.',
          'Demonstrates TIE Village potential across Vietnam’s emerging eco-tourism highlands.',
        ],
      },
    },
    accordion: {
      terrainBody: {
        vi: 'Cao nguyên Măng Đen có mật độ che phủ rừng thông rất cao (NDVI cao) và không khí trong lành. Khi đánh giá quỹ đất tại các thị trường mới nổi tương tự, yếu tố hạ tầng giao thông kết nối và khoảng cách tới điểm du lịch lõi đóng vai trò quyết định tốc độ thu hồi vốn.',
        en: 'The Mang Den plateau exhibits dense pine canopy cover (high NDVI) and pristine highland air. When evaluating emerging highland destinations, arterial access and proximity to core tourism nodes strongly influence investment payback timelines.',
      },
      proptechBody: {
        vi: 'Ánh xạ vào dòng TIE Village (Investment Property). Thay vì thiết kế đơn lẻ thiếu kiểm soát ngân sách, mô hình kiến trúc mô-đun chuẩn hóa giúp nhà đầu tư triển khai cụm phòng nghỉ đồng bộ, rút ngắn thời gian thi công tại vùng cao và kiểm soát chi phí sát dự toán.',
        en: 'Mapped to TIE Village (Investment Property). Deploying productized modular guest blocks instead of bespoke one-off construction shortens remote highland build schedules and keeps capex closely aligned with pre-design estimates.',
      },
      attributionNote: {
        vi: 'Thông số và hình ảnh Măng Diang Hotel được trích dẫn học thuật từ ArchDaily (Thiết kế & Hình ảnh: Tad.atelier / ArchDaily, 2023). Lưu ý: ArchDaily không công bố diện tích sàn cụ thể nên TIE giữ nguyên minh bạch thay vì tự ước đoán.',
        en: 'Specifications and images for Mang Diang Hotel are academically cited from ArchDaily (Architect & Media: Tad.atelier / ArchDaily, 2023). Exact built area was not published on ArchDaily and is intentionally left unfabricated.',
      },
    },
    captions: {
      interior: {
        vi: 'Măng Diang Hotel (Tad.atelier, 2023) — Không gian sảnh và nội thất gỗ mang bản sắc cao nguyên Măng Đen',
        en: 'Mang Diang Hotel (Tad.atelier, 2023) — Warm timber lobby and guest spaces inspired by the Central Highlands',
      },
      gridPrimary: {
        vi: 'Mặt đứng mái dốc và hình khối gỗ hài hòa với cảnh quan thị trấn rừng thông Măng Đen',
        en: 'Pitched-roof timber silhouette harmonizing with Mang Den’s pine-forested townscape',
      },
      gridSecondary: {
        vi: 'Chi tiết hiên chuyển tiếp và tổ chức chiếu sáng nhấn mạnh chất liệu tự nhiên',
        en: 'Covered veranda thresholds and warm lighting highlighting natural textures',
      },
    },
    relatedSlugs: ['vn-nap-am-homestay-da-lat', 'vn-bao-loc-house-lam-dong'],
  },
  {
    slug: 'vn-wyndham-garden-phu-quoc',
    title: {
      vi: 'Wyndham Garden Phú Quốc Villa',
      en: 'Wyndham Garden Phu Quoc Villa',
    },
    location: { vi: 'Phú Quốc, Kiên Giang', en: 'Phu Quoc, Kien Giang' },
    regionCode: 'VN-OTHER',
    architect: 'MIA Design Studio',
    photographer: { vi: 'Triệu Chiến, Hiroyuki OKI', en: 'Trieu Chien, Hiroyuki OKI' },
    completedYear: 2018,
    areaDisplay: {
      vi: 'Tổng khu 70.000 m² (villa đơn vị ~180–252 m²)',
      en: '70,000 m² master site (individual villas ~180–252 m²)',
    },
    terrainContext: {
      vi: 'Khu nghỉ dưỡng vườn nhiệt đới Bãi Trường, đảo Phú Quốc',
      en: 'Tropical garden resort enclave at Bai Truong, Phu Quoc Island',
    },
    standardLabel: 'Village',
    solutionLabel: { vi: 'Tổ hợp đa thế hệ', en: 'Multi-Generational Compound' },
    sourceUrl: 'https://www.archdaily.com/1001554/wyndham-garden-phu-quoc-villa-mia-design-studio',
    overview: {
      vi: [
        'Wyndham Garden Phú Quốc Villa (MIA Design Studio, 2018) là quần thể biệt thự vườn nghỉ dưỡng trên tổng diện tích 70.000 m² tại Bãi Trường, Phú Quốc. Vì quỹ đất không giáp biển trực tiếp, kiến trúc sư biến nhược điểm thành hệ sân vườn riêng tư nhiều lớp xanh mát.',
        'Giải pháp tổ chức cụm biệt thự xanh khép kín, thông gió tự nhiên và che nắng nhiệt đới là hình mẫu tiêu biểu cho mô hình tổ hợp nghỉ dưỡng đa thế hệ (Compound / Village) khu vực phía Nam.',
      ],
      en: [
        'Wyndham Garden Phu Quoc Villa (MIA Design Studio, 2018) is a 70,000 m² tropical garden villa compound at Bai Truong on Phu Quoc Island. Because the parcel does not directly front the beach, the architects turned that constraint into layered, private courtyard sanctuaries.',
        'Its modular green-roof villa clusters, passive tropical cross-ventilation, and shaded pool courts provide an outstanding southern Vietnam reference for TIE Multi-Generational Compounds and Village master plans.',
      ],
    },
    stats: {
      vi: [
        { headline: '7 ha', text: 'Quy mô tổng thể 70.000 m² (villa đơn vị khoảng 180–252 m²)' },
        { headline: '2018', text: 'Năm hoàn thiện tại khu nghỉ dưỡng Bãi Trường, Phú Quốc' },
      ],
      en: [
        { headline: '7 ha', text: '70,000 m² master resort site (~180–252 m² per villa unit)' },
        { headline: '2018', text: 'Year completed at Bai Truong, Phu Quoc Island' },
      ],
    },
    climateAnalysis: {
      headline: {
        vi: 'Kiến trúc biệt thự vườn hướng nội và thảm xanh giải nhiệt miền biển đảo',
        en: 'Inward-looking garden villas and layered tropical greenery for coastal heat',
      },
      paragraphs: {
        vi: [
          'Tại khu vực biển đảo nhiệt đới có nắng mạnh quanh năm như Phú Quốc, thiết kế không chạy theo mặt kính kín mít mà tổ chức không gian mở quanh hồ bơi và vườn cây riêng tư trong từng căn villa, giúp bóng râm thực vật tự hạ nhiệt cho toàn bộ khối ở.',
          'Hệ mái phủ xanh liên hoàn vừa cách nhiệt hiệu quả vừa giúp quần thể 70.000 m² hòa vào cảnh quan nhiệt đới, chứng minh những thửa đất nghỉ dưỡng không trực diện mặt biển vẫn tạo ra giá trị khai thác vượt trội nhờ quy hoạch không gian thông minh.',
        ],
        en: [
          'In Phu Quoc’s year-round tropical sunshine, the design avoids heat-trapping sealed glass boxes and instead wraps shaded living pavilions around private courtyard pools and dense native planting that passively cools every unit.',
          'Continuous planted roofs insulate interior ceilings while knitting the 70,000 m² development into the island landscape — proving inland coastal lots without direct beachfront can still achieve premier resort appeal through smart spatial design.',
        ],
      },
      bullets: {
        vi: [
          'Chuyển hóa hạn chế không giáp biển thành lợi thế riêng tư tuyệt đối qua lõi sân vườn khép kín.',
          'Tổ hợp biệt thự đồng bộ theo mô-đun (~180–252 m²/căn) tối ưu tốc độ xây dựng và quản lý vận hành.',
          'Tham chiếu chiến lược cho nhóm TIE Village / Multi-Generational Compound tại vùng biển đảo phía Nam.',
        ],
        en: [
          'Turns non-beachfront siting into an advantage through ultra-private walled garden sanctuaries.',
          'Repeatable villa unit typology (~180–252 m² each) streamlines construction and resort operations.',
          'Strategic benchmark for TIE Village and Multi-Generational Compounds in southern coastal markets.',
        ],
      },
    },
    accordion: {
      terrainBody: {
        vi: 'Khu vực Bãi Trường Phú Quốc có địa hình ven biển tương đối bằng phẳng, thuận lợi cho quy hoạch cụm villa mật độ hợp lý. Khi đánh giá đất ven biển trên TIE, khoảng cách tới bờ biển, đường trục chính và rủi ro ngập úng triều cường là các biến số quan trọng nhất.',
        en: 'Bai Truong on Phu Quoc Island offers relatively flat coastal terrain well-suited to structured villa clusters. Within TIE GIS screening for coastal parcels, beach distance, arterial access, and tidal/flood-risk indices carry decisive weight.',
      },
      proptechBody: {
        vi: 'Ánh xạ dòng TIE Village (Multi-Generational Compound). Cấu trúc lắp ghép nhiều đơn vị villa độc lập xoay quanh không gian vườn – hồ bơi cho phép mở rộng linh hoạt từ 1 gia đình lớn đến cụm nghỉ dưỡng khai thác chuyên nghiệp.',
        en: 'Mapped to TIE Village (Multi-Generational Compound). Organizing repeatable residential modules around shared gardens and pools scales seamlessly from extended family estates to professionally managed villa resorts.',
      },
      attributionNote: {
        vi: 'Thông số và hình ảnh Wyndham Garden Phú Quốc Villa được trích dẫn học thuật từ ArchDaily (Thiết kế: MIA Design Studio · Nhiếp ảnh: Triệu Chiến, Hiroyuki OKI, 2018).',
        en: 'Specifications and images for Wyndham Garden Phu Quoc Villa are academically cited from ArchDaily (Architect: MIA Design Studio · Photography: Trieu Chien, Hiroyuki OKI, 2018).',
      },
    },
    captions: {
      interior: {
        vi: 'Wyndham Garden Phú Quốc Villa (MIA Design Studio, 2018) — Phòng khách mở trọn ra hồ bơi và khu vườn riêng tư',
        en: 'Wyndham Garden Phu Quoc Villa (MIA Design Studio, 2018) — Living pavilion opening onto private pool and tropical court',
      },
      gridPrimary: {
        vi: 'Quần thể biệt thự mái xanh nhiệt đới đồng bộ trên tổng khu 70.000 m² tại Bãi Trường',
        en: 'Green-roofed tropical villa cluster across the 70,000 m² Bai Truong site',
      },
      gridSecondary: {
        vi: 'Lớp thực vật dày và không gian mở giúp thông gió tự nhiên trong khí hậu biển đảo',
        en: 'Lush layered planting and open edges encouraging natural coastal breezes',
      },
    },
    relatedSlugs: ['vn-mang-diang-hotel-mang-den', 'vn-up-house-soc-son'],
  },
];

const VN_SPEC_BY_SLUG = new Map<string, VnPortfolioSpec>(
  VN_PORTFOLIO_SPECS.map((spec) => [spec.slug, spec])
);

function buildVnPageModules(spec: VnPortfolioSpec, locale: Locale): PortfolioPageModule[] {
  const isVi = locale === 'vi';
  const baseImg = `/vn-portfolio/${spec.slug}`;
  const heroUrl = `${baseImg}/hero.jpg`;
  const interiorUrl = `${baseImg}/interior.jpg`;
  const gallery1Url = `${baseImg}/gallery-1.jpg`;
  const gallery2Url = spec.hasGallery2 ? `${baseImg}/gallery-2.jpg` : null;

  const title = spec.title[locale];
  const location = spec.location[locale];
  const photographer = spec.photographer[locale];
  const solution = spec.solutionLabel[locale];

  const attributionBlock: PortableTextItem = {
    _type: 'block',
    style: 'normal',
    markDefs: [
      {
        _key: 'archdaily-ref',
        _type: 'link',
        href: spec.sourceUrl,
      },
    ],
    children: [
      {
        _type: 'span',
        marks: [],
        text: `${spec.accordion.attributionNote[locale]} `,
      },
      {
        _type: 'span',
        marks: ['archdaily-ref'],
        text: isVi ? 'Xem bài viết gốc trên ArchDaily ↗' : 'Read original publication on ArchDaily ↗',
      },
    ],
  };

  const gridItems = gallery2Url
    ? [
        {
          _type: 'imageGridItem',
          caption: spec.captions.gridPrimary[locale],
          image: { _type: 'image', asset: { url: gallery1Url, _type: 'reference' } },
        },
        {
          _type: 'imageGridItem',
          caption: spec.captions.gridSecondary[locale],
          image: { _type: 'image', asset: { url: gallery2Url, _type: 'reference' } },
        },
      ]
    : [
        {
          _type: 'imageGridItem',
          caption: spec.captions.gridPrimary[locale],
          image: { _type: 'image', asset: { url: heroUrl, _type: 'reference' } },
        },
        {
          _type: 'imageGridItem',
          caption: spec.captions.gridSecondary[locale],
          image: { _type: 'image', asset: { url: gallery1Url, _type: 'reference' } },
        },
      ];

  const backAndForthMedia = gallery2Url
    ? {
        mediaSide: 'right' as const,
        multimedia: true,
        elements: [
          {
            _type: 'media',
            mediaType: 'image',
            caption: spec.captions.gridPrimary[locale],
            image: { _type: 'image', asset: { url: gallery1Url, _type: 'reference' } },
          },
          {
            _type: 'media',
            mediaType: 'image',
            caption: spec.captions.gridSecondary[locale],
            image: { _type: 'image', asset: { url: gallery2Url, _type: 'reference' } },
          },
        ],
      }
    : {
        mediaSide: 'right' as const,
        multimedia: false,
        element: {
          _type: 'media',
          mediaType: 'image',
          caption: spec.captions.gridSecondary[locale],
          image: { _type: 'image', asset: { url: gallery1Url, _type: 'reference' } },
        },
      };

  return [
    // 1. Editorial overview + 7-row architectural specification table
    {
      _type: 'textBlock',
      isHeadline: false,
      blockText: [
        {
          _type: 'block',
          style: 'label',
          markDefs: [],
          children: [
            {
              _type: 'span',
              marks: [],
              text: isVi
                ? 'Tổng quan công trình thực tế (Việt Nam)'
                : 'Realized Case Study (Vietnam)',
            },
          ],
        },
        {
          _type: 'block',
          style: 'h5',
          markDefs: [],
          children: [{ _type: 'span', marks: [], text: spec.overview[locale][0] }],
        },
        {
          _type: 'block',
          style: 'h5',
          markDefs: [],
          children: [{ _type: 'span', marks: [], text: spec.overview[locale][1] }],
        },
        {
          _type: 'dataTable',
          rows: [
            {
              _type: 'row',
              label: isVi ? 'Đơn vị thiết kế' : 'Architect',
              text: spec.architect,
            },
            {
              _type: 'row',
              label: isVi ? 'Địa điểm' : 'Location',
              text: location,
            },
            {
              _type: 'row',
              label: isVi ? 'Năm hoàn thành' : 'Year Completed',
              text: String(spec.completedYear),
            },
            {
              _type: 'row',
              label: isVi ? 'Quy mô diện tích' : 'Scale / Floor Area',
              text: spec.areaDisplay[locale],
            },
            {
              _type: 'row',
              label: isVi ? 'Bối cảnh địa hình' : 'Terrain Context',
              text: spec.terrainContext[locale],
            },
            {
              _type: 'row',
              label: isVi ? 'Ánh xạ mẫu TIE' : 'TIE Standard Mapping',
              text: `${spec.standardLabel} · ${solution}`,
            },
            {
              _type: 'row',
              label: isVi ? 'Nguồn học thuật' : 'Academic Source',
              text: `ArchDaily (${photographer})`,
            },
          ],
        },
      ],
    },

    // 2. Highlight architectural & site metrics strip (2-column offset layout)
    {
      _type: 'stats',
      label: isVi ? 'Thông số kiến trúc & bối cảnh' : 'Architectural & Site Metrics',
      layout: 'offset',
      stats: spec.stats[locale],
    },

    // 3. Full-bleed parallax interior view
    {
      _type: 'fullWidthMedia',
      parallax: true,
      media: {
        _type: 'media',
        mediaType: 'image',
        caption: spec.captions.interior[locale],
        image: {
          _type: 'image',
          asset: {
            url: interiorUrl,
            _type: 'reference',
          },
        },
      },
    },

    // 4. Two-column terrain, microclimate & architectural strategy analysis
    {
      _type: 'backAndForth',
      ...backAndForthMedia,
      blockText: [
        {
          _type: 'block',
          style: 'label',
          markDefs: [],
          children: [
            {
              _type: 'span',
              marks: [],
              text: isVi
                ? 'Phân tích địa hình & giải pháp khí hậu'
                : 'Site Terrain & Climate Strategy',
            },
          ],
        },
        {
          _type: 'block',
          style: 'h4',
          markDefs: [],
          children: [{ _type: 'span', marks: [], text: spec.climateAnalysis.headline[locale] }],
        },
        {
          _type: 'block',
          style: 'normal',
          markDefs: [],
          children: [
            { _type: 'span', marks: [], text: spec.climateAnalysis.paragraphs[locale][0] },
          ],
        },
        {
          _type: 'block',
          style: 'normal',
          markDefs: [],
          children: [
            { _type: 'span', marks: [], text: spec.climateAnalysis.paragraphs[locale][1] },
          ],
        },
        ...spec.climateAnalysis.bullets[locale].map((bullet) => ({
          _type: 'block' as const,
          style: 'normal',
          listItem: 'bullet',
          markDefs: [],
          children: [{ _type: 'span', marks: [], text: bullet }],
        })),
      ],
    },

    // 5. Two-column masonry architectural gallery
    {
      _type: 'imageGrid',
      items: gridItems,
    },

    // 6. Interactive geotechnical, PropTech mapping & academic reference accordion
    {
      _type: 'accordion',
      wMedia: true,
      multiMedia: false,
      mainMedia: {
        _type: 'media',
        mediaType: 'image',
        caption: `${title} — ${location}`,
        image: {
          _type: 'image',
          asset: {
            url: heroUrl,
            _type: 'reference',
          },
        },
      },
      blockText: [
        {
          _type: 'block',
          style: 'label',
          markDefs: [],
          children: [
            {
              _type: 'span',
              marks: [],
              text: isVi
                ? 'Địa kỹ thuật & Ánh xạ PropTech TIE'
                : 'Geotechnical Context & TIE PropTech Mapping',
            },
          ],
        },
        {
          _type: 'block',
          style: 'h4',
          markDefs: [],
          children: [
            {
              _type: 'span',
              marks: [],
              text: isVi
                ? 'Chuyển hóa bài học thực tế sang đánh giá thửa đất GIS'
                : 'Translating realized architecture into GIS parcel intelligence',
            },
          ],
        },
      ],
      rows: [
        {
          _type: 'accordionRow',
          headline: isVi
            ? 'Bối cảnh địa hình & vi khí hậu khu vực'
            : 'Regional Terrain & Microclimate Profile',
          blockText: [
            {
              _type: 'block',
              style: 'normal',
              markDefs: [],
              children: [{ _type: 'span', marks: [], text: spec.accordion.terrainBody[locale] }],
            },
          ],
        },
        {
          _type: 'accordionRow',
          headline: isVi
            ? `Ánh xạ mẫu TIE ${spec.standardLabel} & khả năng thi công`
            : `TIE ${spec.standardLabel} Standard Mapping & Buildability`,
          blockText: [
            {
              _type: 'block',
              style: 'normal',
              markDefs: [],
              children: [{ _type: 'span', marks: [], text: spec.accordion.proptechBody[locale] }],
            },
          ],
        },
        {
          _type: 'accordionRow',
          headline: isVi
            ? 'Nguồn tham khảo học thuật & bản quyền'
            : 'Academic Source & Copyright Attribution',
          blockText: [attributionBlock],
        },
      ],
    },

    // 7. Related Vietnam realized projects (2 balanced cards)
    {
      _type: 'cardsAcross',
      blockText: [
        {
          _type: 'block',
          style: 'label',
          markDefs: [],
          children: [
            {
              _type: 'span',
              marks: [],
              text: isVi ? 'Công trình đối chiếu tại Việt Nam' : 'Related Vietnam Case Studies',
            },
          ],
        },
        {
          _type: 'block',
          style: 'h3',
          markDefs: [],
          children: [
            {
              _type: 'span',
              marks: [],
              text: isVi ? 'Khám phá thêm dự án thực tế' : 'Explore More Realized Projects',
            },
          ],
        },
      ],
      cards: spec.relatedSlugs.map((relatedSlug) => ({
        _type: 'reference',
        resolved: { slug: relatedSlug },
      })),
      cta: {
        _type: 'button',
        text: isVi ? 'Xem toàn bộ dự án thực tế' : 'All Portfolio Projects',
        url: '/portfolio',
      },
    },

    // 8. Actionable WebGIS & AI Land Evaluator CTA
    {
      _type: 'textBlock',
      isHeadline: false,
      blockText: [
        {
          _type: 'block',
          style: 'label',
          markDefs: [],
          children: [
            {
              _type: 'span',
              marks: [],
              text: isVi ? 'Ứng dụng trên thửa đất của bạn' : 'Apply to Your Own Land Parcel',
            },
          ],
        },
        {
          _type: 'block',
          style: 'h4',
          markDefs: [],
          children: [
            {
              _type: 'span',
              marks: [],
              text: isVi
                ? 'Thẩm định địa hình & dự toán chi phí xây dựng bằng WebGIS & AI'
                : 'Evaluate terrain suitability and build cost with WebGIS & AI',
            },
          ],
        },
        {
          _type: 'block',
          style: 'normal',
          markDefs: [],
          children: [
            {
              _type: 'span',
              marks: [],
              text: isVi
                ? `Bạn có thể chọn trực tiếp một thửa đất số hóa hoặc vẽ ranh giới đa giác quanh khu vực ${location} để công cụ PostGIS + Học máy của TIE chấm điểm độ phù hợp, giải thích SHAP và dự toán chi phí tham khảo.`
                : `Select a digitized parcel or draw a custom boundary polygon around ${location} to let TIE’s PostGIS and machine learning engine score land suitability, explain SHAP drivers, and estimate build costs.`,
            },
          ],
        },
        {
          _type: 'button',
          text: isVi
            ? 'Đánh giá thửa đất cùng khu vực bằng WebGIS & AI'
            : 'Evaluate a Similar Parcel with WebGIS & AI',
          url: '/tools/land-evaluator',
        },
      ],
    },
  ];
}

export interface LocalizedVnPortfolioMeta {
  title: string;
  readableLocation: string;
}

export interface LocalizedVnPortfolioDetail extends LocalizedVnPortfolioMeta {
  pageModules: PortfolioPageModule[];
}

export function getLocalizedVnPortfolioMeta(
  slug: string,
  locale: Locale
): LocalizedVnPortfolioMeta | null {
  const spec = VN_SPEC_BY_SLUG.get(slug);
  if (!spec) return null;
  return {
    title: spec.title[locale],
    readableLocation: spec.location[locale],
  };
}

export function getLocalizedVnPortfolioDetail(
  slug: string,
  locale: Locale
): LocalizedVnPortfolioDetail | null {
  const spec = VN_SPEC_BY_SLUG.get(slug);
  if (!spec) return null;
  return {
    title: spec.title[locale],
    readableLocation: spec.location[locale],
    pageModules: buildVnPageModules(spec, locale),
  };
}
