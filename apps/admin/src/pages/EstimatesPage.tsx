import React, { useCallback, useEffect, useState } from 'react';
import { Download, Eye, Loader2, Search, X } from 'lucide-react';
import { adminApi } from '../api/client';
import {
  AdminEstimateItem,
  formatDateTime,
  formatUsd,
  PaginationMeta,
  STANDARD_PLAN_SLUGS,
  triggerBlobDownload,
} from '../api/types';
import { AdminPagination } from '../components/AdminPagination';
import { ADMIN_I18N, useAdminLocale } from '../i18n';

export const EstimatesPage: React.FC = () => {
  const { locale } = useAdminLocale();
  const copy = ADMIN_I18N[locale].estimates;
  const [standardPlanSlug, setStandardPlanSlug] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [items, setItems] = useState<AdminEstimateItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedEstimate, setSelectedEstimate] = useState<AdminEstimateItem | null>(
    null
  );

  const loadEstimates = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getEstimates({
        q: appliedQuery || undefined,
        standardPlanSlug: standardPlanSlug || undefined,
        page,
        limit,
      });
      setItems(res.items);
      setMeta(res.meta);
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.loadError);
    } finally {
      setLoading(false);
    }
  }, [appliedQuery, standardPlanSlug, page, limit, copy.loadError]);

  useEffect(() => {
    void loadEstimates();
  }, [loadEstimates]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedQuery(searchInput.trim());
  };

  const handleExportCsv = async () => {
    setExporting(true);
    setError(null);
    try {
      const { blob, filename } = await adminApi.downloadEstimatesCsv({
        q: appliedQuery || undefined,
        standardPlanSlug: standardPlanSlug || undefined,
      });
      triggerBlobDownload(blob, filename);
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.exportError);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="rounded-2xl border border-[#E5E0D5] bg-white p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <label htmlFor="est-plan-select" className="text-xs font-semibold text-[#5C655B]">
            {copy.standardPlanLabel}
          </label>
          <select
            id="est-plan-select"
            value={standardPlanSlug}
            onChange={(e) => {
              setStandardPlanSlug(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] px-3.5 py-2 text-xs font-medium text-[#182218] focus:border-[#0C310A] focus:bg-white focus:outline-none cursor-pointer"
          >
            <option value="">{copy.allStandards}</option>
            {STANDARD_PLAN_SLUGS.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 sm:flex-initial">
            <div className="relative flex-1 sm:w-64">
              <Search className="h-4 w-4 text-[#5C655B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={copy.searchPlaceholder}
                className="w-full rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] pl-9 pr-3.5 py-2 text-xs text-[#182218] placeholder:text-[#5C655B]/70 focus:border-[#0C310A] focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] hover:bg-[#EEF6DA] px-3.5 py-2 text-xs font-semibold text-[#182218] cursor-pointer"
            >
              {copy.filterBtn}
            </button>
          </form>

          <button
            type="button"
            disabled={exporting}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0C310A] hover:bg-[#164513] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            {exporting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5 text-[#CBE282]" />
            )}
            <span>{copy.exportCsv}</span>
          </button>
        </div>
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
          <table className="w-full text-left border-collapse min-w-[47.5rem]">
            <thead>
              <tr className="border-b border-[#E5E0D5] bg-[#FAF8F1] text-xs uppercase tracking-wider font-semibold text-[#5C655B]">
                <th className="px-4 py-3">{copy.colRefCode}</th>
                <th className="px-4 py-3">{copy.colClient}</th>
                <th className="px-4 py-3">{copy.colStandardUse}</th>
                <th className="px-4 py-3">{copy.colGrandTotal}</th>
                <th className="px-4 py-3">{copy.colCreated}</th>
                <th className="px-4 py-3 text-right">{copy.colProForma}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D5]/70 text-[0.84375rem]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-xs text-[#5C655B]">
                    <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2 text-[#2F5D28]" />
                    {copy.loading}
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-xs text-[#5C655B]">
                    {copy.empty}
                  </td>
                </tr>
              ) : (
                items.map((item) => {
                  const cb = item.costBreakdown || {};
                  const totalCost = cb.grandTotalCost ?? cb.total_cost;
                  const pricePerSqft = cb.pricePerSqft ?? cb.price_per_sqft;
                  return (
                    <tr key={item.id} className="hover:bg-[#FAF8F1]/80 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-[#0C310A] whitespace-nowrap">
                        {item.referenceCode}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#182218]">{item.clientName}</p>
                        <p className="text-xs text-[#5C655B]">{item.clientEmail}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#182218]">
                          {item.standardPlan?.name || '—'}
                        </p>
                        <p className="text-xs text-[#5C655B]">
                          {item.housingSolution?.name || item.landStatus}
                        </p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-mono font-semibold tabular-nums text-[#182218]">
                          {formatUsd(totalCost)}
                        </p>
                        {pricePerSqft !== undefined && (
                          <p className="font-mono text-xs tabular-nums text-[#5C655B]">
                            {locale === 'vi'
                              ? `${formatUsd(Math.round(Number(pricePerSqft) / 0.092903))} / m²`
                              : `${formatUsd(pricePerSqft)} / sqft`}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#5C655B] whitespace-nowrap">
                        {formatDateTime(item.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedEstimate(item)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E0D5] bg-[#FAF8F1] hover:bg-[#EEF6DA] px-3 py-1.5 text-xs font-semibold text-[#182218] cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5 text-[#2F5D28]" />
                          <span>{copy.breakdownBtn}</span>
                        </button>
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
          itemLabel="estimates"
          onPageChange={setPage}
          onPageSizeChange={(nextLimit) => {
            setLimit(nextLimit);
            setPage(1);
          }}
        />
      </div>

      {/* Estimate Breakdown Modal (Sticky Header & Footer) */}
      {selectedEstimate && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
        >
          <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl border border-[#E5E0D5] bg-white overflow-hidden shadow-2xl">
            <div className="shrink-0 px-6 py-4 border-b border-[#E5E0D5] flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-[#182218]">
                  {copy.modalTitlePrefix}{' '}
                  <span className="font-mono text-[#0C310A]">
                    {selectedEstimate.referenceCode}
                  </span>
                </h3>
                <p className="text-xs text-[#5C655B] mt-0.5">
                  {selectedEstimate.clientName} ({selectedEstimate.clientEmail})
                </p>
              </div>
              <button
                type="button"
                aria-label={copy.closeModalAria}
                onClick={() => setSelectedEstimate(null)}
                className="p-2 rounded-lg hover:bg-[#FAF8F1] text-[#182218] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] p-3">
                  <p className="text-[#5C655B]">{copy.standardPlan}</p>
                  <p className="font-semibold text-[#182218] mt-0.5 text-sm">
                    {selectedEstimate.standardPlan?.name || '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] p-3">
                  <p className="text-[#5C655B]">{copy.landStatus}</p>
                  <p className="font-semibold text-[#182218] mt-0.5 text-sm capitalize">
                    {selectedEstimate.landStatus}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] p-3">
                  <p className="text-[#5C655B]">{copy.grandTotal}</p>
                  <p className="font-mono font-bold text-[#0C310A] mt-0.5 text-sm">
                    {formatUsd(
                      selectedEstimate.costBreakdown?.grandTotalCost ??
                        selectedEstimate.costBreakdown?.total_cost
                    )}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#5C655B] mb-2">
                  {copy.costBreakdownTitle}
                </p>
                <pre className="rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] p-4 font-mono text-xs text-[#182218] overflow-x-auto whitespace-pre-wrap break-words">
                  {JSON.stringify(selectedEstimate.costBreakdown, null, 2)}
                </pre>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#5C655B] mb-2">
                  {copy.customOptionsTitle}
                </p>
                <pre className="rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] p-4 font-mono text-xs text-[#182218] overflow-x-auto whitespace-pre-wrap break-words">
                  {JSON.stringify(selectedEstimate.customConfig, null, 2)}
                </pre>
              </div>
            </div>
            <div className="shrink-0 border-t border-[#E5E0D5] bg-[#FAF8F1] px-6 py-3 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedEstimate(null)}
                className="rounded-xl bg-[#0C310A] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                {copy.closeBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
