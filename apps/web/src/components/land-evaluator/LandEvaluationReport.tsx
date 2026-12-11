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
import { printSingleDossier } from './printableDossier';
import {
  ENERGY_PACKAGE_LABELS,
  formatCurrencyUsd,
  formatFeatureLabel,
  formatStandardHref,
  FOUNDATION_LABELS,
  GRADE_META,
  STANDARD_PLAN_LABELS,
} from './types';

export interface LandEvaluationReportProps {
  report: LandEvaluationReportDto | null;
  isEvaluating: boolean;
  onNavigateSpa: (targetPath: string) => void;
  isPinnedForCompare?: boolean;
  canPinMore?: boolean;
  onTogglePinCompare?: (referenceCode: string) => void;
  onExportPdf?: (report: LandEvaluationReportDto) => void;
}

function getSeverityBadge(severity: string): { box: string; label: string } {
  const lower = (severity || '').toLowerCase();
  if (lower === 'high' || lower === 'critical') {
    return {
      box: 'bg-[#FDE8E4] border-[#B4432C]/35 text-[#8A2616]',
      label: 'High Priority',
    };
  }
  if (lower === 'medium' || lower === 'warning') {
    return {
      box: 'bg-[#FEF3C7] border-[#D97706]/35 text-[#854D0E]',
      label: 'Moderate Notice',
    };
  }
  return {
    box: 'bg-[#EDF4D4]/70 border-[#57772E]/30 text-[#0C310A]',
    label: 'Advisory',
  };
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
          <span>Ready for Spatial ML Scoring</span>
        </span>
        <h2 className="font-serif text-[26px] leading-[1.2] text-[#0C310A]">
          Select a parcel or drop a custom pin to generate an AI Feasibility &amp; Pro-Forma Report.
        </h2>
        <p className="text-[14.5px] leading-[1.6] text-[#664A42]">
          Our 3-tier engine extracts PostGIS topography &amp; Sentinel-2 metrics, runs Random Forest
          suitability + Standard classification alongside Gradient Boosting site-prep regression
          (&lt; 5% target variance), and returns an explainable build recommendation.
        </p>
      </aside>
    );
  }

  const isLiveMl = report.engineMode === 'ml-random-forest';
  const gradeInfo = GRADE_META[report.suitability.grade] || {
    short: report.suitability.grade,
    label: 'Evaluated Site',
    badgeClass: 'bg-[#FAF7ED] text-[#0C310A] border-[#D0D4C8]',
  };
  const applied = report.appliedGisFeatures || report.parcel;
  const contributions = [...(report.suitability.featureContributions || [])]
    .sort((a, b) => b.impact - a.impact)
    .slice(0, 5);
  const maxContribution = Math.max(0.01, ...contributions.map((c) => c.impact));

  const subScoreItems = [
    { label: 'Topography (DEM)', value: report.suitability.subScores.topography },
    {
      label: 'Landscape & Ecology (NDVI / MNDWI)',
      value: report.suitability.subScores.landscapeEcology,
    },
    {
      label: 'Infrastructure Access',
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

  return (
    <aside className="space-y-6 min-w-0">
      {/* 1. Model Transparency Header + Overall Suitability Score */}
      <section className="bg-[#FFFDF6] border border-[#D0D4C8] rounded-[24px] p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#D0D4C8]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3.5 py-1 rounded-full bg-[#FAF7ED] border border-[#D0D4C8] text-[12.5px] font-semibold text-[#0C310A]">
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
                  <span>Link Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy Share Link</span>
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
                    ? 'Pinned to Compare'
                    : canPinMore
                      ? 'Pin to Compare'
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
                  printSingleDossier(report);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#0C310A] hover:bg-[#174814] border border-[#0C310A] text-[12px] font-medium text-[#FAF7ED] transition-colors cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5 text-[#D5E798]" aria-hidden="true" />
              <span>Export PDF Report</span>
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
                  ? 'AI Engine: Random Forest + GBR'
                  : 'Geotech Deterministic Fallback'}
              </span>
            </span>
            <span className="px-3 py-1 rounded-full bg-[#FAF7ED] border border-[#D0D4C8] text-[12px] text-[#664A42]">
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
                  {report.suitability.buildable ? 'Buildable Parcel' : 'Mitigation Required'}
                </span>
              </span>
            </div>
          </div>

          <div className="rounded-[20px] bg-[#FAF7ED] border border-[#D0D4C8] px-6 py-4 text-center shrink-0">
            <span className="block text-[12px] uppercase tracking-[0.06em] text-[#664A42]">
              Suitability Score
            </span>
            <div className="font-serif text-[44px] leading-none text-[#0C310A] mt-1">
              {report.suitability.overallScore.toFixed(1)}
            </div>
            <span className="block text-[12px] text-[#57772E] mt-1">out of 100</span>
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

      {/* 2. Local AI Explainability: Top-5 Feature Contributions + Risk Flags + Applied GIS */}
      <section className="bg-[#FFFDF6] border border-[#D0D4C8] rounded-[24px] p-6 sm:p-7 space-y-6">
        <div>
          <span className="text-[12px] uppercase tracking-[0.08em] font-medium text-[#57772E]">
            Local AI Explainability
          </span>
          <h3 className="font-serif text-[22px] text-[#0C310A] mt-1">
            Top-5 Parcel Feature Contributions
          </h3>
          <p className="text-[13.5px] text-[#664A42] mt-1">
            Relative weight of each physical &amp; remote-sensing variable driving this parcel&apos;s
            score.
          </p>

          <div className="mt-4 space-y-3">
            {contributions.map((item, idx) => {
              const pctDisplay = (item.impact * 100).toFixed(1);
              const barWidth = Math.max(8, Math.round((item.impact / maxContribution) * 100));
              return (
                <div key={`${item.feature}-${idx}`} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="font-medium text-[#0C310A]">
                      {idx + 1}. {formatFeatureLabel(item.feature)}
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

        {/* Geotechnical Risk Flags */}
        <div className="pt-5 border-t border-[#D0D4C8] space-y-3">
          <h4 className="font-serif text-[19px] text-[#0C310A]">
            Geotechnical Alerts &amp; Site Advisories
          </h4>
          {report.suitability.riskFlags.length === 0 ? (
            <div className="rounded-[14px] bg-[#EDF4D4]/60 border border-[#57772E]/30 px-4 py-3 flex items-center gap-2.5 text-[13.5px] text-[#0C310A]">
              <CheckCircle2 className="w-4 h-4 text-[#57772E] shrink-0" aria-hidden="true" />
              <span>No critical slope, flood, or access hazards detected on this parcel.</span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {report.suitability.riskFlags.map((flag, idx) => {
                const style = getSeverityBadge(flag.severity);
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
                        <span className="text-[12px] opacity-80">· {flag.code}</span>
                      </div>
                      <p className="mt-0.5 leading-snug">{flag.message}</p>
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
            Applied Effective GIS Features
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-[13px]">
            <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-3.5 py-2.5">
              <span className="block text-[12px] text-[#664A42]">DEM Slope</span>
              <span className="font-semibold text-[#0C310A]">{applied.slopeDeg.toFixed(1)}°</span>
            </div>
            <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-3.5 py-2.5">
              <span className="block text-[12px] text-[#664A42]">Elevation</span>
              <span className="font-semibold text-[#0C310A]">{Math.round(applied.elevationM)} m</span>
            </div>
            <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-3.5 py-2.5">
              <span className="block text-[12px] text-[#664A42]">NDVI / MNDWI</span>
              <span className="font-semibold text-[#0C310A]">
                {applied.ndvi.toFixed(2)} / {applied.mndwi.toFixed(2)}
              </span>
            </div>
            <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-3.5 py-2.5">
              <span className="block text-[12px] text-[#664A42]">Road Distance</span>
              <span className="font-semibold text-[#0C310A]">{Math.round(applied.distRoadM)} m</span>
            </div>
            <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-3.5 py-2.5">
              <span className="block text-[12px] text-[#664A42]">Power Distance</span>
              <span className="font-semibold text-[#0C310A]">{Math.round(applied.distPowerM)} m</span>
            </div>
            <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-3.5 py-2.5">
              <span className="block text-[12px] text-[#664A42]">Flood Risk</span>
              <span className="font-semibold text-[#0C310A]">
                {applied.floodRiskIndex.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Top-3 Recommended TIE Modular Standards */}
      <section className="bg-[#FFFDF6] border border-[#D0D4C8] rounded-[24px] p-6 sm:p-7 space-y-4">
        <div>
          <span className="text-[12px] uppercase tracking-[0.08em] font-medium text-[#57772E]">
            Random Forest Classifier Output
          </span>
          <h3 className="font-serif text-[22px] text-[#0C310A] mt-1">
            Top-3 Recommended TIE Standards
          </h3>
        </div>

        <div className="space-y-3.5">
          {report.recommendations.slice(0, 3).map((rec, idx) => {
            const displayName =
              STANDARD_PLAN_LABELS[rec.standardPlanSlug] || rec.standardPlanSlug;
            const confidencePct = Math.round(rec.confidence * 100);
            const foundationLabel =
              FOUNDATION_LABELS[rec.recommendedFoundation] || rec.recommendedFoundation;
            const energyLabel =
              ENERGY_PACKAGE_LABELS[rec.recommendedEnergyPackage] ||
              rec.recommendedEnergyPackage;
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
                        Best Fit
                      </span>
                    )}
                  </div>
                  <span className="text-[13.5px] font-semibold text-[#57772E] tabular-nums">
                    {confidencePct}% match
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 text-[12.5px]">
                  <span className="px-3 py-1 rounded-full bg-[#FFFDF6] border border-[#D0D4C8] text-[#0C310A]">
                    Foundation: <strong>{foundationLabel}</strong>
                  </span>
                  <span className="px-3 py-1 rounded-full bg-[#FFFDF6] border border-[#D0D4C8] text-[#0C310A]">
                    Energy: <strong>{energyLabel}</strong>
                  </span>
                </div>

                <p className="text-[13.5px] text-[#664A42] leading-[1.55]">{rec.rationale}</p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href={standardHref}
                    onClick={(e) => handleLinkClick(e, standardHref)}
                    className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#0C310A] hover:text-[#57772E] transition-colors no-underline"
                  >
                    <span>Explore {displayName}</span>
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
                    <span>Customize in Space Planner</span>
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
              Gradient Boosting Cost Regression
            </span>
            <h3 className="font-serif text-[22px] text-[#0C310A] mt-1">
              Site-Adjusted Cost Pro-Forma
            </h3>
            <p className="text-[13px] text-[#664A42] mt-0.5">
              Based on {report.costEstimate.recommendedPlanName} ·{' '}
              {report.costEstimate.sqft.toLocaleString()} sqft · {report.costEstimate.finishTier}{' '}
              finish
            </p>
          </div>

          <span className="px-3.5 py-1.5 rounded-full bg-[#EDF4D4] border border-[#57772E]/35 text-[12px] font-semibold text-[#0C310A]">
            Target Variance ±{report.costEstimate.expectedVariancePct.toFixed(1)}% (&lt; 5%)
          </span>
        </div>

        <div className="divide-y divide-[#D0D4C8]/80 text-[14px]">
          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-[#664A42]">
              Base Modular Hard Cost (Regional Index ×
              {report.costEstimate.regionalHardCostMultiplier.toFixed(2)})
            </span>
            <span className="font-medium text-[#0C310A] tabular-nums">
              {formatCurrencyUsd(report.costEstimate.baseHardCost)}
            </span>
          </div>
          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-[#664A42]">Interior Finish &amp; Architectural Cladding</span>
            <span className="font-medium text-[#0C310A] tabular-nums">
              {formatCurrencyUsd(report.costEstimate.finishAndCladdingCost)}
            </span>
          </div>
          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-[#664A42]">
              ML Site Preparation, Grading &amp; Utilities (GBR)
            </span>
            <span className="font-semibold text-[#57772E] tabular-nums">
              {formatCurrencyUsd(report.costEstimate.sitePrepCost)}
            </span>
          </div>
          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-[#664A42]">Architectural Engineering &amp; Soft Costs</span>
            <span className="font-medium text-[#0C310A] tabular-nums">
              {formatCurrencyUsd(report.costEstimate.softCost)}
            </span>
          </div>
          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-[#664A42]">5% Owner Contingency Reserve</span>
            <span className="font-medium text-[#0C310A] tabular-nums">
              {formatCurrencyUsd(report.costEstimate.contingencyCost)}
            </span>
          </div>
          <div className="pt-4 flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <span className="block font-serif text-[20px] text-[#0C310A]">
                Estimated All-In Project Cost
              </span>
              <span className="text-[12.5px] text-[#664A42]">
                Effective rate: {formatCurrencyUsd(report.costEstimate.pricePerSqft)} / sqft
              </span>
            </div>
            <span className="font-serif text-[32px] leading-none text-[#0C310A] tabular-nums">
              {formatCurrencyUsd(report.costEstimate.grandTotalCost)}
            </span>
          </div>
        </div>
      </section>
    </aside>
  );
};

export default LandEvaluationReport;
