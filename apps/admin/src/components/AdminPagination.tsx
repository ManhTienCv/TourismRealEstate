import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PaginationMeta } from '../api/types';
import { ADMIN_I18N, useAdminLocale } from '../i18n';

export interface AdminPaginationProps {
  meta: PaginationMeta;
  loading?: boolean;
  itemLabel?: 'leads' | 'estimates' | 'evaluations' | 'parcels' | 'translations' | 'items';
  pageSizeOptions?: number[];
  onPageChange: (nextPage: number) => void;
  onPageSizeChange: (nextLimit: number) => void;
}

function buildPageList(current: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }
  const pages: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);
  if (start > 2) pages.push('ellipsis');
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (end < totalPages - 1) pages.push('ellipsis');
  pages.push(totalPages);
  return pages;
}

export const AdminPagination: React.FC<AdminPaginationProps> = ({
  meta,
  loading = false,
  itemLabel = 'items',
  pageSizeOptions = [8, 10, 20],
  onPageChange,
  onPageSizeChange,
}) => {
  const { locale } = useAdminLocale();
  const copy = ADMIN_I18N[locale].pagination;

  const safeTotal = Math.max(0, meta.total);
  const safePage = Math.max(1, meta.page);
  const safeLimit = Math.max(1, meta.limit);
  const safeTotalPages = Math.max(1, meta.totalPages);

  const rangeStart = safeTotal === 0 ? 0 : (safePage - 1) * safeLimit + 1;
  const rangeEnd = safeTotal === 0 ? 0 : Math.min(safeTotal, safePage * safeLimit);
  const pageButtons = buildPageList(safePage, safeTotalPages);
  const localizedItemLabel = copy.items[itemLabel] || copy.items.items;

  return (
    <div className="px-4 py-3 border-t border-[#E5E0D5] bg-[#FAF8F1] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-[#5C655B]">
      <div className="flex flex-wrap items-center gap-3">
        <span className="tabular-nums">
          {copy.showing}{' '}
          <strong className="font-semibold text-[#182218]">
            {rangeStart}–{rangeEnd}
          </strong>{' '}
          {copy.of} <strong className="font-semibold text-[#182218]">{safeTotal}</strong>{' '}
          {localizedItemLabel}{' '}
          <span className="text-[#5C655B]">{copy.pageOf(safePage, safeTotalPages)}</span>
        </span>

        <label className="inline-flex items-center gap-1.5">
          <span>{copy.rowsPerPage}</span>
          <select
            aria-label={copy.rowsPerPage}
            value={safeLimit}
            disabled={loading}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="rounded-lg border border-[#E5E0D5] bg-white px-2 py-1 text-xs font-medium text-[#182218] focus:border-[#0C310A] focus:outline-none cursor-pointer"
          >
            {pageSizeOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </label>
      </div>

      <nav aria-label={copy.navAria} className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={safePage <= 1 || loading}
          onClick={() => onPageChange(safePage - 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-[#E5E0D5] bg-white px-2.5 py-1.5 text-xs font-medium text-[#182218] hover:bg-[#EEF6DA] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{copy.previous}</span>
        </button>

        {pageButtons.map((entry, idx) =>
          entry === 'ellipsis' ? (
            <span key={`el-${idx}`} className="px-1.5 text-xs text-[#5C655B]">
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              aria-current={entry === safePage ? 'page' : undefined}
              disabled={loading}
              onClick={() => onPageChange(entry)}
              className={`min-w-[1.875rem] h-[1.875rem] px-2 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                entry === safePage
                  ? 'bg-[#0C310A] text-[#CBE282]'
                  : 'border border-[#E5E0D5] bg-white text-[#182218] hover:bg-[#EEF6DA]'
              }`}
            >
              {entry}
            </button>
          )
        )}

        <button
          type="button"
          disabled={safePage >= safeTotalPages || loading}
          onClick={() => onPageChange(safePage + 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-[#E5E0D5] bg-white px-2.5 py-1.5 text-xs font-medium text-[#182218] hover:bg-[#EEF6DA] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
        >
          <span>{copy.next}</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </nav>
    </div>
  );
};
