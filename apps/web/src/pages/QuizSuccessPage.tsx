import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  FolderKanban,
  Home,
  Layers,
  Loader2,
  MapPin,
  Mountain,
  Pentagon,
  Route,
  Sparkles,
} from 'lucide-react';
import onboardingQuizDataRaw from '../data/onboardingQuizData.json';
import {
  apiClient,
  type LeadStatus,
  type QuizBriefingResponseDto,
} from '../api/client';
import {
  navigateSpa,
  PortfolioPageModule,
  PortableTextBlock,
} from '../components/portfolio/PortfolioDetailModules';
import { HutsButton } from '../components/common/HutsButton';
import { PreFooterBanner } from '../components/home/PreFooterBanner';
import { Footer } from '../components/common/Footer';
import {
  formatDualCurrency,
  formatMoneyRange,
  getExchangeRateNote,
  LocaleCurrencySwitcher,
  useLocale,
} from '../i18n';

interface PageHeaderModule {
  _type: 'pageHeader';
  layout?: string;
  wArrow?: boolean;
  illo?: {
    asset?: {
      url?: string;
    };
  };
  blockText?: PortableTextBlock[];
}

interface SuccessPageData {
  id: string;
  title: string;
  slug: string;
  pageModules: Array<PageHeaderModule | PortfolioPageModule>;
}

interface AuthUser {
  email: string;
  fullName?: string;
}

const AUTH_STORAGE_KEY = 'tie_auth_user';
const AUTH_EVENT = 'tie-auth-change';

const successPage = (
  onboardingQuizDataRaw as {
    successPage: SuccessPageData;
  }
).successPage;

const STANDARD_DISPLAY_LABELS: Record<string, string> = {
  adu: 'ADU',
  'small-bar': 'Small Bar',
  'medium-bar': 'Medium Bar',
  'big-bar': 'Big Bar',
  dogtrot: 'Dogtrot',
  'small-l': 'Small L',
  'big-l': 'Big L',
  village: 'Village',
};

function formatStandardArchetypeName(
  rawName?: string | null,
  slug?: string | null
): string {
  const cleanSlug = (slug || '').trim().toLowerCase();
  if (cleanSlug && STANDARD_DISPLAY_LABELS[cleanSlug]) {
    return STANDARD_DISPLAY_LABELS[cleanSlug];
  }
  if (!rawName) return 'TIE Standard';
  return rawName
    .replace(/^TIE\s+(Catskills|Hudson|Adirondack|Berkshires|Blue Ridge|Sonoma|Cascade|Ozarks)\s+/i, '')
    .replace(/\s+\d{3,4}$/, '')
    .trim();
}

const USE_CASE_LABELS: Record<string, { vi: string; en: string }> = {
  'starter-home': { vi: 'Nhà ở khởi đầu', en: 'Starter Home' },
  'forever-home': { vi: 'Tổ ấm lâu dài', en: 'Forever Home' },
  'second-home': { vi: 'Nhà nghỉ cuối tuần', en: 'Second Home' },
  'hybrid-home': { vi: 'Nhà ở kết hợp cho thuê', en: 'Hybrid Home' },
  adu: { vi: 'Nhà phụ trợ ADU', en: 'ADU / Guest Cabin' },
  'investment-property': { vi: 'BĐS đầu tư cho thuê', en: 'Investment Property' },
  'micro-hospitality': { vi: 'Lưu trú sinh thái', en: 'Micro-Hospitality' },
  'multi-generational-compound': {
    vi: 'Tổ hợp đa thế hệ',
    en: 'Multi-Generational Compound',
  },
};

const LEAD_STATUS_META: Record<
  LeadStatus,
  { vi: string; en: string; badgeClass: string }
> = {
  NEW: {
    vi: 'Mới tiếp nhận',
    en: 'New Inquiry',
    badgeClass: 'bg-[#EDF4D4] border-[#57772E]/35 text-[#0C310A]',
  },
  CONTACTED: {
    vi: 'Đã liên hệ',
    en: 'Contacted',
    badgeClass: 'bg-[#E3EEF8] border-[#2E628E]/30 text-[#1D4466]',
  },
  EVALUATING: {
    vi: 'Đang thẩm định đất',
    en: 'Evaluating Site',
    badgeClass: 'bg-[#FEF3C7] border-[#B45309]/30 text-[#92400E]',
  },
  PROPOSAL_SENT: {
    vi: 'Đã gửi phương án',
    en: 'Proposal Sent',
    badgeClass: 'bg-[#EDE9FE] border-[#6D28D9]/30 text-[#5B21B6]',
  },
  CLOSED: {
    vi: 'Hoàn tất',
    en: 'Completed',
    badgeClass: 'bg-[#E5E7EB] border-[#4B5563]/30 text-[#1F2937]',
  },
};

function readAuthUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    return parsed && typeof parsed.email === 'string' && parsed.email.trim() ? parsed : null;
  } catch {
    return null;
  }
}

function readRefFromUrl(): string {
  if (typeof window === 'undefined') return '';
  return (new URLSearchParams(window.location.search).get('ref') || '').trim().toUpperCase();
}

function readSubmittedProfile(): {
  firstName: string;
  fullName: string;
  email: string;
  referenceCode: string;
} {
  if (typeof window === 'undefined') {
    return { firstName: '', fullName: '', email: '', referenceCode: '' };
  }
  try {
    const raw = sessionStorage.getItem('tie_onboarding_submission');
    if (!raw) return { firstName: '', fullName: '', email: '', referenceCode: '' };
    const parsed = JSON.parse(raw) as {
      answers?: Record<string, unknown>;
      referenceCode?: string | null;
    };
    const answers = parsed?.answers || {};
    const first = typeof answers.first_name === 'string' ? answers.first_name.trim() : '';
    const last = typeof answers.last_name === 'string' ? answers.last_name.trim() : '';
    const email =
      (typeof answers.user_email === 'string' && answers.user_email.trim()) ||
      (typeof answers.email === 'string' && answers.email.trim()) ||
      '';
    return {
      firstName: first,
      fullName: [first, last].filter(Boolean).join(' '),
      email,
      referenceCode:
        typeof parsed?.referenceCode === 'string'
          ? parsed.referenceCode.trim().toUpperCase()
          : '',
    };
  } catch {
    return { firstName: '', fullName: '', email: '', referenceCode: '' };
  }
}

function buildWebGisHref(params: {
  parcelCode?: string;
  regionCode?: string | null;
  useSlug?: string;
  beds?: number;
  budgetUsd?: number | null;
  drawMode?: boolean;
}): string {
  const qs = new URLSearchParams();
  if (params.drawMode) {
    qs.set('mode', 'draw');
  } else if (params.parcelCode) {
    qs.set('parcel', params.parcelCode);
  }
  if (params.regionCode) qs.set('region', params.regionCode);
  if (params.useSlug) qs.set('use', params.useSlug);
  if (params.beds && params.beds > 0) qs.set('beds', String(params.beds));
  if (params.budgetUsd && params.budgetUsd > 0) {
    qs.set('budget', String(Math.round(params.budgetUsd)));
  }
  const serialized = qs.toString();
  return serialized ? `/tools/land-evaluator?${serialized}` : '/tools/land-evaluator';
}

function buildSpacePlannerHref(standardSlug: string, beds?: number): string {
  const qs = new URLSearchParams();
  qs.set('standard', standardSlug);
  if (beds && beds > 0) qs.set('beds', String(beds));
  return `/space-planner?${qs.toString()}`;
}

export const QuizSuccessPage: React.FC = () => {
  const { locale, currency } = useLocale();
  const isVi = locale === 'vi';
  const numLocale = isVi ? 'vi-VN' : 'en-US';

  const submittedProfile = useMemo(() => readSubmittedProfile(), []);
  const urlRefCode = useMemo(() => readRefFromUrl(), []);
  const activeRefCode = urlRefCode || submittedProfile.referenceCode;
  // Personal name greeting ONLY comes from local sessionStorage when matching freshly submitted ref
  const greetingName =
    submittedProfile.firstName &&
    (!urlRefCode ||
      !submittedProfile.referenceCode ||
      urlRefCode === submittedProfile.referenceCode)
      ? submittedProfile.firstName
      : '';

  const [authUser, setAuthUser] = useState<AuthUser | null>(() => readAuthUser());
  const [briefing, setBriefing] = useState<QuizBriefingResponseDto | null>(null);
  const [isLoadingBriefing, setIsLoadingBriefing] = useState<boolean>(() => Boolean(activeRefCode));
  const [briefingError, setBriefingError] = useState<string | null>(null);

  useEffect(() => {
    document.title = isVi
      ? 'Hồ sơ Gợi ý Cá nhân hóa — TIE'
      : 'Personalized Project Briefing — TIE';
  }, [isVi]);

  useEffect(() => {
    const syncAuth = () => setAuthUser(readAuthUser());
    window.addEventListener(AUTH_EVENT, syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener(AUTH_EVENT, syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  useEffect(() => {
    if (!activeRefCode) {
      setIsLoadingBriefing(false);
      return;
    }
    let cancelled = false;
    setIsLoadingBriefing(true);
    setBriefingError(null);

    apiClient
      .getQuizBriefing(activeRefCode, locale)
      .then((res) => {
        if (!cancelled) {
          setBriefing(res);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setBriefing(null);
          setBriefingError(
            isVi
              ? 'Chưa thể tải hồ sơ gợi ý tức thì từ máy chủ. Bạn vẫn có thể mở trực tiếp công cụ WebGIS & Space Planner bên dưới.'
              : 'Unable to load the live AI/GIS briefing right now. You can still launch the WebGIS Land Evaluator and Space Planner directly below.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingBriefing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeRefCode, locale, isVi]);

  const headerModule = useMemo(
    () =>
      successPage.pageModules.find((m): m is PageHeaderModule => m._type === 'pageHeader'),
    []
  );
  const illoUrl = headerModule?.illo?.asset?.url;

  const registerHref = useMemo(() => {
    const params = new URLSearchParams({ return_to: '/account?tab=inquiries' });
    if (submittedProfile.email) params.set('email', submittedProfile.email);
    if (submittedProfile.fullName) params.set('name', submittedProfile.fullName);
    return `/auth/register?${params.toString()}`;
  }, [submittedProfile]);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigateSpa(path);
  };

  const profile = briefing?.extractedProfile || null;
  const statusMeta = briefing ? LEAD_STATUS_META[briefing.status] || LEAD_STATUS_META.NEW : null;
  const useCaseDisplay = profile
    ? USE_CASE_LABELS[profile.intendedUseSlug]?.[isVi ? 'vi' : 'en'] || profile.intendedUseSlug
    : isVi
      ? 'Nhà nghỉ dưỡng vùng ven'
      : 'Country Retreat';

  const budgetChipText = useMemo(() => {
    if (!profile?.estimatedBudgetUsd) {
      return isVi ? 'Linh hoạt theo dự toán AI' : 'Flexible (AI Pro-Forma)';
    }
    const dual = formatDualCurrency(profile.estimatedBudgetUsd, currency, locale, { compact: true });
    return dual.usdReference ? `${dual.primary} (${dual.usdReference})` : dual.primary;
  }, [profile?.estimatedBudgetUsd, currency, locale, isVi]);

  const landStatusText = useMemo(() => {
    if (!profile) return isVi ? 'Đang tìm đất' : 'Looking for land';
    if (profile.hasLand === 'owned') return isVi ? 'Đã có thửa đất riêng' : 'Already own land';
    if (profile.hasLand === 'looking') return isVi ? 'Đang tìm quỹ đất' : 'Looking for land';
    return isVi ? 'Đang khảo sát quỹ đất' : 'Exploring sites';
  }, [profile, isVi]);

  const drawPolygonHref = buildWebGisHref({
    drawMode: true,
    regionCode: profile?.matchedRegionCode,
    useSlug: profile?.intendedUseSlug,
    beds: profile?.targetBedrooms,
    budgetUsd: profile?.estimatedBudgetUsd,
  });

  return (
    <article className="bg-[#FAF7ED] text-[#1E1414] min-h-screen overflow-x-clip font-sans selection:bg-[#CBE282] selection:text-[#0C310A]">
      {/* Scoped i18n content wrapper (strictly excludes frozen PreFooterBanner & Footer) */}
      <div data-tie-locale={locale}>
        {/* TẦNG 1: Xác nhận gọn + Mã hồ sơ + 4 Chip tóm tắt nhu cầu */}
        <section className="px-[clamp(1.25rem,3.5vw,3.5rem)] pt-28 pb-10">
          <div className="max-w-[1120px] mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
              <div className="inline-flex flex-wrap items-center gap-2">
                {activeRefCode && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D0D4C8] bg-[#FFFDF6] px-3.5 py-1.5 text-[12.5px] font-mono font-medium text-[#0C310A]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#57772E]" aria-hidden="true" />
                    <span>
                      {isVi ? 'Mã hồ sơ:' : 'Ref:'} {activeRefCode}
                    </span>
                  </span>
                )}
                {statusMeta && (
                  <span
                    className={`inline-flex items-center rounded-full border px-3 py-1.5 text-[12px] font-medium ${statusMeta.badgeClass}`}
                  >
                    {isVi ? statusMeta.vi : statusMeta.en}
                  </span>
                )}
              </div>

              <LocaleCurrencySwitcher showCurrency compact />
            </div>

            <div className="rounded-[24px] bg-[#FFFDF6] border border-[#D0D4C8] p-6 sm:p-9 shadow-[0_10px_30px_rgba(12,49,10,0.04)]">
              <div className="flex flex-col md:flex-row md:items-center gap-6 md:gap-8">
                {illoUrl && (
                  <figure className="w-[112px] sm:w-[144px] aspect-square shrink-0 mx-auto md:mx-0 flex items-center justify-center m-0">
                    <img
                      src={illoUrl}
                      alt={isVi ? 'Khởi tạo hồ sơ TIE thành công' : 'Journey starts now'}
                      className="w-full h-full object-contain select-none pointer-events-none"
                      decoding="async"
                    />
                  </figure>
                )}

                <div className="flex-1 text-center md:text-left">
                  <p className="text-[13.5px] font-medium text-[#57772E] tracking-wide">
                    {isVi
                      ? 'Hồ sơ Gợi ý Tiền khả thi AI & GIS tức thì'
                      : 'Instant AI & GIS Pre-Feasibility Briefing'}
                  </p>
                  <h1 className="font-serif text-[32px] sm:text-[42px] leading-[1.12] text-[#0C310A] mt-1.5">
                    {greetingName
                      ? isVi
                        ? `Chào ${greetingName}, phương án đề xuất của bạn đã sẵn sàng.`
                        : `Welcome ${greetingName}, your personalized briefing is ready.`
                      : isVi
                        ? 'Hành trình dự án của bạn bắt đầu từ đây.'
                        : 'Your design and development journey starts now.'}
                  </h1>
                  <p className="text-[15px] leading-[1.6] text-[#664A42] mt-2.5 max-w-[680px]">
                    {isVi
                      ? 'Dựa trên 21 câu trả lời vừa nộp, hệ thống TIE đã đối chiếu trực tiếp cơ sở dữ liệu PostGIS và danh mục công trình Việt Nam để đề xuất thửa đất, hình khối kiến trúc nền và lối tắt thẩm định SHAP chi tiết.'
                      : 'Based on your 21 onboarding answers, TIE has matched live PostGIS land parcels, optimal Standard archetypes, and real Vietnamese reference builds so you can move directly into AI & SHAP feasibility analysis.'}
                  </p>
                </div>
              </div>

              {/* 4 Summary Chips */}
              {profile && (
                <div className="mt-6 pt-6 border-t border-[#D0D4C8] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="rounded-[16px] bg-[#FAF7ED] border border-[#D0D4C8] px-4 py-3">
                    <span className="block text-[11.5px] uppercase tracking-[0.06em] text-[#664A42]">
                      {isVi ? 'Mục đích sử dụng' : 'Intended Use'}
                    </span>
                    <span className="block text-[14.5px] font-semibold text-[#0C310A] mt-1">
                      {useCaseDisplay}
                    </span>
                  </div>

                  <div className="rounded-[16px] bg-[#FAF7ED] border border-[#D0D4C8] px-4 py-3">
                    <span className="block text-[11.5px] uppercase tracking-[0.06em] text-[#664A42]">
                      {isVi ? 'Khu vực ưu tiên' : 'Target Region'}
                    </span>
                    <span className="block text-[14.5px] font-semibold text-[#0C310A] mt-1 truncate">
                      {isVi ? profile.matchedRegionLabelVi : profile.matchedRegionLabelEn}
                    </span>
                  </div>

                  <div className="rounded-[16px] bg-[#FAF7ED] border border-[#D0D4C8] px-4 py-3">
                    <span className="block text-[11.5px] uppercase tracking-[0.06em] text-[#664A42]">
                      {isVi ? 'Ngân sách dự kiến' : 'Target Budget'}
                    </span>
                    <span className="block text-[14.5px] font-semibold text-[#0C310A] mt-1">
                      {budgetChipText}
                    </span>
                  </div>

                  <div className="rounded-[16px] bg-[#FAF7ED] border border-[#D0D4C8] px-4 py-3">
                    <span className="block text-[11.5px] uppercase tracking-[0.06em] text-[#664A42]">
                      {isVi ? 'Quy mô & Quỹ đất' : 'Scale & Land Status'}
                    </span>
                    <span className="block text-[14.5px] font-semibold text-[#0C310A] mt-1">
                      {isVi
                        ? `${profile.targetBedrooms} PN · ${landStatusText}`
                        : `${profile.targetBedrooms} Beds · ${landStatusText}`}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* TẦNG 2: Hồ sơ Gợi ý Cá nhân hóa Tức thì (PostGIS Parcels + Standards + VN Reference Projects) */}
        <section className="px-[clamp(1.25rem,3.5vw,3.5rem)] pb-12">
          <div className="max-w-[1120px] mx-auto space-y-10">
            {isLoadingBriefing && (
              <div className="rounded-[20px] border border-[#D0D4C8] bg-[#FFFDF6] p-8 flex items-center justify-center gap-3 text-[14.5px] text-[#664A42]">
                <Loader2 className="w-5 h-5 animate-spin text-[#57772E]" aria-hidden="true" />
                <span>
                  {isVi
                    ? 'Đang khoanh vùng thửa đất PostGIS và ghép mẫu kiến trúc phù hợp...'
                    : 'Matching PostGIS land parcels and Standard archetypes to your quiz profile...'}
                </span>
              </div>
            )}

            {briefingError && !isLoadingBriefing && (
              <div
                role="status"
                className="rounded-[18px] border border-[#D0D4C8] bg-[#FFFDF6] px-5 py-4 text-[14px] text-[#664A42]"
              >
                {briefingError}
              </div>
            )}

            {briefing && !isLoadingBriefing && (
              <>
                {/* KHỐI A: Gợi ý 2-3 Thửa đất PostGIS Phù hợp nhất */}
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#57772E] uppercase tracking-[0.06em]">
                        <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {isVi
                            ? 'Khối A · Đề xuất Quỹ đất từ PostGIS'
                            : 'Block A · PostGIS Parcel Recommendations'}
                        </span>
                      </span>
                      <h2 className="font-serif text-[26px] sm:text-[32px] leading-[1.15] text-[#0C310A] mt-1">
                        {isVi
                          ? 'Thửa đất tiềm năng phù hợp với nhu cầu của bạn'
                          : 'Top digitized land parcels matched to your brief'}
                      </h2>
                    </div>

                    {briefing.isRegionFallback && (
                      <span className="inline-flex items-center rounded-full border border-[#D0D4C8] bg-[#FFFDF6] px-3.5 py-1.5 text-[12px] text-[#664A42]">
                        {isVi
                          ? 'Hiển thị cụm quỹ đất Việt Nam tiêu biểu tham chiếu'
                          : 'Showing representative Vietnam benchmark parcels'}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {briefing.recommendedParcels.map((parcel) => {
                      const evaluatorHref = buildWebGisHref({
                        parcelCode: parcel.parcelCode,
                        regionCode: parcel.regionCode,
                        useSlug: profile?.intendedUseSlug,
                        beds: profile?.targetBedrooms,
                        budgetUsd: profile?.estimatedBudgetUsd,
                      });
                      return (
                        <div
                          key={parcel.parcelCode}
                          className="rounded-[20px] bg-[#FFFDF6] border border-[#D0D4C8] p-5 flex flex-col justify-between gap-4 hover:border-[#57772E]/60 transition-colors"
                        >
                          <div className="space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[11.5px] font-semibold text-[#57772E] bg-[#EDF4D4] px-2.5 py-1 rounded-full">
                                {parcel.parcelCode}
                              </span>
                              <span className="text-[11.5px] font-medium text-[#664A42]">
                                {parcel.regionCode}
                              </span>
                            </div>

                            <div>
                              <h3 className="font-serif text-[21px] leading-[1.2] text-[#0C310A]">
                                {parcel.title}
                              </h3>
                              {parcel.addressText && (
                                <p className="text-[12.5px] text-[#664A42] mt-1 line-clamp-2">
                                  {parcel.addressText}
                                </p>
                              )}
                            </div>

                            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#D0D4C8]/70 text-center">
                              <div className="rounded-[12px] bg-[#FAF7ED] px-2 py-2">
                                <span className="block text-[10.5px] text-[#664A42]">
                                  {isVi ? 'Diện tích' : 'Area'}
                                </span>
                                <span className="block text-[13px] font-semibold text-[#0C310A] tabular-nums mt-0.5">
                                  {parcel.areaM2.toLocaleString(numLocale)} m²
                                </span>
                              </div>
                              <div className="rounded-[12px] bg-[#FAF7ED] px-2 py-2">
                                <span className="block text-[10.5px] text-[#664A42] flex items-center justify-center gap-0.5">
                                  <Mountain className="w-3 h-3" aria-hidden="true" />
                                  <span>{isVi ? 'Độ dốc' : 'Slope'}</span>
                                </span>
                                <span className="block text-[13px] font-semibold text-[#0C310A] tabular-nums mt-0.5">
                                  {parcel.slopeDeg}°
                                </span>
                              </div>
                              <div className="rounded-[12px] bg-[#FAF7ED] px-2 py-2">
                                <span className="block text-[10.5px] text-[#664A42] flex items-center justify-center gap-0.5">
                                  <Route className="w-3 h-3" aria-hidden="true" />
                                  <span>{isVi ? 'Cách đường' : 'Road'}</span>
                                </span>
                                <span className="block text-[13px] font-semibold text-[#0C310A] tabular-nums mt-0.5">
                                  {parcel.distRoadM.toLocaleString(numLocale)} m
                                </span>
                              </div>
                            </div>

                            <p className="text-[12.5px] leading-[1.45] text-[#664A42]">
                              {isVi ? parcel.matchReasonVi : parcel.matchReasonEn}
                            </p>
                          </div>

                          <a
                            href={evaluatorHref}
                            onClick={(e) => handleLinkClick(e, evaluatorHref)}
                            className="inline-flex items-center justify-center gap-2 rounded-[104px] bg-[#0C310A] hover:bg-[#174814] px-4 py-2.5 text-[13px] font-medium text-[#FAF7ED] transition-colors no-underline"
                          >
                            <Compass className="w-3.5 h-3.5 text-[#D5E798]" aria-hidden="true" />
                            <span>
                              {isVi ? 'Thẩm định AI & SHAP chi tiết' : 'Run AI & SHAP Analysis'}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5 text-[#D5E798]" aria-hidden="true" />
                          </a>
                        </div>
                      );
                    })}
                  </div>

                  {/* Thẻ hành động riêng cho khách đã có đất muốn vẽ đa giác Polygon */}
                  <div
                    className={`rounded-[20px] border p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                      profile?.hasLand === 'owned'
                        ? 'bg-[#EDF4D4]/70 border-[#57772E]/50'
                        : 'bg-[#FFFDF6] border-[#D0D4C8]'
                    }`}
                  >
                    <div className="flex items-start gap-3.5 max-w-[660px]">
                      <div className="w-10 h-10 rounded-full bg-[#0C310A] text-[#D5E798] flex items-center justify-center shrink-0 mt-0.5">
                        <Pentagon className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="text-[15px] font-semibold text-[#0C310A]">
                          {isVi
                            ? 'Bạn đã có thửa đất riêng ngoài danh mục?'
                            : 'Already own a specific parcel outside our catalog?'}
                        </p>
                        <p className="text-[13.5px] leading-[1.55] text-[#664A42] mt-1">
                          {isVi
                            ? 'Mở thẳng chế độ vẽ ranh giới đa giác (Polygon) trên bản đồ WebGIS để PostGIS tự động trích xuất diện tích, khoảng cách giao thông/mặt nước và chạy mô hình AI + SHAP ngay trên thửa đất thực tế của bạn.'
                            : 'Launch Polygon Draw mode on our MapLibre WebGIS so PostGIS extracts parcel area, road/water proximity, and runs live ML + SHAP evaluation on your exact boundary.'}
                        </p>
                      </div>
                    </div>

                    <a
                      href={drawPolygonHref}
                      onClick={(e) => handleLinkClick(e, drawPolygonHref)}
                      className="inline-flex items-center justify-center gap-2 shrink-0 rounded-[104px] border border-[#0C310A] bg-[#FAF7ED] hover:bg-[#0C310A] hover:text-[#FAF7ED] px-5 py-2.5 text-[13px] font-medium text-[#0C310A] transition-colors no-underline"
                    >
                      <Pentagon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {isVi
                          ? 'Vẽ ranh giới đa giác trên WebGIS'
                          : 'Draw Parcel Polygon on WebGIS'}
                      </span>
                    </a>
                  </div>
                </div>

                {/* KHỐI B: Đề xuất Hình khối Nhà nền (Standard) & Công trình Thực tế Việt Nam */}
                <div className="space-y-5">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#57772E] uppercase tracking-[0.06em]">
                      <Home className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {isVi
                          ? 'Khối B · Hình khối Nền (Standards) & Công trình Việt Nam Tương đồng'
                          : 'Block B · Recommended Base Standards & Real Vietnam Benchmarks'}
                      </span>
                    </span>
                    <h2 className="font-serif text-[26px] sm:text-[32px] leading-[1.15] text-[#0C310A] mt-1">
                      {isVi
                        ? 'Mẫu kiến trúc tối ưu và công trình tham chiếu thực tế'
                        : 'Optimal architectural archetypes and realized Vietnamese projects'}
                    </h2>
                  </div>

                  {/* Top 2 StandardPlans */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {briefing.recommendedStandards.map((std, idx) => {
                      const plannerHref = buildSpacePlannerHref(
                        std.slug,
                        profile?.targetBedrooms || std.bedrooms
                      );
                      const rangeDisplay = formatMoneyRange(
                        std.baseCostLow,
                        std.baseCostHigh,
                        currency,
                        locale
                      );
                      const usdRangeRef =
                        currency === 'VND'
                          ? formatMoneyRange(std.baseCostLow, std.baseCostHigh, 'USD', locale)
                          : null;
                      return (
                        <div
                          key={std.slug}
                          className="rounded-[20px] bg-[#FFFDF6] border border-[#D0D4C8] overflow-hidden flex flex-col justify-between"
                        >
                          <div>
                            <div className="relative h-48 bg-[#EFECE2] overflow-hidden">
                              <img
                                src={std.exteriorImageUrl}
                                alt={std.name}
                                className="w-full h-full object-cover"
                                loading="lazy"
                              />
                              <span className="absolute top-3 left-3 rounded-full bg-[#0C310A]/90 text-[#D5E798] px-3 py-1 text-[11.5px] font-medium">
                                {idx === 0
                                  ? isVi
                                    ? 'Đề xuất ưu tiên #1'
                                    : 'Top Match #1'
                                  : isVi
                                    ? 'Phương án đối chiếu #2'
                                    : 'Alternative #2'}
                              </span>
                            </div>

                            <div className="p-5 space-y-3">
                              <div className="flex items-baseline justify-between gap-3">
                                <h3 className="font-serif text-[24px] leading-tight text-[#0C310A]">
                                  {formatStandardArchetypeName(std.name, std.slug)}
                                </h3>
                                <span className="text-[13px] font-medium text-[#57772E] tabular-nums">
                                  {std.areaM2} m² · {std.bedrooms} {isVi ? 'PN' : 'Bed'} ·{' '}
                                  {std.bathrooms} {isVi ? 'PT' : 'Bath'}
                                </span>
                              </div>

                              <p className="text-[13.5px] leading-[1.55] text-[#664A42]">
                                {isVi ? std.matchReasonVi : std.matchReasonEn}
                              </p>

                              <div className="rounded-[14px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-3.5 py-2.5">
                                <span className="block text-[11px] uppercase tracking-[0.06em] text-[#664A42]">
                                  {isVi
                                    ? 'Khung dự toán tham chiếu (sai số < 5%)'
                                    : 'Reference Pro-Forma Range (< 5% variance)'}
                                </span>
                                <span className="block text-[15px] font-semibold text-[#0C310A] mt-0.5 tabular-nums">
                                  {rangeDisplay}
                                </span>
                                {usdRangeRef && (
                                  <span className="block text-[11.5px] text-[#664A42]">
                                    ≈ {usdRangeRef}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="px-5 pb-5 flex flex-wrap items-center gap-2.5">
                            <a
                              href={plannerHref}
                              onClick={(e) => handleLinkClick(e, plannerHref)}
                              className="inline-flex items-center justify-center gap-2 flex-1 rounded-[104px] bg-[#0C310A] hover:bg-[#174814] px-4 py-2.5 text-[13px] font-medium text-[#FAF7ED] transition-colors no-underline"
                            >
                              <Layers className="w-3.5 h-3.5 text-[#D5E798]" aria-hidden="true" />
                              <span>
                                {isVi
                                  ? 'Tùy biến trong Space Planner'
                                  : 'Customize in Space Planner'}
                              </span>
                            </a>
                            <a
                              href={`/standards/${std.slug}`}
                              onClick={(e) => handleLinkClick(e, `/standards/${std.slug}`)}
                              className="inline-flex items-center justify-center rounded-[104px] border border-[#D0D4C8] bg-[#FAF7ED] hover:bg-[#EDF4D4] px-4 py-2.5 text-[13px] font-medium text-[#0C310A] transition-colors no-underline"
                            >
                              {isVi ? 'Xem chi tiết' : 'Specs'}
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Ghi chú minh bạch về thiết kế tùy biến / Custom ngoài 8 mẫu nền */}
                  <div className="rounded-[16px] border border-[#D0D4C8] bg-[#FFFDF6] px-5 py-4 flex items-start gap-3 text-[13.5px] leading-[1.6] text-[#664A42]">
                    <Sparkles className="w-4 h-4 text-[#57772E] shrink-0 mt-1" aria-hidden="true" />
                    <p className="m-0">
                      {profile?.isCustomDesignRequested ? (
                        isVi ? (
                          <>
                            <strong className="text-[#0C310A]">
                              Ghi nhận yêu cầu thiết kế riêng (Custom / Bespoke):
                            </strong>{' '}
                            8 mẫu TIE Standard đóng vai trò hình khối tham chiếu nền giúp mô hình AI
                            ước lượng nhanh địa hình và ngân sách. Bạn có thể mở{' '}
                            <strong>Space Planner</strong> để bổ sung mô-đun tiện ích và ghi chú chi
                            tiết (<code>changeNotes</code>) cho kiến trúc sư phát triển phương án
                            riêng.
                          </>
                        ) : (
                          <>
                            <strong className="text-[#0C310A]">
                              Custom / Bespoke intent recorded:
                            </strong>{' '}
                            Our 8 TIE Standards serve as calibrated structural baselines for AI
                            pricing and terrain matching. Use <strong>Space Planner</strong> to add
                            custom modules and design notes for our architects.
                          </>
                        )
                      ) : isVi ? (
                        <>
                          Muốn điều chỉnh khác với 8 mẫu tiêu chuẩn? Bạn có thể tùy biến thêm hạng
                          mục (sauna, hiên kính, năng lượng mặt trời) và ghi chú ý tưởng riêng ngay
                          trong <strong>Space Planner</strong> để đội ngũ kiến trúc sư tiếp nhận qua
                          hồ sơ <span className="font-mono">{briefing.referenceCode}</span>.
                        </>
                      ) : (
                        <>
                          Want something beyond the 8 base Standards? Add custom modules (sauna,
                          screened porch, solar-ready) and freeform design notes inside{' '}
                          <strong>Space Planner</strong> — our architects review every brief under{' '}
                          <span className="font-mono">{briefing.referenceCode}</span>.
                        </>
                      )}
                    </p>
                  </div>

                  {/* 1-2 Công trình thực tế Việt Nam tương đồng */}
                  {briefing.referenceVnProjects.length > 0 && (
                    <div className="pt-2 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-serif text-[22px] text-[#0C310A] flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-[#57772E]" aria-hidden="true" />
                          <span>
                            {isVi
                              ? 'Công trình thực tế tại Việt Nam cùng phân khúc'
                              : 'Realized Vietnamese reference projects'}
                          </span>
                        </h3>
                        <a
                          href="/portfolio"
                          onClick={(e) => handleLinkClick(e, '/portfolio')}
                          className="text-[13px] font-medium text-[#57772E] hover:text-[#0C310A] no-underline"
                        >
                          {isVi ? 'Xem toàn bộ dự án →' : 'View full portfolio →'}
                        </a>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {briefing.referenceVnProjects.map((proj) => (
                          <a
                            key={proj.slug}
                            href={`/portfolio/${proj.slug}`}
                            onClick={(e) => handleLinkClick(e, `/portfolio/${proj.slug}`)}
                            className="group rounded-[18px] bg-[#FFFDF6] border border-[#D0D4C8] overflow-hidden flex flex-col sm:flex-row items-stretch hover:border-[#57772E]/60 transition-colors no-underline"
                          >
                            <div className="sm:w-44 h-40 sm:h-auto shrink-0 bg-[#EFECE2] overflow-hidden">
                              <img
                                src={proj.heroImageUrl}
                                alt={proj.title}
                                className="w-full h-full object-cover"
                                loading="lazy"
                              />
                            </div>
                            <div className="p-4 flex flex-col justify-between gap-2 flex-1 min-w-0">
                              <div>
                                <p className="text-[11.5px] font-medium text-[#57772E] uppercase tracking-[0.05em]">
                                  {proj.location}
                                  {proj.standardName
                                    ? ` · ${formatStandardArchetypeName(
                                        proj.standardName,
                                        proj.standardSlug
                                      )}`
                                    : ''}
                                </p>
                                <h4 className="font-serif text-[20px] leading-snug text-[#0C310A] group-hover:text-[#57772E] transition-colors mt-1">
                                  {proj.title}
                                </h4>
                                {(proj.architect || proj.year || proj.areaM2) && (
                                  <p className="text-[12.5px] text-[#664A42] mt-1">
                                    {[
                                      proj.architect,
                                      proj.year,
                                      proj.areaM2 ? `${proj.areaM2} m²` : null,
                                    ]
                                      .filter(Boolean)
                                      .join(' · ')}
                                  </p>
                                )}
                              </div>
                              <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#0C310A]">
                                <span>{isVi ? 'Khám phá hồ sơ công trình' : 'Explore case study'}</span>
                                <ArrowRight className="w-3.5 h-3.5 text-[#57772E]" aria-hidden="true" />
                              </span>
                            </div>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {currency === 'VND' && (
              <p className="text-[12px] text-[#664A42]">{getExchangeRateNote(locale)}</p>
            )}
          </div>
        </section>

        {/* TẦNG 3: Cầu nối Lưu hồ sơ vào Tài khoản Cá nhân & Điều hướng */}
        <section className="px-[clamp(1.25rem,3.5vw,3.5rem)] pb-16">
          <div className="max-w-[1120px] mx-auto space-y-6">
            <div className="rounded-[20px] bg-[#FFFDF6] border border-[#D0D4C8] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="max-w-[580px]">
                <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#57772E]">
                  <FolderKanban className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {authUser
                      ? isVi
                        ? 'Đồng bộ tự động với Tủ Hồ sơ Cá nhân'
                        : 'Synced with Your Personal Account Dossier'
                      : isVi
                        ? 'Bước tiếp theo · Lưu giữ & Theo dõi tiến độ'
                        : 'Next Step · Save & Track Progress'}
                  </span>
                </span>
                <h3 className="font-serif text-[26px] leading-snug text-[#0C310A] mt-1.5">
                  {authUser
                    ? isVi
                      ? 'Theo dõi trạng thái xử lý hồ sơ & quản lý dự án tại Tủ Hồ sơ'
                      : 'Track advisor status & manage all evaluations in My Dossier'
                    : isVi
                      ? 'Tạo tài khoản miễn phí để theo dõi trạng thái xử lý & mở Space Planner'
                      : 'Create a free account to track advisor progress & unlock Space Planner'}
                </h3>
                <p className="text-[14.5px] text-[#664A42] mt-2 leading-[1.6]">
                  {authUser
                    ? isVi
                      ? `Đang đăng nhập với ${authUser.email}. Hồ sơ khảo sát và mọi lần thẩm định đất AI/GIS của bạn đều được lưu tự động và đồng bộ trạng thái xử lý trực tiếp từ đội ngũ tư vấn TIE.`
                      : `Signed in as ${authUser.email}. Your onboarding brief and AI/GIS site assessments stay synced with real-time processing updates from the TIE team.`
                    : isVi
                      ? 'Đăng ký bằng cùng địa chỉ email vừa điền khảo sát để tự động liên kết hồ sơ này vào Tủ Hồ sơ Cá nhân, theo dõi trạng thái tư vấn và lưu bản vẽ Space Planner.'
                      : 'Register with the same email you used in the quiz to automatically link this brief into your Personal Dossier, track advisor status, and save Space Planner drafts.'}
                </p>
              </div>

              <div className="shrink-0 flex flex-wrap items-center gap-3">
                {authUser ? (
                  <HutsButton
                    variant="primary"
                    withArrow
                    href="/account?tab=inquiries"
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                        return;
                      }
                      e.preventDefault();
                      navigateSpa('/account?tab=inquiries');
                    }}
                  >
                    {isVi ? 'Mở Tủ Hồ sơ Cá nhân' : 'Open My Dossier'}
                  </HutsButton>
                ) : (
                  <HutsButton
                    variant="primary"
                    withArrow
                    href={registerHref}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                        return;
                      }
                      e.preventDefault();
                      navigateSpa(registerHref);
                    }}
                  >
                    {isVi ? 'Lưu vào Tài khoản / Đăng nhập' : 'Save to Account / Sign In'}
                  </HutsButton>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              <HutsButton
                variant="primary"
                withArrow
                href="/tools/land-evaluator"
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  navigateSpa('/tools/land-evaluator');
                }}
              >
                {isVi ? 'Mở Thẩm định Đất AI & GIS' : 'Open AI & GIS Land Evaluator'}
              </HutsButton>

              <HutsButton
                variant="secondary"
                withArrow
                href="/"
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  navigateSpa('/');
                }}
              >
                {isVi ? 'Quay lại Trang chủ' : 'Back to Home'}
              </HutsButton>
            </div>
          </div>
        </section>
      </div>

      {/* PreFooterBanner & Footer (100% Visual Freeze v1 — outside data-tie-locale) */}
      <div className="relative z-20">
        <PreFooterBanner />
        <Footer hasPreFooter />
      </div>
    </article>
  );
};

export default QuizSuccessPage;
