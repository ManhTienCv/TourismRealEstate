import React, { useCallback, useEffect, useState } from 'react';
import { Download, Eye, Loader2, Search, X } from 'lucide-react';
import { apiClient } from '../api/client';
import type { AdminLeadItem, PaginationMeta } from '../api/types';
import { formatDateTime, triggerBlobDownload } from './types';

type LeadFilterType = 'ALL' | 'QUIZ' | 'CONTACT' | 'NEWSLETTER';

export const AdminLeadsTab: React.FC = () => {
  const [typeFilter, setTypeFilter] = useState<LeadFilterType>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<AdminLeadItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedLead, setSelectedLead] = useState<AdminLeadItem | null>(null);

  const loadLeads = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.getAdminLeads({
        type: typeFilter === 'ALL' ? undefined : typeFilter,
        q: appliedQuery || undefined,
        page,
        limit: 20,
      });
      setItems(res.items);
      setMeta(res.meta);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load leads.');
    } finally {
      setLoading(false);
    }
  }, [typeFilter, appliedQuery, page]);

  useEffect(() => {
    void loadLeads();
  }, [loadLeads]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedQuery(searchInput.trim());
  };

  const handleExportCsv = async () => {
    setExporting(true);
    setError(null);
    try {
      const { blob, filename } = await apiClient.downloadAdminLeadsCsv({
        type: typeFilter === 'ALL' ? undefined : typeFilter,
        q: appliedQuery || undefined,
      });
      triggerBlobDownload(blob, filename);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export leads CSV.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="rounded-[17.5px] border border-[#DFDCD0] bg-[#FFFDF6] p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['ALL', 'QUIZ', 'CONTACT', 'NEWSLETTER'] as LeadFilterType[]).map(
            (t) => {
              const active = typeFilter === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setTypeFilter(t);
                    setPage(1);
                  }}
                  className={`rounded-[104px] px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#0C310A] text-[#FAF7ED]'
                      : 'border border-[#DFDCD0] bg-[#FAF7ED] text-[#0C310A] hover:bg-[#EDF4D4]'
                  }`}
                >
                  {t}
                </button>
              );
            }
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 sm:flex-initial">
            <div className="relative flex-1 sm:w-64">
              <Search className="h-3.5 w-3.5 text-[#664A42] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search email, name, location..."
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

          <button
            type="button"
            disabled={exporting}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-[104px] bg-[#0C310A] px-4 py-1.5 text-xs font-medium text-[#FAF7ED] hover:bg-[#174814] disabled:opacity-60 transition-colors"
          >
            {exporting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            Export CSV
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-[14px] border border-[#B4432C]/35 bg-[#FDE8E4] px-4 py-3 text-xs text-[#9B2C1B]"
        >
          {error}
        </div>
      )}

      {/* Table Card */}
      <div className="rounded-[17.5px] border border-[#DFDCD0] bg-[#FFFDF6] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-[#DFDCD0] bg-[#FAF7ED] text-xs text-[#664A42]">
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 font-medium">Location / Partner</th>
                <th className="px-4 py-3 font-medium">Ref / Account</th>
                <th className="px-4 py-3 font-medium">Submitted</th>
                <th className="px-4 py-3 font-medium text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DFDCD0]/70 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[#664A42]">
                    <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2 text-[#4A772F]" />
                    Loading lead submissions...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[#664A42]">
                    No lead submissions match the current filter.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FAF7ED]/60 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="inline-flex rounded-full border border-[#DFDCD0] bg-[#FAF7ED] px-2.5 py-0.5 text-xs font-medium text-[#0C310A]">
                        {item.type}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#0C310A]">
                        {item.fullName || '—'}
                      </p>
                      <p className="text-[#664A42]">{item.email}</p>
                    </td>
                    <td className="px-4 py-3 text-[#664A42]">
                      {item.locationText || item.partnershipType || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#0C310A]">
                        {item.referenceCode || '—'}
                      </p>
                      {item.user && (
                        <p className="text-[#4A772F]">Linked: {item.user.fullName}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[#664A42] whitespace-nowrap">
                      {formatDateTime(item.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedLead(item)}
                        className="inline-flex items-center gap-1 rounded-[104px] border border-[#DFDCD0] bg-[#FAF7ED] px-3 py-1 text-xs font-medium text-[#0C310A] hover:bg-[#EDF4D4]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Payload
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-[#DFDCD0] bg-[#FAF7ED] flex flex-wrap items-center justify-between gap-2 text-xs text-[#664A42]">
          <span>
            Total: <strong className="text-[#0C310A]">{meta.total}</strong> lead(s) · Page{' '}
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

      {/* Lead Payload Inspector Modal */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0C310A]/40">
          <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-[20px] border border-[#DFDCD0] bg-[#FFFDF6] overflow-hidden shadow-lg">
            <div className="px-5 py-4 border-b border-[#DFDCD0] flex items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-xl text-[#0C310A]">
                  Lead Submission Detail
                </h3>
                <p className="text-xs text-[#664A42] mt-0.5">
                  {selectedLead.type} · {selectedLead.email}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setSelectedLead(null)}
                className="p-2 rounded-full hover:bg-[#FAF7ED] text-[#0C310A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-[12px] border border-[#DFDCD0] bg-[#FAF7ED] p-3">
                  <p className="text-[#664A42]">Full Name</p>
                  <p className="font-medium text-[#0C310A] mt-0.5">
                    {selectedLead.fullName || '—'}
                  </p>
                </div>
                <div className="rounded-[12px] border border-[#DFDCD0] bg-[#FAF7ED] p-3">
                  <p className="text-[#664A42]">Phone / Reference</p>
                  <p className="font-medium text-[#0C310A] mt-0.5">
                    {selectedLead.phone || selectedLead.referenceCode || '—'}
                  </p>
                </div>
              </div>
              <div>
                <p className="font-medium text-[#0C310A] mb-1.5">
                  Captured JSON Payload
                </p>
                <pre className="rounded-[12px] border border-[#DFDCD0] bg-[#FAF7ED] p-4 text-xs text-[#0C310A] overflow-x-auto whitespace-pre-wrap break-words">
                  {JSON.stringify(selectedLead.payload, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
