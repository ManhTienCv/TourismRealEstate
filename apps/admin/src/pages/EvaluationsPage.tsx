import React, { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Loader2, Search } from 'lucide-react';
import { adminApi, getWebAppUrl } from '../api/client';
import {
  ADMIN_REGION_OPTIONS,
  AdminEvaluationItem,
  formatDateTime,
  formatUsd,
  GRADE_BADGES,
  PaginationMeta,
} from '../api/types';
import { AdminPagination } from '../components/AdminPagination';

export const EvaluationsPage: React.FC = () => {
  const [regionCode, setRegionCode] = useState('');
  const [engineMode, setEngineMode] = useState<
    '' | 'ml-random-forest' | 'deterministic-fallback'
  >('');
  const [grade, setGrade] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [items, setItems] = useState<AdminEvaluationItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const webUrl = getWebAppUrl();

  const loadEvaluations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getEvaluations({
        regionCode: regionCode || undefined,
        engineMode: engineMode || undefined,
        grade: grade || undefined,
        q: appliedQuery || undefined,
        page,
        limit,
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
  }, [regionCode, engineMode, grade, appliedQuery, page, limit]);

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
      {/* Toolbar */}
      <div className="rounded-2xl border border-[#E5E0D5] bg-white p-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by region"
            value={regionCode}
            onChange={(e) => {
              setRegionCode(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] px-3 py-2 text-xs font-medium text-[#182218] focus:border-[#0C310A] focus:bg-white focus:outline-none cursor-pointer"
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
            className="rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] px-3 py-2 text-xs font-medium text-[#182218] focus:border-[#0C310A] focus:bg-white focus:outline-none cursor-pointer"
          >
            <option value="">All Engines</option>
            <option value="ml-random-forest">ML Random Forest + GBR</option>
            <option value="deterministic-fallback">Geotech Fallback</option>
          </select>

          <select
            aria-label="Filter by grade"
            value={grade}
            onChange={(e) => {
              setGrade(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] px-3 py-2 text-xs font-medium text-[#182218] focus:border-[#0C310A] focus:bg-white focus:outline-none cursor-pointer"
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
            <Search className="h-4 w-4 text-[#5C655B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search ref code or parcel..."
              className="w-full rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] pl-9 pr-3.5 py-2 text-xs text-[#182218] placeholder:text-[#5C655B]/70 focus:border-[#0C310A] focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] hover:bg-[#EEF6DA] px-3.5 py-2 text-xs font-semibold text-[#182218] cursor-pointer"
          >
            Filter
          </button>
        </form>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#B4432C]/30 bg-[#FDE8E4] px-4 py-3 text-xs font-medium text-[#9B2C1B]"
        >
          {error}
        </div>
      )}

      {/* Table */}
      <div className="rounded-2xl border border-[#E5E0D5] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[840px]">
            <thead>
              <tr className="border-b border-[#E5E0D5] bg-[#FAF8F1] text-xs uppercase tracking-wider font-semibold text-[#5C655B]">
                <th className="px-4 py-3">Ref Code</th>
                <th className="px-4 py-3">Parcel &amp; Region</th>
                <th className="px-4 py-3">Suitability</th>
                <th className="px-4 py-3">Engine</th>
                <th className="px-4 py-3">Top Standard &amp; Est.</th>
                <th className="px-4 py-3">Evaluated</th>
                <th className="px-4 py-3 text-right">WebGIS Report</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D5]/70 text-[13.5px]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-xs text-[#5C655B]">
                    <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2 text-[#2F5D28]" />
                    Loading AI evaluation history...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-xs text-[#5C655B]">
                    No AI land evaluations match the current filter.
                  </td>
                </tr>
              ) : (
                items.map((item) => {
                  const gradeInfo = GRADE_BADGES[item.grade] || {
                    label: item.grade,
                    className: 'bg-[#FAF8F1] text-[#182218] border-[#E5E0D5]',
                  };
                  const isMl = item.engineMode === 'ml-random-forest';
                  return (
                    <tr key={item.id} className="hover:bg-[#FAF8F1]/80 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-[#0C310A] whitespace-nowrap">
                        {item.referenceCode}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs font-semibold text-[#182218]">
                          {item.parcel.parcelCode}
                        </p>
                        <p className="text-xs text-[#5C655B]">
                          {item.parcel.regionCode} · {Math.round(item.parcel.areaM2)} m² ·{' '}
                          {item.parcel.slopeDeg.toFixed(1)}°
                        </p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums ${gradeInfo.className}`}
                        >
                          {item.suitabilityScore.toFixed(1)} · {gradeInfo.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            isMl
                              ? 'bg-[#E5F2C6] text-[#0C310A] border-[#2F5D28]/30'
                              : 'bg-[#FAF8F1] text-[#5C655B] border-[#E5E0D5]'
                          }`}
                        >
                          {isMl ? 'ML Random Forest' : 'Fallback'}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-medium text-[#182218]">
                          {item.recommendedPlan?.name || '—'}
                        </p>
                        <p className="font-mono text-xs tabular-nums text-[#5C655B]">
                          {formatUsd(item.costEstimate?.grandTotalCost)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#5C655B] whitespace-nowrap">
                        {formatDateTime(item.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <a
                          href={`${webUrl}/tools/land-evaluator?ref=${encodeURIComponent(
                            item.referenceCode
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E0D5] bg-[#FAF8F1] hover:bg-[#EEF6DA] px-3 py-1.5 text-xs font-semibold text-[#182218] no-underline"
                        >
                          <span>Open Report</span>
                          <ExternalLink className="h-3.5 w-3.5 text-[#2F5D28]" />
                        </a>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <AdminPagination
          meta={meta}
          loading={loading}
          itemLabel="evaluations"
          onPageChange={setPage}
          onPageSizeChange={(nextLimit) => {
            setLimit(nextLimit);
            setPage(1);
          }}
        />
      </div>
    </div>
  );
};
