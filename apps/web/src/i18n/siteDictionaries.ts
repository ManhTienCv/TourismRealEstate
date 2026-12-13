import type { Locale } from './types';

export interface LocalizedCopy {
  en: string;
  vi: string;
}

export const SITE_NAV_I18N: Record<
  Locale,
  {
    housingSolutions: string;
    standards: string;
    howItWorks: string;
    portfolio: string;
    resources: string;
    getStarted: string;
    signIn: string;
    myDossier: string;
    accountLinkLabel: string;
    languageLabel: string;
    openMenuAria: string;
    closeMenuAria: string;
    mobile: {
      housingSolutions: string;
      standards: string;
      howItWorks: string;
      portfolio: string;
      fieldReport: string;
      landReport: string;
      guides: string;
      developments: string;
      tools: string;
      spacePlanner: string;
      signIn: string;
      myDossier: string;
    };
  }
> = {
  en: {
    housingSolutions: 'Housing Solutions',
    standards: 'Standards',
    howItWorks: 'How It Works',
    portfolio: 'Portfolio',
    resources: 'Resources',
    getStarted: 'Get Started',
    signIn: 'Sign In',
    myDossier: 'My Dossier',
    accountLinkLabel: 'Personal Account',
    languageLabel: 'Language',
    openMenuAria: 'Open navigation menu',
    closeMenuAria: 'Close navigation menu',
    mobile: {
      housingSolutions: 'Housing Solutions (8)',
      standards: 'The Standards (8 Models)',
      howItWorks: 'How It Works',
      portfolio: 'Portfolio',
      fieldReport: 'The Field Report',
      landReport: 'The Land Report',
      guides: 'TIE Guides',
      developments: 'Development Opportunities',
      tools: 'Tools',
      spacePlanner: 'Space Planner',
      signIn: 'Sign In',
      myDossier: 'My Dossier',
    },
  },
  vi: {
    housingSolutions: 'Giải pháp nhà ở',
    standards: 'Mẫu tiêu chuẩn',
    howItWorks: 'Quy trình',
    portfolio: 'Dự án',
    resources: 'Tài nguyên',
    getStarted: 'Bắt đầu',
    signIn: 'Đăng nhập',
    myDossier: 'Hồ sơ',
    accountLinkLabel: 'Tài khoản cá nhân',
    languageLabel: 'Ngôn ngữ',
    openMenuAria: 'Mở menu điều hướng',
    closeMenuAria: 'Đóng menu điều hướng',
    mobile: {
      housingSolutions: 'Giải pháp nhà ở (8)',
      standards: 'Mẫu nhà tiêu chuẩn (8 mẫu)',
      howItWorks: 'Quy trình thực hiện',
      portfolio: 'Dự án thực tế',
      fieldReport: 'Nhật ký công trường',
      landReport: 'Bản tin quỹ đất',
      guides: 'Cẩm nang TIE',
      developments: 'Cơ hội phát triển dự án',
      tools: 'Công cụ AI & GIS',
      spacePlanner: 'Thiết kế mặt bằng',
      signIn: 'Đăng nhập',
      myDossier: 'Hồ sơ cá nhân',
    },
  },
};

export const MEGA_SOLUTIONS_I18N: Record<string, { title: LocalizedCopy; byline: LocalizedCopy }> = {
  'starter-home': {
    title: { en: 'Starter Home', vi: 'Nhà khởi đầu' },
    byline: {
      en: 'An affordable, thoughtfully designed home that gets you out of your rental and into an asset',
      vi: 'Ngôi nhà tinh gọn, chi phí hợp lý giúp bạn sớm sở hữu không gian sống bền vững giữa thiên nhiên',
    },
  },
  'forever-home': {
    title: { en: 'Forever Home', vi: 'Nhà ở lâu dài' },
    byline: {
      en: 'A deeply personal, multi-functional home built to last—and to host every future holiday photo',
      vi: 'Không gian sống đa năng, cá nhân hóa sâu sắc để đồng hành cùng gia đình qua nhiều thế hệ',
    },
  },
  'second-home': {
    title: { en: 'Second Home', vi: 'Nhà nghỉ cuối tuần' },
    byline: {
      en: 'A retreat that recharges you, earns for you, and grows with you—whether it’s just for you or part of a rental strategy',
      vi: 'Chốn nghỉ dưỡng tái tạo năng lượng cuối tuần và linh hoạt khai thác lưu trú khi không sử dụng',
    },
  },
  'hybrid-home': {
    title: { en: 'Hybrid Home', vi: 'Nhà ở kết hợp khai thác' },
    byline: {
      en: "A flexible home you can enjoy personally and rent when you're not there—built to fit your lifestyle",
      vi: 'Mô hình linh hoạt vừa để gia đình nghỉ dưỡng, vừa vận hành cho thuê sinh lời ổn định quanh năm',
    },
  },
  adu: {
    title: { en: 'ADU', vi: 'Cabin độc lập (ADU)' },
    byline: {
      en: 'A versatile addition to your property that works as a rental, guest suite, or workspace—and makes your land work harder for you',
      vi: 'Khối nhà phụ đa năng làm studio, phòng khách hoặc cabin cho thuê giúp tối ưu giá trị khu đất',
    },
  },
  'investment-property': {
    title: { en: 'Investment Property', vi: 'Bất động sản đầu tư' },
    byline: {
      en: 'A purpose-built property designed to deliver long-term returns through smart design, sharp budgeting, and strategic development',
      vi: 'Sản phẩm kiến trúc tối ưu suất đầu tư, kiểm soát ngân sách chặt chẽ và gia tăng dòng tiền dài hạn',
    },
  },
  'micro-hospitality': {
    title: { en: 'Micro-Hospitality', vi: 'Lưu trú sinh thái' },
    byline: {
      en: 'A high-design, low-footprint destination where great land meets unforgettable stays—built with both guests and ROI in mind',
      vi: 'Khu lưu trú tinh tuyển, mật độ xây dựng thấp, hòa mình vào địa hình và tối ưu hiệu quả khai thác',
    },
  },
  'multi-gen-compound': {
    title: { en: 'Multi-Generation Compound', vi: 'Tổ hợp đa thế hệ' },
    byline: {
      en: 'This isn’t about one house. It’s about designing land, relationships, and legacy.',
      vi: 'Không chỉ là một ngôi nhà, mà là quy hoạch khu đất gắn kết gia đình nhiều thế hệ bền vững',
    },
  },
};

export const MEGA_STANDARDS_I18N: Record<string, { title: LocalizedCopy; byline: LocalizedCopy }> = {
  'what-is-a-standard': {
    title: { en: 'What is a Standard?', vi: 'Mẫu tiêu chuẩn là gì?' },
    byline: {
      en: 'TIE base plans that can be modified for your home site and unique lifestyle',
      vi: 'Hệ thiết kế mô-đun nền tảng của TIE, tùy biến linh hoạt theo địa hình thửa đất và nhu cầu sống',
    },
  },
  adu: {
    title: { en: 'ADU', vi: 'ADU — Cabin đơn lập' },
    byline: {
      en: 'Small-scale structures designed for extra space, homesteading your lot, or generating revenue',
      vi: 'Cấu trúc nhỏ gọn tối ưu diện tích cho cabin nghỉ dưỡng, phòng khách hoặc khai thác cho thuê',
    },
  },
  'small-l': {
    title: { en: 'Small L', vi: 'Small L — Nhà chữ L gọn' },
    byline: {
      en: 'An elegant assembly of two gable-roofed forms that combines function with grandeur',
      vi: 'Hai khối mái dốc ghép góc chữ L thanh lịch, tạo sân trong riêng tư và đón sáng tự nhiên',
    },
  },
  'small-bar': {
    title: { en: 'Small Bar', vi: 'Small Bar — Nhà thanh gọn' },
    byline: {
      en: 'The swiss-army knife of our Standards collection. All the essentials in a beautiful, affordable package',
      vi: 'Mẫu nhà đa dụng nhất bộ sưu tập, tích hợp đầy đủ tiện nghi trong ngân sách tinh gọn',
    },
  },
  'medium-bar': {
    title: { en: 'Medium Bar', vi: 'Medium Bar — Nhà thanh vừa' },
    byline: {
      en: 'An efficient 2.5 bedroom home that packs big functionality into a small footprint',
      vi: 'Thiết kế 2,5 phòng ngủ giàu công năng, tối ưu mặt bằng trên dấu chân xây dựng gọn nhẹ',
    },
  },
  'big-l': {
    title: { en: 'Big L', vi: 'Big L — Biệt thự chữ L' },
    byline: {
      en: 'The largest Standard plan that combines the efficiency of the Small L with a grand primary suite',
      vi: 'Phiên bản chữ L quy mô lớn kết hợp phòng ngủ master rộng thoáng và không gian sinh hoạt mở',
    },
  },
  dogtrot: {
    title: { en: 'Dogtrot', vi: 'Dogtrot — Hành lang gió' },
    byline: {
      en: '2 bedroom design that’s marked by a clean separation of public and private functions',
      vi: 'Thiết kế 2 phòng ngủ phân tách rành mạch khu sinh hoạt chung và riêng qua hiên đón gió trung tâm',
    },
  },
  village: {
    title: { en: 'Village', vi: 'Village — Tổ hợp Pavilion' },
    byline: {
      en: 'A 3-bedroom village scheme designed for sites where there’s more than just one view or home experience',
      vi: 'Cụm pavilion 3 phòng ngủ dành cho những khu đất rộng nhiều tầm nhìn và trải nghiệm cảnh quan',
    },
  },
  'big-bar': {
    title: { en: 'Big Bar', vi: 'Big Bar — Biệt thự thanh dài' },
    byline: {
      en: 'Organized in wings with bedrooms on either side of the public spaces with a single, long roof line',
      vi: 'Bố cục hai cánh phòng ngủ cân xứng hai bên không gian chung dưới một đường mái dài liền mạch',
    },
  },
};

export const MEGA_HOW_IT_WORKS_I18N: Record<string, { title: LocalizedCopy; byline: LocalizedCopy }> = {
  'the-tie-approach': {
    title: { en: 'The TIE Approach', vi: 'Phương pháp tiếp cận TIE' },
    byline: {
      en: 'We combine our experience in architecture, development, and placemaking to make the home design and building process better',
      vi: 'Kết hợp dữ liệu không gian GIS, kiến trúc mô-đun và quản lý thi công để đơn giản hóa hành trình làm nhà',
    },
  },
  'our-services': {
    title: { en: 'Our Services', vi: 'Dịch vụ trọn gói' },
    byline: {
      en: 'We simplify and streamline the home design and development process at every step of the way',
      vi: 'Đồng hành xuyên suốt từ thẩm định đất, thiết kế, dự toán chi phí đến triển khai thi công hoàn thiện',
    },
  },
};

export const MEGA_RESOURCES_I18N: Record<string, { title: LocalizedCopy; byline: LocalizedCopy }> = {
  'the-field-report': {
    title: { en: 'The Field Report', vi: 'Nhật ký công trường' },
    byline: {
      en: 'Our living report on the status of all TIE design and development projects.',
      vi: 'Báo cáo tiến độ thực tế theo thời gian thực của các dự án thiết kế và thi công TIE.',
    },
  },
  'the-land-report': {
    title: { en: 'The Land Report', vi: 'Bản tin quỹ đất' },
    byline: {
      en: 'Curated listings, insights, and ideas on developable land delivered to you each week',
      vi: 'Tuyển chọn quỹ đất vùng ven giàu tiềm năng và góc nhìn quy hoạch địa hình mỗi tuần.',
    },
  },
  'tie-guides': {
    title: { en: 'TIE Guides', vi: 'Cẩm nang TIE' },
    byline: {
      en: 'Learn about all things home development from land, and construction to design and financing.',
      vi: 'Kiến thức thực tế từ thẩm định đất, thiết kế kiến trúc, thi công đến lập kế hoạch tài chính.',
    },
  },
  'development-opportunities': {
    title: { en: 'Development Opportunities', vi: 'Cơ hội phát triển dự án' },
    byline: {
      en: 'Step-by-step breakdowns on bringing a property to life.',
      vi: 'Phân tích từng bước biến thửa đất nguyên bản thành công trình nghỉ dưỡng hoàn chỉnh.',
    },
  },
  tools: {
    title: { en: 'Tools', vi: 'Bộ công cụ AI & GIS' },
    byline: {
      en: 'The tools behind every TIE project.',
      vi: 'Hệ công cụ thẩm định đất PostGIS, dự toán ML và cấu hình mặt bằng của TIE.',
    },
  },
  'space-planner': {
    title: { en: 'Space Planner', vi: 'Thiết kế mặt bằng' },
    byline: {
      en: "Start from a proven layout, then tell us what you'd change.",
      vi: 'Bắt đầu từ mặt bằng mô-đun tiêu chuẩn và tùy chỉnh phòng ngủ, tiện ích theo nhu cầu.',
    },
  },
};

export const FOOTER_I18N: Record<
  Locale,
  {
    tagline: string;
    cta: string;
    forPartners: string;
    newsletterLabel: string;
    newsletterPlaceholder: string;
    subscribe: string;
    saving: string;
    invalidEmail: string;
    alreadySubscribed: string;
    subscribedSuccess: string;
    subscribeError: string;
    columns: {
      housingSolutions: string;
      standards: string;
      company: string;
      resources: string;
    };
    companyLinks: {
      approach: string;
      services: string;
      portfolio: string;
      about: string;
      getStarted: string;
    };
    resourceLinks: {
      fieldReport: string;
      guides: string;
      developments: string;
      tools: string;
      landReport: string;
    };
    privacyPolicy: string;
    termsOfUse: string;
    personalAccount: string;
  }
> = {
  en: {
    tagline:
      'Productized modular architecture and spatial intelligence to evaluate rural land and build lasting country homes.',
    cta: 'Get Started',
    forPartners: 'For Partners',
    newsletterLabel: 'Sign up for the newsletter',
    newsletterPlaceholder: 'you@example.com',
    subscribe: 'Subscribe',
    saving: 'Saving...',
    invalidEmail: 'Please enter a valid email address.',
    alreadySubscribed: "You're already subscribed to the TIE dispatch list.",
    subscribedSuccess: "Thanks for subscribing! You're on the TIE dispatch list.",
    subscribeError: 'Unable to subscribe right now. Please try again shortly.',
    columns: {
      housingSolutions: 'Housing Solutions',
      standards: 'Standards',
      company: 'Company',
      resources: 'Resources',
    },
    companyLinks: {
      approach: 'The TIE Approach',
      services: 'Services',
      portfolio: 'Portfolio',
      about: 'About',
      getStarted: 'Get Started',
    },
    resourceLinks: {
      fieldReport: 'The Field Report',
      guides: 'TIE Guides',
      developments: 'Development Opportunities',
      tools: 'TIE Tools',
      landReport: 'The Land Report',
    },
    privacyPolicy: 'Privacy Policy',
    termsOfUse: 'Terms of Use',
    personalAccount: 'Personal Account',
  },
  vi: {
    tagline:
      'Kiến trúc mô-đun chuẩn hóa kết hợp trí tuệ không gian GIS & AI giúp thẩm định đất vùng ven và kiến tạo công trình nghỉ dưỡng bền vững.',
    cta: 'Bắt đầu',
    forPartners: 'Dành cho đối tác',
    newsletterLabel: 'Đăng ký nhận bản tin TIE',
    newsletterPlaceholder: 'email@cuaban.vn',
    subscribe: 'Đăng ký',
    saving: 'Đang lưu...',
    invalidEmail: 'Vui lòng nhập địa chỉ email hợp lệ.',
    alreadySubscribed: 'Email này đã có trong danh sách nhận bản tin TIE.',
    subscribedSuccess: 'Đăng ký thành công! Cảm ơn bạn đã theo dõi bản tin TIE.',
    subscribeError: 'Chưa thể đăng ký lúc này. Vui lòng thử lại sau ít phút.',
    columns: {
      housingSolutions: 'Giải pháp nhà ở',
      standards: 'Mẫu tiêu chuẩn',
      company: 'Về TIE',
      resources: 'Tài nguyên',
    },
    companyLinks: {
      approach: 'Phương pháp TIE',
      services: 'Dịch vụ',
      portfolio: 'Dự án thực tế',
      about: 'Giới thiệu',
      getStarted: 'Bắt đầu dự án',
    },
    resourceLinks: {
      fieldReport: 'Nhật ký công trường',
      guides: 'Cẩm nang TIE',
      developments: 'Cơ hội phát triển',
      tools: 'Công cụ TIE',
      landReport: 'Bản tin quỹ đất',
    },
    privacyPolicy: 'Chính sách bảo mật',
    termsOfUse: 'Điều khoản sử dụng',
    personalAccount: 'Tài khoản cá nhân',
  },
};

export const HOME_I18N: Record<
  Locale,
  {
    hero: {
      prefix: string;
      highlight: string;
      line1End: string;
      line2: string;
      line3: string;
      cta: string;
      fallbackAlt: string;
    };
    useCase: {
      headingLine1: string;
      headingLine2: string;
      cards: Record<string, { title: string; desc: string; buttonText: string }>;
    };
    standards: {
      heading: string;
      subtitle: string;
      tagLabels: Record<string, string>;
    };
    realized: {
      headingLine1: string;
      headingLine2: string;
      cta: string;
      projects: Record<string, { pills: string[] }>;
    };
    trust: {
      carouselTitle: string;
      testimonials: Array<{
        quote: string;
        author: string;
        location: string;
        tag: string;
        image: string;
      }>;
      kicker: string;
      stat1Label: string;
      stat2Label: string;
      stat3Label: string;
      stat4Label: string;
    };
    narrative: {
      block1Title: string;
      block1Body: string;
      block1Cta: string;
      block2TitleLine1: string;
      block2TitleLine2: string;
      block2Body: string;
      block2Cta: string;
    };
    preFooter: {
      headline: string;
      cta: string;
      illustrationAlt: string;
    };
  }
> = {
  en: {
    hero: {
      prefix: 'The',
      highlight: 'best way',
      line1End: 'to design',
      line2: 'and develop a property in',
      line3: 'the country',
      cta: 'Get Started',
      fallbackAlt: 'Modern timber country home in scenic rural landscape',
    },
    useCase: {
      headingLine1: 'Whatever type of place you have',
      headingLine2: 'in mind',
      cards: {
        'starter-home': {
          title: 'Starter Home',
          desc: 'First-time home buyer and don’t know where to start? We get it.',
          buttonText: 'Learn about the Starter Home',
        },
        'forever-home': {
          title: 'Forever Home',
          desc: 'You’ve traded up and are ready to create your memory palace. It’s one part home, one part work space, one part hotel for the in-law.',
          buttonText: 'Learn about the Forever Home',
        },
        'second-home': {
          title: 'Second Home',
          desc: 'You’ve worked hard, and now you want a place that works for you—a second home that feels like a first priority.',
          buttonText: 'Learn about the Second Home',
        },
        'hybrid-home': {
          title: 'Hybrid Home',
          desc: 'We get it. You rent in your city, but want to own a place. All the existing homes you’ve looked at kind of suck, or look like a big, expensive project to renovate.',
          buttonText: 'Learn about the Hybrid Home',
        },
        adu: {
          title: 'ADU',
          desc: 'An ADU can be a guest house, a rental, a home office, or a soft landing spot for family—but the real magic is how much flexibility it adds to your property and your life.',
          buttonText: 'Learn about the ADU',
        },
        'investment-property': {
          title: 'Investment Property',
          desc: 'This isn’t just a house—it’s a strategy. Design and develop properties with ROI in mind from day one.',
          buttonText: 'Learn about the Investment Property',
        },
        'micro-hospitality': {
          title: 'Micro-Hospitality',
          desc: 'Great stays start with great sites—and even better planning. We know how to find the right land, design unforgettable spaces, and navigate the messy middle between vision and viability.',
          buttonText: 'Learn about the Micro Hospitality',
        },
        'multi-gen-compound': {
          title: 'Multi-Generation Compound',
          desc: 'This isn’t about one house. It’s about designing land, relationships, and legacy. A place that can stretch, flex, and last.',
          buttonText: 'Learn about the Multi-Generational Compound',
        },
      },
    },
    standards: {
      heading: 'It all starts with our Standards...',
      subtitle:
        'They’re more than home plans, they’re home products—designed for real land, real budgets, and real life. TIE Standards combine timeless design with construction-ready details, making it faster and easier to build a home that feels anything but standard.',
      tagLabels: {
        'Sleeping Areas': 'Sleeping Areas',
        'Wet Room': 'Wet Room',
        '1 Bed': '1 Bed',
        '1 Bath': '1 Bath',
        '2.5 Bed': '2.5 Bed',
        '3 Bed': '3 Bed',
        '2 Bath': '2 Bath',
        '2 Bed': '2 Bed',
        '1.5 Bath': '1.5 Bath',
        '2.5 Bath': '2.5 Bath',
      },
    },
    realized: {
      headingLine1: '...and we work with you to make',
      headingLine2: 'it yours.',
      cta: 'See More Projects',
      projects: {
        'vn-quin-pavilion-ba-vi': {
          pills: ['Dogtrot', 'Ba Vi, Hanoi', '300 m²', 'Micro-Hospitality'],
        },
        'vn-up-house-soc-son': {
          pills: ['Big L', 'Soc Son, Hanoi', '343 m²', 'Hybrid Home'],
        },
        'vn-bao-loc-house-lam-dong': {
          pills: ['ADU', 'Bao Loc, Lam Dong', '96 m²', 'Starter Home'],
        },
      },
    },
    trust: {
      carouselTitle: 'But, don’t take it from us...',
      testimonials: [
        {
          quote:
            'Before committing to our Ba Vi hillside parcel, TIE evaluated the slope, canopy cover, and access road in minutes. Their pre-design cost model kept our build within 4% of budget from foundation to handover.',
          author: 'Minh Tuan N.',
          location: 'Ba Vi, Hanoi',
          tag: 'Quin Pavilion Reference',
          image: '/vn-portfolio/vn-quin-pavilion-ba-vi/interior.jpg',
        },
        {
          quote:
            'We wanted a low-impact retreat among the pine hills of Da Lat without guesswork on site prep or drainage. Pairing GIS terrain data with a modular floorplan saved months of back-and-forth.',
          author: 'Lan Anh T.',
          location: 'Da Lat, Lam Dong',
          tag: 'Komorebi Homestay Reference',
          image: '/vn-portfolio/vn-komorebi-homestay-da-lat/interior.jpg',
        },
        {
          quote:
            'Evaluating three highland plots around Bao Loc side by side made our decision crystal clear. We picked the parcel with the strongest microclimate and road access, and launched our boutique stay right on schedule.',
          author: 'Hoang Nam P.',
          location: 'Bao Loc, Lam Dong',
          tag: 'Bao Loc House Reference',
          image: '/vn-portfolio/vn-bao-loc-house-lam-dong/interior.jpg',
        },
      ],
      kicker: "Still don't believe it?",
      stat1Label: 'square feet currently under construction',
      stat2Label:
        'Vietnamese highland, rural & coastal regions mapped with international benchmarks',
      stat3Label: 'Average build costs are within 5% of our pre-design estimates',
      stat4Label: 'Rural land parcels evaluated',
    },
    narrative: {
      block1Title: 'We do it across the country',
      block1Body:
        "We focus exclusively on delivering in rural and highland destinations. From Ba Vi and Soc Son to Da Lat, Bao Loc, and coastal islands, TIE crafts enduring retreats through spatial intelligence, intent, and care. Have a specific province or hillside in mind? We've mapped it, or will soon.",
      block1Cta: 'See Our Projects',
      block2TitleLine1: 'Using a process built',
      block2TitleLine2: 'around you',
      block2Body:
        "We deliver properties differently think of us as your sherpa on the path to your perfect property. Our people-first process goes far beyond floor plans—we coordinate every player needed to take you from a spark of an idea to raw land to a finished home. It's a start-to-finish approach that's proven, vetted, and simply the best way to build.",
      block2Cta: 'How It Works',
    },
    preFooter: {
      headline: 'Let’s find that place you’ve been dreaming about',
      cta: 'Get Started',
      illustrationAlt: 'Dreaming of a country home',
    },
  },
  vi: {
    hero: {
      prefix: 'Cách',
      highlight: 'tốt nhất',
      line1End: 'để thiết kế',
      line2: 'và phát triển ngôi nhà',
      line3: 'giữa thiên nhiên',
      cta: 'Bắt đầu',
      fallbackAlt: 'Ngôi nhà nghỉ dưỡng gỗ kính hiện đại giữa khung cảnh thiên nhiên vùng ven',
    },
    useCase: {
      headingLine1: 'Dù bạn đang hình dung',
      headingLine2: 'không gian nào',
      cards: {
        'starter-home': {
          title: 'Nhà khởi đầu',
          desc: 'Lần đầu xây dựng ngôi nhà của riêng mình và chưa biết bắt đầu từ đâu? Chúng tôi hiểu điều đó.',
          buttonText: 'Tìm hiểu Nhà khởi đầu',
        },
        'forever-home': {
          title: 'Nhà ở lâu dài',
          desc: 'Sẵn sàng kiến tạo tổ ấm bền vững cho nhiều năm tới — vừa là nơi an cư, làm việc, vừa đón người thân ghé thăm.',
          buttonText: 'Tìm hiểu Nhà ở lâu dài',
        },
        'second-home': {
          title: 'Nhà nghỉ cuối tuần',
          desc: 'Sau những ngày làm việc bận rộn, bạn xứng đáng có một chốn về thư thái — ngôi nhà thứ hai nhưng là ưu tiên hàng đầu.',
          buttonText: 'Tìm hiểu Nhà nghỉ cuối tuần',
        },
        'hybrid-home': {
          title: 'Nhà ở kết hợp khai thác',
          desc: 'Sống tại đô thị nhưng muốn sở hữu một không gian vùng ven vừa để nghỉ cuối tuần vừa cho thuê sinh lời gọn gàng.',
          buttonText: 'Tìm hiểu Nhà ở kết hợp',
        },
        adu: {
          title: 'Cabin độc lập (ADU)',
          desc: 'Cabin phụ linh hoạt làm phòng khách, studio làm việc hay căn lưu trú cho thuê — giúp khu đất của bạn sinh giá trị cao hơn.',
          buttonText: 'Tìm hiểu Cabin ADU',
        },
        'investment-property': {
          title: 'Bất động sản đầu tư',
          desc: 'Không chỉ là một ngôi nhà, mà là một chiến lược. Thiết kế và phát triển công trình xoay quanh bài toán dòng tiền ngay từ ngày đầu.',
          buttonText: 'Tìm hiểu BĐS đầu tư',
        },
        'micro-hospitality': {
          title: 'Lưu trú sinh thái',
          desc: 'Kỳ nghỉ đáng nhớ bắt đầu từ quỹ đất đúng và quy hoạch sắc sảo. TIE đồng hành từ thẩm định đất đến công trình vận hành hiệu quả.',
          buttonText: 'Tìm hiểu Lưu trú sinh thái',
        },
        'multi-gen-compound': {
          title: 'Tổ hợp đa thế hệ',
          desc: 'Không chỉ là một mái nhà, mà là quy hoạch khu đất cho sự gắn kết và di sản gia đình qua nhiều thế hệ.',
          buttonText: 'Tìm hiểu Tổ hợp đa thế hệ',
        },
      },
    },
    standards: {
      heading: 'Mọi hành trình khởi đầu từ Mẫu tiêu chuẩn...',
      subtitle:
        'Hơn cả bản vẽ mặt bằng, đó là những sản phẩm kiến trúc mô-đun — được tinh chỉnh cho địa hình thực tế, ngân sách rõ ràng và đời sống đương đại. TIE Standards kết hợp thẩm mỹ bền vững với chi tiết sẵn sàng thi công.',
      tagLabels: {
        'Sleeping Areas': 'Khu nghỉ ngơi',
        'Wet Room': 'Phòng tắm mở',
        '1 Bed': '1 Phòng ngủ',
        '1 Bath': '1 Phòng tắm',
        '2.5 Bed': '2,5 Phòng ngủ',
        '3 Bed': '3 Phòng ngủ',
        '2 Bath': '2 Phòng tắm',
        '2 Bed': '2 Phòng ngủ',
        '1.5 Bath': '1,5 Phòng tắm',
        '2.5 Bath': '2,5 Phòng tắm',
      },
    },
    realized: {
      headingLine1: '...và chúng tôi đồng hành',
      headingLine2: 'biến nơi đó thành của riêng bạn.',
      cta: 'Xem thêm dự án',
      projects: {
        'vn-quin-pavilion-ba-vi': {
          pills: ['Dogtrot', 'Ba Vì, Hà Nội', '300 m²', 'Lưu trú sinh thái'],
        },
        'vn-up-house-soc-son': {
          pills: ['Big L', 'Sóc Sơn, Hà Nội', '343 m²', 'Nhà ở kết hợp'],
        },
        'vn-bao-loc-house-lam-dong': {
          pills: ['ADU', 'Bảo Lộc, Lâm Đồng', '96 m²', 'Nhà khởi đầu'],
        },
      },
    },
    trust: {
      carouselTitle: 'Lắng nghe từ các chủ đầu tư...',
      testimonials: [
        {
          quote:
            'Trước khi chốt lô đất đồi tại Ba Vì, TIE đã phân tích độ dốc, độ phủ cây xanh và đường tiếp cận chỉ trong vài phút. Mô hình dự toán tiền thiết kế giúp chi phí thi công sát ngân sách dưới 4%.',
          author: 'Nguyễn Minh Tuấn',
          location: 'Ba Vì, Hà Nội',
          tag: 'Tham chiếu Quin Pavilion',
          image: '/vn-portfolio/vn-quin-pavilion-ba-vi/interior.jpg',
        },
        {
          quote:
            'Chúng tôi mong muốn một khu nghỉ dưỡng ít tác động giữa đồi thông Đà Lạt mà không phải đoán mò chi phí san nền hay thoát nước. Kết hợp dữ liệu GIS với mặt bằng mô-đun đã rút ngắn hàng tháng chuẩn bị.',
          author: 'Trần Lan Anh',
          location: 'Đà Lạt, Lâm Đồng',
          tag: 'Tham chiếu Komorebi Homestay',
          image: '/vn-portfolio/vn-komorebi-homestay-da-lat/interior.jpg',
        },
        {
          quote:
            'Đặt 3 thửa đất cao nguyên Bảo Lộc lên cùng bảng so sánh giúp quyết định trở nên rõ ràng tuyệt đối. Chúng tôi chọn được lô có vi khí hậu và hạ tầng tốt nhất, kịp khai trương đúng tiến độ.',
          author: 'Phạm Hoàng Nam',
          location: 'Bảo Lộc, Lâm Đồng',
          tag: 'Tham chiếu Bao Loc House',
          image: '/vn-portfolio/vn-bao-loc-house-lam-dong/interior.jpg',
        },
      ],
      kicker: 'Những con số thực chứng',
      stat1Label: 'feet vuông sàn nghỉ dưỡng đang triển khai thi công',
      stat2Label:
        'vùng cao nguyên, ven đô & ven biển Việt Nam được số hóa GIS cùng bộ đối chiếu quốc tế',
      stat3Label: 'Sai số chi phí xây dựng trung bình dưới 5% so với dự toán tiền thiết kế',
      stat4Label: 'Thửa đất vùng ven đã được phân tích & đánh giá',
    },
    narrative: {
      block1Title: 'Triển khai trên khắp cả nước',
      block1Body:
        'Chúng tôi tập trung kiến tạo công trình tại các vùng ven đô và cao nguyên giàu bản sắc. Từ Ba Vì, Sóc Sơn đến Đà Lạt, Bảo Lộc và các vùng biển đảo, TIE ứng dụng trí tuệ không gian để tạo nên những không gian nghỉ dưỡng bền vững theo thời gian.',
      block1Cta: 'Xem các dự án',
      block2TitleLine1: 'Quy trình xây dựng',
      block2TitleLine2: 'xoay quanh bạn',
      block2Body:
        'Chúng tôi đồng hành như người dẫn đường đáng tin cậy trên hành trình sở hữu công trình nghỉ dưỡng. Quy trình toàn diện vượt xa bản vẽ mặt bằng — điều phối nhịp nhàng từ ý tưởng ban đầu, thẩm định quỹ đất nguyên bản cho đến ngày bàn giao chìa khóa.',
      block2Cta: 'Quy trình thực hiện',
    },
    preFooter: {
      headline: 'Cùng tìm mảnh đất mà bạn hằng mơ ước',
      cta: 'Bắt đầu',
      illustrationAlt: 'Minh họa giấc mơ ngôi nhà giữa thiên nhiên',
    },
  },
};

export const PORTFOLIO_UI_I18N: Record<
  Locale,
  {
    pageTitle: string;
    introText: string;
    sortButton: string;
    sortAria: string;
    filterButton: string;
    loadMore: string;
    emptyTitle: string;
    emptyDesc: string;
    clearFilters: string;
    viewToggleAria: string;
    mapView: string;
    gridView: string;
    drawerAria: string;
    drawerClear: string;
    drawerCloseAria: string;
    drawerProjectsCount: (count: number) => string;
    explore: string;
    closePreviewAria: string;
    ctrlScrollHint: string;
    groupTitles: Record<string, string>;
    optionLabels: Record<string, string>;
  }
> = {
  en: {
    pageTitle: 'Portfolio — TIE',
    introText: 'Selected projects that met our clients lot conditions, lifestyle and budget.',
    sortButton: 'Sort',
    sortAria: 'Sort portfolio projects',
    filterButton: 'Filter',
    loadMore: 'Load More',
    emptyTitle: 'No matching projects found',
    emptyDesc: 'Try clearing or adjusting one or more filters to explore more realized TIE homes.',
    clearFilters: 'Clear Filters',
    viewToggleAria: 'Portfolio view mode',
    mapView: 'Map',
    gridView: 'Grid',
    drawerAria: 'Filter Portfolio Projects',
    drawerClear: 'Clear',
    drawerCloseAria: 'Close filter drawer',
    drawerProjectsCount: (count) => `${count} Projects`,
    explore: 'Explore',
    closePreviewAria: 'Close project preview',
    ctrlScrollHint: 'Use Ctrl + scroll to zoom the map',
    groupTitles: {
      housingSolution: 'Housing Solution',
      bedrooms: 'Bedrooms',
      bathrooms: 'Bathrooms',
      standards: 'Standards',
      area: 'Area',
      status: 'Status',
    },
    optionLabels: {},
  },
  vi: {
    pageTitle: 'Dự án Thực tế — TIE',
    introText:
      'Tuyển tập công trình nghỉ dưỡng được tối ưu theo địa hình thửa đất, phong cách sống và ngân sách đầu tư.',
    sortButton: 'Sắp xếp',
    sortAria: 'Sắp xếp danh sách dự án',
    filterButton: 'Bộ lọc',
    loadMore: 'Xem thêm dự án',
    emptyTitle: 'Không tìm thấy dự án phù hợp',
    emptyDesc:
      'Hãy xóa hoặc điều chỉnh một vài tiêu chí lọc để khám phá thêm các công trình của TIE.',
    clearFilters: 'Xóa bộ lọc',
    viewToggleAria: 'Chế độ hiển thị dự án',
    mapView: 'Bản đồ',
    gridView: 'Lưới',
    drawerAria: 'Lọc dự án thực tế',
    drawerClear: 'Xóa lọc',
    drawerCloseAria: 'Đóng bộ lọc dự án',
    drawerProjectsCount: (count) => `${count} Dự án`,
    explore: 'Khám phá',
    closePreviewAria: 'Đóng thẻ xem nhanh dự án',
    ctrlScrollHint: 'Giữ Ctrl + cuộn để phóng to bản đồ',
    groupTitles: {
      housingSolution: 'Giải pháp nhà ở',
      bedrooms: 'Số phòng ngủ',
      bathrooms: 'Số phòng tắm',
      standards: 'Mẫu tiêu chuẩn',
      area: 'Diện tích sàn',
      status: 'Trạng thái triển khai',
    },
    optionLabels: {
      ADU: 'Cabin ADU',
      'Starter Home': 'Nhà khởi đầu',
      'Forever Home': 'Nhà ở lâu dài',
      'Second Home': 'Nhà nghỉ cuối tuần',
      'Hybrid Home': 'Nhà ở kết hợp',
      'Investment Property': 'BĐS đầu tư',
      'Micro Hospitality': 'Lưu trú sinh thái',
      'Multi-Generational Compound': 'Tổ hợp đa thế hệ',
      Studio: 'Studio',
      '1 Bed': '1 Phòng ngủ',
      '2 Bed': '2 Phòng ngủ',
      '3 Bed': '3 Phòng ngủ',
      '4 Bed': '4 Phòng ngủ',
      '5 Bed': '5 Phòng ngủ',
      '6+ Bed': '6+ Phòng ngủ',
      '1 Bath': '1 Phòng tắm',
      '2 Bath': '2 Phòng tắm',
      '2.5 Bath': '2,5 Phòng tắm',
      '3 Bath': '3 Phòng tắm',
      '3.5 Bath': '3,5 Phòng tắm',
      '4 Bath': '4 Phòng tắm',
      '4+ Bath': '4+ Phòng tắm',
      Custom: 'Thiết kế riêng',
      '<500 Sqft': '< 46 m² (<500 Sqft)',
      '500 - 1,000 Sqft': '46–93 m² (500–1.000 Sqft)',
      '1,000-1,500 Sqft': '93–140 m² (1.000–1.500 Sqft)',
      '1,500-2,000 Sqft': '140–186 m² (1.500–2.000 Sqft)',
      '2,000-3,000 Sqft': '186–280 m² (2.000–3.000 Sqft)',
      '3,000+ Sqft': '> 280 m² (3.000+ Sqft)',
      'Design & Permitting': 'Thiết kế & Pháp lý',
      'In Construction': 'Đang thi công',
      Completed: 'Đã hoàn thiện',
    },
  },
};
