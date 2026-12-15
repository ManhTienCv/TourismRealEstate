import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  FileDown,
  GitCompareArrows,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type { LandEvaluationReportDto } from '../../api/types';
import {
  formatDualCurrency,
  formatMoney,
  getEnergyPackageLabel,
  getExchangeRateNote,
  getFeatureLabelLocalized,
  getFinishTierLabel,
  getFoundationLabel,
  getGradeMetaLocalized,
  getHousingSolutionLabelLocalized,
  getPlanRationaleLocalized,
  getRiskFlagMessageLocalized,
  getRiskSeverityLocalized,
  useLocale,
} from '../../i18n';
import { printSingleDossier } from './printableDossier';
import { formatStandardHref, STANDARD_PLAN_LABELS } from './types';

export interface LandEvaluationReportProps {
  report: LandEvaluationReportDto | null;
  isEvaluating: boolean;
  onNavigateSpa: (targetPath: string) => void;
  isPinnedForCompare?: boolean;
  canPinMore?: boolean;
  onTogglePinCompare?: (referenceCode: string) => void;
  onExportPdf?: (report: LandEvaluationReportDto) => void;
}

export const LandEvaluationReport: React.FC<LandEvaluationReportProps> = ({
  report,
  isEvaluating,
  onNavigateSpa,
  isPinnedForCompare = false,
  canPinMore = true,
  onTogglePinCompare,
  onExportPdf,
}) => {
  const { locale, currency } = useLocale();
  const isVi = locale === 'vi';
  const numLocale = isVi ? 'vi-VN' : 'en-US';
  const [copiedRef, setCopiedRef] = useState(false);

  const handleCopyShareLink = async () => {
    if (!report || typeof window === 'undefined') return;
    const shareUrl = `${window.location.origin}/tools/land-evaluator?ref=${encodeURIComponent(
      report.referenceCode
    )}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedRef(true);
      window.setTimeout(() => setCopiedRef(false), 2200);
    } catch {
      // Fallback ignored if clipboard denied
    }
  };

  if (isEvaluating) {
    return (
      <aside className="bg-[#FFFDF6] border border-[#D0D4C8] rounded-[24px] p-6 sm:p-8 space-y-5 animate-pulse">
        <div className="h-6 w-48 rounded-full bg-[#EAE5D7]" />
        <div className="h-24 w-full rounded-[16px] bg-[#FAF7ED]" />
        <div className="h-36 w-full rounded-[16px] bg-[#FAF7ED]" />
        <div className="h-44 w-full rounded-[16px] bg-[#FAF7ED]" />
      </aside>
    );
  }

  if (!report) {
    return (
      <aside className="bg-[#FFFDF6] border border-[#D0D4C8] rounded-[24px] p-7 sm:p-9 text-left space-y-4">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#EDF4D4] px-3.5 py-1 text-[12px] font-medium text-[#0C310A]">
          <Sparkles className="w-3.5 h-3.5 text-[#57772E]" aria-hidden="true" />
          <span>
            {isVi ? 'Sẵn sàng chấm điểm AI Không gian' : 'Ready for Spatial ML Scoring'}
          </span>
        </span>
        <h2 className="font-serif text-[26px] leading-[1.2] text-[#0C310A]">
          {isVi
            ? 'Chọn một thửa đất hoặc chấm tọa độ tùy chọn để tạo Báo cáo Khả thi & Dự toán AI.'
            : 'Select a parcel or drop a custom pin to generate an AI Feasibility & Pro-Forma Report.'}
        </h2>
        <p className="text-[14.5px] leading-[1.6] text-[#664A42]">
          {isVi
            ? 'Hệ thống 3 tầng tự động trích xuất địa hình DEM & viễn thám Sentinel-2 từ PostGIS, chạy mô hình LightGBM + SHAP chấm điểm & đề xuất mẫu nhà kết hợp Gradient Boosting dự toán mặt bằng (sai số mục tiêu < 5%).'
            : 'Our 3-tier engine extracts PostGIS topography & Sentinel-2 metrics, runs LightGBM + SHAP suitability & Standard classification alongside Gradient Boosting site-prep regression (< 5% target variance), and returns an explainable build recommendation.'}
        </p>
      </aside>
    );
  }

  const isLiveMl =
    report.engineMode === 'ml-lightgbm' || report.engineMode === 'ml-random-forest';
  const algorithmName = report.selectedSuitabilityAlgorithm || 'LightGBM';
  const gradeInfo = getGradeMetaLocalized(report.suitability.grade, locale);
  const applied = report.appliedGisFeatures || report.parcel;
  const shapItems = [...(report.suitability.shapExplanations || [])]
    .sort((a, b) => Math.abs(b.shapValue) - Math.abs(a.shapValue))
    .slice(0, 6);
  const hasShap = shapItems.length > 0;
  const maxAbsShap = Math.max(0.25, ...shapItems.map((s) => Math.abs(s.shapValue)));
  const shapBaseValue =
    typeof report.suitability.shapBaseValue === 'number' &&
    Number.isFinite(report.suitability.shapBaseValue) &&
    report.suitability.shapBaseValue > 0
      ? report.suitability.shapBaseValue
      : null;
  const primaryHousingRec = report.housingSolutionRecommendations?.[0] || null;
  const recommendedSolutionSlug =
    report.recommendedHousingSolutionSlug || primaryHousingRec?.housingSolutionSlug || null;
  const contributions = [...(report.suitability.featureContributions || [])]
    .sort((a, b) => b.impact - a.impact)
    .slice(0, 5);
  const maxContribution = Math.max(0.01, ...contributions.map((c) => c.impact));

  const subScoreItems = [
    {
      label: isVi ? 'Địa hình & Độ dốc (DEM)' : 'Topography (DEM)',
      value: report.suitability.subScores.topography,
    },
    {
      label: isVi
        ? 'Cảnh quan & Sinh thái (NDVI / MNDWI)'
        : 'Landscape & Ecology (NDVI / MNDWI)',
      value: report.suitability.subScores.landscapeEcology,
    },
    {
      label: isVi ? 'Khả năng kết nối Hạ tầng' : 'Infrastructure Access',
      value: report.suitability.subScores.infrastructureAccess,
    },
  ];

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onNavigateSpa(href);
  };

  const renderDualPrice = (usdAmount: number, bold = false, accent = false) => {
    const { primary, usdReference } = formatDualCurrency(usdAmount, currency, locale, {
      compact: false,
    });
    return (
      <div className="text-right shrink-0">
        <span
          className={`block tabular-nums ${
            accent ? 'font-semibold text-[#57772E]' : bold ? 'font-semibold text-[#0C310A]' : 'font-medium text-[#0C310A]'
          }`}
        >
          {primary}
        </span>
        {usdReference && (
          <span className="block text-[12px] text-[#664A42] tabular-nums">{usdReference}</span>
        )}
      </div>
    );
  };

  const grandTotalDual = formatDualCurrency(report.costEstimate.grandTotalCost, currency, locale, {
    compact: false,
  });

  return (
    <aside className="space-y-6 min-w-0">
      {/* 1. Model Transparency Header + Overall Suitability Score */}
      <section className="bg-[#FFFDF6] border border-[#D0D4C8] rounded-[24px] p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#D0D4C8]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3.5 py-1 rounded-full bg-[#FAF7ED] border border-[#D0D4C8] text-[12.5px] font-semibold text-[#0C310A] font-mono">
              {report.referenceCode}
            </span>
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF7ED] hover:bg-[#D5E798] border border-[#D0D4C8] text-[12px] font-medium text-[#0C310A] transition-colors cursor-pointer"
            >
              {copiedRef ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#57772E]" aria-hidden="true" />
                  <span>{isVi ? 'Đã sao chép' : 'Link Copied'}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isVi ? 'Chép link chia sẻ' : 'Copy Share Link'}</span>
                </>
              )}
            </button>

            {onTogglePinCompare && (
              <button
                type="button"
                disabled={!isPinnedForCompare && !canPinMore}
                onClick={() => onTogglePinCompare(report.referenceCode)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[12px] font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                  isPinnedForCompare
                    ? 'bg-[#D5E798] border-[#57772E] text-[#0C310A]'
                    : 'bg-[#FAF7ED] hover:bg-[#EDF4D4] border-[#D0D4C8] text-[#0C310A]'
                }`}
              >
                <GitCompareArrows className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {isPinnedForCompare
                    ? isVi
                      ? 'Đã ghim so sánh'
                      : 'Pinned to Compare'
                    : canPinMore
                      ? isVi
                        ? 'Ghim so sánh'
                        : 'Pin to Compare'
                      : isVi
                        ? 'Đã đủ 3 thửa'
                        : 'Compare Full (3)'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (onExportPdf) {
                  onExportPdf(report);
                } else {
                  printSingleDossier(report, { locale, currency });
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#0C310A] hover:bg-[#174814] border border-[#0C310A] text-[12px] font-medium text-[#FAF7ED] transition-colors cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5 text-[#D5E798]" aria-hidden="true" />
              <span>{isVi ? 'Xuất PDF A4' : 'Export PDF Report'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border text-[12px] font-medium ${
                isLiveMl
                  ? 'bg-[#0C310A] text-[#D5E798] border-[#0C310A]'
                  : 'bg-[#FEF3C7] text-[#854D0E] border-[#D97706]/40'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {isLiveMl
                  ? isVi
                    ? `AI Học máy: ${algorithmName}${hasShap ? ' + SHAP' : ''} + GBR`
                    : `AI Engine: ${algorithmName}${hasShap ? ' + SHAP' : ''} + GBR`
                  : isVi
                    ? 'Dự phòng Địa kỹ thuật Tất định'
                    : 'Geotech Deterministic Fallback'}
              </span>
            </span>
            <span className="px-3 py-1 rounded-full bg-[#FAF7ED] border border-[#D0D4C8] text-[12px] text-[#664A42] font-mono">
              {report.modelVersion}
            </span>
          </div>
        </div>

        {/* Parcel Title + Score Hero */}
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-5 items-center">
          <div className="space-y-2 min-w-0">
            <div className="text-[12.5px] font-medium text-[#57772E]">
              {report.parcel.parcelCode} · {report.parcel.regionCode}
            </div>
            <h2 className="font-serif text-[26px] sm:text-[30px] leading-[1.15] text-[#0C310A]">
              {report.parcel.title}
            </h2>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span
                className={`px-3.5 py-1 rounded-full border text-[12.5px] font-medium ${gradeInfo.badgeClass}`}
              >
                {gradeInfo.short} — {gradeInfo.label}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border text-[12.5px] font-medium ${
                  report.suitability.buildable
                    ? 'bg-[#EDF4D4]/70 border-[#57772E]/35 text-[#0C310A]'
                    : 'bg-[#FDE8E4] border-[#B4432C]/35 text-[#8A2616]'
                }`}
              >
                {report.suitability.buildable ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#57772E]" aria-hidden="true" />
                ) : (
                  <ShieldAlert className="w-3.5 h-3.5 text-[#B4432C]" aria-hidden="true" />
                )}
                <span>
                  {report.suitability.buildable
                    ? isVi
                      ? 'Đủ điều kiện xây dựng'
                      : 'Buildable Parcel'
                    : isVi
                      ? 'Cần xử lý địa kỹ thuật'
                      : 'Mitigation Required'}
                </span>
              </span>
            </div>
          </div>

          <div className="rounded-[20px] bg-[#FAF7ED] border border-[#D0D4C8] px-6 py-4 text-center shrink-0">
            <span className="block text-[12px] uppercase tracking-[0.06em] text-[#664A42]">
              {isVi ? 'Điểm khả thi' : 'Suitability Score'}
            </span>
            <div className="font-serif text-[44px] leading-none text-[#0C310A] mt-1 tabular-nums">
              {report.suitability.overallScore.toFixed(1)}
            </div>
            <span className="block text-[12px] text-[#57772E] mt-1">
              {isVi ? 'trên thang 100' : 'out of 100'}
            </span>
          </div>
        </div>

        {/* 3 Pillar Sub-Scores */}
        <div className="pt-4 border-t border-[#D0D4C8] space-y-3.5">
          {subScoreItems.map((pillar) => {
            const pct = Math.max(0, Math.min(100, Math.round(pillar.value)));
            return (
              <div key={pillar.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-[13.5px]">
                  <span className="font-medium text-[#0C310A]">{pillar.label}</span>
                  <span className="font-semibold text-[#57772E] tabular-nums">
                    {pillar.value.toFixed(1)} / 100
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#EAE5D7] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#57772E] transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Local AI Explainability: Signed Diverging SHAP Chart (+ / -) or Legacy Contributions + Risk Flags + Applied GIS */}
      <section className="bg-[#FFFDF6] border border-[#D0D4C8] rounded-[24px] p-6 sm:p-7 space-y-6">
        {hasShap ? (
          <div data-testid="shap-diverging-chart" className="space-y-4">
            <div className="space-y-1.5">
              <span className="text-[12px] uppercase tracking-[0.08em] font-medium text-[#57772E]">
                {isVi
                  ? 'Giải thích Mô hình AI Cục bộ · SHAP TreeExplainer'
                  : 'Local AI Explainability · SHAP TreeExplainer'}
              </span>
              <h3 className="font-serif text-[22px] text-[#0C310A]">
                {isVi
                  ? 'Biểu đồ Tác động SHAP có dấu (+ / -) từng Yếu tố GIS'
                  : 'Signed SHAP Feature Impact (+ / -) Breakdown'}
              </h3>
              <p className="text-[13px] text-[#664A42] leading-[1.5]">
                {isVi
                  ? 'Giá trị SHAP (shap.TreeExplainer) đo trực tiếp mức tăng (+) hoặc giảm (-) của từng đặc trưng địa hình, sinh thái và hạ tầng so với điểm mặt bằng cơ sở.'
                  : 'SHAP values (shap.TreeExplainer) quantify how each terrain, ecology, and infrastructure variable shifts this parcel score up (+) or down (-) from the model baseline.'}
              </p>
            </div>

            {/* Base Value & Positive / Negative Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] bg-[#FAF7ED] border border-[#D0D4C8]/85 px-3.5 py-2.5 text-[12px]">
              {shapBaseValue !== null && (
                <div
                  data-testid="shap-base-value"
                  className="inline-flex flex-wrap items-center gap-1.5 font-medium text-[#0C310A] tabular-nums"
                >
                  <span className="text-[#664A42]">
                    {isVi ? 'Điểm cơ sở (Base):' : 'SHAP Base Value:'}
                  </span>
                  <span className="font-mono font-semibold">{shapBaseValue.toFixed(1)}</span>
                  <span aria-hidden="true" className="text-[#664A42]">
                    →
                  </span>
                  <span className="font-mono font-semibold text-[#4A772F]">
                    {report.suitability.overallScore.toFixed(1)}
                  </span>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1.5 text-[#0C310A]">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#4A772F] shrink-0" />
                  <span>{isVi ? '+ Tăng độ phù hợp' : '+ Positive lift'}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#8A2616]">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#B4432C] shrink-0" />
                  <span>{isVi ? '− Giảm độ phù hợp' : '− Negative penalty'}</span>
                </span>
              </div>
            </div>

            {/* Diverging Horizontal Bars (Responsive stack on mobile 390px — zero overlap) */}
            <div className="space-y-3.5">
              {shapItems.map((item, idx) => {
                const isPositive = item.shapValue >= 0;
                const halfBarPct = Math.max(
                  8,
                  Math.min(100, Math.round((Math.abs(item.shapValue) / maxAbsShap) * 100))
                );
                const signedStr = `${isPositive ? '+' : ''}${item.shapValue.toFixed(2)}`;
                const formattedVal = Number.isInteger(item.value)
                  ? item.value.toLocaleString(numLocale)
                  : item.value.toLocaleString(numLocale, {
                      minimumFractionDigits: 1,
                      maximumFractionDigits: 2,
                    });
                const featureTitle = isVi ? item.labelVi : item.labelEn;
                const explanationText = isVi ? item.explanationVi : item.explanationEn;

                return (
                  <div
                    key={`${item.feature}-${idx}`}
                    data-testid="shap-bar-row"
                    className="rounded-[14px] border border-[#E2DDD5] bg-[#FAF7ED]/65 px-3.5 py-3 space-y-2"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <div className="min-w-0 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className="text-[13px] font-semibold text-[#0C310A]">
                          {idx + 1}. {featureTitle}
                        </span>
                        <span className="text-[12px] font-mono text-[#664A42] tabular-nums">
                          ({formattedVal}
                          {item.unit ? ` ${item.unit}` : ''})
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-mono font-semibold tabular-nums shrink-0 ${
                          isPositive
                            ? 'bg-[#EDF4D4] text-[#0C310A] border border-[#4A772F]/35'
                            : 'bg-[#FDE8E4] text-[#8A2616] border border-[#B4432C]/35'
                        }`}
                      >
                        {signedStr} {isVi ? 'điểm' : 'pts'}
                      </span>
                    </div>

                    {/* Two-way diverging track with center 0 axis */}
                    <div
                      className="relative grid grid-cols-2 h-3 w-full rounded-full bg-[#FFFDF6] border border-[#D0D4C8] overflow-hidden"
                      aria-hidden="true"
                    >
                      <div className="flex justify-end items-center pr-[1px]">
                        {!isPositive && (
                          <div
                            className="h-full rounded-l-full bg-[#B4432C] transition-all duration-500"
                            style={{ width: `${halfBarPct}%` }}
                          />
                        )}
                      </div>
                      <div className="flex justify-start items-center pl-[1px]">
                        {isPositive && (
                          <div
                            className="h-full rounded-r-full bg-[#4A772F] transition-all duration-500"
                            style={{ width: `${halfBarPct}%` }}
                          />
                        )}
                      </div>
                      <span className="pointer-events-none absolute left-1/2 top-0 bottom-0 w-[1.5px] -translate-x-1/2 bg-[#0C310A]/45" />
                    </div>

                    {explanationText && (
                      <p className="text-[12.5px] text-[#664A42] leading-[1.45]">
                        {explanationText}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div>
            <span className="text-[12px] uppercase tracking-[0.08em] font-medium text-[#57772E]">
              {isVi ? 'Giải thích Mô hình AI Cục bộ' : 'Local AI Explainability'}
            </span>
            <h3 className="font-serif text-[22px] text-[#0C310A] mt-1">
              {isVi
                ? 'Top-5 Đặc trưng Tác động đến Điểm Thửa đất'
                : 'Top-5 Parcel Feature Contributions'}
            </h3>
            <p className="text-[13.5px] text-[#664A42] mt-1">
              {isVi
                ? 'Tỷ trọng tương đối của từng biến vật lý địa hình và viễn thám quyết định điểm số của riêng thửa đất này.'
                : "Relative weight of each physical & remote-sensing variable driving this parcel's score."}
            </p>

            <div className="mt-4 space-y-3">
              {contributions.map((item, idx) => {
                const pctDisplay = (item.impact * 100).toFixed(1);
                const barWidth = Math.max(8, Math.round((item.impact / maxContribution) * 100));
                return (
                  <div key={`${item.feature}-${idx}`} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <span className="font-medium text-[#0C310A]">
                        {idx + 1}. {getFeatureLabelLocalized(item.feature, locale)}
                      </span>
                      <span className="font-semibold text-[#0C310A] tabular-nums">
                        {pctDisplay}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-[#FAF7ED] border border-[#D0D4C8]/80 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          idx === 0 ? 'bg-[#0C310A]' : 'bg-[#57772E]'
                        }`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Geotechnical Risk Flags */}
        <div className="pt-5 border-t border-[#D0D4C8] space-y-3">
          <h4 className="font-serif text-[19px] text-[#0C310A]">
            {isVi
              ? 'Cảnh báo Địa kỹ thuật & Khuyến nghị Thực địa'
              : 'Geotechnical Alerts & Site Advisories'}
          </h4>
          {report.suitability.riskFlags.length === 0 ? (
            <div className="rounded-[14px] bg-[#EDF4D4]/60 border border-[#57772E]/30 px-4 py-3 flex items-center gap-2.5 text-[13.5px] text-[#0C310A]">
              <CheckCircle2 className="w-4 h-4 text-[#57772E] shrink-0" aria-hidden="true" />
              <span>
                {isVi
                  ? 'Không phát hiện rủi ro nghiêm trọng về độ dốc, ngập lụt hoặc tiếp cận đường trên thửa đất này.'
                  : 'No critical slope, flood, or access hazards detected on this parcel.'}
              </span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {report.suitability.riskFlags.map((flag, idx) => {
                const style = getRiskSeverityLocalized(flag.severity, locale);
                const msg = getRiskFlagMessageLocalized(flag, locale, {
                  slopeDeg: applied.slopeDeg,
                  distRoadM: applied.distRoadM,
                  distPowerM: applied.distPowerM,
                });
                return (
                  <div
                    key={`${flag.code}-${idx}`}
                    className={`rounded-[14px] border px-4 py-3 flex items-start gap-3 text-[13.5px] ${style.box}`}
                  >
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[12px] uppercase tracking-[0.04em]">
                          {style.label}
                        </span>
                        {!isVi && (
                          <span className="text-[12px] opacity-80 font-mono">· {flag.code}</span>
                        )}
                      </div>
                      <p className="mt-0.5 leading-snug">{msg}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Applied Effective GIS Parameters */}
        <div className="pt-5 border-t border-[#D0D4C8]">
          <h4 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[#664A42] mb-3">
            {isVi ? 'Thông số GIS Hiệu lực Đã Áp dụng' : 'Applied Effective GIS Features'}
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-[13px]">
            <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-3.5 py-2.5">
              <span className="block text-[12px] text-[#664A42]">
                {isVi ? 'Độ dốc DEM' : 'DEM Slope'}
              </span>
              <span className="font-semibold text-[#0C310A]">{applied.slopeDeg.toFixed(1)}°</span>
            </div>
            <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-3.5 py-2.5">
              <span className="block text-[12px] text-[#664A42]">
                {isVi ? 'Cao độ' : 'Elevation'}
              </span>
              <span className="font-semibold text-[#0C310A]">{Math.round(applied.elevationM)} m</span>
            </div>
            <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-3.5 py-2.5">
              <span className="block text-[12px] text-[#664A42]">NDVI / MNDWI</span>
              <span className="font-semibold text-[#0C310A]">
                {applied.ndvi.toFixed(2)} / {applied.mndwi.toFixed(2)}
              </span>
            </div>
            <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-3.5 py-2.5">
              <span className="block text-[12px] text-[#664A42]">
                {isVi ? 'Cách đường bộ' : 'Road Distance'}
              </span>
              <span className="font-semibold text-[#0C310A]">{Math.round(applied.distRoadM)} m</span>
            </div>
            <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-3.5 py-2.5">
              <span className="block text-[12px] text-[#664A42]">
                {isVi ? 'Cách lưới điện' : 'Power Distance'}
              </span>
              <span className="font-semibold text-[#0C310A]">{Math.round(applied.distPowerM)} m</span>
            </div>
            <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-3.5 py-2.5">
              <span className="block text-[12px] text-[#664A42]">
                {isVi ? 'Rủi ro ngập' : 'Flood Risk'}
              </span>
              <span className="font-semibold text-[#0C310A]">
                {applied.floodRiskIndex.toFixed(2)}
              </span>
            </div>
            {typeof report.appliedGisFeatures?.distTourismM === 'number' && (
              <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-3.5 py-2.5">
                <span className="block text-[12px] text-[#664A42]">
                  {isVi ? 'Cách điểm du lịch' : 'Tourism Distance'}
                </span>
                <span className="font-semibold text-[#0C310A]">
                  {Math.round(report.appliedGisFeatures.distTourismM).toLocaleString(numLocale)} m
                </span>
              </div>
            )}
            {typeof report.appliedGisFeatures?.amenityCount1km === 'number' && (
              <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-3.5 py-2.5">
                <span className="block text-[12px] text-[#664A42]">
                  {isVi ? 'Tiện ích 1 km / 3 km' : 'Amenities 1km / 3km'}
                </span>
                <span className="font-semibold text-[#0C310A]">
                  {report.appliedGisFeatures.amenityCount1km} /{' '}
                  {report.appliedGisFeatures.amenityCount3km ??
                    report.appliedGisFeatures.amenityCount1km}
                </span>
              </div>
            )}
            <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-3.5 py-2.5">
              <span className="block text-[12px] text-[#664A42]">
                {isVi ? 'Cách mặt nước' : 'Water Distance'}
              </span>
              <span className="font-semibold text-[#0C310A]">
                {Math.round(applied.distWaterM).toLocaleString(numLocale)} m
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Top-3 Recommended TIE Modular Standards + Recommended Housing Solution */}
      <section className="bg-[#FFFDF6] border border-[#D0D4C8] rounded-[24px] p-6 sm:p-7 space-y-4">
        <div>
          <span className="text-[12px] uppercase tracking-[0.08em] font-medium text-[#57772E]">
            {isVi ? 'Kết quả Tư vấn Học máy Đa mục tiêu' : 'Multi-Output ML Advisory'}
          </span>
          <h3 className="font-serif text-[22px] text-[#0C310A] mt-1">
            {isVi ? 'Top-3 Mẫu nhà Mô-đun TIE Đề xuất' : 'Top-3 Recommended TIE Standards'}
          </h3>
        </div>

        {recommendedSolutionSlug && (
          <div className="rounded-[16px] border border-[#57772E]/35 bg-[#FAF7ED] px-4 py-3.5 space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[#57772E]">
                {isVi
                  ? 'Mô hình BĐS nghỉ dưỡng phù hợp nhất'
                  : 'Recommended Housing Solution Model'}
              </span>
              {primaryHousingRec && (
                <span className="text-[12px] font-semibold text-[#0C310A] tabular-nums">
                  {Math.round(primaryHousingRec.confidence * 100)}% {isVi ? 'phù hợp' : 'fit'}
                </span>
              )}
            </div>
            <div className="font-serif text-[19px] text-[#0C310A]">
              {getHousingSolutionLabelLocalized(recommendedSolutionSlug, locale)}
            </div>
            {primaryHousingRec && (
              <p className="text-[13px] text-[#664A42] leading-snug">
                {isVi ? primaryHousingRec.rationaleVi : primaryHousingRec.rationaleEn}
              </p>
            )}
          </div>
        )}

        <div className="space-y-3.5">
          {report.recommendations.slice(0, 3).map((rec, idx) => {
            const displayName =
              STANDARD_PLAN_LABELS[rec.standardPlanSlug] || rec.standardPlanSlug;
            const confidencePct = Math.round(rec.confidence * 100);
            const foundationLabel = getFoundationLabel(rec.recommendedFoundation, locale);
            const energyLabel = getEnergyPackageLabel(rec.recommendedEnergyPackage, locale);
            const rationale = getPlanRationaleLocalized(
              rec.standardPlanSlug,
              rec.rationale,
              locale
            );
            const standardHref = formatStandardHref(rec.standardPlanSlug);

            return (
              <div
                key={`${rec.standardPlanSlug}-${idx}`}
                className={`rounded-[18px] border p-5 space-y-3 ${
                  idx === 0
                    ? 'bg-[#EDF4D4]/65 border-[#57772E]'
                    : 'bg-[#FAF7ED] border-[#D0D4C8]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#0C310A] text-[#FAF7ED] text-[12.5px] font-semibold">
                      #{idx + 1}
                    </span>
                    <h4 className="font-serif text-[21px] text-[#0C310A] leading-none">
                      {displayName}
                    </h4>
                    {idx === 0 && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#D5E798] text-[#0C310A] text-[12px] font-medium">
                        {isVi ? 'Tối ưu nhất' : 'Best Fit'}
                      </span>
                    )}
                  </div>
                  <span className="text-[13.5px] font-semibold text-[#57772E] tabular-nums">
                    {confidencePct}% {isVi ? 'phù hợp' : 'match'}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 text-[12.5px]">
                  <span className="px-3 py-1 rounded-full bg-[#FFFDF6] border border-[#D0D4C8] text-[#0C310A]">
                    {isVi ? 'Móng:' : 'Foundation:'} <strong>{foundationLabel}</strong>
                  </span>
                  <span className="px-3 py-1 rounded-full bg-[#FFFDF6] border border-[#D0D4C8] text-[#0C310A]">
                    {isVi ? 'Năng lượng:' : 'Energy:'} <strong>{energyLabel}</strong>
                  </span>
                </div>

                <p className="text-[13.5px] text-[#664A42] leading-[1.55]">{rationale}</p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href={standardHref}
                    onClick={(e) => handleLinkClick(e, standardHref)}
                    className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#0C310A] hover:text-[#57772E] transition-colors no-underline"
                  >
                    <span>{isVi ? `Xem mẫu ${displayName}` : `Explore ${displayName}`}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                  <span className="text-[#D0D4C8]" aria-hidden="true">
                    |
                  </span>
                  <a
                    href="/space-planner"
                    onClick={(e) => handleLinkClick(e, '/space-planner')}
                    className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#57772E] hover:text-[#0C310A] transition-colors no-underline"
                  >
                    <span>
                      {isVi ? 'Tùy biến trong Space Planner' : 'Customize in Space Planner'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Site-Adjusted Dynamic Cost Pro-Forma (GBR Site-Prep Regression) */}
      <section className="bg-[#FFFDF6] border border-[#D0D4C8] rounded-[24px] p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="text-[12px] uppercase tracking-[0.08em] font-medium text-[#57772E]">
              {isVi ? 'Hồi quy Chi phí Gradient Boosting' : 'Gradient Boosting Cost Regression'}
            </span>
            <h3 className="font-serif text-[22px] text-[#0C310A] mt-1">
              {isVi ? 'Bảng Dự toán Pro-Forma Thực địa' : 'Site-Adjusted Cost Pro-Forma'}
            </h3>
            <p className="text-[13px] text-[#664A42] mt-0.5">
              {isVi ? 'Theo mẫu' : 'Based on'}{' '}
              {STANDARD_PLAN_LABELS[report.recommendedPlan?.slug] ||
                report.costEstimate.recommendedPlanName}{' '}
              ·{' '}
              {isVi
                ? `${Math.round(report.costEstimate.sqft * 0.092903).toLocaleString(numLocale)} m²`
                : `${report.costEstimate.sqft.toLocaleString(numLocale)} sqft`}{' '}
              · {getFinishTierLabel(report.costEstimate.finishTier, locale)}
            </p>
          </div>

          <span className="px-3.5 py-1.5 rounded-full bg-[#EDF4D4] border border-[#57772E]/35 text-[12px] font-semibold text-[#0C310A]">
            {isVi
              ? `Sai số mục tiêu ±${report.costEstimate.expectedVariancePct.toFixed(1)}% (< 5%)`
              : `Target Variance ±${report.costEstimate.expectedVariancePct.toFixed(1)}% (< 5%)`}
          </span>
        </div>

        <div className="divide-y divide-[#D0D4C8]/80 text-[14px]">
          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-[#664A42]">
              {isVi
                ? `Chi phí xây dựng mô-đun cơ sở (Hệ số vùng ×${report.costEstimate.regionalHardCostMultiplier.toFixed(2)})`
                : `Base Modular Hard Cost (Regional Index ×${report.costEstimate.regionalHardCostMultiplier.toFixed(2)})`}
            </span>
            {renderDualPrice(report.costEstimate.baseHardCost)}
          </div>
          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-[#664A42]">
              {isVi
                ? 'Hoàn thiện nội thất & Lớp vỏ bao che kiến trúc'
                : 'Interior Finish & Architectural Cladding'}
            </span>
            {renderDualPrice(report.costEstimate.finishAndCladdingCost)}
          </div>
          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-[#664A42]">
              {isVi
                ? 'Chuẩn bị mặt bằng, san nền & hạ tầng (AI GBR)'
                : 'ML Site Preparation, Grading & Utilities (GBR)'}
            </span>
            {renderDualPrice(report.costEstimate.sitePrepCost, true, true)}
          </div>
          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-[#664A42]">
              {isVi
                ? 'Tư vấn kiến trúc, kết cấu & pháp lý (Soft Costs)'
                : 'Architectural Engineering & Soft Costs'}
            </span>
            {renderDualPrice(report.costEstimate.softCost)}
          </div>
          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-[#664A42]">
              {isVi ? 'Dự phòng phát sinh chủ đầu tư (5%)' : '5% Owner Contingency Reserve'}
            </span>
            {renderDualPrice(report.costEstimate.contingencyCost)}
          </div>
          <div className="pt-4 flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <span className="block font-serif text-[20px] text-[#0C310A]">
                {isVi ? 'Tổng mức đầu tư ước tính' : 'Estimated All-In Project Cost'}
              </span>
              <span className="text-[12.5px] text-[#664A42]">
                {isVi ? 'Đơn giá bình quân:' : 'Effective rate:'}{' '}
                {isVi
                  ? `${formatMoney(
                      Math.round(report.costEstimate.pricePerSqft / 0.092903),
                      currency,
                      locale,
                      { compact: false }
                    )} / m²`
                  : `${formatMoney(report.costEstimate.pricePerSqft, currency, locale, {
                      compact: false,
                    })} / sqft`}
              </span>
            </div>
            <div className="text-right">
              <span className="block font-serif text-[28px] sm:text-[32px] leading-none text-[#0C310A] tabular-nums">
                {grandTotalDual.primary}
              </span>
              {grandTotalDual.usdReference && (
                <span className="block text-[12.5px] font-medium text-[#57772E] mt-1 tabular-nums">
                  {grandTotalDual.usdReference}
                </span>
              )}
            </div>
          </div>
        </div>

        {currency === 'VND' && (
          <p className="text-[12px] text-[#664A42] pt-2 border-t border-[#D0D4C8]/60">
            {getExchangeRateNote(locale)}
          </p>
        )}
      </section>
    </aside>
  );
};

export default LandEvaluationReport;
