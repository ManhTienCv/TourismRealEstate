import type { AdminTabId } from '../api/types';
import type { AdminLocale } from './types';

export interface AdminDictionary {
  app: {
    verifyingTitle: string;
    verifyingMessage: string;
    signInTitle: string;
    forbiddenTitle: string;
    titlePrefix: string;
    overviewLoadError: string;
  };
  tabs: Record<AdminTabId, { label: string; title: string; subtitle: string }>;
  layout: {
    consoleSubtitle: string;
    navAria: string;
    openMenuAria: string;
    closeMenuAria: string;
    signOut: string;
    mlOnline: string;
    mlOffline: string;
    openWebGis: string;
    healthCardTitle: string;
    statusOnline: string;
    statusOffline: string;
    statusDegraded: string;
    newItemsAria: (count: number) => string;
  };
  login: {
    consoleTitle: string;
    siteLink: string;
    introPrefix: string;
    introSuffix: string;
    emailLabel: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    submitButton: string;
    missingCredentials: string;
    invalidCredentials: string;
    genericError: string;
    forbiddenBadge: string;
    forbiddenHeading: string;
    forbiddenSignedInAs: string;
    forbiddenWithRole: string;
    forbiddenOnlyAdmin: string;
    forbiddenRbacNotePrefix: string;
    forbiddenRbacNoteSuffix: string;
    openTieSite: string;
    signOutSwitch: string;
  };
  pagination: {
    showing: string;
    of: string;
    pageOf: (page: number, totalPages: number) => string;
    rowsPerPage: string;
    navAria: string;
    previous: string;
    next: string;
    items: Record<
      'leads' | 'estimates' | 'evaluations' | 'parcels' | 'translations' | 'items',
      string
    >;
  };
  grades: Record<string, string>;
  overview: {
    retry: string;
    standardsLabel: string;
    usersLabel: string;
    adminsLabel: string;
    clientsLabel: string;
    refreshTelemetry: string;
    kpiLeads: string;
    kpiLeadsSub: (quiz: number, contact: number, newsletter: number) => string;
    kpiEstimates: string;
    kpiEstimatesSub: (spacePlans: number) => string;
    kpiEvaluations: string;
    kpiEvaluationsSub: (ml: number, fallback: number) => string;
    kpiParcels: string;
    kpiParcelsSub: (portfolio: number, developments: number) => string;
    leadsByChannelTitle: string;
    leadsByChannelDesc: string;
    channelQuiz: string;
    channelContact: string;
    channelNewsletter: string;
    avgByRegionTitle: string;
    avgByRegionDesc: string;
    avgByRegionEmptyBefore: string;
    avgByRegionEmptyLink: string;
    avgByRegionEmptyAfter: string;
    healthTitle: string;
    healthDesc: string;
    dbTitle: string;
    dbConnected: string;
    dbDegraded: string;
    mlTitle: string;
    mlFallbackActive: string;
    mlOnline: string;
    mlOffline: string;
    mlRuns: (n: number) => string;
    fallbackRuns: (n: number) => string;
    recentLeadsTitle: string;
    recentEvaluationsTitle: string;
    viewAll: string;
    emptyLeads: string;
    emptyEvaluations: string;
    colType: string;
    colContact: string;
    colCreated: string;
    colReference: string;
    colParcel: string;
    colScore: string;
    colReport: string;
    openAction: string;
  };
  leads: {
    filters: Record<'ALL' | 'QUIZ' | 'CONTACT' | 'NEWSLETTER', string>;
    statusFilterAria: string;
    statusOptions: Record<'ALL' | 'NEW' | 'CONTACTED' | 'EVALUATING' | 'PROPOSAL_SENT' | 'CLOSED', string>;
    searchPlaceholder: string;
    filterBtn: string;
    exportCsv: string;
    loadError: string;
    exportError: string;
    saveError: string;
    savedNotice: string;
    colType: string;
    colStatus: string;
    colContact: string;
    colLocationPartner: string;
    colRefAccount: string;
    colSubmitted: string;
    colInspect: string;
    loading: string;
    empty: string;
    linkedPrefix: string;
    payloadBtn: string;
    modalTitle: string;
    closeModalAria: string;
    fullName: string;
    phoneRef: string;
    structuredSummaryTitle: string;
    crmSectionTitle: string;
    crmStatusLabel: string;
    crmAssigneeLabel: string;
    crmAssigneePlaceholder: string;
    crmNotesLabel: string;
    crmNotesPlaceholder: string;
    crmSaveBtn: string;
    crmSavingBtn: string;
    openWebGisBtn: string;
    capturedPayload: string;
    closeBtn: string;
  };
  estimates: {
    standardPlanLabel: string;
    allStandards: string;
    searchPlaceholder: string;
    filterBtn: string;
    exportCsv: string;
    loadError: string;
    exportError: string;
    colRefCode: string;
    colClient: string;
    colStandardUse: string;
    colGrandTotal: string;
    colCreated: string;
    colProForma: string;
    loading: string;
    empty: string;
    breakdownBtn: string;
    modalTitlePrefix: string;
    closeModalAria: string;
    standardPlan: string;
    landStatus: string;
    grandTotal: string;
    costBreakdownTitle: string;
    customOptionsTitle: string;
    closeBtn: string;
  };
  evaluations: {
    filterRegionAria: string;
    allRegions: string;
    filterEngineAria: string;
    allEngines: string;
    engineMl: string;
    engineFallback: string;
    filterGradeAria: string;
    allGrades: string;
    gradeOptions: Record<string, string>;
    searchPlaceholder: string;
    filterBtn: string;
    loadError: string;
    colRefCode: string;
    colParcelRegion: string;
    colSuitability: string;
    colEngine: string;
    colTopStandard: string;
    colEvaluated: string;
    colReport: string;
    loading: string;
    empty: string;
    badgeMl: string;
    badgeFallback: string;
    openReport: string;
  };
  parcels: {
    filterRegionAria: string;
    allRegions: string;
    includeCustom: string;
    searchPlaceholder: string;
    filterBtn: string;
    addParcelBtn: string;
    dismissNoticeAria: string;
    loadError: string;
    saveError: string;
    deleteError: string;
    invalidGeoJsonObject: string;
    invalidGeoJsonSyntax: string;
    updatedNotice: (code: string) => string;
    createdNotice: (code: string) => string;
    deletedNotice: (code: string) => string;
    colCodeName: string;
    colRegion: string;
    colAreaSlope: string;
    colNdviRoad: string;
    colPostGis: string;
    colEvals: string;
    colActions: string;
    loading: string;
    empty: string;
    roadPrefix: string;
    polygon4326: string;
    pointOnly: string;
    openWebGisTitle: string;
    editBtn: string;
    deleteBtn: string;
    modalEditAria: string;
    modalCreateAria: string;
    modalEditPrefix: string;
    modalCreateTitle: string;
    modalSubtitle: string;
    closeModalAria: string;
    group1Title: string;
    parcelCodeLabel: string;
    regionCodeLabel: string;
    areaLabel: string;
    titleLabel: string;
    titlePlaceholder: string;
    addressLabel: string;
    addressPlaceholder: string;
    group2Title: string;
    mapPickerHint: string;
    latLabel: string;
    lngLabel: string;
    group3Title: string;
    elevLabel: string;
    slopeLabel: string;
    aspectLabel: string;
    ndviLabel: string;
    mndwiLabel: string;
    group4Title: string;
    distRoadLabel: string;
    distPowerLabel: string;
    distWaterLabel: string;
    floodRiskLabel: string;
    customGeoJsonLabel: string;
    cancelBtn: string;
    saveBtn: string;
    deleteModalTitle: string;
    deleteConfirmBefore: string;
    deleteConfirmAfter: string;
    deleteLinkedGuard: (count: number) => string;
    confirmDeleteBtn: string;
  };
  translations: {
    kpiTotal: string;
    kpiTotalSub: (manual: number, ai: number) => string;
    kpiVerified: string;
    kpiVerifiedSub: string;
    kpiPendingUs: string;
    kpiPendingUsSub: (totalUs: number) => string;
    kpiProvider: string;
    kpiProviderSub: string;
    providerOffline: string;
    providerManual: string;
    providerGemini: string;
    dismissNoticeAria: string;
    loadError: string;
    detailLoadError: string;
    triggerError: string;
    saveError: string;
    deleteError: string;
    translatedNotice: (slug: string, locale: string, count: number) => string;
    savedNotice: (slug: string, locale: string) => string;
    deletedNotice: (slug: string, locale: string) => string;
    quickTranslateTitle: string;
    quickTranslateDesc: string;
    selectProjectLabel: string;
    targetLocaleLabel: string;
    forceOverwriteLabel: string;
    triggerBtn: string;
    translatingBtn: string;
    filterLocaleAria: string;
    allLocales: string;
    filterVerifiedAria: string;
    allStatuses: string;
    statusVerified: string;
    statusUnverified: string;
    filterProviderAria: string;
    allProviders: string;
    searchPlaceholder: string;
    filterBtn: string;
    colProject: string;
    colLocale: string;
    colProvider: string;
    colStatus: string;
    colStrings: string;
    colUpdated: string;
    colActions: string;
    loading: string;
    empty: string;
    openWebTitle: string;
    editBtn: string;
    deleteBtn: string;
    editorModalTitle: string;
    closeModalAria: string;
    loadingDetail: string;
    fieldTitle: string;
    fieldLocation: string;
    verifyCheckboxLabel: string;
    entriesCount: (count: number) => string;
    filterEntriesPlaceholder: string;
    noMatchingEntries: string;
    sourceColumnLabel: string;
    targetColumnLabel: string;
    safePatchHint: string;
    cancelBtn: string;
    saveBtn: string;
    deleteModalTitle: string;
    deleteConfirmBefore: string;
    deleteConfirmAfter: string;
    deleteVerifiedWarning: string;
    confirmDeleteBtn: string;
  };
}

export const ADMIN_I18N: Record<AdminLocale, AdminDictionary> = {
  vi: {
    app: {
      verifyingTitle: 'TIE Admin — Đang xác thực phiên',
      verifyingMessage: 'Đang xác thực phiên quản trị viên TIE...',
      signInTitle: 'TIE Admin — Đăng nhập',
      forbiddenTitle: 'TIE Admin — Giới hạn quyền truy cập (403)',
      titlePrefix: 'TIE Admin — ',
      overviewLoadError: 'Không thể tải dữ liệu tổng quan hệ thống.',
    },
    tabs: {
      overview: {
        label: 'Tổng quan',
        title: 'Tổng quan Vận hành',
        subtitle: 'Chỉ số KPI, phân bổ kênh khách hàng và trạng thái 3 tầng PostGIS / ML',
      },
      leads: {
        label: 'Khách hàng',
        title: 'Khách hàng & Liên hệ',
        subtitle: 'Hồ sơ khảo sát, yêu cầu đối tác và đăng ký bản tin kèm xuất CSV an toàn',
      },
      estimates: {
        label: 'Dự toán',
        title: 'Dự toán Pro-Forma',
        subtitle: 'Lịch sử dự toán chi phí xây dựng từ bộ cấu hình cùng xuất CSV',
      },
      evaluations: {
        label: 'Đánh giá AI',
        title: 'Lịch sử Đánh giá Đất AI',
        subtitle: 'Nhật ký chấm điểm khả thi thửa đất ML & SHAP theo vùng và hạng',
      },
      parcels: {
        label: 'Thửa đất',
        title: 'Quản lý Thửa đất PostGIS',
        subtitle: 'Quản trị danh mục thửa đất quy hoạch và đồng bộ hình học Point / Polygon WGS84',
      },
      translations: {
        label: 'Bản dịch',
        title: 'Quản trị Bản dịch 2 Chiều (VI ↔ EN)',
        subtitle: 'Kiểm soát cache PostgreSQL, kích hoạt dịch Gemini và duyệt câu chữ chuyên ngành',
      },
    },
    layout: {
      consoleSubtitle: 'Bảng điều hành',
      navAria: 'Điều hướng không gian quản trị',
      openMenuAria: 'Mở menu quản trị',
      closeMenuAria: 'Đóng menu quản trị',
      signOut: 'Đăng xuất',
      mlOnline: 'ML Trực tuyến',
      mlOffline: 'ML Ngoại tuyến',
      openWebGis: 'Mở WebGIS',
      healthCardTitle: 'Sức khỏe Hạ tầng',
      statusOnline: 'Trực tuyến',
      statusOffline: 'Ngoại tuyến',
      statusDegraded: 'Gián đoạn',
      newItemsAria: (count) => `${count} mục mới cần chú ý`,
    },
    login: {
      consoleTitle: 'Bảng điều hành',
      siteLink: 'Trang chính',
      introPrefix: 'Đăng nhập bằng tài khoản quyền ',
      introSuffix:
        ' để quản trị khách hàng, dự toán Pro-Forma, lịch sử đánh giá AI và danh mục thửa đất PostGIS.',
      emailLabel: 'Email quản trị viên',
      passwordLabel: 'Mật khẩu',
      passwordPlaceholder: 'Nhập mật khẩu quản trị viên',
      submitButton: 'Đăng nhập Bảng điều hành',
      missingCredentials: 'Vui lòng nhập đầy đủ email và mật khẩu quản trị viên.',
      invalidCredentials: 'Email hoặc mật khẩu chưa chính xác. Vui lòng kiểm tra lại.',
      genericError: 'Chưa thể đăng nhập lúc này. Vui lòng thử lại.',
      forbiddenBadge: '403 — Yêu cầu quyền Quản trị viên',
      forbiddenHeading: 'Khu vực quản trị giới hạn quyền',
      forbiddenSignedInAs: 'Bạn đang đăng nhập bằng tài khoản',
      forbiddenWithRole: 'với vai trò',
      forbiddenOnlyAdmin: 'Chỉ tài khoản có quyền ADMIN mới được phép vận hành hệ thống này.',
      forbiddenRbacNotePrefix: 'Cơ chế phân quyền RBAC được kiểm soát chặt ở cả ứng dụng Admin lẫn toàn bộ API ',
      forbiddenRbacNoteSuffix: '.',
      openTieSite: 'Mở trang TIE',
      signOutSwitch: 'Đăng xuất & đổi tài khoản',
    },
    pagination: {
      showing: 'Hiển thị',
      of: 'trong tổng',
      pageOf: (page, totalPages) => `(Trang ${page} / ${totalPages})`,
      rowsPerPage: 'Số dòng / trang:',
      navAria: 'Phân trang bảng dữ liệu',
      previous: 'Trước',
      next: 'Sau',
      items: {
        leads: 'hồ sơ',
        estimates: 'dự toán',
        evaluations: 'đánh giá',
        parcels: 'thửa đất',
        translations: 'bản dịch',
        items: 'bản ghi',
      },
    },
    grades: {
      A_EXCELLENT: 'Hạng A',
      B_GOOD: 'Hạng B',
      C_MODERATE_PREP: 'Hạng C',
      D_HIGH_RISK: 'Hạng D',
    },
    overview: {
      retry: 'Thử lại',
      standardsLabel: 'Mẫu tiêu chuẩn',
      usersLabel: 'Tài khoản',
      adminsLabel: 'Admin',
      clientsLabel: 'Khách hàng',
      refreshTelemetry: 'Làm mới dữ liệu',
      kpiLeads: 'Tổng khách hàng',
      kpiLeadsSub: (q, c, n) => `${q} Khảo sát · ${c} Liên hệ · ${n} Bản tin`,
      kpiEstimates: 'Dự toán Pro-Forma',
      kpiEstimatesSub: (sp) => `${sp} Bản vẽ Space Plans đã lưu`,
      kpiEvaluations: 'Đánh giá đất AI',
      kpiEvaluationsSub: (ml, fb) => `${ml} Lượt ML · ${fb} Dự phòng`,
      kpiParcels: 'Thửa đất quy hoạch GIS',
      kpiParcelsSub: (p, d) => `${p} Dự án · ${d} Cơ hội phát triển`,
      leadsByChannelTitle: 'Khách hàng theo kênh',
      leadsByChannelDesc: 'Phân bổ từ các phễu tiếp nhận trên website',
      channelQuiz: 'Khảo sát Bắt đầu (Quiz)',
      channelContact: 'Liên hệ & Đối tác',
      channelNewsletter: 'Đăng ký bản tin',
      avgByRegionTitle: 'Điểm khả thi TB theo vùng',
      avgByRegionDesc: 'Điểm AI trung bình (thang 0–100) theo từng khu vực',
      avgByRegionEmptyBefore: 'Chưa có lượt đánh giá đất nào được ghi nhận. Hãy chạy thử trên ',
      avgByRegionEmptyLink: 'Công cụ TIE WebGIS',
      avgByRegionEmptyAfter: ' để hiển thị thống kê vùng.',
      healthTitle: 'Sức khỏe Hạ tầng 3 Tầng',
      healthDesc: 'CSDL không gian PostgreSQL PostGIS & dịch vụ FastAPI ML',
      dbTitle: 'PostgreSQL + PostGIS',
      dbConnected: 'Đã kết nối',
      dbDegraded: 'Gián đoạn',
      mlTitle: 'Dịch vụ Python FastAPI ML',
      mlFallbackActive: 'Đang dùng chế độ dự phòng địa kỹ thuật',
      mlOnline: 'Trực tuyến',
      mlOffline: 'Ngoại tuyến',
      mlRuns: (n) => `Lượt chạy ML: ${n}`,
      fallbackRuns: (n) => `Lượt dự phòng: ${n}`,
      recentLeadsTitle: 'Khách hàng gần đây',
      recentEvaluationsTitle: 'Đánh giá AI gần đây',
      viewAll: 'Xem tất cả',
      emptyLeads: 'Chưa ghi nhận hồ sơ khách hàng nào.',
      emptyEvaluations: 'Chưa ghi nhận lượt đánh giá AI nào.',
      colType: 'Loại',
      colContact: 'Liên hệ',
      colCreated: 'Thời gian',
      colReference: 'Mã hồ sơ',
      colParcel: 'Thửa đất',
      colScore: 'Điểm & Hạng',
      colReport: 'Báo cáo',
      openAction: 'Mở',
    },
    leads: {
      filters: {
        ALL: 'Tất cả',
        QUIZ: 'Khảo sát',
        CONTACT: 'Liên hệ',
        NEWSLETTER: 'Bản tin',
      },
      statusFilterAria: 'Lọc theo trạng thái xử lý CRM',
      statusOptions: {
        ALL: 'Mọi trạng thái',
        NEW: 'Mới tiếp nhận',
        CONTACTED: 'Đã liên hệ',
        EVALUATING: 'Đang thẩm định đất',
        PROPOSAL_SENT: 'Đã gửi phương án',
        CLOSED: 'Hoàn tất',
      },
      searchPlaceholder: 'Tìm email, họ tên, khu vực...',
      filterBtn: 'Lọc',
      exportCsv: 'Xuất CSV',
      loadError: 'Không thể tải danh sách khách hàng.',
      exportError: 'Không thể xuất tệp CSV khách hàng.',
      saveError: 'Không thể cập nhật trạng thái CRM.',
      savedNotice: 'Đã lưu cập nhật trạng thái xử lý & ghi chú tư vấn viên.',
      colType: 'Kênh',
      colStatus: 'Trạng thái CRM',
      colContact: 'Liên hệ',
      colLocationPartner: 'Khu vực / Đối tác',
      colRefAccount: 'Mã hồ sơ / Tài khoản',
      colSubmitted: 'Ngày gửi',
      colInspect: 'Xử lý',
      loading: 'Đang tải danh sách khách hàng...',
      empty: 'Không có hồ sơ khách hàng nào khớp bộ lọc hiện tại.',
      linkedPrefix: 'Liên kết:',
      payloadBtn: 'Hồ sơ & CRM',
      modalTitle: 'Chi tiết hồ sơ & Xử lý Mini-CRM',
      closeModalAria: 'Đóng hộp thoại chi tiết',
      fullName: 'Họ và tên',
      phoneRef: 'Điện thoại / Mã hồ sơ',
      structuredSummaryTitle: '1. Tóm tắt nhu cầu khảo sát có cấu trúc',
      crmSectionTitle: '2. Bảng điều khiển xử lý Mini-CRM',
      crmStatusLabel: 'Trạng thái xử lý',
      crmAssigneeLabel: 'Người phụ trách',
      crmAssigneePlaceholder: 'VD: KTS. Trần Minh Khoa',
      crmNotesLabel: 'Ghi chú nội bộ tư vấn viên (chỉ hiển thị trong Admin)',
      crmNotesPlaceholder: 'Ghi nhận trao đổi, pháp lý đất, lịch khảo sát thực địa...',
      crmSaveBtn: 'Lưu cập nhật CRM',
      crmSavingBtn: 'Đang lưu...',
      openWebGisBtn: 'Mở WebGIS thẩm định theo hồ sơ khách',
      capturedPayload: '3. Dữ liệu JSON gốc (kiểm tra kỹ thuật)',
      closeBtn: 'Đóng',
    },
    estimates: {
      standardPlanLabel: 'Mẫu tiêu chuẩn:',
      allStandards: 'Tất cả mẫu nhà',
      searchPlaceholder: 'Tìm mã hồ sơ, tên khách, email...',
      filterBtn: 'Lọc',
      exportCsv: 'Xuất CSV',
      loadError: 'Không thể tải danh sách dự toán.',
      exportError: 'Không thể xuất tệp CSV dự toán.',
      colRefCode: 'Mã dự toán',
      colClient: 'Khách hàng',
      colStandardUse: 'Mẫu nhà & Mục đích',
      colGrandTotal: 'Tổng dự toán',
      colCreated: 'Ngày tạo',
      colProForma: 'Chi tiết',
      loading: 'Đang tải danh sách dự toán Pro-Forma...',
      empty: 'Không có bản dự toán nào khớp bộ lọc hiện tại.',
      breakdownBtn: 'Bóc tách',
      modalTitlePrefix: 'Dự toán',
      closeModalAria: 'Đóng hộp thoại dự toán',
      standardPlan: 'Mẫu tiêu chuẩn',
      landStatus: 'Tình trạng đất',
      grandTotal: 'Tổng chi phí',
      costBreakdownTitle: 'Bảng bóc tách chi phí Pro-Forma',
      customOptionsTitle: 'Tùy chọn cấu hình bổ sung',
      closeBtn: 'Đóng',
    },
    evaluations: {
      filterRegionAria: 'Lọc theo khu vực',
      allRegions: 'Tất cả khu vực',
      filterEngineAria: 'Lọc theo động cơ ML',
      allEngines: 'Tất cả mô hình',
      engineMl: 'ML LightGBM + GBR',
      engineFallback: 'Dự phòng địa kỹ thuật',
      filterGradeAria: 'Lọc theo hạng đất',
      allGrades: 'Tất cả xếp hạng',
      gradeOptions: {
        A_EXCELLENT: 'Hạng A — Rất khả thi',
        B_GOOD: 'Hạng B — Khả thi tốt',
        C_MODERATE_PREP: 'Hạng C — Cần xử lý mặt bằng',
        D_HIGH_RISK: 'Hạng D — Rủi ro kỹ thuật cao',
      },
      searchPlaceholder: 'Tìm mã hồ sơ hoặc mã thửa đất...',
      filterBtn: 'Lọc',
      loadError: 'Không thể tải lịch sử đánh giá AI.',
      colRefCode: 'Mã hồ sơ',
      colParcelRegion: 'Thửa đất & Khu vực',
      colSuitability: 'Điểm khả thi',
      colEngine: 'Mô hình',
      colTopStandard: 'Mẫu đề xuất & Chi phí',
      colEvaluated: 'Thời điểm',
      colReport: 'Báo cáo WebGIS',
      loading: 'Đang tải lịch sử đánh giá đất AI...',
      empty: 'Không có lượt đánh giá AI nào khớp bộ lọc hiện tại.',
      badgeMl: 'Học máy ML',
      badgeFallback: 'Dự phòng',
      openReport: 'Mở báo cáo',
    },
    parcels: {
      filterRegionAria: 'Lọc thửa đất theo khu vực',
      allRegions: 'Tất cả khu vực',
      includeCustom: 'Bao gồm ghim tự chọn (custom)',
      searchPlaceholder: 'Tìm mã thửa đất hoặc tên tiếng Việt...',
      filterBtn: 'Lọc',
      addParcelBtn: 'Thêm thửa đất',
      dismissNoticeAria: 'Ẩn thông báo',
      loadError: 'Không thể tải danh sách thửa đất PostGIS.',
      saveError: 'Không thể lưu thửa đất.',
      deleteError: 'Không thể xóa thửa đất.',
      invalidGeoJsonObject: 'boundaryGeoJson tùy chỉnh phải là đối tượng GeoJSON Polygon hợp lệ.',
      invalidGeoJsonSyntax: 'Cú pháp JSON ở trường boundaryGeoJson không hợp lệ.',
      updatedNotice: (code) => `Đã cập nhật thửa đất ${code} và đồng bộ lại hình học PostGIS.`,
      createdNotice: (code) => `Đã tạo mới thửa đất ${code} kèm tọa độ Point & Polygon PostGIS.`,
      deletedNotice: (code) => `Đã xóa thửa đất ${code} khỏi danh mục.`,
      colCodeName: 'Mã & Tên thửa đất',
      colRegion: 'Khu vực',
      colAreaSlope: 'Diện tích / Độ dốc',
      colNdviRoad: 'NDVI / Đường bộ',
      colPostGis: 'PostGIS WGS84',
      colEvals: 'Lượt chấm',
      colActions: 'Thao tác',
      loading: 'Đang tải dữ liệu thửa đất PostGIS...',
      empty: 'Không có thửa đất nào khớp bộ lọc hiện tại.',
      roadPrefix: 'Đường',
      polygon4326: 'Đa giác 4326',
      pointOnly: 'Chỉ điểm tọa độ',
      openWebGisTitle: 'Mở trên bản đồ WebGIS',
      editBtn: 'Sửa',
      deleteBtn: 'Xóa',
      modalEditAria: 'Chỉnh sửa thửa đất',
      modalCreateAria: 'Thêm thửa đất mới',
      modalEditPrefix: 'Chỉnh sửa thửa đất:',
      modalCreateTitle: 'Thêm thửa đất quy hoạch mới',
      modalSubtitle: 'Cập nhật nguyên tử điểm tọa độ Point & đa giác Polygon WGS84 cho PostGIS WebGIS.',
      closeModalAria: 'Đóng biểu mẫu thửa đất',
      group1Title: '1. Định danh & Khu vực thửa đất',
      parcelCodeLabel: 'Mã thửa đất *',
      regionCodeLabel: 'Mã khu vực *',
      areaLabel: 'Diện tích (m²) *',
      titleLabel: 'Tên thửa đất *',
      titlePlaceholder: 'Đồi thông Yên Bài — Lô mở rộng 99',
      addressLabel: 'Địa chỉ / Địa danh',
      addressPlaceholder: 'Yên Bài, Ba Vì, Hà Nội',
      group2Title: '2. Chọn tọa độ trên bản đồ',
      mapPickerHint: 'Nhấp trên bản đồ để đặt tọa độ WGS84 & xem trước đa giác',
      latLabel: 'Vĩ độ Latitude (WGS84) *',
      lngLabel: 'Kinh độ Longitude (WGS84) *',
      group3Title: '3. Địa hình DEM & Viễn thám Sentinel-2',
      elevLabel: 'Cao độ (m) *',
      slopeLabel: 'Độ dốc (độ) *',
      aspectLabel: 'Hướng dốc (độ)',
      ndviLabel: 'NDVI (-1..1) *',
      mndwiLabel: 'MNDWI (-1..1) *',
      group4Title: '4. Hạ tầng tiếp cận & Rủi ro',
      distRoadLabel: 'Cách đường bộ (m) *',
      distPowerLabel: 'Cách lưới điện (m) *',
      distWaterLabel: 'Cách nguồn nước (m)',
      floodRiskLabel: 'Rủi ro ngập (0..1) *',
      customGeoJsonLabel:
        'GeoJSON Polygon tùy chỉnh (để trống để tự động tạo đa giác từ diện tích và tâm lô)',
      cancelBtn: 'Hủy',
      saveBtn: 'Lưu thửa đất',
      deleteModalTitle: 'Xóa thửa đất quy hoạch',
      deleteConfirmBefore: 'Bạn có chắc chắn muốn xóa vĩnh viễn thửa đất',
      deleteConfirmAfter: '?',
      deleteLinkedGuard: (count) =>
        `Thửa đất này hiện đang có ${count} báo cáo đánh giá AI liên kết. Hệ thống bảo vệ toàn vẹn dữ liệu bằng mã lỗi 409 Conflict.`,
      confirmDeleteBtn: 'Xác nhận xóa',
    },
    translations: {
      kpiTotal: 'Tổng bản dịch trong CSDL',
      kpiTotalSub: (manual, ai) => `${manual} biên tập tay · ${ai} cache Gemini`,
      kpiVerified: 'Đã duyệt (Verified)',
      kpiVerifiedSub: 'Khóa an toàn, máy dịch không tự ghi đè',
      kpiPendingUs: 'Dự án Mỹ chưa có bản VI',
      kpiPendingUsSub: (totalUs) => `Trên tổng ${totalUs} dự án đối chứng Mỹ có trang chi tiết`,
      kpiProvider: 'Trạng thái bộ dịch',
      kpiProviderSub: 'Đọc cache PostgreSQL < 5 ms kể cả khi offline',
      providerOffline: 'Ngoại tuyến (Chỉ đọc DB)',
      providerManual: 'Biên tập tay',
      providerGemini: 'Gemini AI',
      dismissNoticeAria: 'Đóng thông báo',
      loadError: 'Không thể tải danh sách bản dịch.',
      detailLoadError: 'Không thể tải chi tiết các câu dịch.',
      triggerError: 'Không thể kích hoạt dịch tự động lúc này.',
      saveError: 'Không thể lưu chỉnh sửa bản dịch.',
      deleteError: 'Không thể xóa bản ghi dịch.',
      translatedNotice: (slug, loc, count) =>
        `Đã dịch tự động ${slug} sang ${loc} (${count} chuỗi) và lưu vào PostgreSQL.`,
      savedNotice: (slug, loc) => `Đã lưu chỉnh sửa và cập nhật trạng thái cho ${slug} (${loc}).`,
      deletedNotice: (slug, loc) => `Đã xóa bản cache dịch của ${slug} (${loc}).`,
      quickTranslateTitle: 'Dịch tự động 2 chiều (VI ↔ EN)',
      quickTranslateDesc: 'Dịch 1 lần qua Glossary kiến trúc và lưu vĩnh viễn vào PostgreSQL',
      selectProjectLabel: 'Chọn dự án Portfolio',
      targetLocaleLabel: 'Ngôn ngữ đích',
      forceOverwriteLabel: 'Cho phép ghi đè bản đã duyệt (is_verified = true)',
      triggerBtn: 'Dịch tự động',
      translatingBtn: 'Đang dịch...',
      filterLocaleAria: 'Lọc theo ngôn ngữ đích',
      allLocales: 'Tất cả ngôn ngữ',
      filterVerifiedAria: 'Lọc theo trạng thái duyệt',
      allStatuses: 'Mọi trạng thái',
      statusVerified: 'Đã duyệt',
      statusUnverified: 'Máy dịch (Chờ duyệt)',
      filterProviderAria: 'Lọc theo nguồn dịch',
      allProviders: 'Mọi nguồn',
      searchPlaceholder: 'Tìm theo slug hoặc tên mô hình...',
      filterBtn: 'Lọc',
      colProject: 'Công trình & Slug',
      colLocale: 'Chiều dịch',
      colProvider: 'Nguồn / Mô hình',
      colStatus: 'Trạng thái',
      colStrings: 'Số chuỗi',
      colUpdated: 'Cập nhật',
      colActions: 'Thao tác',
      loading: 'Đang tải danh sách bản dịch từ PostgreSQL...',
      empty: 'Không có bản dịch nào khớp bộ lọc hiện tại.',
      openWebTitle: 'Mở trang chi tiết trên TIE Web',
      editBtn: 'Sửa & Duyệt',
      deleteBtn: 'Xóa',
      editorModalTitle: 'Chỉnh sửa & Duyệt bản dịch',
      closeModalAria: 'Đóng hộp thoại',
      loadingDetail: 'Đang tải cặp câu gốc và bản dịch...',
      fieldTitle: 'Tiêu đề hiển thị',
      fieldLocation: 'Địa điểm hiển thị',
      verifyCheckboxLabel: 'Đánh dấu Đã duyệt (is_verified = true — khóa chống máy dịch ghi đè)',
      entriesCount: (count) => `${count} cặp chuỗi văn bản`,
      filterEntriesPlaceholder: 'Lọc nhanh theo từ khóa trong câu gốc hoặc bản dịch...',
      noMatchingEntries: 'Không có đoạn văn bản nào khớp từ khóa lọc.',
      sourceColumnLabel: 'Bản gốc',
      targetColumnLabel: 'Bản dịch',
      safePatchHint: 'Chỉ cập nhật chuỗi văn bản; ảnh, video, tọa độ và liên kết được bảo toàn 100%.',
      cancelBtn: 'Hủy',
      saveBtn: 'Lưu bản dịch',
      deleteModalTitle: 'Xóa bản dịch khỏi PostgreSQL',
      deleteConfirmBefore: 'Bạn có chắc chắn muốn xóa bản dịch của',
      deleteConfirmAfter: '?',
      deleteVerifiedWarning:
        'Cảnh báo: Đây là bản dịch biên tập tay (manual) hoặc đã được duyệt khóa (is_verified = true). Xóa bản ghi này có thể làm mất nội dung đã chuẩn hóa cho dự án!',
      confirmDeleteBtn: 'Xác nhận xóa',
    },
  },
  en: {
    app: {
      verifyingTitle: 'TIE Admin — Verifying Session',
      verifyingMessage: 'Verifying TIE administrator session...',
      signInTitle: 'TIE Admin — Sign In',
      forbiddenTitle: 'TIE Admin — Access Restricted (403)',
      titlePrefix: 'TIE Admin — ',
      overviewLoadError: 'Failed to load admin overview.',
    },
    tabs: {
      overview: {
        label: 'Overview',
        title: 'Operations Overview',
        subtitle: 'Live KPIs, conversion funnels, and 3-tier PostGIS / ML telemetry',
      },
      leads: {
        label: 'Leads',
        title: 'Leads & Submissions',
        subtitle: 'Onboarding quiz, partner inquiries, newsletter signups & safe CSV export',
      },
      estimates: {
        label: 'Estimates',
        title: 'Pro-Forma Estimates',
        subtitle: 'Client build cost pro-formas generated via Configurator & CSV export',
      },
      evaluations: {
        label: 'Evaluations',
        title: 'AI Land Evaluations',
        subtitle: 'ML & SHAP suitability assessment audit log across regions and grades',
      },
      parcels: {
        label: 'Land Parcels',
        title: 'GIS Land Parcels',
        subtitle: 'Catalog parcel CRUD with atomic PostGIS WGS84 Point & Polygon sync',
      },
      translations: {
        label: 'Translations',
        title: 'Two-Way Content Translations (VI ↔ EN)',
        subtitle: 'Manage PostgreSQL translation cache, run Gemini translation & verify copy',
      },
    },
    layout: {
      consoleSubtitle: 'Operations Console',
      navAria: 'Admin workspace navigation',
      openMenuAria: 'Open navigation menu',
      closeMenuAria: 'Close navigation menu',
      signOut: 'Sign Out',
      mlOnline: 'ML Online',
      mlOffline: 'ML Offline',
      openWebGis: 'Open WebGIS',
      healthCardTitle: 'System Health',
      statusOnline: 'Online',
      statusOffline: 'Offline',
      statusDegraded: 'Degraded',
      newItemsAria: (count) => `${count} new or pending items`,
    },
    login: {
      consoleTitle: 'Operations Console',
      siteLink: 'Site',
      introPrefix: 'Sign in with an ',
      introSuffix:
        ' account to manage leads, Pro-Forma estimates, AI land evaluations, and PostGIS catalog parcels.',
      emailLabel: 'Admin Email',
      passwordLabel: 'Password',
      passwordPlaceholder: 'Enter administrator password',
      submitButton: 'Sign In to Operations Console',
      missingCredentials: 'Please enter both your administrator email and password.',
      invalidCredentials: 'Invalid email or password. Please verify your credentials.',
      genericError: 'Unable to sign in right now.',
      forbiddenBadge: '403 — Admin Access Required',
      forbiddenHeading: 'Restricted Operations Console',
      forbiddenSignedInAs: 'You are signed in as',
      forbiddenWithRole: 'with role',
      forbiddenOnlyAdmin: 'Only accounts holding the ADMIN role can operate this workspace.',
      forbiddenRbacNotePrefix: 'Strict RBAC is enforced on both this standalone Admin app and every ',
      forbiddenRbacNoteSuffix: ' endpoint.',
      openTieSite: 'Open TIE Site',
      signOutSwitch: 'Sign Out & Switch Account',
    },
    pagination: {
      showing: 'Showing',
      of: 'of',
      pageOf: (page, totalPages) => `(Page ${page} of ${totalPages})`,
      rowsPerPage: 'Rows per page:',
      navAria: 'Table pagination',
      previous: 'Previous',
      next: 'Next',
      items: {
        leads: 'leads',
        estimates: 'estimates',
        evaluations: 'evaluations',
        parcels: 'parcels',
        translations: 'translations',
        items: 'items',
      },
    },
    grades: {
      A_EXCELLENT: 'Grade A',
      B_GOOD: 'Grade B',
      C_MODERATE_PREP: 'Grade C',
      D_HIGH_RISK: 'Grade D',
    },
    overview: {
      retry: 'Retry',
      standardsLabel: 'Standards',
      usersLabel: 'Users',
      adminsLabel: 'Admin',
      clientsLabel: 'Client',
      refreshTelemetry: 'Refresh Telemetry',
      kpiLeads: 'Total Leads',
      kpiLeadsSub: (q, c, n) => `${q} Quiz · ${c} Contact · ${n} News`,
      kpiEstimates: 'Pro-Forma Estimates',
      kpiEstimatesSub: (sp) => `${sp} Saved Space Plans`,
      kpiEvaluations: 'AI Land Evaluations',
      kpiEvaluationsSub: (ml, fb) => `${ml} ML LightGBM · ${fb} Fallback`,
      kpiParcels: 'Catalog GIS Parcels',
      kpiParcelsSub: (p, d) => `${p} Portfolio · ${d} Developments`,
      leadsByChannelTitle: 'Leads by Channel',
      leadsByChannelDesc: 'Distribution across public conversion funnels',
      channelQuiz: 'Onboarding Quiz',
      channelContact: 'Contact & Partner',
      channelNewsletter: 'Newsletter',
      avgByRegionTitle: 'Average Suitability by Region',
      avgByRegionDesc: 'Mean AI suitability score (0–100) per corridor',
      avgByRegionEmptyBefore: 'No land evaluations recorded yet. Run an assessment on ',
      avgByRegionEmptyLink: 'TIE WebGIS Evaluator',
      avgByRegionEmptyAfter: ' to populate regional averages.',
      healthTitle: 'Live 3-Tier Health',
      healthDesc: 'PostgreSQL PostGIS spatial DB & FastAPI ML microservice',
      dbTitle: 'PostgreSQL + PostGIS',
      dbConnected: 'Connected',
      dbDegraded: 'Degraded',
      mlTitle: 'Python FastAPI ML Engine',
      mlFallbackActive: 'Deterministic Fallback active',
      mlOnline: 'Online',
      mlOffline: 'Offline',
      mlRuns: (n) => `ML LightGBM Runs: ${n}`,
      fallbackRuns: (n) => `Fallback Runs: ${n}`,
      recentLeadsTitle: 'Recent Leads',
      recentEvaluationsTitle: 'Recent AI Evaluations',
      viewAll: 'View All',
      emptyLeads: 'No lead submissions recorded yet.',
      emptyEvaluations: 'No AI land evaluations recorded yet.',
      colType: 'Type',
      colContact: 'Contact',
      colCreated: 'Created',
      colReference: 'Reference',
      colParcel: 'Parcel',
      colScore: 'Score',
      colReport: 'Report',
      openAction: 'Open',
    },
    leads: {
      filters: {
        ALL: 'ALL',
        QUIZ: 'QUIZ',
        CONTACT: 'CONTACT',
        NEWSLETTER: 'NEWSLETTER',
      },
      statusFilterAria: 'Filter by CRM status',
      statusOptions: {
        ALL: 'All Statuses',
        NEW: 'New',
        CONTACTED: 'Contacted',
        EVALUATING: 'Evaluating Site',
        PROPOSAL_SENT: 'Proposal Sent',
        CLOSED: 'Closed',
      },
      searchPlaceholder: 'Search email, name, location...',
      filterBtn: 'Filter',
      exportCsv: 'Export CSV',
      loadError: 'Failed to load leads.',
      exportError: 'Failed to export leads CSV.',
      saveError: 'Failed to update CRM lead status.',
      savedNotice: 'Saved CRM status and advisor notes.',
      colType: 'Type',
      colStatus: 'CRM Status',
      colContact: 'Contact',
      colLocationPartner: 'Location / Partner',
      colRefAccount: 'Ref / Account',
      colSubmitted: 'Submitted',
      colInspect: 'Manage',
      loading: 'Loading lead submissions...',
      empty: 'No lead submissions match the current filter.',
      linkedPrefix: 'Linked:',
      payloadBtn: 'Manage CRM',
      modalTitle: 'Lead Brief & Mini-CRM Workspace',
      closeModalAria: 'Close detail dialog',
      fullName: 'Full Name',
      phoneRef: 'Phone / Reference',
      structuredSummaryTitle: '1. Structured Client Brief Summary',
      crmSectionTitle: '2. Advisor Mini-CRM Controls',
      crmStatusLabel: 'Processing Status',
      crmAssigneeLabel: 'Assigned Advisor',
      crmAssigneePlaceholder: 'e.g. Arch. Minh Khoa',
      crmNotesLabel: 'Internal Advisor Notes (Admin-only)',
      crmNotesPlaceholder: 'Call log, zoning notes, site visit schedule...',
      crmSaveBtn: 'Save CRM Update',
      crmSavingBtn: 'Saving...',
      openWebGisBtn: 'Open WebGIS Evaluator for Brief',
      capturedPayload: '3. Raw JSON Payload (Technical)',
      closeBtn: 'Close',
    },
    estimates: {
      standardPlanLabel: 'Standard Plan:',
      allStandards: 'All Standards',
      searchPlaceholder: 'Search ref code, client, email...',
      filterBtn: 'Filter',
      exportCsv: 'Export CSV',
      loadError: 'Failed to load project estimates.',
      exportError: 'Failed to export estimates CSV.',
      colRefCode: 'Ref Code',
      colClient: 'Client',
      colStandardUse: 'Standard & Use',
      colGrandTotal: 'Grand Total',
      colCreated: 'Created',
      colProForma: 'Pro-Forma',
      loading: 'Loading project estimates...',
      empty: 'No project estimates match the current filter.',
      breakdownBtn: 'Breakdown',
      modalTitlePrefix: 'Estimate',
      closeModalAria: 'Close breakdown modal',
      standardPlan: 'Standard Plan',
      landStatus: 'Land Status',
      grandTotal: 'Grand Total',
      costBreakdownTitle: 'Pro-Forma Cost Breakdown',
      customOptionsTitle: 'Custom Configurator Options',
      closeBtn: 'Close',
    },
    evaluations: {
      filterRegionAria: 'Filter by region',
      allRegions: 'All Regions',
      filterEngineAria: 'Filter by engine mode',
      allEngines: 'All Engines',
      engineMl: 'ML LightGBM + GBR',
      engineFallback: 'Geotech Fallback',
      filterGradeAria: 'Filter by grade',
      allGrades: 'All Grades',
      gradeOptions: {
        A_EXCELLENT: 'Grade A — Excellent',
        B_GOOD: 'Grade B — Good',
        C_MODERATE_PREP: 'Grade C — Moderate Prep',
        D_HIGH_RISK: 'Grade D — High Risk',
      },
      searchPlaceholder: 'Search ref code or parcel...',
      filterBtn: 'Filter',
      loadError: 'Failed to load AI land evaluations.',
      colRefCode: 'Ref Code',
      colParcelRegion: 'Parcel & Region',
      colSuitability: 'Suitability',
      colEngine: 'Engine',
      colTopStandard: 'Top Standard & Est.',
      colEvaluated: 'Evaluated',
      colReport: 'WebGIS Report',
      loading: 'Loading AI evaluation history...',
      empty: 'No AI land evaluations match the current filter.',
      badgeMl: 'ML Random Forest',
      badgeFallback: 'Fallback',
      openReport: 'Open Report',
    },
    parcels: {
      filterRegionAria: 'Filter parcels by region',
      allRegions: 'All Regions',
      includeCustom: 'Include custom ad-hoc pins',
      searchPlaceholder: 'Search code or Vietnamese title...',
      filterBtn: 'Filter',
      addParcelBtn: 'Add Land Parcel',
      dismissNoticeAria: 'Dismiss notification',
      loadError: 'Failed to load GIS land parcels.',
      saveError: 'Failed to save land parcel.',
      deleteError: 'Failed to delete land parcel.',
      invalidGeoJsonObject: 'Custom boundaryGeoJson must be a valid GeoJSON Polygon object.',
      invalidGeoJsonSyntax: 'Invalid JSON syntax in Custom boundaryGeoJson field.',
      updatedNotice: (code) => `Updated parcel ${code} and resynchronized PostGIS geometry.`,
      createdNotice: (code) => `Created catalog parcel ${code} with PostGIS Point & Polygon.`,
      deletedNotice: (code) => `Deleted catalog parcel ${code}.`,
      colCodeName: 'Parcel Code & Name',
      colRegion: 'Region',
      colAreaSlope: 'Area / Slope',
      colNdviRoad: 'NDVI / Road',
      colPostGis: 'PostGIS WGS84',
      colEvals: 'Evals',
      colActions: 'Actions',
      loading: 'Loading PostGIS land parcels...',
      empty: 'No land parcels match the current filter.',
      roadPrefix: 'Road',
      polygon4326: 'Polygon 4326',
      pointOnly: 'Point Only',
      openWebGisTitle: 'Open in WebGIS Evaluator',
      editBtn: 'Edit',
      deleteBtn: 'Delete',
      modalEditAria: 'Edit Land Parcel',
      modalCreateAria: 'Create Land Parcel',
      modalEditPrefix: 'Edit Parcel:',
      modalCreateTitle: 'Create Land Parcel',
      modalSubtitle: 'Atomically updates PostGIS WGS84 Point & Polygon geometry for WebGIS.',
      closeModalAria: 'Close modal',
      group1Title: '1. Parcel Identity & Region',
      parcelCodeLabel: 'Parcel Code *',
      regionCodeLabel: 'Region Code *',
      areaLabel: 'Area (m²) *',
      titleLabel: 'Parcel Title *',
      titlePlaceholder: 'Đồi thông Yên Bài — Lô mở rộng 99',
      addressLabel: 'Address / Locality',
      addressPlaceholder: 'Yên Bài, Ba Vì, Hà Nội',
      group2Title: '2. Map Coordinates Picker',
      mapPickerHint: 'Click map to place WGS84 Point & Polygon preview',
      latLabel: 'Latitude (WGS84) *',
      lngLabel: 'Longitude (WGS84) *',
      group3Title: '3. Terrain DEM & Remote Sensing',
      elevLabel: 'Elevation (m) *',
      slopeLabel: 'Slope (deg) *',
      aspectLabel: 'Aspect (deg)',
      ndviLabel: 'NDVI (-1..1) *',
      mndwiLabel: 'MNDWI (-1..1) *',
      group4Title: '4. Infrastructure & Risk',
      distRoadLabel: 'Dist. to Road (m) *',
      distPowerLabel: 'Dist. to Power (m) *',
      distWaterLabel: 'Dist. to Water (m)',
      floodRiskLabel: 'Flood Risk (0..1) *',
      customGeoJsonLabel:
        'Optional Custom GeoJSON Polygon (leave blank to auto-generate from area & center)',
      cancelBtn: 'Cancel',
      saveBtn: 'Save Parcel',
      deleteModalTitle: 'Delete Land Parcel',
      deleteConfirmBefore: 'Are you sure you want to permanently remove',
      deleteConfirmAfter: '?',
      deleteLinkedGuard: (count) =>
        `This parcel currently has ${count} linked AI evaluation report(s). The backend protects referenced parcels with a 409 Conflict guard.`,
      confirmDeleteBtn: 'Confirm Delete',
    },
    translations: {
      kpiTotal: 'Cached Translations',
      kpiTotalSub: (manual, ai) => `${manual} curated manual · ${ai} Gemini cached`,
      kpiVerified: 'Verified (Locked)',
      kpiVerifiedSub: 'Protected against accidental AI overwrite',
      kpiPendingUs: 'US Projects Pending VI',
      kpiPendingUsSub: (totalUs) => `Out of ${totalUs} visible US benchmark projects`,
      kpiProvider: 'Translation Engine',
      kpiProviderSub: 'PostgreSQL cache reads < 5 ms even offline',
      providerOffline: 'Offline (DB Cache Only)',
      providerManual: 'Manual Curated',
      providerGemini: 'Gemini AI',
      dismissNoticeAria: 'Dismiss notification',
      loadError: 'Failed to load content translations.',
      detailLoadError: 'Failed to load translation string pairs.',
      triggerError: 'Failed to trigger automatic translation.',
      saveError: 'Failed to save translation changes.',
      deleteError: 'Failed to delete translation record.',
      translatedNotice: (slug, loc, count) =>
        `Translated ${slug} to ${loc} (${count} strings) and cached in PostgreSQL.`,
      savedNotice: (slug, loc) => `Saved edits and verification status for ${slug} (${loc}).`,
      deletedNotice: (slug, loc) => `Deleted cached translation for ${slug} (${loc}).`,
      quickTranslateTitle: 'Two-Way Auto Translate (VI ↔ EN)',
      quickTranslateDesc: 'Runs once with architecture Glossary and caches permanently in PostgreSQL',
      selectProjectLabel: 'Select Portfolio Project',
      targetLocaleLabel: 'Target Locale',
      forceOverwriteLabel: 'Allow overwriting verified translation (is_verified = true)',
      triggerBtn: 'Auto Translate',
      translatingBtn: 'Translating...',
      filterLocaleAria: 'Filter by target locale',
      allLocales: 'All Locales',
      filterVerifiedAria: 'Filter by verification status',
      allStatuses: 'All Statuses',
      statusVerified: 'Verified',
      statusUnverified: 'AI Cached (Unverified)',
      filterProviderAria: 'Filter by provider',
      allProviders: 'All Providers',
      searchPlaceholder: 'Search by slug or model name...',
      filterBtn: 'Filter',
      colProject: 'Project & Slug',
      colLocale: 'Direction',
      colProvider: 'Provider / Model',
      colStatus: 'Status',
      colStrings: 'Strings',
      colUpdated: 'Updated',
      colActions: 'Actions',
      loading: 'Loading PostgreSQL translations...',
      empty: 'No translations match the current filter.',
      openWebTitle: 'Open detail page on TIE Web',
      editBtn: 'Edit & Verify',
      deleteBtn: 'Delete',
      editorModalTitle: 'Edit & Verify Translation',
      closeModalAria: 'Close modal',
      loadingDetail: 'Loading paired source & translated strings...',
      fieldTitle: 'Localized Title',
      fieldLocation: 'Localized Location',
      verifyCheckboxLabel: 'Mark as Verified (is_verified = true — blocks auto overwrite)',
      entriesCount: (count) => `${count} text string pairs`,
      filterEntriesPlaceholder: 'Filter source or translated strings...',
      noMatchingEntries: 'No text entries match your filter.',
      sourceColumnLabel: 'Source',
      targetColumnLabel: 'Translated',
      safePatchHint: 'Text strings only; media assets, coordinates, and links are preserved 100%.',
      cancelBtn: 'Cancel',
      saveBtn: 'Save Translation',
      deleteModalTitle: 'Delete Cached Translation',
      deleteConfirmBefore: 'Are you sure you want to delete the cached translation for',
      deleteConfirmAfter: '?',
      deleteVerifiedWarning:
        'Warning: This is a manual curated or verified (is_verified = true) translation. Deleting it will permanently remove curated copy for this project.',
      confirmDeleteBtn: 'Confirm Delete',
    },
  },
};
