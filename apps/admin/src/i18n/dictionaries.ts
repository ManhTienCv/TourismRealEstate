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
    items: Record<'leads' | 'estimates' | 'evaluations' | 'parcels' | 'items', string>;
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
    searchPlaceholder: string;
    filterBtn: string;
    exportCsv: string;
    loadError: string;
    exportError: string;
    colType: string;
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
      searchPlaceholder: 'Tìm email, họ tên, khu vực...',
      filterBtn: 'Lọc',
      exportCsv: 'Xuất CSV',
      loadError: 'Không thể tải danh sách khách hàng.',
      exportError: 'Không thể xuất tệp CSV khách hàng.',
      colType: 'Kênh',
      colContact: 'Liên hệ',
      colLocationPartner: 'Khu vực / Đối tác',
      colRefAccount: 'Mã hồ sơ / Tài khoản',
      colSubmitted: 'Ngày gửi',
      colInspect: 'Chi tiết',
      loading: 'Đang tải danh sách khách hàng...',
      empty: 'Không có hồ sơ khách hàng nào khớp bộ lọc hiện tại.',
      linkedPrefix: 'Liên kết:',
      payloadBtn: 'Xem dữ liệu',
      modalTitle: 'Chi tiết hồ sơ khách hàng',
      closeModalAria: 'Đóng hộp thoại chi tiết',
      fullName: 'Họ và tên',
      phoneRef: 'Điện thoại / Mã hồ sơ',
      capturedPayload: 'Dữ liệu JSON đã ghi nhận',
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
      engineMl: 'ML Random Forest / GBDT',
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
      kpiEvaluationsSub: (ml, fb) => `${ml} ML RF · ${fb} Fallback`,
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
      mlRuns: (n) => `ML RF Runs: ${n}`,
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
      searchPlaceholder: 'Search email, name, location...',
      filterBtn: 'Filter',
      exportCsv: 'Export CSV',
      loadError: 'Failed to load leads.',
      exportError: 'Failed to export leads CSV.',
      colType: 'Type',
      colContact: 'Contact',
      colLocationPartner: 'Location / Partner',
      colRefAccount: 'Ref / Account',
      colSubmitted: 'Submitted',
      colInspect: 'Inspect',
      loading: 'Loading lead submissions...',
      empty: 'No lead submissions match the current filter.',
      linkedPrefix: 'Linked:',
      payloadBtn: 'Payload',
      modalTitle: 'Lead Submission Detail',
      closeModalAria: 'Close detail dialog',
      fullName: 'Full Name',
      phoneRef: 'Phone / Reference',
      capturedPayload: 'Captured JSON Payload',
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
      engineMl: 'ML Random Forest + GBR',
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
  },
};
