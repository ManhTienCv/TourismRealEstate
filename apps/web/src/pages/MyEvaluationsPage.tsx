import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  Check,
  ClipboardList,
  Compass,
  Cpu,
  Eye,
  FileDown,
  FolderKanban,
  GitCompareArrows,
  LayoutGrid,
  Loader2,
  Lock,
  LogOut,
  Trash2,
  X,
} from 'lucide-react';
import {
  ApiHttpError,
  AuthMeResponse,
  LandEvaluationReportDto,
  LeadStatus,
  MyEstimateItemDto,
  MyLeadItemDto,
  SpacePlanItem,
  apiClient,
  clearAuthTokens,
  hasAuthTokens,
} from '../api/client';
import {
  BEDROOM_LABELS_VI,
  formatDualCurrency,
  formatMoneyRange,
  getExchangeRateNote,
  getGradeMetaLocalized,
  LocaleCurrencySwitcher,
  useLocale,
  type Locale,
} from '../i18n';
import {
  MAX_COMPARE_REFS,
  writePinnedCompareRefs,
} from '../components/land-evaluator/LandComparisonPanel';
import { printSingleDossier } from '../components/land-evaluator/printableDossier';
import { STANDARD_PLAN_LABELS } from '../components/land-evaluator/types';

type DossierTabId = 'evaluations' | 'space-plans' | 'estimates' | 'inquiries';

const INQUIRY_STATUS_META: Record<
  LeadStatus,
  { vi: string; en: string; badgeClass: string }
> = {
  NEW: {
    vi: 'Mới tiếp nhận',
    en: 'New',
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
    en: 'Closed',
    badgeClass: 'bg-[#E5E7EB] border-[#4B5563]/30 text-[#1F2937]',
  },
};

const INQUIRY_USE_CASE_VI: Record<string, string> = {
  'starter-home': 'Nhà ở khởi đầu',
  'forever-home': 'Tổ ấm lâu dài',
  'second-home': 'Nhà nghỉ cuối tuần',
  'hybrid-home': 'Nhà ở kết hợp cho thuê',
  adu: 'Nhà phụ trợ ADU',
  'investment-property': 'BĐS đầu tư cho thuê',
  'micro-hospitality': 'Lưu trú sinh thái',
  'multi-generational-compound': 'Tổ hợp đa thế hệ',
};

function readInitialDossierTab(): DossierTabId {
  if (typeof window === 'undefined') return 'evaluations';
  const raw = (new URLSearchParams(window.location.search).get('tab') || '').trim().toLowerCase();
  if (raw === 'space-plans' || raw === 'estimates' || raw === 'inquiries') {
    return raw;
  }
  return 'evaluations';
}

function navigateSpa(targetPath: string): void {
  if (typeof window === 'undefined') return;
  window.history.pushState({}, '', targetPath);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

function formatDateTime(iso: string | null | undefined, locale: Locale): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function translateLandStatus(raw: string, locale: Locale): string {
  if (locale === 'en') return raw;
  const lower = (raw || '').toLowerCase();
  if (lower === 'owned') return 'Đã sở hữu đất';
  if (lower === 'looking') return 'Đang tìm đất';
  if (lower === 'evaluating') return 'Đang thẩm định đất';
  return raw;
}

export const MyEvaluationsPage: React.FC = () => {
  const { locale, currency } = useLocale();
  const isVi = locale === 'vi';
  const numLocale = isVi ? 'vi-VN' : 'en-US';

  const [activeTab, setActiveTab] = useState<DossierTabId>(() => readInitialDossierTab());
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [me, setMe] = useState<AuthMeResponse | null>(null);

  const [evaluations, setEvaluations] = useState<LandEvaluationReportDto[]>([]);
  const [spacePlans, setSpacePlans] = useState<SpacePlanItem[]>([]);
  const [estimates, setEstimates] = useState<MyEstimateItemDto[]>([]);
  const [inquiries, setInquiries] = useState<MyLeadItemDto[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  const [selectedCompareRefs, setSelectedCompareRefs] = useState<string[]>([]);

  const [deletingPlan, setDeletingPlan] = useState<SpacePlanItem | null>(null);
  const [isDeletingPlan, setIsDeletingPlan] = useState(false);
  const [inspectingEstimate, setInspectingEstimate] =
    useState<MyEstimateItemDto | null>(null);

  useEffect(() => {
    document.title = isVi ? 'Tủ Hồ sơ Cá nhân — TIE' : 'My Dossier — TIE';
  }, [isVi]);

  const loadAccountDossier = useCallback(async () => {
    if (!hasAuthTokens()) {
      setMe(null);
      setCheckingAuth(false);
      return;
    }

    setCheckingAuth(true);
    setErrorMessage(null);
    try {
      const profile = await apiClient.getMe();
      setMe(profile);
      setCheckingAuth(false);

      setLoadingData(true);
      const [evalRes, plansRes, estRes, leadsRes] = await Promise.all([
        apiClient.getMyLandEvaluations({ page: 1, limit: 50 }),
        apiClient.getSpacePlans(),
        apiClient.getMyEstimates({ page: 1, limit: 50 }),
        apiClient.getMyLeads({ page: 1, limit: 50 }),
      ]);
      setEvaluations(evalRes.items || []);
      setSpacePlans(Array.isArray(plansRes) ? plansRes : []);
      setEstimates(estRes.items || []);
      setInquiries(leadsRes.items || []);
    } catch (err) {
      if (err instanceof ApiHttpError && err.status === 401) {
        clearAuthTokens();
        setMe(null);
        setEvaluations([]);
        setSpacePlans([]);
        setEstimates([]);
        setInquiries([]);
        setErrorMessage(null);
      } else {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Unable to load your saved dossier right now.'
        );
      }
    } finally {
      setCheckingAuth(false);
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    void loadAccountDossier();
  }, [loadAccountDossier]);

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    targetPath: string
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigateSpa(targetPath);
  };

  const handleToggleSelectCompare = (refCode: string) => {
    const clean = refCode.trim().toUpperCase();
    setSelectedCompareRefs((prev) => {
      if (prev.includes(clean)) {
        return prev.filter((item) => item !== clean);
      }
      if (prev.length >= MAX_COMPARE_REFS) {
        return prev;
      }
      return [...prev, clean];
    });
  };

  const handleCompareSelected = () => {
    if (selectedCompareRefs.length < 2) return;
    writePinnedCompareRefs(selectedCompareRefs);
    navigateSpa(
      `/tools/land-evaluator?compare=${encodeURIComponent(selectedCompareRefs.join(','))}`
    );
  };

  const handleConfirmDeleteSpacePlan = async () => {
    if (!deletingPlan || isDeletingPlan) return;
    setIsDeletingPlan(true);
    setErrorMessage(null);
    try {
      await apiClient.deleteSpacePlan(deletingPlan.id);
      setSpacePlans((prev) => prev.filter((p) => p.id !== deletingPlan.id));
      setMe((prev) =>
        prev
          ? {
              ...prev,
              stats: {
                ...prev.stats,
                spacePlansCount: Math.max(0, prev.stats.spacePlansCount - 1),
              },
            }
          : prev
      );
      setNoticeMessage(
        isVi
          ? `Đã xóa bản vẽ mặt bằng "${deletingPlan.name}".`
          : `Deleted space plan "${deletingPlan.name}".`
      );
      setDeletingPlan(null);
    } catch (err) {
      if (err instanceof ApiHttpError && err.status === 401) {
        clearAuthTokens();
        setMe(null);
        setDeletingPlan(null);
      } else {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : isVi
              ? 'Không thể xóa bản vẽ mặt bằng lúc này.'
              : 'Unable to delete space plan.'
        );
      }
    } finally {
      setIsDeletingPlan(false);
    }
  };

  const handleSignOut = async () => {
    await apiClient.logout();
    setMe(null);
    setEvaluations([]);
    setSpacePlans([]);
    setEstimates([]);
    setSelectedCompareRefs([]);
  };

  const formatStandardDisplay = (rawName?: string | null, slug?: string | null): string => {
    const cleanSlug = (slug || '').trim().toLowerCase();
    if (cleanSlug && STANDARD_PLAN_LABELS[cleanSlug]) {
      return STANDARD_PLAN_LABELS[cleanSlug];
    }
    if (!rawName) return 'TIE Standard';
    return isVi
      ? rawName
          .replace(
            /^TIE\s+(Catskills|Hudson|Adirondack|Berkshires|Blue Ridge|Sonoma|Cascade|Ozarks)\s+/i,
            ''
          )
          .replace(/\s+\d{3,4}$/, '')
          .trim()
      : rawName;
  };

  const renderStandaloneHeader = (showSignedInControls: boolean) => (
    <header className="border-b border-[#D0D4C8] bg-[#FAF7ED]/95 backdrop-blur-sm sticky top-0 z-30">
      <div className="max-w-[1320px] mx-auto px-[clamp(1rem,3vw,3.5rem)] py-2.5 sm:py-3.5 flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-5 md:gap-6 min-w-0">
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="inline-flex items-baseline no-underline shrink-0"
          >
            <span className="font-sans font-black text-[20px] tracking-tight text-[#1E1414]">
              TIE
            </span>
            <span className="font-serif font-normal text-[21px] text-[#0C310A] ml-1.5">
              {isVi ? 'Tủ Hồ sơ' : 'My Dossier'}
            </span>
          </a>

          <nav
            aria-label={isVi ? 'Điều hướng nhanh Tủ Hồ sơ' : 'Personal Dossier Navigation'}
            className="hidden md:flex items-center gap-5 text-[13.5px]"
          >
            <a
              href="/tools/land-evaluator"
              onClick={(e) => handleLinkClick(e, '/tools/land-evaluator')}
              className="text-[#664A42] hover:text-[#0C310A] transition-colors no-underline"
            >
              {isVi ? 'Đánh giá đất AI' : 'AI Land Evaluator'}
            </a>
            <a
              href="/space-planner"
              onClick={(e) => handleLinkClick(e, '/space-planner')}
              className="text-[#664A42] hover:text-[#0C310A] transition-colors no-underline"
            >
              Space Planner
            </a>
            <a
              href="/tools"
              onClick={(e) => handleLinkClick(e, '/tools')}
              className="text-[#664A42] hover:text-[#0C310A] transition-colors no-underline"
            >
              TIE Tools
            </a>
            <a
              href="/"
              onClick={(e) => handleLinkClick(e, '/')}
              className="text-[#664A42] hover:text-[#0C310A] transition-colors no-underline"
            >
              TIE.com
            </a>
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 text-[13px] sm:text-[13.5px] shrink-0">
          <LocaleCurrencySwitcher compact />
          {showSignedInControls && me ? (
            <>
              <span className="hidden sm:inline-block px-3.5 py-1.5 rounded-full bg-[#FFFDF6] border border-[#D0D4C8] text-[#0C310A] max-w-[200px] truncate">
                {me.user.email}
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                className="hidden sm:inline-flex items-center gap-1.5 text-[#664A42] hover:text-[#8A2616] underline underline-offset-4 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isVi ? 'Đăng xuất' : 'Sign out'}</span>
              </button>
            </>
          ) : (
            <a
              href="/auth/login?return_to=%2Fmy-evaluations"
              onClick={(e) =>
                handleLinkClick(e, '/auth/login?return_to=%2Fmy-evaluations')
              }
              className="hidden sm:inline text-[#0C310A] hover:text-[#57772E] font-medium underline underline-offset-4 no-underline"
            >
              {isVi ? 'Đăng nhập' : 'Sign in'}
            </a>
          )}
        </div>
      </div>

      <div className="md:hidden border-t border-[#D0D4C8]/60 px-[clamp(1rem,3vw,3.5rem)] py-1.5 flex items-center gap-4 overflow-x-auto text-[12px] whitespace-nowrap">
        <a
          href="/tools/land-evaluator"
          onClick={(e) => handleLinkClick(e, '/tools/land-evaluator')}
          className="text-[#664A42] hover:text-[#0C310A] no-underline shrink-0"
        >
          {isVi ? 'Đánh giá đất AI' : 'AI Land Evaluator'}
        </a>
        <a
          href="/space-planner"
          onClick={(e) => handleLinkClick(e, '/space-planner')}
          className="text-[#664A42] hover:text-[#0C310A] no-underline shrink-0"
        >
          Space Planner
        </a>
        <a
          href="/tools"
          onClick={(e) => handleLinkClick(e, '/tools')}
          className="text-[#664A42] hover:text-[#0C310A] no-underline shrink-0"
        >
          TIE Tools
        </a>
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/')}
          className="text-[#664A42] hover:text-[#0C310A] no-underline shrink-0"
        >
          TIE.com
        </a>
        {showSignedInControls && me && (
          <button
            type="button"
            onClick={handleSignOut}
            className="sm:hidden ml-auto inline-flex items-center gap-1 text-[#8A2616] font-medium shrink-0 cursor-pointer"
          >
            <LogOut className="w-3 h-3" aria-hidden="true" />
            <span>{isVi ? 'Đăng xuất' : 'Sign out'}</span>
          </button>
        )}
      </div>
    </header>
  );

  // 1. Loading session verification
  if (checkingAuth) {
    return (
      <div
        data-tie-locale={locale}
        className="min-h-screen bg-[#FAF7ED] text-[#0C310A] font-sans [overflow-x:clip]"
      >
        {renderStandaloneHeader(false)}
        <div className="max-w-[1280px] mx-auto px-[clamp(1.25rem,3vw,3.5rem)] py-16 md:py-24 flex items-center justify-center">
          <div className="inline-flex items-center gap-3 rounded-[20px] border border-[#D0D4C8] bg-[#FFFDF6] px-6 py-4 text-[14px] text-[#664A42]">
            <Loader2 className="w-4 h-4 animate-spin text-[#57772E]" aria-hidden="true" />
            <span>
              {isVi
                ? 'Đang xác thực phiên tài khoản TIE của bạn...'
                : 'Verifying your TIE account session...'}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // 2. Unauthenticated Sign-In Prompt (fires ZERO 401 requests)
  if (!me) {
    const loginHref = '/auth/login?return_to=%2Fmy-evaluations';
    const registerHref = '/auth/register?return_to=%2Fmy-evaluations';
    return (
      <div
        data-tie-locale={locale}
        className="min-h-screen bg-[#FAF7ED] text-[#0C310A] font-sans [overflow-x:clip] selection:bg-[#CBE282] selection:text-[#0C310A]"
      >
        {renderStandaloneHeader(false)}
        <div className="max-w-[1280px] mx-auto px-[clamp(1.25rem,3vw,3.5rem)] py-10 md:py-16">
          <div className="max-w-[640px] mx-auto rounded-[24px] border border-[#D0D4C8] bg-[#FFFDF6] p-7 sm:p-10 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#EDF4D4] border border-[#57772E]/30 px-3.5 py-1 text-[12px] font-medium text-[#0C310A]">
                <Lock className="w-3.5 h-3.5 text-[#57772E]" aria-hidden="true" />
                <span>{isVi ? 'Tủ Hồ sơ Cá nhân' : 'Personal Account Dossier'}</span>
              </div>
            </div>

            <h1 className="font-serif text-[30px] sm:text-[36px] leading-[1.15] text-[#0C310A]">
              {isVi
                ? 'Đăng nhập để mở toàn bộ báo cáo thẩm định đất, bản vẽ mặt bằng & dự toán đã lưu.'
                : 'Sign in to access your saved land evaluations, floor plans & estimates.'}
            </h1>

            <p className="text-[15px] leading-[1.6] text-[#664A42]">
              {isVi
                ? 'Tài khoản TIE lưu trữ đồng bộ trên PostgreSQL toàn bộ hồ sơ chấm điểm đất AI & GIS, bản vẽ Space Planner và dự toán Pro-Forma để bạn so sánh nhiều thửa đất hoặc xuất PDF A4 bất cứ lúc nào.'
                : 'Your TIE account keeps every AI & GIS parcel assessment, customized Space Planner draft, and Pro-Forma cost brief synced in PostgreSQL so you can compare sites or export A4 feasibility PDFs anytime.'}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={loginHref}
                onClick={(e) => handleLinkClick(e, loginHref)}
                className="inline-flex items-center gap-2 rounded-[104px] bg-[#0C310A] hover:bg-[#174814] px-6 py-3 text-[14px] font-medium text-[#FAF7ED] transition-colors no-underline"
              >
                <span>{isVi ? 'Đăng nhập vào Tủ Hồ sơ' : 'Sign In to My Dossier'}</span>
                <ArrowRight className="w-4 h-4 text-[#D5E798]" aria-hidden="true" />
              </a>

              <a
                href={registerHref}
                onClick={(e) => handleLinkClick(e, registerHref)}
                className="inline-flex items-center gap-2 rounded-[104px] border border-[#D0D4C8] bg-[#FAF7ED] hover:bg-[#EDF4D4] px-5 py-3 text-[14px] font-medium text-[#0C310A] transition-colors no-underline"
              >
                <span>{isVi ? 'Tạo tài khoản miễn phí' : 'Create Free Account'}</span>
              </a>
            </div>

            <div className="pt-4 border-t border-[#D0D4C8] text-[13px] text-[#664A42]">
              {isVi ? 'Muốn thử chấm điểm một thửa đất trước? ' : 'Want to evaluate a parcel first? '}
              <a
                href="/tools/land-evaluator"
                onClick={(e) => handleLinkClick(e, '/tools/land-evaluator')}
                className="font-medium text-[#0C310A] hover:text-[#57772E] underline underline-offset-2"
              >
                {isVi ? 'Mở công cụ Thẩm định Đất AI & GIS' : 'Open AI & GIS Land Evaluator'}
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. Authenticated Personal Dossier Workspace
  const tabs: Array<{
    id: DossierTabId;
    label: string;
    count: number;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'evaluations',
      label: isVi ? 'Thẩm định Đất AI' : 'Land Evaluations',
      count: evaluations.length,
      icon: Compass,
    },
    {
      id: 'space-plans',
      label: isVi ? 'Bản vẽ Mặt bằng' : 'Space Plans',
      count: spacePlans.length,
      icon: LayoutGrid,
    },
    {
      id: 'estimates',
      label: isVi ? 'Dự toán Pro-Forma' : 'Project Estimates',
      count: estimates.length,
      icon: Calculator,
    },
    {
      id: 'inquiries',
      label: isVi ? 'Khảo sát & Tư vấn' : 'Quiz & Inquiries',
      count: inquiries.length,
      icon: ClipboardList,
    },
  ];

  return (
    <div
      data-tie-locale={locale}
      className="min-h-screen bg-[#FAF7ED] text-[#1E1414] font-sans [overflow-x:clip] selection:bg-[#CBE282] selection:text-[#0C310A]"
    >
      {renderStandaloneHeader(true)}

      <div className="max-w-[1320px] mx-auto px-[clamp(1.25rem,3vw,3.5rem)] py-8 md:py-12 space-y-7">
        {/* Account Overview Card */}
        <section className="rounded-[24px] border border-[#D0D4C8] bg-[#FFFDF6] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[12.5px] font-medium text-[#57772E]">
                <FolderKanban className="w-4 h-4" aria-hidden="true" />
                <span>{isVi ? 'Tủ Hồ sơ Cá nhân Đã lưu' : 'Saved Account Dossier'}</span>
                <span aria-hidden="true">·</span>
                <span className="rounded-full bg-[#EDF4D4] border border-[#57772E]/30 px-2.5 py-0.5 text-[12px] text-[#0C310A]">
                  {me.user.role}
                </span>
              </div>
              <h1 className="font-serif text-[30px] sm:text-[38px] leading-[1.1] text-[#0C310A] break-words">
                {me.user.fullName || me.user.email}
              </h1>
              <p className="text-[14px] text-[#664A42] break-all">{me.user.email}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href="/tools/land-evaluator"
                onClick={(e) => handleLinkClick(e, '/tools/land-evaluator')}
                className="inline-flex items-center gap-1.5 rounded-[104px] bg-[#0C310A] hover:bg-[#174814] px-4 py-2.5 text-[13px] font-medium text-[#FAF7ED] transition-colors no-underline"
              >
                <Compass className="w-3.5 h-3.5 text-[#D5E798]" aria-hidden="true" />
                <span>{isVi ? 'Thẩm định thửa mới' : 'New Land Evaluation'}</span>
              </a>
              <a
                href="/space-planner"
                onClick={(e) => handleLinkClick(e, '/space-planner')}
                className="inline-flex items-center gap-1.5 rounded-[104px] border border-[#D0D4C8] bg-[#FAF7ED] hover:bg-[#EDF4D4] px-4 py-2.5 text-[13px] font-medium text-[#0C310A] transition-colors no-underline"
              >
                <LayoutGrid className="w-3.5 h-3.5 text-[#57772E]" aria-hidden="true" />
                <span>Space Planner</span>
              </a>
            </div>
          </div>

          {/* 4 Summary Stat Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 pt-4 border-t border-[#D0D4C8]">
            <div className="rounded-[16px] bg-[#FAF7ED] border border-[#D0D4C8] px-4 py-3.5">
              <span className="block text-[12px] uppercase tracking-[0.06em] text-[#664A42]">
                {isVi ? 'Hồ sơ thẩm định đất' : 'Saved Land Evaluations'}
              </span>
              <span className="font-serif text-[30px] leading-tight text-[#0C310A] tabular-nums">
                {evaluations.length}
              </span>
            </div>
            <div className="rounded-[16px] bg-[#FAF7ED] border border-[#D0D4C8] px-4 py-3.5">
              <span className="block text-[12px] uppercase tracking-[0.06em] text-[#664A42]">
                {isVi ? 'Bản vẽ Space Planner' : 'Saved Space Plans'}
              </span>
              <span className="font-serif text-[30px] leading-tight text-[#0C310A] tabular-nums">
                {spacePlans.length}
              </span>
            </div>
            <div className="rounded-[16px] bg-[#FAF7ED] border border-[#D0D4C8] px-4 py-3.5">
              <span className="block text-[12px] uppercase tracking-[0.06em] text-[#664A42]">
                {isVi ? 'Bảng dự toán Pro-Forma' : 'Locked Pro-Forma Estimates'}
              </span>
              <span className="font-serif text-[30px] leading-tight text-[#0C310A] tabular-nums">
                {estimates.length}
              </span>
            </div>
            <div className="rounded-[16px] bg-[#FAF7ED] border border-[#D0D4C8] px-4 py-3.5">
              <span className="block text-[12px] uppercase tracking-[0.06em] text-[#664A42]">
                {isVi ? 'Hồ sơ Khảo sát & Tư vấn' : 'Quiz & Inquiries'}
              </span>
              <span className="font-serif text-[30px] leading-tight text-[#0C310A] tabular-nums">
                {inquiries.length}
              </span>
            </div>
          </div>
        </section>

        {/* Notifications */}
        {noticeMessage && (
          <div className="rounded-[16px] border border-[#57772E]/35 bg-[#EDF4D4] px-4 py-3 text-[13px] text-[#0C310A] flex items-center justify-between gap-3">
            <span>{noticeMessage}</span>
            <button
              type="button"
              aria-label={isVi ? 'Đóng thông báo' : 'Dismiss notice'}
              onClick={() => setNoticeMessage(null)}
              className="text-[#0C310A] hover:opacity-70 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="rounded-[16px] border border-[#B4432C]/35 bg-[#FDE8E4] px-4 py-3 text-[13px] text-[#8A2616]"
          >
            {errorMessage}
          </div>
        )}

        {/* Tab Bar */}
        <div
          role="tablist"
          aria-label={isVi ? 'Các mục trong tủ hồ sơ' : 'Account dossier sections'}
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex flex-wrap items-center gap-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-[104px] px-4 py-2.5 text-[13px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0C310A] text-[#FAF7ED]'
                      : 'border border-[#D0D4C8] bg-[#FFFDF6] text-[#0C310A] hover:bg-[#EDF4D4]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${active ? 'text-[#D5E798]' : 'text-[#57772E]'}`}
                    aria-hidden="true"
                  />
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[12px] tabular-nums ${
                      active
                        ? 'bg-[#FAF7ED]/15 text-[#D5E798]'
                        : 'bg-[#FAF7ED] text-[#664A42]'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {activeTab === 'evaluations' && evaluations.length >= 2 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12.5px] text-[#664A42]">
                {isVi ? 'Đã chọn' : 'Selected'} {selectedCompareRefs.length}/{MAX_COMPARE_REFS}
              </span>
              <button
                type="button"
                disabled={selectedCompareRefs.length < 2}
                onClick={handleCompareSelected}
                className="inline-flex items-center gap-1.5 rounded-[104px] bg-[#0C310A] hover:bg-[#174814] disabled:opacity-45 px-4 py-2 text-[13px] font-medium text-[#FAF7ED] transition-colors cursor-pointer"
              >
                <GitCompareArrows className="w-4 h-4 text-[#D5E798]" aria-hidden="true" />
                <span>
                  {isVi ? 'So sánh đã chọn' : 'Compare Selected'} ({selectedCompareRefs.length})
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Tab Workspace */}
        {loadingData ? (
          <div className="rounded-[24px] border border-[#D0D4C8] bg-[#FFFDF6] p-12 flex flex-col items-center justify-center gap-3 text-[14px] text-[#664A42]">
            <Loader2 className="w-6 h-6 animate-spin text-[#57772E]" aria-hidden="true" />
            <span>
              {isVi ? 'Đang tải hồ sơ đã lưu từ hệ thống TIE...' : 'Loading your saved TIE records...'}
            </span>
          </div>
        ) : (
          <>
            {/* TAB 1: LAND EVALUATIONS */}
            {activeTab === 'evaluations' && (
              <section className="space-y-4">
                {evaluations.length === 0 ? (
                  <div className="rounded-[24px] border border-[#D0D4C8] bg-[#FFFDF6] p-8 sm:p-10 text-center space-y-4">
                    <h2 className="font-serif text-[24px] text-[#0C310A]">
                      {isVi
                        ? 'Chưa có báo cáo thẩm định đất AI & GIS nào được lưu.'
                        : 'No AI & GIS land evaluations saved yet.'}
                    </h2>
                    <p className="text-[14px] text-[#664A42] max-w-[520px] mx-auto">
                      {isVi
                        ? 'Hãy chấm điểm các thửa đất số hóa PostGIS hoặc chấm tọa độ tùy chọn khi đang đăng nhập để lưu báo cáo, so sánh 2–3 thửa đất và xuất PDF A4.'
                        : 'Evaluate digitized PostGIS parcels or drop a custom pin while signed in to save reports here for side-by-side comparison and A4 PDF export.'}
                    </p>
                    <a
                      href="/tools/land-evaluator"
                      onClick={(e) => handleLinkClick(e, '/tools/land-evaluator')}
                      className="inline-flex items-center gap-2 rounded-[104px] bg-[#0C310A] hover:bg-[#174814] px-5 py-2.5 text-[13.5px] font-medium text-[#FAF7ED] no-underline"
                    >
                      <span>
                        {isVi ? 'Mở công cụ Thẩm định Đất AI & GIS' : 'Open AI & GIS Land Evaluator'}
                      </span>
                      <ArrowRight className="w-4 h-4 text-[#D5E798]" aria-hidden="true" />
                    </a>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {evaluations.map((item) => {
                      const codeUpper = item.referenceCode.toUpperCase();
                      const isSelected = selectedCompareRefs.includes(codeUpper);
                      const disableNewSelect =
                        !isSelected && selectedCompareRefs.length >= MAX_COMPARE_REFS;
                      const isLiveMl =
                        item.engineMode === 'ml-lightgbm' ||
                        item.engineMode === 'ml-random-forest';
                      const gradeInfo = getGradeMetaLocalized(item.suitability.grade, locale);
                      const topPlanSlug =
                        item.recommendations[0]?.standardPlanSlug || item.recommendedPlan.slug;
                      const topPlanLabel =
                        STANDARD_PLAN_LABELS[topPlanSlug] || item.recommendedPlan.name;
                      const openHref = `/tools/land-evaluator?ref=${encodeURIComponent(
                        item.referenceCode
                      )}`;
                      const costDual = formatDualCurrency(
                        item.costEstimate.grandTotalCost,
                        currency,
                        locale,
                        { compact: currency === 'VND' }
                      );

                      return (
                        <article
                          key={item.id}
                          className={`rounded-[20px] border bg-[#FFFDF6] p-5 sm:p-6 space-y-4 transition-colors ${
                            isSelected ? 'border-[#57772E] ring-1 ring-[#57772E]/40' : 'border-[#D0D4C8]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                disabled={disableNewSelect}
                                onChange={() => handleToggleSelectCompare(item.referenceCode)}
                                className="w-4 h-4 rounded border-[#D0D4C8] accent-[#0C310A] cursor-pointer disabled:opacity-40"
                              />
                              <span className="rounded-full bg-[#FAF7ED] border border-[#D0D4C8] px-3 py-0.5 text-[12px] font-semibold text-[#0C310A] font-mono">
                                {item.referenceCode}
                              </span>
                              {isSelected && (
                                <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#57772E]">
                                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                  {isVi ? 'Đã chọn' : 'Selected'}
                                </span>
                              )}
                            </label>

                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-medium ${
                                isLiveMl
                                  ? 'bg-[#0C310A] text-[#D5E798]'
                                  : 'bg-[#FEF3C7] text-[#854D0E]'
                              }`}
                            >
                              <Cpu className="w-3 h-3" aria-hidden="true" />
                              <span>
                                {isLiveMl ? 'ML LightGBM + GBR' : isVi ? 'Dự phòng' : 'Fallback'}
                              </span>
                            </span>
                          </div>

                          <div className="flex items-start justify-between gap-4">
                            <div className="min-w-0">
                              <p className="text-[12px] font-medium text-[#57772E]">
                                {item.parcel.parcelCode} · {item.parcel.regionCode}
                              </p>
                              <h2 className="font-serif text-[21px] leading-snug text-[#0C310A] mt-0.5">
                                {item.parcel.title}
                              </h2>
                              <p className="text-[12.5px] text-[#664A42] mt-1">
                                {Math.round(item.parcel.areaM2).toLocaleString(numLocale)} m² ·{' '}
                                {isVi ? 'Dốc' : 'Slope'}{' '}
                                {(item.appliedGisFeatures?.slopeDeg ?? item.parcel.slopeDeg).toFixed(
                                  1
                                )}
                                ° · {formatDateTime(item.createdAt, locale)}
                              </p>
                            </div>

                            <div className="rounded-[14px] bg-[#FAF7ED] border border-[#D0D4C8] px-3.5 py-2 text-center shrink-0">
                              <span className="block font-serif text-[26px] leading-none text-[#0C310A] tabular-nums">
                                {item.suitability.overallScore.toFixed(1)}
                              </span>
                              <span
                                className={`inline-block mt-1 rounded-full border px-2 py-0.5 text-[12px] font-medium ${gradeInfo.badgeClass}`}
                              >
                                {gradeInfo.short}
                              </span>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2.5 text-[12.5px]">
                            <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-3 py-2">
                              <span className="block text-[12px] text-[#664A42]">
                                {isVi ? 'Mẫu nhà đề xuất' : 'Recommended Standard'}
                              </span>
                              <span className="font-semibold text-[#0C310A]">{topPlanLabel}</span>
                            </div>
                            <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-3 py-2">
                              <span className="block text-[12px] text-[#664A42]">
                                {isVi ? 'Dự toán Pro-Forma' : 'Estimated Pro-Forma'}
                              </span>
                              <span className="block font-semibold text-[#0C310A] tabular-nums">
                                {costDual.primary}
                              </span>
                              {costDual.usdReference && (
                                <span className="block text-[12px] text-[#664A42] tabular-nums">
                                  {costDual.usdReference}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="pt-2 border-t border-[#D0D4C8] flex flex-wrap items-center justify-between gap-2">
                            <a
                              href={openHref}
                              onClick={(e) => handleLinkClick(e, openHref)}
                              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0C310A] hover:text-[#57772E] no-underline"
                            >
                              <span>{isVi ? 'Mở báo cáo chi tiết' : 'Open Full Report'}</span>
                              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </a>

                            <button
                              type="button"
                              onClick={() => printSingleDossier(item, { locale, currency })}
                              className="inline-flex items-center gap-1.5 rounded-[104px] border border-[#D0D4C8] bg-[#FAF7ED] hover:bg-[#EDF4D4] px-3.5 py-1.5 text-[12px] font-medium text-[#0C310A] transition-colors cursor-pointer"
                            >
                              <FileDown className="w-3.5 h-3.5 text-[#57772E]" aria-hidden="true" />
                              <span>{isVi ? 'Xuất PDF' : 'Export PDF'}</span>
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* TAB 2: SPACE PLANS */}
            {activeTab === 'space-plans' && (
              <section className="space-y-4">
                {spacePlans.length === 0 ? (
                  <div className="rounded-[24px] border border-[#D0D4C8] bg-[#FFFDF6] p-8 sm:p-10 text-center space-y-4">
                    <h2 className="font-serif text-[24px] text-[#0C310A]">
                      {isVi
                        ? 'Chưa có bản vẽ Space Planner nào được lưu.'
                        : 'No customized Space Plans saved yet.'}
                    </h2>
                    <p className="text-[14px] text-[#664A42] max-w-[520px] mx-auto">
                      {isVi
                        ? 'Tùy biến số phòng ngủ, sảnh đệm, hiên lưới và tọa độ thửa đất trong TIE Space Planner để lưu mặt bằng vào hồ sơ.'
                        : 'Configure bedrooms, mudrooms, screened porches, and PostGIS site pins inside TIE Space Planner to store layouts in your dossier.'}
                    </p>
                    <a
                      href="/space-planner"
                      onClick={(e) => handleLinkClick(e, '/space-planner')}
                      className="inline-flex items-center gap-2 rounded-[104px] bg-[#0C310A] hover:bg-[#174814] px-5 py-2.5 text-[13.5px] font-medium text-[#FAF7ED] no-underline"
                    >
                      <span>{isVi ? 'Mở Space Planner' : 'Open Space Planner'}</span>
                      <ArrowRight className="w-4 h-4 text-[#D5E798]" aria-hidden="true" />
                    </a>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {spacePlans.map((plan) => (
                      <article
                        key={plan.id}
                        className="rounded-[20px] border border-[#D0D4C8] bg-[#FFFDF6] p-5 sm:p-6 space-y-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <span className="inline-block rounded-full bg-[#EDF4D4] border border-[#57772E]/30 px-2.5 py-0.5 text-[12px] font-medium text-[#0C310A]">
                              {formatStandardDisplay(
                                plan.standardPlan?.name,
                                plan.standardPlan?.slug
                              )}
                            </span>
                            <h2 className="font-serif text-[22px] text-[#0C310A] mt-1.5">
                              {plan.name}
                            </h2>
                            <p className="text-[12.5px] text-[#664A42] mt-0.5">
                              {isVi ? 'Cập nhật' : 'Updated'}{' '}
                              {formatDateTime(plan.updatedAt, locale)}
                            </p>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="block font-serif text-[20px] text-[#0C310A] tabular-nums">
                              {isVi
                                ? `${Math.round(plan.computedSqft * 0.092903).toLocaleString(
                                    numLocale
                                  )} m²`
                                : `${plan.computedSqft.toLocaleString(numLocale)} sqft`}
                            </span>
                            <span className="block text-[12px] text-[#57772E] font-medium tabular-nums">
                              {formatMoneyRange(
                                plan.estimatedCostLow,
                                plan.estimatedCostHigh,
                                currency,
                                locale,
                                true
                              )}
                            </span>
                            {currency === 'VND' && (
                              <span className="block text-[12px] text-[#664A42] tabular-nums">
                                ≈{' '}
                                {formatMoneyRange(
                                  plan.estimatedCostLow,
                                  plan.estimatedCostHigh,
                                  'USD',
                                  locale,
                                  true
                                )}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 text-[12px]">
                          <span className="rounded-full bg-[#FAF7ED] border border-[#D0D4C8] px-3 py-1 text-[#0C310A]">
                            {isVi
                              ? BEDROOM_LABELS_VI[plan.selectedBedrooms] || plan.selectedBedrooms
                              : plan.selectedBedrooms}
                          </span>
                          <span className="rounded-full bg-[#FAF7ED] border border-[#D0D4C8] px-3 py-1 text-[#664A42]">
                            {isVi
                              ? `${plan.selectedAddons.length} mô-đun mở rộng`
                              : `${plan.selectedAddons.length} add-on(s)`}
                          </span>
                          {plan.latitude !== null && plan.longitude !== null && (
                            <span className="rounded-full bg-[#FAF7ED] border border-[#D0D4C8] px-3 py-1 text-[#57772E] font-mono">
                              GIS Pin: {plan.latitude.toFixed(4)}, {plan.longitude.toFixed(4)}
                            </span>
                          )}
                        </div>

                        <div className="pt-2 border-t border-[#D0D4C8] flex flex-wrap items-center justify-between gap-2">
                          <a
                            href="/space-planner"
                            onClick={(e) => handleLinkClick(e, '/space-planner')}
                            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0C310A] hover:text-[#57772E] no-underline"
                          >
                            <span>
                              {isVi ? 'Chỉnh sửa trong Space Planner' : 'Edit in Space Planner'}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>

                          <button
                            type="button"
                            onClick={() => setDeletingPlan(plan)}
                            className="inline-flex items-center gap-1.5 rounded-[104px] border border-[#B4432C]/30 bg-[#FFFDF6] hover:bg-[#FDE8E4] px-3.5 py-1.5 text-[12px] font-medium text-[#8A2616] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{isVi ? 'Xóa' : 'Delete'}</span>
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* TAB 3: PROJECT ESTIMATES */}
            {activeTab === 'estimates' && (
              <section className="space-y-4">
                {estimates.length === 0 ? (
                  <div className="rounded-[24px] border border-[#D0D4C8] bg-[#FFFDF6] p-8 sm:p-10 text-center space-y-4">
                    <h2 className="font-serif text-[24px] text-[#0C310A]">
                      {isVi
                        ? 'Chưa có bảng dự toán Pro-Forma nào được khóa.'
                        : 'No Pro-Forma project estimates locked yet.'}
                    </h2>
                    <p className="text-[14px] text-[#664A42] max-w-[520px] mx-auto">
                      {isVi
                        ? 'Gửi yêu cầu cấu hình trong bộ Dự toán Pro-Forma khi đang đăng nhập để theo dõi bảng chi phí chi tiết tại đây.'
                        : 'Submit a custom architectural brief through our Pro-Forma Configurator while signed in to track itemized costs here.'}
                    </p>
                    <a
                      href="/get-started"
                      onClick={(e) => handleLinkClick(e, '/get-started')}
                      className="inline-flex items-center gap-2 rounded-[104px] bg-[#0C310A] hover:bg-[#174814] px-5 py-2.5 text-[13.5px] font-medium text-[#FAF7ED] no-underline"
                    >
                      <span>{isVi ? 'Bắt đầu Khởi tạo Dự án' : 'Start Project Onboarding'}</span>
                      <ArrowRight className="w-4 h-4 text-[#D5E798]" aria-hidden="true" />
                    </a>
                  </div>
                ) : (
                  <div className="rounded-[20px] border border-[#D0D4C8] bg-[#FFFDF6] overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[680px] text-left border-collapse text-[13px]">
                        <thead>
                          <tr className="border-b border-[#D0D4C8] bg-[#FAF7ED] text-[12px] text-[#664A42]">
                            <th className="px-4 py-3 font-medium">
                              {isVi ? 'Mã hồ sơ' : 'Reference Code'}
                            </th>
                            <th className="px-4 py-3 font-medium">
                              {isVi ? 'Mẫu nhà & Giải pháp' : 'Standard & Solution'}
                            </th>
                            <th className="px-4 py-3 font-medium">
                              {isVi ? 'Trạng thái đất' : 'Land Status'}
                            </th>
                            <th className="px-4 py-3 font-medium">
                              {isVi ? 'Tổng dự toán' : 'All-In Total'}
                            </th>
                            <th className="px-4 py-3 font-medium">
                              {isVi ? 'Thời gian gửi' : 'Submitted'}
                            </th>
                            <th className="px-4 py-3 font-medium text-right">Pro-Forma</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#D0D4C8]/70">
                          {estimates.map((est) => {
                            const totalDual = formatDualCurrency(
                              est.totalCost,
                              currency,
                              locale,
                              { compact: currency === 'VND' }
                            );
                            return (
                              <tr key={est.id} className="hover:bg-[#FAF7ED]/60 transition-colors">
                                <td className="px-4 py-3 font-semibold text-[#0C310A] whitespace-nowrap font-mono">
                                  {est.referenceCode}
                                </td>
                                <td className="px-4 py-3">
                                  <p className="font-medium text-[#0C310A]">
                                    {est.standardPlan?.name
                                      ? formatStandardDisplay(
                                          est.standardPlan.name,
                                          est.standardPlan.slug
                                        )
                                      : '—'}
                                  </p>
                                  <p className="text-[12px] text-[#664A42]">
                                    {est.housingSolution?.name ||
                                      (isVi ? 'Thiết kế tùy biến' : 'Custom Build')}
                                  </p>
                                </td>
                                <td className="px-4 py-3 capitalize text-[#664A42]">
                                  {translateLandStatus(est.landStatus, locale)}
                                </td>
                                <td className="px-4 py-3 font-semibold text-[#0C310A] tabular-nums whitespace-nowrap">
                                  <div>{totalDual.primary}</div>
                                  {totalDual.usdReference && (
                                    <div className="text-[12px] font-normal text-[#664A42]">
                                      {totalDual.usdReference}
                                    </div>
                                  )}
                                </td>
                                <td className="px-4 py-3 text-[12.5px] text-[#664A42] whitespace-nowrap">
                                  {formatDateTime(est.createdAt, locale)}
                                </td>
                                <td className="px-4 py-3 text-right whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => setInspectingEstimate(est)}
                                    className="inline-flex items-center gap-1.5 rounded-[104px] border border-[#D0D4C8] bg-[#FAF7ED] hover:bg-[#EDF4D4] px-3 py-1 text-[12px] font-medium text-[#0C310A] cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>{isVi ? 'Chi tiết' : 'Breakdown'}</span>
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* TAB 4: QUIZ & INQUIRIES (Synced with Admin Mini-CRM status) */}
            {activeTab === 'inquiries' && (
              <section aria-label={isVi ? 'Hồ sơ Khảo sát & Tư vấn' : 'Quiz & Inquiries'}>
                {inquiries.length === 0 ? (
                  <div className="rounded-[20px] border border-[#D0D4C8] bg-[#FFFDF6] p-10 text-center space-y-3">
                    <p className="font-serif text-[22px] text-[#0C310A]">
                      {isVi
                        ? 'Chưa có hồ sơ khảo sát hay yêu cầu tư vấn nào.'
                        : 'No quiz briefs or consultation inquiries yet.'}
                    </p>
                    <p className="text-[14px] text-[#664A42] max-w-md mx-auto">
                      {isVi
                        ? 'Hoàn tất khảo sát 21 bước Get Started để nhận gợi ý thửa đất PostGIS, mẫu nhà Standard và theo dõi trực tiếp tiến độ tư vấn từ kiến trúc sư TIE.'
                        : 'Complete our 21-step Get Started quiz to receive instant PostGIS parcel matches, Standard archetype recommendations, and live advisor status updates.'}
                    </p>
                    <div className="pt-2">
                      <a
                        href="/get-started"
                        onClick={(e) => handleLinkClick(e, '/get-started')}
                        className="inline-flex items-center gap-2 rounded-[104px] bg-[#0C310A] hover:bg-[#174814] px-5 py-2.5 text-[13.5px] font-medium text-[#FAF7ED] no-underline"
                      >
                        <span>
                          {isVi ? 'Bắt đầu Khảo sát 21 bước →' : 'Start 21-Step Quiz →'}
                        </span>
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {inquiries.map((item) => {
                      const statusMeta =
                        INQUIRY_STATUS_META[item.status] || INQUIRY_STATUS_META.NEW;
                      const summary = item.summary || {};
                      const isQuiz = item.type === 'QUIZ';
                      const useSlug =
                        typeof summary.intendedUseSlug === 'string'
                          ? summary.intendedUseSlug
                          : '';
                      const targetBeds =
                        typeof summary.targetBedrooms === 'number'
                          ? summary.targetBedrooms
                          : null;
                      const budgetUsd =
                        typeof summary.estimatedBudgetUsd === 'number'
                          ? summary.estimatedBudgetUsd
                          : null;
                      const regionLabel = isVi
                        ? typeof summary.matchedRegionLabelVi === 'string'
                          ? summary.matchedRegionLabelVi
                          : item.locationText || 'Việt Nam'
                        : typeof summary.matchedRegionLabelEn === 'string'
                          ? summary.matchedRegionLabelEn
                          : item.locationText || 'Vietnam';
                      const budgetDual = budgetUsd
                        ? formatDualCurrency(budgetUsd, currency, locale, { compact: true })
                        : null;
                      const messagePreview =
                        typeof summary.messagePreview === 'string' ? summary.messagePreview : '';
                      const briefingHref =
                        isQuiz && item.referenceCode
                          ? `/results/success?ref=${encodeURIComponent(item.referenceCode)}`
                          : null;

                      return (
                        <article
                          key={item.id}
                          className="rounded-[20px] border border-[#D0D4C8] bg-[#FFFDF6] p-5 flex flex-col justify-between gap-4"
                        >
                          <div className="space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="inline-flex items-center gap-2">
                                <span className="rounded-full border border-[#D0D4C8] bg-[#FAF7ED] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#0C310A]">
                                  {isQuiz
                                    ? isVi
                                      ? 'Khảo sát Get Started'
                                      : 'Onboarding Quiz'
                                    : isVi
                                      ? 'Yêu cầu Liên hệ'
                                      : 'Contact Inquiry'}
                                </span>
                                {item.referenceCode && (
                                  <span className="font-mono text-[12px] font-semibold text-[#664A42]">
                                    {item.referenceCode}
                                  </span>
                                )}
                              </div>

                              <span
                                className={`inline-flex items-center rounded-full border px-3 py-0.5 text-[11.5px] font-semibold ${statusMeta.badgeClass}`}
                              >
                                {isVi ? statusMeta.vi : statusMeta.en}
                              </span>
                            </div>

                            {isQuiz ? (
                              <div className="space-y-2">
                                <h3 className="font-serif text-[21px] leading-snug text-[#0C310A]">
                                  {isVi
                                    ? INQUIRY_USE_CASE_VI[useSlug] || 'Hồ sơ dự án nghỉ dưỡng'
                                    : useSlug
                                        .split('-')
                                        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
                                        .join(' ') || 'Project Brief'}
                                </h3>
                                <div className="flex flex-wrap gap-2 text-[12.5px] text-[#664A42]">
                                  <span className="rounded-[10px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-2.5 py-1">
                                    {isVi ? 'Khu vực:' : 'Region:'}{' '}
                                    <strong className="text-[#0C310A] font-medium">
                                      {regionLabel}
                                    </strong>
                                  </span>
                                  {targetBeds && (
                                    <span className="rounded-[10px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-2.5 py-1">
                                      {targetBeds} {isVi ? 'phòng ngủ' : 'beds'}
                                    </span>
                                  )}
                                  {budgetDual && (
                                    <span className="rounded-[10px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-2.5 py-1 tabular-nums">
                                      {budgetDual.primary}
                                    </span>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <div className="space-y-1.5">
                                <h3 className="font-serif text-[20px] leading-snug text-[#0C310A]">
                                  {item.partnershipType ||
                                    (isVi ? 'Yêu cầu tư vấn trực tiếp' : 'Direct Consultation')}
                                </h3>
                                {messagePreview && (
                                  <p className="text-[13.5px] leading-[1.55] text-[#664A42]">
                                    {messagePreview}
                                  </p>
                                )}
                              </div>
                            )}

                            <p className="text-[12px] text-[#664A42]">
                              {isVi ? 'Gửi lúc:' : 'Submitted:'}{' '}
                              {formatDateTime(item.createdAt, locale)}
                              {item.updatedAt && item.updatedAt !== item.createdAt
                                ? ` · ${isVi ? 'Cập nhật:' : 'Updated:'} ${formatDateTime(
                                    item.updatedAt,
                                    locale
                                  )}`
                                : ''}
                            </p>
                          </div>

                          <div className="pt-3 border-t border-[#D0D4C8]/70 flex flex-wrap items-center justify-between gap-2">
                            {briefingHref ? (
                              <a
                                href={briefingHref}
                                onClick={(e) => handleLinkClick(e, briefingHref)}
                                className="inline-flex items-center gap-1.5 rounded-[104px] bg-[#0C310A] hover:bg-[#174814] px-4 py-2 text-[12.5px] font-medium text-[#FAF7ED] transition-colors no-underline"
                              >
                                <span>
                                  {isVi
                                    ? 'Mở lại Hồ sơ Gợi ý AI & GIS'
                                    : 'Reopen AI & GIS Briefing'}
                                </span>
                                <ArrowRight className="w-3.5 h-3.5 text-[#D5E798]" aria-hidden="true" />
                              </a>
                            ) : (
                              <span className="text-[12px] text-[#664A42]">
                                {isVi
                                  ? 'Đội ngũ TIE sẽ phản hồi qua email đã đăng ký.'
                                  : 'Our TIE advisors will follow up via your registered email.'}
                              </span>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </>
        )}

        {currency === 'VND' && (
          <p className="text-[12px] text-[#664A42]">{getExchangeRateNote(locale)}</p>
        )}
      </div>

      {/* In-App Delete SpacePlan Modal */}
      {deletingPlan && (
        <div
          data-tie-locale={locale}
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0C310A]/45"
        >
          <div className="w-full max-w-md rounded-[20px] border border-[#D0D4C8] bg-[#FFFDF6] p-6 shadow-xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-[#FDE8E4] border border-[#B4432C]/30 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-[#8A2616]" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-serif text-[21px] text-[#0C310A]">
                  {isVi ? 'Xóa bản vẽ mặt bằng' : 'Delete Space Plan'}
                </h3>
                <p className="text-[13px] text-[#664A42] mt-1">
                  {isVi ? (
                    <>
                      Xóa vĩnh viễn <strong className="text-[#0C310A]">{deletingPlan.name}</strong>{' '}
                      khỏi tài khoản TIE của bạn?
                    </>
                  ) : (
                    <>
                      Permanently remove{' '}
                      <strong className="text-[#0C310A]">{deletingPlan.name}</strong> from your TIE
                      account?
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isDeletingPlan}
                onClick={() => setDeletingPlan(null)}
                className="rounded-[104px] border border-[#D0D4C8] bg-[#FAF7ED] px-4 py-2 text-[13px] font-medium text-[#0C310A] cursor-pointer"
              >
                {isVi ? 'Hủy' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={isDeletingPlan}
                onClick={() => void handleConfirmDeleteSpacePlan()}
                className="inline-flex items-center gap-1.5 rounded-[104px] bg-[#8A2616] hover:bg-[#701D10] disabled:opacity-60 px-4 py-2 text-[13px] font-medium text-[#FAF7ED] cursor-pointer"
              >
                {isDeletingPlan && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isVi ? 'Xác nhận xóa' : 'Confirm Delete'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-App Estimate Breakdown Modal */}
      {inspectingEstimate && (
        <div
          data-tie-locale={locale}
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0C310A]/45"
        >
          <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-[20px] border border-[#D0D4C8] bg-[#FFFDF6] shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#D0D4C8] bg-[#FAF7ED] flex items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-[22px] text-[#0C310A]">
                  Pro-Forma {inspectingEstimate.referenceCode}
                </h3>
                <p className="text-[12.5px] text-[#664A42]">
                  {formatStandardDisplay(
                    inspectingEstimate.standardPlan?.name,
                    inspectingEstimate.standardPlan?.slug
                  )}{' '}
                  ·{' '}
                  {inspectingEstimate.housingSolution?.name ||
                    translateLandStatus(inspectingEstimate.landStatus, locale)}
                </p>
              </div>
              <button
                type="button"
                aria-label={isVi ? 'Đóng chi tiết dự toán' : 'Close estimate breakdown'}
                onClick={() => setInspectingEstimate(null)}
                className="rounded-full p-2 hover:bg-[#EAE5D7] text-[#0C310A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4 text-[13px]">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(() => {
                  const totalD = formatDualCurrency(
                    inspectingEstimate.totalCost,
                    currency,
                    locale,
                    { compact: currency === 'VND' }
                  );
                  const hardD = formatDualCurrency(
                    Number(
                      inspectingEstimate.costBreakdown?.totalHardCost ??
                        inspectingEstimate.costBreakdown?.hard_cost ??
                        0
                    ),
                    currency,
                    locale,
                    { compact: currency === 'VND' }
                  );
                  const siteD = formatDualCurrency(
                    Number(
                      inspectingEstimate.costBreakdown?.sitePrepCost ??
                        inspectingEstimate.costBreakdown?.site_cost ??
                        0
                    ),
                    currency,
                    locale,
                    { compact: currency === 'VND' }
                  );
                  return (
                    <>
                      <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8] p-3">
                        <span className="block text-[12px] text-[#664A42]">
                          {isVi ? 'Tổng dự toán' : 'Estimated Total'}
                        </span>
                        <span className="block font-serif text-[20px] text-[#0C310A] tabular-nums">
                          {totalD.primary}
                        </span>
                        {totalD.usdReference && (
                          <span className="block text-[12px] text-[#664A42]">
                            {totalD.usdReference}
                          </span>
                        )}
                      </div>
                      <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8] p-3">
                        <span className="block text-[12px] text-[#664A42]">
                          {isVi ? 'Chi phí xây dựng' : 'Hard Cost'}
                        </span>
                        <span className="block font-semibold text-[#0C310A] tabular-nums">
                          {hardD.primary}
                        </span>
                        {hardD.usdReference && (
                          <span className="block text-[12px] text-[#664A42]">
                            {hardD.usdReference}
                          </span>
                        )}
                      </div>
                      <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8] p-3">
                        <span className="block text-[12px] text-[#664A42]">
                          {isVi ? 'Chuẩn bị mặt bằng' : 'Site Prep'}
                        </span>
                        <span className="block font-semibold text-[#57772E] tabular-nums">
                          {siteD.primary}
                        </span>
                        {siteD.usdReference && (
                          <span className="block text-[12px] text-[#664A42]">
                            {siteD.usdReference}
                          </span>
                        )}
                      </div>
                    </>
                  );
                })()}
              </div>

              {currency === 'VND' && (
                <p className="text-[12px] text-[#664A42]">{getExchangeRateNote(locale)}</p>
              )}

              <div>
                <h4 className="text-[12.5px] font-semibold uppercase tracking-[0.06em] text-[#664A42] mb-2">
                  {isVi ? 'Dữ liệu phân rã chi phí (JSON gốc USD)' : 'Itemized Cost Breakdown'}
                </h4>
                <pre className="rounded-[14px] border border-[#D0D4C8] bg-[#FAF7ED] p-4 text-[12px] text-[#0C310A] overflow-x-auto whitespace-pre-wrap break-words font-mono">
                  {JSON.stringify(inspectingEstimate.costBreakdown, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyEvaluationsPage;
