import React, { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Loader2, Search } from 'lucide-react';
import { apiClient } from '../api/client';
import type { AdminEvaluationItem, PaginationMeta } from '../api/types';
import {
  ADMIN_REGION_OPTIONS,
  formatDateTime,
  formatUsd,
  GRADE_BADGE_STYLES,
} from './types';

export const AdminEvaluationsTab: React.FC = () => {
  const [regionCode, setRegionCode] = useState('');
  const [engineMode, setEngineMode] = useState<
    '' | 'ml-random-forest' | 'deterministic-fallback'
  >('');
  const [grade, setGrade] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<AdminEvaluationItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadEvaluations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.getAdminEvaluations({
        regionCode: regionCode || undefined,
        engineMode: engineMode || undefined,
        grade: grade || undefined,
        q: appliedQuery || undefined,
        page,
        limit: 20,
      });
      setItems(res.items);
      setMeta(res.meta);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load AI land evaluations.'
      );
    } finally {
      setLoading(false);
    }
  }, [regionCode, engineMode, grade, appliedQuery, page]);

  useEffect(() => {
    void loadEvaluations();
  }, [loadEvaluations]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedQuery(searchInput.trim());
  };

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="rounded-[17.5px] border border-[#DFDCD0] bg-[#FFFDF6] p-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by region"
            value={regionCode}
            onChange={(e) => {
              setRegionCode(e.target.value);
              setPage(1);
            }}
            className="rounded-[104px] border border-[#DFDCD0] bg-[#FAF7ED] px-3.5 py-1.5 text-xs text-[#0C310A] focus:border-[#0C310A] focus:outline-none"
          >
            <option value="">All Regions</option>
            {ADMIN_REGION_OPTIONS.map((r) => (
              <option key={r.code} value={r.code}>
                {r.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by engine mode"
            value={engineMode}
            onChange={(e) => {
              setEngineMode(
                e.target.value as '' | 'ml-random-forest' | 'deterministic-fallback'
              );
              setPage(1);
            }}
            className="rounded-[104px] border border-[#DFDCD0] bg-[#FAF7ED] px-3.5 py-1.5 text-xs text-[#0C310A] focus:border-[#0C310A] focus:outline-none"
          >
            <option value="">All Engines</option>
            <option value="ml-random-forest">ML Random Forest + GBR</option>
            <option value="deterministic-fallback">Geotech Fallback</option>
          </select>

          <select
            aria-label="Filter by suitability grade"
            value={grade}
            onChange={(e) => {
              setGrade(e.target.value);
              setPage(1);
            }}
            className="rounded-[104px] border border-[#DFDCD0] bg-[#FAF7ED] px-3.5 py-1.5 text-xs text-[#0C310A] focus:border-[#0C310A] focus:outline-none"
          >
            <option value="">All Grades</option>
            <option value="A_EXCELLENT">Grade A — Excellent</option>
            <option value="B_GOOD">Grade B — Good</option>
            <option value="C_MODERATE_PREP">Grade C — Moderate Prep</option>
            <option value="D_HIGH_RISK">Grade D — High Risk</option>
          </select>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="h-3.5 w-3.5 text-[#664A42] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search ref code or parcel..."
              className="w-full rounded-[104px] border border-[#DFDCD0] bg-[#FAF7ED] pl-8 pr-3.5 py-1.5 text-xs text-[#0C310A] placeholder:text-[#664A42]/60 focus:border-[#0C310A] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-[104px] border border-[#DFDCD0] bg-[#FAF7ED] px-3.5 py-1.5 text-xs font-medium text-[#0C310A] hover:bg-[#EDF4D4]"
          >
            Filter
          </button>
        </form>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-[14px] border border-[#B4432C]/35 bg-[#FDE8E4] px-4 py-3 text-xs text-[#9B2C1B]"
        >
          {error}
        </div>
      )}

      {/* Evaluations Table */}
      <div className="rounded-[17.5px] border border-[#DFDCD0] bg-[#FFFDF6] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-[#DFDCD0] bg-[#FAF7ED] text-xs text-[#664A42]">
                <th className="px-4 py-3 font-medium">Ref Code</th>
                <th className="px-4 py-3 font-medium">Parcel &amp; Region</th>
                <th className="px-4 py-3 font-medium">Suitability</th>
                <th className="px-4 py-3 font-medium">Engine</th>
                <th className="px-4 py-3 font-medium">Top Standard &amp; Est.</th>
                <th className="px-4 py-3 font-medium">Evaluated</th>
                <th className="px-4 py-3 font-medium text-right">Shareable Link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DFDCD0]/70 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[#664A42]">
                    <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2 text-[#4A772F]" />
                    Loading AI evaluation history...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[#664A42]">
                    No AI land evaluations match the current filter.
                  </td>
                </tr>
              ) : (
                items.map((item) => {
                  const gradeInfo = GRADE_BADGE_STYLES[item.grade] || {
                    label: item.grade,
                    className: 'bg-[#FAF7ED] text-[#0C310A] border-[#DFDCD0]',
                  };
                  const isMl = item.engineMode === 'ml-random-forest';
                  return (
                    <tr key={item.id} className="hover:bg-[#FAF7ED]/60 transition-colors">
                      <td className="px-4 py-3 font-medium text-[#0C310A] whitespace-nowrap">
                        {item.referenceCode}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#0C310A]">
                          {item.parcel.parcelCode}
                        </p>
                        <p className="text-[#664A42]">
                          {item.parcel.regionCode} · {Math.round(item.parcel.areaM2)} m² ·{' '}
                          {item.parcel.slopeDeg.toFixed(1)}°
                        </p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${gradeInfo.className}`}
                        >
                          {item.suitabilityScore.toFixed(1)} · {gradeInfo.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            isMl
                              ? 'bg-[#D5E798] text-[#0C310A] border-[#57772E]/35'
                              : 'bg-[#FAF7ED] text-[#664A42] border-[#DFDCD0]'
                          }`}
                        >
                          {isMl ? 'ML Random Forest' : 'Fallback'}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-medium text-[#0C310A]">
                          {item.recommendedPlan?.name || '—'}
                        </p>
                        <p className="text-[#664A42]">
                          {formatUsd(item.costEstimate?.grandTotalCost)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-[#664A42] whitespace-nowrap">
                        {formatDateTime(item.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <a
                          href={`/tools/land-evaluator?ref=${encodeURIComponent(item.referenceCode)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-[104px] border border-[#DFDCD0] bg-[#FAF7ED] px-3 py-1 text-xs font-medium text-[#0C310A] hover:bg-[#EDF4D4]"
                        >
                          Open Report
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-[#DFDCD0] bg-[#FAF7ED] flex flex-wrap items-center justify-between gap-2 text-xs text-[#664A42]">
          <span>
            Total: <strong className="text-[#0C310A]">{meta.total}</strong> evaluation(s) · Page{' '}
            {meta.page} of {meta.totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-[104px] border border-[#DFDCD0] bg-[#FFFDF6] px-3 py-1 text-xs font-medium text-[#0C310A] disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= meta.totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-[104px] border border-[#DFDCD0] bg-[#FFFDF6] px-3 py-1 text-xs font-medium text-[#0C310A] disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
