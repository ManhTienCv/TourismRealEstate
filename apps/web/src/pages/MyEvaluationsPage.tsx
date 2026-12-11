import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  Check,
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
  MyEstimateItemDto,
  SpacePlanItem,
  apiClient,
  clearAuthTokens,
  hasAuthTokens,
} from '../api/client';
import {
  MAX_COMPARE_REFS,
  writePinnedCompareRefs,
} from '../components/land-evaluator/LandComparisonPanel';
import { printSingleDossier } from '../components/land-evaluator/printableDossier';
import {
  formatCurrencyUsd,
  GRADE_META,
  STANDARD_PLAN_LABELS,
} from '../components/land-evaluator/types';

type DossierTabId = 'evaluations' | 'space-plans' | 'estimates';

function navigateSpa(targetPath: string): void {
  if (typeof window === 'undefined') return;
  window.history.pushState({}, '', targetPath);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const MyEvaluationsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<DossierTabId>('evaluations');
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [me, setMe] = useState<AuthMeResponse | null>(null);

  const [evaluations, setEvaluations] = useState<LandEvaluationReportDto[]>([]);
  const [spacePlans, setSpacePlans] = useState<SpacePlanItem[]>([]);
  const [estimates, setEstimates] = useState<MyEstimateItemDto[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  // Multi-select checkboxes for comparing 2-3 saved evaluations
  const [selectedCompareRefs, setSelectedCompareRefs] = useState<string[]>([]);

  // In-app modals (never window.confirm / window.alert)
  const [deletingPlan, setDeletingPlan] = useState<SpacePlanItem | null>(null);
  const [isDeletingPlan, setIsDeletingPlan] = useState(false);
  const [inspectingEstimate, setInspectingEstimate] =
    useState<MyEstimateItemDto | null>(null);

  useEffect(() => {
    document.title = 'My Dossier — TIE';
  }, []);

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
      const [evalRes, plansRes, estRes] = await Promise.all([
        apiClient.getMyLandEvaluations({ page: 1, limit: 50 }),
        apiClient.getSpacePlans(),
        apiClient.getMyEstimates({ page: 1, limit: 50 }),
      ]);
      setEvaluations(evalRes.items || []);
      setSpacePlans(Array.isArray(plansRes) ? plansRes : []);
      setEstimates(estRes.items || []);
    } catch (err) {
      // Smoothly transition back to sign-in prompt if session/refresh token expired (401)
      if (err instanceof ApiHttpError && err.status === 401) {
        clearAuthTokens();
        setMe(null);
        setEvaluations([]);
        setSpacePlans([]);
        setEstimates([]);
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
      setNoticeMessage(`Deleted space plan "${deletingPlan.name}".`);
      setDeletingPlan(null);
    } catch (err) {
      if (err instanceof ApiHttpError && err.status === 401) {
        clearAuthTokens();
        setMe(null);
        setDeletingPlan(null);
      } else {
        setErrorMessage(
          err instanceof Error ? err.message : 'Unable to delete space plan.'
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

  // 1. Loading session verification
  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#FAF7ED] text-[#0C310A] font-sans [overflow-x:clip]">
        <div className="max-w-[1280px] mx-auto px-[clamp(1.25rem,3vw,3.5rem)] pt-[118px] pb-20 flex items-center justify-center">
          <div className="inline-flex items-center gap-3 rounded-[20px] border border-[#D0D4C8] bg-[#FFFDF6] px-6 py-4 text-[14px] text-[#664A42]">
            <Loader2 className="w-4 h-4 animate-spin text-[#57772E]" aria-hidden="true" />
            <span>Verifying your TIE account session...</span>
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
      <div className="min-h-screen bg-[#FAF7ED] text-[#0C310A] font-sans [overflow-x:clip] selection:bg-[#CBE282] selection:text-[#0C310A]">
        <div className="max-w-[1280px] mx-auto px-[clamp(1.25rem,3vw,3.5rem)] pt-[114px] md:pt-[128px] pb-20">
          <div className="max-w-[640px] mx-auto rounded-[24px] border border-[#D0D4C8] bg-[#FFFDF6] p-7 sm:p-10 shadow-sm space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#EDF4D4] border border-[#57772E]/30 px-3.5 py-1 text-[12px] font-medium text-[#0C310A]">
              <Lock className="w-3.5 h-3.5 text-[#57772E]" aria-hidden="true" />
              <span>Personal Account Dossier</span>
            </div>

            <h1 className="font-serif text-[32px] sm:text-[38px] leading-[1.12] text-[#0C310A]">
              Sign in to access your saved land evaluations, floor plans &amp; estimates.
            </h1>

            <p className="text-[15px] leading-[1.6] text-[#664A42]">
              Your TIE account keeps every AI &amp; GIS parcel assessment, customized Space
              Planner draft, and Pro-Forma cost brief synced in PostgreSQL so you can compare
              sites or export A4 feasibility PDFs anytime.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={loginHref}
                onClick={(e) => handleLinkClick(e, loginHref)}
                className="inline-flex items-center gap-2 rounded-[104px] bg-[#0C310A] hover:bg-[#174814] px-6 py-3 text-[14px] font-medium text-[#FAF7ED] transition-colors no-underline"
              >
                <span>Sign In to My Dossier</span>
                <ArrowRight className="w-4 h-4 text-[#D5E798]" aria-hidden="true" />
              </a>

              <a
                href={registerHref}
                onClick={(e) => handleLinkClick(e, registerHref)}
                className="inline-flex items-center gap-2 rounded-[104px] border border-[#D0D4C8] bg-[#FAF7ED] hover:bg-[#EDF4D4] px-5 py-3 text-[14px] font-medium text-[#0C310A] transition-colors no-underline"
              >
                <span>Create Free Account</span>
              </a>
            </div>

            <div className="pt-4 border-t border-[#D0D4C8] text-[13px] text-[#664A42]">
              Want to evaluate a parcel first?{' '}
              <a
                href="/tools/land-evaluator"
                onClick={(e) => handleLinkClick(e, '/tools/land-evaluator')}
                className="font-medium text-[#0C310A] hover:text-[#57772E] underline underline-offset-2"
              >
                Open AI &amp; GIS Land Evaluator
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
      label: 'Land Evaluations',
      count: evaluations.length,
      icon: Compass,
    },
    {
      id: 'space-plans',
      label: 'Space Plans',
      count: spacePlans.length,
      icon: LayoutGrid,
    },
    {
      id: 'estimates',
      label: 'Project Estimates',
      count: estimates.length,
      icon: Calculator,
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAF7ED] text-[#1E1414] font-sans [overflow-x:clip] selection:bg-[#CBE282] selection:text-[#0C310A]">
      {/* Safe top padding below fixed 86px MegaMenuNavbar (>= 22px clearance) */}
      <div className="max-w-[1320px] mx-auto px-[clamp(1.25rem,3vw,3.5rem)] pt-[108px] md:pt-[118px] pb-20 space-y-7">
        {/* Account Header */}
        <header className="rounded-[24px] border border-[#D0D4C8] bg-[#FFFDF6] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[12.5px] font-medium text-[#57772E]">
                <FolderKanban className="w-4 h-4" aria-hidden="true" />
                <span>Saved Account Dossier</span>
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
                <span>New Land Evaluation</span>
              </a>
              <a
                href="/space-planner"
                onClick={(e) => handleLinkClick(e, '/space-planner')}
                className="inline-flex items-center gap-1.5 rounded-[104px] border border-[#D0D4C8] bg-[#FAF7ED] hover:bg-[#EDF4D4] px-4 py-2.5 text-[13px] font-medium text-[#0C310A] transition-colors no-underline"
              >
                <LayoutGrid className="w-3.5 h-3.5 text-[#57772E]" aria-hidden="true" />
                <span>Space Planner</span>
              </a>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-[104px] border border-[#D0D4C8] bg-[#FFFDF6] hover:bg-[#FDE8E4] hover:border-[#B4432C]/35 hover:text-[#8A2616] px-4 py-2.5 text-[13px] font-medium text-[#664A42] transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          {/* 3 Summary Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-4 border-t border-[#D0D4C8]">
            <div className="rounded-[16px] bg-[#FAF7ED] border border-[#D0D4C8] px-4 py-3.5">
              <span className="block text-[12px] uppercase tracking-[0.06em] text-[#664A42]">
                Saved Land Evaluations
              </span>
              <span className="font-serif text-[30px] leading-tight text-[#0C310A] tabular-nums">
                {evaluations.length}
              </span>
            </div>
            <div className="rounded-[16px] bg-[#FAF7ED] border border-[#D0D4C8] px-4 py-3.5">
              <span className="block text-[12px] uppercase tracking-[0.06em] text-[#664A42]">
                Saved Space Plans
              </span>
              <span className="font-serif text-[30px] leading-tight text-[#0C310A] tabular-nums">
                {spacePlans.length}
              </span>
            </div>
            <div className="rounded-[16px] bg-[#FAF7ED] border border-[#D0D4C8] px-4 py-3.5">
              <span className="block text-[12px] uppercase tracking-[0.06em] text-[#664A42]">
                Locked Pro-Forma Estimates
              </span>
              <span className="font-serif text-[30px] leading-tight text-[#0C310A] tabular-nums">
                {estimates.length}
              </span>
            </div>
          </div>
        </header>

        {/* Notifications */}
        {noticeMessage && (
          <div className="rounded-[16px] border border-[#57772E]/35 bg-[#EDF4D4] px-4 py-3 text-[13px] text-[#0C310A] flex items-center justify-between gap-3">
            <span>{noticeMessage}</span>
            <button
              type="button"
              aria-label="Dismiss notice"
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
          aria-label="Account dossier sections"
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
                Selected {selectedCompareRefs.length}/{MAX_COMPARE_REFS}
              </span>
              <button
                type="button"
                disabled={selectedCompareRefs.length < 2}
                onClick={handleCompareSelected}
                className="inline-flex items-center gap-1.5 rounded-[104px] bg-[#0C310A] hover:bg-[#174814] disabled:opacity-45 px-4 py-2 text-[13px] font-medium text-[#FAF7ED] transition-colors cursor-pointer"
              >
                <GitCompareArrows className="w-4 h-4 text-[#D5E798]" aria-hidden="true" />
                <span>Compare Selected ({selectedCompareRefs.length})</span>
              </button>
            </div>
          )}
        </div>

        {/* Tab Workspace */}
        {loadingData ? (
          <div className="rounded-[24px] border border-[#D0D4C8] bg-[#FFFDF6] p-12 flex flex-col items-center justify-center gap-3 text-[14px] text-[#664A42]">
            <Loader2 className="w-6 h-6 animate-spin text-[#57772E]" aria-hidden="true" />
            <span>Loading your saved TIE records...</span>
          </div>
        ) : (
          <>
            {/* TAB 1: LAND EVALUATIONS */}
            {activeTab === 'evaluations' && (
              <section className="space-y-4">
                {evaluations.length === 0 ? (
                  <div className="rounded-[24px] border border-[#D0D4C8] bg-[#FFFDF6] p-8 sm:p-10 text-center space-y-4">
                    <h2 className="font-serif text-[24px] text-[#0C310A]">
                      No AI &amp; GIS land evaluations saved yet.
                    </h2>
                    <p className="text-[14px] text-[#664A42] max-w-[520px] mx-auto">
                      Evaluate digitized PostGIS parcels or drop a custom pin while signed in to
                      save reports here for side-by-side comparison and A4 PDF export.
                    </p>
                    <a
                      href="/tools/land-evaluator"
                      onClick={(e) => handleLinkClick(e, '/tools/land-evaluator')}
                      className="inline-flex items-center gap-2 rounded-[104px] bg-[#0C310A] hover:bg-[#174814] px-5 py-2.5 text-[13.5px] font-medium text-[#FAF7ED] no-underline"
                    >
                      <span>Open AI &amp; GIS Land Evaluator</span>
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
                      const isLiveMl = item.engineMode === 'ml-random-forest';
                      const gradeInfo = GRADE_META[item.suitability.grade] || {
                        short: item.suitability.grade,
                        label: '',
                        badgeClass: 'bg-[#FAF7ED] text-[#0C310A] border-[#D0D4C8]',
                      };
                      const topPlanSlug =
                        item.recommendations[0]?.standardPlanSlug || item.recommendedPlan.slug;
                      const topPlanLabel =
                        STANDARD_PLAN_LABELS[topPlanSlug] || item.recommendedPlan.name;
                      const openHref = `/tools/land-evaluator?ref=${encodeURIComponent(
                        item.referenceCode
                      )}`;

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
                              <span className="rounded-full bg-[#FAF7ED] border border-[#D0D4C8] px-3 py-0.5 text-[12px] font-semibold text-[#0C310A]">
                                {item.referenceCode}
                              </span>
                              {isSelected && (
                                <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#57772E]">
                                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                  Selected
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
                              <span>{isLiveMl ? 'ML RF + GBR' : 'Fallback'}</span>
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
                                {Math.round(item.parcel.areaM2).toLocaleString('en-US')} m² · Slope{' '}
                                {(item.appliedGisFeatures?.slopeDeg ?? item.parcel.slopeDeg).toFixed(1)}° ·{' '}
                                {formatDateTime(item.createdAt)}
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
                                Recommended Standard
                              </span>
                              <span className="font-semibold text-[#0C310A]">{topPlanLabel}</span>
                            </div>
                            <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-3 py-2">
                              <span className="block text-[12px] text-[#664A42]">
                                Estimated Pro-Forma
                              </span>
                              <span className="font-semibold text-[#0C310A] tabular-nums">
                                {formatCurrencyUsd(item.costEstimate.grandTotalCost)}
                              </span>
                            </div>
                          </div>

                          <div className="pt-2 border-t border-[#D0D4C8] flex flex-wrap items-center justify-between gap-2">
                            <a
                              href={openHref}
                              onClick={(e) => handleLinkClick(e, openHref)}
                              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0C310A] hover:text-[#57772E] no-underline"
                            >
                              <span>Open Full Report</span>
                              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </a>

                            <button
                              type="button"
                              onClick={() => printSingleDossier(item)}
                              className="inline-flex items-center gap-1.5 rounded-[104px] border border-[#D0D4C8] bg-[#FAF7ED] hover:bg-[#EDF4D4] px-3.5 py-1.5 text-[12px] font-medium text-[#0C310A] transition-colors cursor-pointer"
                            >
                              <FileDown className="w-3.5 h-3.5 text-[#57772E]" aria-hidden="true" />
                              <span>Export PDF</span>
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
                      No customized Space Plans saved yet.
                    </h2>
                    <p className="text-[14px] text-[#664A42] max-w-[520px] mx-auto">
                      Configure bedrooms, mudrooms, screened porches, and PostGIS site pins inside
                      TIE Space Planner to store layouts in your dossier.
                    </p>
                    <a
                      href="/space-planner"
                      onClick={(e) => handleLinkClick(e, '/space-planner')}
                      className="inline-flex items-center gap-2 rounded-[104px] bg-[#0C310A] hover:bg-[#174814] px-5 py-2.5 text-[13.5px] font-medium text-[#FAF7ED] no-underline"
                    >
                      <span>Open Space Planner</span>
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
                              {plan.standardPlan?.name || 'TIE Standard'}
                            </span>
                            <h2 className="font-serif text-[22px] text-[#0C310A] mt-1.5">
                              {plan.name}
                            </h2>
                            <p className="text-[12.5px] text-[#664A42] mt-0.5">
                              Updated {formatDateTime(plan.updatedAt)}
                            </p>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="block font-serif text-[20px] text-[#0C310A] tabular-nums">
                              {plan.computedSqft.toLocaleString('en-US')} sqft
                            </span>
                            <span className="block text-[12px] text-[#57772E] font-medium tabular-nums">
                              {formatCurrencyUsd(plan.estimatedCostLow)} –{' '}
                              {formatCurrencyUsd(plan.estimatedCostHigh)}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 text-[12px]">
                          <span className="rounded-full bg-[#FAF7ED] border border-[#D0D4C8] px-3 py-1 text-[#0C310A]">
                            {plan.selectedBedrooms}
                          </span>
                          <span className="rounded-full bg-[#FAF7ED] border border-[#D0D4C8] px-3 py-1 text-[#664A42]">
                            {plan.selectedAddons.length} add-on(s)
                          </span>
                          {plan.latitude !== null && plan.longitude !== null && (
                            <span className="rounded-full bg-[#FAF7ED] border border-[#D0D4C8] px-3 py-1 text-[#57772E]">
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
                            <span>Edit in Space Planner</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>

                          <button
                            type="button"
                            onClick={() => setDeletingPlan(plan)}
                            className="inline-flex items-center gap-1.5 rounded-[104px] border border-[#B4432C]/30 bg-[#FFFDF6] hover:bg-[#FDE8E4] px-3.5 py-1.5 text-[12px] font-medium text-[#8A2616] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Delete</span>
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
                      No Pro-Forma project estimates locked yet.
                    </h2>
                    <p className="text-[14px] text-[#664A42] max-w-[520px] mx-auto">
                      Submit a custom architectural brief through our Pro-Forma Configurator while
                      signed in to track itemized costs here.
                    </p>
                    <a
                      href="/get-started"
                      onClick={(e) => handleLinkClick(e, '/get-started')}
                      className="inline-flex items-center gap-2 rounded-[104px] bg-[#0C310A] hover:bg-[#174814] px-5 py-2.5 text-[13.5px] font-medium text-[#FAF7ED] no-underline"
                    >
                      <span>Start Project Onboarding</span>
                      <ArrowRight className="w-4 h-4 text-[#D5E798]" aria-hidden="true" />
                    </a>
                  </div>
                ) : (
                  <div className="rounded-[20px] border border-[#D0D4C8] bg-[#FFFDF6] overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[680px] text-left border-collapse text-[13px]">
                        <thead>
                          <tr className="border-b border-[#D0D4C8] bg-[#FAF7ED] text-[12px] text-[#664A42]">
                            <th className="px-4 py-3 font-medium">Reference Code</th>
                            <th className="px-4 py-3 font-medium">Standard &amp; Solution</th>
                            <th className="px-4 py-3 font-medium">Land Status</th>
                            <th className="px-4 py-3 font-medium">All-In Total</th>
                            <th className="px-4 py-3 font-medium">Submitted</th>
                            <th className="px-4 py-3 font-medium text-right">Pro-Forma</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#D0D4C8]/70">
                          {estimates.map((est) => (
                            <tr key={est.id} className="hover:bg-[#FAF7ED]/60 transition-colors">
                              <td className="px-4 py-3 font-semibold text-[#0C310A] whitespace-nowrap">
                                {est.referenceCode}
                              </td>
                              <td className="px-4 py-3">
                                <p className="font-medium text-[#0C310A]">
                                  {est.standardPlan?.name || '—'}
                                </p>
                                <p className="text-[12px] text-[#664A42]">
                                  {est.housingSolution?.name || 'Custom Build'}
                                </p>
                              </td>
                              <td className="px-4 py-3 capitalize text-[#664A42]">
                                {est.landStatus}
                              </td>
                              <td className="px-4 py-3 font-semibold text-[#0C310A] tabular-nums whitespace-nowrap">
                                {formatCurrencyUsd(est.totalCost)}
                              </td>
                              <td className="px-4 py-3 text-[12.5px] text-[#664A42] whitespace-nowrap">
                                {formatDateTime(est.createdAt)}
                              </td>
                              <td className="px-4 py-3 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => setInspectingEstimate(est)}
                                  className="inline-flex items-center gap-1.5 rounded-[104px] border border-[#D0D4C8] bg-[#FAF7ED] hover:bg-[#EDF4D4] px-3 py-1 text-[12px] font-medium text-[#0C310A] cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Breakdown</span>
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </div>

      {/* In-App Delete SpacePlan Modal */}
      {deletingPlan && (
        <div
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
                <h3 className="font-serif text-[21px] text-[#0C310A]">Delete Space Plan</h3>
                <p className="text-[13px] text-[#664A42] mt-1">
                  Permanently remove <strong className="text-[#0C310A]">{deletingPlan.name}</strong>{' '}
                  from your TIE account?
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
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingPlan}
                onClick={() => void handleConfirmDeleteSpacePlan()}
                className="inline-flex items-center gap-1.5 rounded-[104px] bg-[#8A2616] hover:bg-[#701D10] disabled:opacity-60 px-4 py-2 text-[13px] font-medium text-[#FAF7ED] cursor-pointer"
              >
                {isDeletingPlan && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Confirm Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-App Estimate Breakdown Modal */}
      {inspectingEstimate && (
        <div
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
                  {inspectingEstimate.standardPlan?.name || 'TIE Standard'} ·{' '}
                  {inspectingEstimate.housingSolution?.name || inspectingEstimate.landStatus}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close estimate breakdown"
                onClick={() => setInspectingEstimate(null)}
                className="rounded-full p-2 hover:bg-[#EAE5D7] text-[#0C310A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4 text-[13px]">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8] p-3">
                  <span className="block text-[12px] text-[#664A42]">Estimated Total</span>
                  <span className="font-serif text-[22px] text-[#0C310A] tabular-nums">
                    {formatCurrencyUsd(inspectingEstimate.totalCost)}
                  </span>
                </div>
                <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8] p-3">
                  <span className="block text-[12px] text-[#664A42]">Hard Cost</span>
                  <span className="font-semibold text-[#0C310A] tabular-nums">
                    {formatCurrencyUsd(
                      Number(
                        inspectingEstimate.costBreakdown?.totalHardCost ??
                          inspectingEstimate.costBreakdown?.hard_cost ??
                          0
                      )
                    )}
                  </span>
                </div>
                <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8] p-3">
                  <span className="block text-[12px] text-[#664A42]">Site Prep</span>
                  <span className="font-semibold text-[#57772E] tabular-nums">
                    {formatCurrencyUsd(
                      Number(
                        inspectingEstimate.costBreakdown?.sitePrepCost ??
                          inspectingEstimate.costBreakdown?.site_cost ??
                          0
                      )
                    )}
                  </span>
                </div>
              </div>

              <div>
                <h4 className="text-[12.5px] font-semibold uppercase tracking-[0.06em] text-[#664A42] mb-2">
                  Itemized Cost Breakdown
                </h4>
                <pre className="rounded-[14px] border border-[#D0D4C8] bg-[#FAF7ED] p-4 text-[12px] text-[#0C310A] overflow-x-auto whitespace-pre-wrap break-words">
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
