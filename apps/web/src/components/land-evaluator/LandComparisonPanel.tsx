import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  Check,
  Copy,
  FileDown,
  GitCompareArrows,
  Loader2,
  Trash2,
  X,
} from 'lucide-react';
import type {
  LandComparisonResponseDto,
  LandEvaluationReportDto,
} from '../../api/types';
import { printComparisonDossier } from './printableDossier';
import {
  ENERGY_PACKAGE_LABELS,
  formatCurrencyUsd,
  FOUNDATION_LABELS,
  GRADE_META,
  STANDARD_PLAN_LABELS,
} from './types';

export const COMPARE_STORAGE_KEY = 'tie_land_compare_refs';
export const MAX_COMPARE_REFS = 3;

export function readPinnedCompareRefs(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.sessionStorage.getItem(COMPARE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const entry of parsed) {
      if (typeof entry !== 'string') continue;
      const clean = entry.trim().toUpperCase();
      if (!clean || seen.has(clean)) continue;
      seen.add(clean);
      out.push(clean);
      if (out.length >= MAX_COMPARE_REFS) break;
    }
    return out;
  } catch {
    return [];
  }
}

export function writePinnedCompareRefs(refs: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = Array.from(
      new Set(refs.map((r) => r.trim().toUpperCase()).filter(Boolean))
    ).slice(0, MAX_COMPARE_REFS);
    if (clean.length === 0) {
      window.sessionStorage.removeItem(COMPARE_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(clean));
    }
  } catch {
    // Ignore storage quota issues
  }
}

export interface LandComparisonPanelProps {
  pinnedRefs: string[];
  comparison: LandComparisonResponseDto | null;
  isOpen: boolean;
  isLoading: boolean;
  error: string | null;
  onRemoveRef: (refCode: string) => void;
  onClearAll: () => void;
  onOpenCompare: () => void;
  onCloseCompare: () => void;
  onSelectSingleReport?: (report: LandEvaluationReportDto) => void;
}

const BestBadge: React.FC = () => (
  <span className="inline-flex items-center gap-1 rounded-full bg-[#0C310A] text-[#D5E798] px-2.5 py-0.5 text-[12px] font-medium shrink-0">
    <Award className="w-3 h-3" aria-hidden="true" />
    <span>Best</span>
  </span>
);

export const LandComparisonPanel: React.FC<LandComparisonPanelProps> = ({
  pinnedRefs,
  comparison,
  isOpen,
  isLoading,
  error,
  onRemoveRef,
  onClearAll,
  onOpenCompare,
  onCloseCompare,
  onSelectSingleReport,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyCompareLink = async (refsToShare: string[]) => {
    if (typeof window === 'undefined' || refsToShare.length < 2) return;
    const url = `${window.location.origin}/tools/land-evaluator?compare=${encodeURIComponent(
      refsToShare.join(',')
    )}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <>
      {/* Compact Docked Comparison Tray */}
      {pinnedRefs.length > 0 && (
        <div
          aria-label="Pinned parcels comparison tray"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-[920px] rounded-[20px] border border-[#0C310A]/25 bg-[#FFFDF6]/95 backdrop-blur-md shadow-lg px-4 py-3 sm:px-5"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#0C310A] shrink-0">
                <GitCompareArrows className="w-4 h-4 text-[#57772E]" aria-hidden="true" />
                <span>Compare Tray ({pinnedRefs.length}/{MAX_COMPARE_REFS}):</span>
              </span>
              {pinnedRefs.map((code) => (
                <span
                  key={code}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#EDF4D4] border border-[#57772E]/35 px-3 py-1 text-[12px] font-medium text-[#0C310A]"
                >
                  <span>{code}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${code} from comparison`}
                    onClick={() => onRemoveRef(code)}
                    className="rounded-full p-0.5 hover:bg-[#0C310A]/10 text-[#0C310A] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              {pinnedRefs.length < 2 && (
                <span className="text-[12px] text-[#664A42]">
                  Pin 1 more report to unlock side-by-side comparison.
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {pinnedRefs.length >= 2 && (
                <button
                  type="button"
                  onClick={() => void handleCopyCompareLink(pinnedRefs)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#D0D4C8] bg-[#FAF7ED] hover:bg-[#EDF4D4] px-3.5 py-1.5 text-[12px] font-medium text-[#0C310A] transition-colors cursor-pointer"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#57772E]" />
                      <span>Link Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Share Link</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                disabled={pinnedRefs.length < 2 || isLoading}
                onClick={onOpenCompare}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0C310A] hover:bg-[#174814] disabled:opacity-45 px-4 py-1.5 text-[12.5px] font-medium text-[#FAF7ED] transition-colors cursor-pointer"
              >
                {isLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <GitCompareArrows className="w-3.5 h-3.5 text-[#D5E798]" />
                )}
                <span>Compare ({pinnedRefs.length})</span>
              </button>

              <button
                type="button"
                aria-label="Clear comparison tray"
                onClick={onClearAll}
                className="inline-flex items-center justify-center rounded-full border border-[#D0D4C8] bg-[#FAF7ED] hover:bg-[#FDE8E4] p-1.5 text-[#664A42] hover:text-[#9B2C1B] transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Side-by-Side Comparison Modal */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Multi-parcel AI and GIS comparison"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#0C310A]/50 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-[1160px] max-h-[90vh] flex flex-col rounded-[24px] border border-[#D0D4C8] bg-[#FFFDF6] shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="px-5 py-4 sm:px-6 border-b border-[#D0D4C8] bg-[#FAF7ED] flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#57772E]">
                  Multi-Parcel Decision Matrix
                </span>
                <h2 className="font-serif text-[22px] sm:text-[26px] leading-tight text-[#0C310A] mt-0.5">
                  Side-by-Side Land Feasibility Comparison
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {comparison && comparison.items.length >= 2 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopyCompareLink(
                          comparison.items.map((i) => i.referenceCode)
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#D0D4C8] bg-[#FFFDF6] hover:bg-[#EDF4D4] px-3.5 py-2 text-[12.5px] font-medium text-[#0C310A] transition-colors cursor-pointer"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#57772E]" />
                          <span>Link Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Compare URL</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => printComparisonDossier(comparison)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#0C310A] hover:bg-[#174814] px-4 py-2 text-[12.5px] font-medium text-[#FAF7ED] transition-colors cursor-pointer"
                    >
                      <FileDown className="w-3.5 h-3.5 text-[#D5E798]" />
                      <span>Export Comparison PDF</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  aria-label="Close comparison dialog"
                  onClick={onCloseCompare}
                  className="inline-flex items-center justify-center rounded-full border border-[#D0D4C8] bg-[#FFFDF6] hover:bg-[#EAE5D7] p-2 text-[#0C310A] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              {isLoading ? (
                <div className="py-16 flex flex-col items-center justify-center gap-3 text-[14px] text-[#664A42]">
                  <Loader2 className="w-6 h-6 animate-spin text-[#57772E]" />
                  <span>Loading comparison metrics from PostGIS &amp; AI reports...</span>
                </div>
              ) : error ? (
                <div
                  role="alert"
                  className="rounded-[16px] border border-[#B4432C]/35 bg-[#FDE8E4] px-5 py-4 text-[13.5px] text-[#8A2616]"
                >
                  {error}
                </div>
              ) : !comparison || comparison.items.length < 2 ? (
                <div className="py-12 text-center text-[14px] text-[#664A42]">
                  Pin at least 2 evaluated parcels to compare them side-by-side.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left border-collapse text-[13px]">
                    <thead>
                      <tr className="border-b-2 border-[#0C310A]/20">
                        <th className="py-3 pr-4 w-[210px] align-bottom text-[12px] font-semibold uppercase tracking-[0.06em] text-[#664A42]">
                          Evaluation Criterion
                        </th>
                        {comparison.items.map((item) => {
                          const isMl = item.engineMode === 'ml-random-forest';
                          return (
                            <th
                              key={item.referenceCode}
                              className="py-3 px-4 align-top bg-[#FAF7ED]/70 border-l border-[#D0D4C8]"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="space-y-1 min-w-0">
                                  <span className="inline-block rounded-full bg-[#FFFDF6] border border-[#D0D4C8] px-2.5 py-0.5 text-[12px] font-semibold text-[#0C310A]">
                                    {item.referenceCode}
                                  </span>
                                  <div className="font-serif text-[18px] leading-snug text-[#0C310A]">
                                    {item.parcel.title}
                                  </div>
                                  <div className="text-[12px] font-normal text-[#57772E]">
                                    {item.parcel.parcelCode} · {item.parcel.regionCode}
                                  </div>
                                  <span
                                    className={`inline-block rounded-full px-2.5 py-0.5 text-[12px] font-medium ${
                                      isMl
                                        ? 'bg-[#0C310A] text-[#D5E798]'
                                        : 'bg-[#FEF3C7] text-[#854D0E]'
                                    }`}
                                  >
                                    {isMl ? 'Random Forest + GBR' : 'Geotech Fallback'}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  aria-label={`Remove ${item.referenceCode}`}
                                  onClick={() => onRemoveRef(item.referenceCode)}
                                  className="rounded-full p-1 text-[#664A42] hover:bg-[#FDE8E4] hover:text-[#9B2C1B] cursor-pointer shrink-0"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-[#D0D4C8]/80">
                      {/* Overall Suitability */}
                      <tr className="bg-[#EDF4D4]/30">
                        <td className="py-3.5 pr-4 font-semibold text-[#0C310A]">
                          Overall Suitability Score
                        </td>
                        {comparison.items.map((item) => {
                          const isBest =
                            comparison.highlights.highestOverallScoreRef === item.referenceCode;
                          const gradeInfo = GRADE_META[item.suitability.grade] || {
                            short: item.suitability.grade,
                            label: '',
                            badgeClass: 'bg-[#FAF7ED] text-[#0C310A] border-[#D0D4C8]',
                          };
                          return (
                            <td
                              key={item.referenceCode}
                              className="py-3.5 px-4 border-l border-[#D0D4C8]"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-serif text-[26px] leading-none text-[#0C310A] tabular-nums">
                                  {item.suitability.overallScore.toFixed(1)}
                                </span>
                                <span
                                  className={`rounded-full border px-2.5 py-0.5 text-[12px] font-medium ${gradeInfo.badgeClass}`}
                                >
                                  {gradeInfo.short}
                                </span>
                                {isBest && <BestBadge />}
                              </div>
                            </td>
                          );
                        })}
                      </tr>

                      {/* 3 Pillar Sub-scores */}
                      {[
                        {
                          label: 'Topography (DEM)',
                          val: (it: LandEvaluationReportDto) => it.suitability.subScores.topography,
                          bestRef: comparison.highlights.highestTopographyRef,
                        },
                        {
                          label: 'Landscape & Ecology (NDVI)',
                          val: (it: LandEvaluationReportDto) =>
                            it.suitability.subScores.landscapeEcology,
                          bestRef: comparison.highlights.highestEcologyRef,
                        },
                        {
                          label: 'Infrastructure Access',
                          val: (it: LandEvaluationReportDto) =>
                            it.suitability.subScores.infrastructureAccess,
                          bestRef: comparison.highlights.highestInfrastructureRef,
                        },
                      ].map((row) => (
                        <tr key={row.label}>
                          <td className="py-3 pr-4 font-medium text-[#664A42]">{row.label}</td>
                          {comparison.items.map((item) => {
                            const score = row.val(item);
                            const pct = Math.max(0, Math.min(100, Math.round(score)));
                            return (
                              <td
                                key={item.referenceCode}
                                className="py-3 px-4 border-l border-[#D0D4C8]"
                              >
                                <div className="flex items-center justify-between gap-2 mb-1.5">
                                  <span className="font-semibold text-[#0C310A] tabular-nums">
                                    {score.toFixed(1)} / 100
                                  </span>
                                  {row.bestRef === item.referenceCode && <BestBadge />}
                                </div>
                                <div className="h-2 w-full rounded-full bg-[#EAE5D7] overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-[#57772E]"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))}

                      {/* GIS & Remote Sensing Metrics */}
                      <tr>
                        <td className="py-3 pr-4 font-medium text-[#664A42]">Parcel Area</td>
                        {comparison.items.map((item) => (
                          <td
                            key={item.referenceCode}
                            className="py-3 px-4 border-l border-[#D0D4C8] font-medium text-[#0C310A] tabular-nums"
                          >
                            {Math.round(item.parcel.areaM2).toLocaleString('en-US')} m²
                          </td>
                        ))}
                      </tr>

                      <tr>
                        <td className="py-3 pr-4 font-medium text-[#664A42]">DEM Terrain Slope</td>
                        {comparison.items.map((item) => {
                          const slope = item.appliedGisFeatures?.slopeDeg ?? item.parcel.slopeDeg;
                          return (
                            <td
                              key={item.referenceCode}
                              className="py-3 px-4 border-l border-[#D0D4C8]"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-[#0C310A] tabular-nums">
                                  {slope.toFixed(1)}°
                                </span>
                                {comparison.highlights.lowestSlopeRef === item.referenceCode && (
                                  <BestBadge />
                                )}
                              </div>
                            </td>
                          );
                        })}
                      </tr>

                      <tr>
                        <td className="py-3 pr-4 font-medium text-[#664A42]">
                          Elevation / NDVI / MNDWI
                        </td>
                        {comparison.items.map((item) => {
                          const g = item.appliedGisFeatures || item.parcel;
                          return (
                            <td
                              key={item.referenceCode}
                              className="py-3 px-4 border-l border-[#D0D4C8] text-[#0C310A] tabular-nums"
                            >
                              {Math.round(g.elevationM)} m · NDVI {g.ndvi.toFixed(2)} · MNDWI{' '}
                              {g.mndwi.toFixed(2)}
                            </td>
                          );
                        })}
                      </tr>

                      <tr>
                        <td className="py-3 pr-4 font-medium text-[#664A42]">
                          Road / Power / Flood Risk
                        </td>
                        {comparison.items.map((item) => {
                          const g = item.appliedGisFeatures || item.parcel;
                          return (
                            <td
                              key={item.referenceCode}
                              className="py-3 px-4 border-l border-[#D0D4C8] text-[#0C310A] tabular-nums"
                            >
                              Road {Math.round(g.distRoadM)}m · Power {Math.round(g.distPowerM)}m ·
                              Flood {g.floodRiskIndex.toFixed(2)}
                            </td>
                          );
                        })}
                      </tr>

                      <tr>
                        <td className="py-3 pr-4 font-medium text-[#664A42]">Risk Advisories</td>
                        {comparison.items.map((item) => {
                          const count = item.suitability.riskFlags.length;
                          return (
                            <td
                              key={item.referenceCode}
                              className="py-3 px-4 border-l border-[#D0D4C8]"
                            >
                              {count === 0 ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#EDF4D4] px-2.5 py-0.5 text-[12px] font-medium text-[#0C310A]">
                                  0 Alerts (Clean)
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] border border-[#D97706]/35 px-2.5 py-0.5 text-[12px] font-medium text-[#854D0E]">
                                  <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                                  {count} Advisory Flag{count > 1 ? 's' : ''}
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>

                      {/* Top-1 Standard & Engineering */}
                      <tr>
                        <td className="py-3 pr-4 font-medium text-[#664A42]">
                          Top-1 TIE Standard
                        </td>
                        {comparison.items.map((item) => {
                          const top = item.recommendations[0];
                          const label =
                            STANDARD_PLAN_LABELS[
                              top?.standardPlanSlug || item.recommendedPlan.slug
                            ] || item.recommendedPlan.name;
                          return (
                            <td
                              key={item.referenceCode}
                              className="py-3 px-4 border-l border-[#D0D4C8]"
                            >
                              <div className="font-serif text-[17px] text-[#0C310A] leading-snug">
                                {label}
                              </div>
                              <div className="text-[12px] text-[#57772E] font-medium">
                                {top ? `${Math.round(top.confidence * 100)}% ML confidence` : 'Recommended'}
                              </div>
                            </td>
                          );
                        })}
                      </tr>

                      <tr>
                        <td className="py-3 pr-4 font-medium text-[#664A42]">
                          Foundation &amp; Energy
                        </td>
                        {comparison.items.map((item) => {
                          const top = item.recommendations[0];
                          const found = top
                            ? FOUNDATION_LABELS[top.recommendedFoundation] ||
                              top.recommendedFoundation
                            : '—';
                          const energy = top
                            ? ENERGY_PACKAGE_LABELS[top.recommendedEnergyPackage] ||
                              top.recommendedEnergyPackage
                            : '—';
                          return (
                            <td
                              key={item.referenceCode}
                              className="py-3 px-4 border-l border-[#D0D4C8] text-[#0C310A]"
                            >
                              <div>{found}</div>
                              <div className="text-[12px] text-[#664A42]">{energy}</div>
                            </td>
                          );
                        })}
                      </tr>

                      {/* Pro-Forma Cost Rows */}
                      <tr>
                        <td className="py-3 pr-4 font-medium text-[#664A42]">
                          Base Modular Hard Cost
                        </td>
                        {comparison.items.map((item) => (
                          <td
                            key={item.referenceCode}
                            className="py-3 px-4 border-l border-[#D0D4C8] font-medium text-[#0C310A] tabular-nums"
                          >
                            {formatCurrencyUsd(item.costEstimate.baseHardCost)}
                          </td>
                        ))}
                      </tr>

                      <tr>
                        <td className="py-3 pr-4 font-medium text-[#664A42]">
                          ML Site Prep Cost (GBR)
                        </td>
                        {comparison.items.map((item) => (
                          <td
                            key={item.referenceCode}
                            className="py-3 px-4 border-l border-[#D0D4C8] font-semibold text-[#57772E] tabular-nums"
                          >
                            {formatCurrencyUsd(item.costEstimate.sitePrepCost)}
                          </td>
                        ))}
                      </tr>

                      <tr className="bg-[#FAF7ED]">
                        <td className="py-3.5 pr-4 font-semibold text-[#0C310A]">
                          Estimated All-In Pro-Forma
                        </td>
                        {comparison.items.map((item) => {
                          const isBest =
                            comparison.highlights.lowestGrandTotalCostRef === item.referenceCode;
                          return (
                            <td
                              key={item.referenceCode}
                              className="py-3.5 px-4 border-l border-[#D0D4C8]"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-serif text-[22px] leading-none text-[#0C310A] tabular-nums">
                                  {formatCurrencyUsd(item.costEstimate.grandTotalCost)}
                                </span>
                                {isBest && <BestBadge />}
                              </div>
                              <div className="text-[12px] text-[#664A42] mt-1">
                                {formatCurrencyUsd(item.costEstimate.pricePerSqft)} / sqft · ±
                                {item.costEstimate.expectedVariancePct.toFixed(1)}%
                              </div>
                              {onSelectSingleReport && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onSelectSingleReport(item);
                                    onCloseCompare();
                                  }}
                                  className="mt-2 inline-flex items-center text-[12px] font-medium text-[#57772E] hover:text-[#0C310A] underline underline-offset-2 cursor-pointer"
                                >
                                  Inspect Full Report
                                </button>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
