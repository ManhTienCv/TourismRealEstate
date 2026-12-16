import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Languages,
  Loader2,
  Pencil,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { adminApi, ApiHttpError, getWebAppUrl } from '../api/client';
import type {
  AdminTranslationCandidate,
  AdminTranslationItem,
  AdminTranslationsSummary,
  PaginationMeta,
} from '../api/types';
import { AdminPagination } from '../components/AdminPagination';
import { TranslationEditorModal } from '../components/TranslationEditorModal';
import { ADMIN_I18N, useAdminLocale } from '../i18n';

export interface TranslationsPageProps {
  onMutated?: () => void;
}

export const TranslationsPage: React.FC<TranslationsPageProps> = ({ onMutated }) => {
  const { locale } = useAdminLocale();
  const copy = ADMIN_I18N[locale].translations;
  const webAppUrl = getWebAppUrl();

  const [items, setItems] = useState<AdminTranslationItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });
  const [summary, setSummary] = useState<AdminTranslationsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Filters
  const [localeFilter, setLocaleFilter] = useState<'ALL' | 'vi' | 'en'>('ALL');
  const [verifiedFilter, setVerifiedFilter] = useState<'ALL' | 'true' | 'false'>('ALL');
  const [providerFilter, setProviderFilter] = useState<'ALL' | 'manual' | 'gemini'>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // 2-way auto-translate selector state
  const [candidates, setCandidates] = useState<AdminTranslationCandidate[]>([]);
  const [selectedSlug, setSelectedSlug] = useState('');
  const [targetLocale, setTargetLocale] = useState<'vi' | 'en'>('vi');
  const [forceOverwrite, setForceOverwrite] = useState(false);
  const [translating, setTranslating] = useState(false);

  // Modals
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingItem, setDeletingItem] = useState<AdminTranslationItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadTranslations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getTranslations({
        locale: localeFilter === 'ALL' ? undefined : localeFilter,
        isVerified: verifiedFilter === 'ALL' ? undefined : verifiedFilter,
        provider: providerFilter === 'ALL' ? undefined : providerFilter,
        q: appliedQuery.trim() || undefined,
        page,
        limit,
      });
      setItems(res.items || []);
      setMeta(res.meta);
      setSummary(res.summary);
    } catch (err) {
      setError(
        err instanceof ApiHttpError || err instanceof Error ? err.message : copy.loadError
      );
    } finally {
      setLoading(false);
    }
  }, [localeFilter, verifiedFilter, providerFilter, appliedQuery, page, limit, copy.loadError]);

  const loadCandidates = useCallback(async () => {
    try {
      const res = await adminApi.getTranslationCandidates();
      const list = res.items || [];
      setCandidates(list);
      setSelectedSlug((prev) => {
        if (prev && list.some((c) => c.slug === prev)) return prev;
        const firstUncachedUs = list.find((c) => c.sourceLocale === 'en' && !c.hasVi);
        return firstUncachedUs?.slug || list[0]?.slug || '';
      });
    } catch {
      // Non-fatal; table still loads
    }
  }, []);

  useEffect(() => {
    void loadTranslations();
  }, [loadTranslations]);

  useEffect(() => {
    void loadCandidates();
  }, [loadCandidates]);

  const selectedCandidate = useMemo(
    () => candidates.find((c) => c.slug === selectedSlug) || null,
    [candidates, selectedSlug]
  );

  // Automatically pick the opposite language when switching project in selector
  useEffect(() => {
    if (!selectedCandidate) return;
    setTargetLocale(selectedCandidate.sourceLocale === 'vi' ? 'en' : 'vi');
  }, [selectedCandidate?.slug]);

  const handleApplyFilter = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedQuery(searchInput);
  };

  const handleTriggerTranslation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlug || translating) return;
    setTranslating(true);
    setError(null);
    setNotice(null);
    try {
      const res = await adminApi.triggerTranslation({
        entitySlug: selectedSlug,
        targetLocale,
        force: forceOverwrite,
      });
      setNotice(
        copy.translatedNotice(res.entitySlug, res.locale.toUpperCase(), res.stringCount)
      );
      setForceOverwrite(false);
      await Promise.all([loadTranslations(), loadCandidates()]);
      onMutated?.();
    } catch (err) {
      setError(
        err instanceof ApiHttpError || err instanceof Error
          ? err.message
          : copy.triggerError
      );
    } finally {
      setTranslating(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingItem || deleting) return;
    setDeleting(true);
    setError(null);
    setNotice(null);
    try {
      await adminApi.deleteTranslation(deletingItem.id);
      setNotice(
        copy.deletedNotice(deletingItem.entitySlug, deletingItem.locale.toUpperCase())
      );
      setDeletingItem(null);
      await Promise.all([loadTranslations(), loadCandidates()]);
      onMutated?.();
    } catch (err) {
      setError(
        err instanceof ApiHttpError || err instanceof Error ? err.message : copy.deleteError
      );
    } finally {
      setDeleting(false);
    }
  };

  const formatShortDate = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const isHighRiskDelete = Boolean(
    deletingItem && (deletingItem.provider === 'manual' || deletingItem.isVerified)
  );

  return (
    <div className="space-y-6">
      {/* 1. 4 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#E5E0D5] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#664A42]">
            {copy.kpiTotal}
          </p>
          <p className="text-2xl font-bold text-[#0C310A] mt-2 tabular-nums">
            {summary?.total ?? '—'}
          </p>
          <p className="text-xs text-[#526052] mt-1">
            {summary ? copy.kpiTotalSub(summary.manualCount, summary.aiCachedCount) : ''}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E0D5] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#664A42]">
            {copy.kpiVerified}
          </p>
          <p className="text-2xl font-bold text-[#2F5D28] mt-2 tabular-nums">
            {summary?.verifiedCount ?? '—'}
          </p>
          <p className="text-xs text-[#526052] mt-1">{copy.kpiVerifiedSub}</p>
        </div>

        <div className="rounded-2xl border border-[#E5E0D5] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#664A42]">
            {copy.kpiPendingUs}
          </p>
          <p className="text-2xl font-bold text-[#0C310A] mt-2 tabular-nums">
            {summary?.missingUsViCount ?? '—'}
          </p>
          <p className="text-xs text-[#526052] mt-1">
            {summary ? copy.kpiPendingUsSub(summary.visibleUsTotal) : ''}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E0D5] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#664A42]">
            {copy.kpiProvider}
          </p>
          <div className="mt-2 flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                summary?.configured ? 'bg-[#4E8B2D]' : 'bg-amber-500'
              }`}
            />
            <p className="text-base font-bold text-[#0C310A] truncate">
              {summary?.configured
                ? `Gemini (${summary.primaryModel || 'flash-lite'})`
                : copy.providerOffline}
            </p>
          </div>
          <p className="text-xs text-[#526052] mt-1">{copy.kpiProviderSub}</p>
        </div>
      </div>

      {/* Notices & Errors */}
      {notice && (
        <div className="rounded-xl border border-[#57772E]/35 bg-[#EEF6DA] px-4 py-3 text-sm text-[#0C310A] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="h-4 w-4 text-[#2F5D28] shrink-0" />
            <span className="break-words">{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label={copy.dismissNoticeAria}
            className="p-1 rounded hover:bg-black/5 cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span className="break-words">{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label={copy.dismissNoticeAria}
            className="p-1 rounded hover:bg-red-100 cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 2. Quick 2-Way Auto Translate Panel (VI <-> EN) */}
      <form
        onSubmit={handleTriggerTranslation}
        className="rounded-2xl border border-[#E5E0D5] bg-white p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#2F5D28]" />
            <h2 className="text-sm font-bold text-[#0C310A]">{copy.quickTranslateTitle}</h2>
          </div>
          <span className="text-xs text-[#664A42]">{copy.quickTranslateDesc}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_160px_auto] gap-3 items-end">
          <div>
            <label className="block text-xs font-semibold text-[#526052] mb-1">
              {copy.selectProjectLabel}
            </label>
            <select
              value={selectedSlug}
              onChange={(e) => setSelectedSlug(e.target.value)}
              className="w-full rounded-lg border border-[#D7D2C5] bg-[#FAF8F1] px-3 py-2 text-sm text-[#182218] focus:border-[#0C310A] focus:outline-none"
            >
              {candidates.map((c) => {
                const badge =
                  c.sourceLocale === 'en'
                    ? c.hasVi
                      ? c.viVerified
                        ? '✓ VI Verified'
                        : '✓ VI Cached'
                      : '• Missing VI'
                    : c.hasEn
                      ? c.enVerified
                        ? '✓ EN Verified'
                        : '✓ EN Cached'
                      : '• Missing EN';
                return (
                  <option key={c.slug} value={c.slug}>
                    [{c.country}] {c.title} ({c.slug}) — {badge}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#526052] mb-1">
              {copy.targetLocaleLabel}
            </label>
            <select
              value={targetLocale}
              onChange={(e) => setTargetLocale(e.target.value as 'vi' | 'en')}
              className="w-full rounded-lg border border-[#D7D2C5] bg-[#FAF8F1] px-3 py-2 text-sm text-[#182218] focus:border-[#0C310A] focus:outline-none"
            >
              <option value="vi">Tiếng Việt (VI)</option>
              <option value="en">English (EN)</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={translating || !selectedSlug || !summary?.configured}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0C310A] px-4 py-2 text-sm font-semibold text-[#FAF8F1] hover:bg-[#164A13] cursor-pointer disabled:opacity-50"
          >
            {translating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Languages className="h-4 w-4 text-[#CBE282]" />
            )}
            <span>{translating ? copy.translatingBtn : copy.triggerBtn}</span>
          </button>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-[#664A42] cursor-pointer">
          <input
            type="checkbox"
            checked={forceOverwrite}
            onChange={(e) => setForceOverwrite(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-[#D7D2C5] accent-[#0C310A]"
          />
          <span>{copy.forceOverwriteLabel}</span>
        </label>
      </form>

      {/* 3. Filter Bar & Paginated Translations Table */}
      <div className="rounded-2xl border border-[#E5E0D5] bg-white overflow-hidden">
        <form
          onSubmit={handleApplyFilter}
          className="p-4 border-b border-[#E5E0D5] bg-[#FAF8F1]/70 flex flex-wrap items-center gap-2.5"
        >
          <select
            aria-label={copy.filterLocaleAria}
            value={localeFilter}
            onChange={(e) => {
              setLocaleFilter(e.target.value as 'ALL' | 'vi' | 'en');
              setPage(1);
            }}
            className="rounded-lg border border-[#D7D2C5] bg-white px-3 py-2 text-xs sm:text-sm text-[#182218]"
          >
            <option value="ALL">{copy.allLocales}</option>
            <option value="vi">VI</option>
            <option value="en">EN</option>
          </select>

          <select
            aria-label={copy.filterVerifiedAria}
            value={verifiedFilter}
            onChange={(e) => {
              setVerifiedFilter(e.target.value as 'ALL' | 'true' | 'false');
              setPage(1);
            }}
            className="rounded-lg border border-[#D7D2C5] bg-white px-3 py-2 text-xs sm:text-sm text-[#182218]"
          >
            <option value="ALL">{copy.allStatuses}</option>
            <option value="true">{copy.statusVerified}</option>
            <option value="false">{copy.statusUnverified}</option>
          </select>

          <select
            aria-label={copy.filterProviderAria}
            value={providerFilter}
            onChange={(e) => {
              setProviderFilter(e.target.value as 'ALL' | 'manual' | 'gemini');
              setPage(1);
            }}
            className="rounded-lg border border-[#D7D2C5] bg-white px-3 py-2 text-xs sm:text-sm text-[#182218]"
          >
            <option value="ALL">{copy.allProviders}</option>
            <option value="manual">{copy.providerManual}</option>
            <option value="gemini">{copy.providerGemini}</option>
          </select>

          <div className="relative flex-1 min-w-[11.25rem]">
            <Search className="h-4 w-4 text-[#748074] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={copy.searchPlaceholder}
              className="w-full rounded-lg border border-[#D7D2C5] bg-white pl-9 pr-3 py-2 text-xs sm:text-sm text-[#182218]"
            />
          </div>

          <button
            type="submit"
            className="rounded-lg bg-[#0C310A] px-4 py-2 text-xs sm:text-sm font-semibold text-[#FAF8F1] hover:bg-[#164A13] cursor-pointer"
          >
            {copy.filterBtn}
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[47.5rem]">
            <thead>
              <tr className="border-b border-[#E5E0D5] bg-[#FAF8F1] text-[0.6875rem] font-semibold uppercase tracking-wider text-[#664A42]">
                <th className="py-3 px-4">{copy.colProject}</th>
                <th className="py-3 px-4">{copy.colLocale}</th>
                <th className="py-3 px-4">{copy.colProvider}</th>
                <th className="py-3 px-4">{copy.colStatus}</th>
                <th className="py-3 px-4">{copy.colStrings}</th>
                <th className="py-3 px-4">{copy.colUpdated}</th>
                <th className="py-3 px-4 text-right">{copy.colActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE2] text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#526052]">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-[#2F5D28]" />
                      {copy.loading}
                    </span>
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#664A42]">
                    {copy.empty}
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FAF8F1]/60 transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#0C310A]">{item.title}</p>
                      <p className="text-xs font-mono text-[#664A42] mt-0.5">
                        {item.entitySlug} · {item.projectCountry}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase bg-[#EDF4D4] text-[#0C310A] border border-[#57772E]/25">
                        {item.sourceLocale.toUpperCase()} → {item.locale.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-xs font-medium text-[#182218]">
                        {item.provider === 'manual' ? copy.providerManual : copy.providerGemini}
                      </p>
                      {item.modelName && (
                        <p className="text-[0.6875rem] font-mono text-[#664A42]">{item.modelName}</p>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {item.isVerified ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#E5F2C6] text-[#0C310A] border border-[#57772E]/30">
                          <ShieldCheck className="h-3.5 w-3.5 text-[#2F5D28]" />
                          {copy.statusVerified}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-900 border border-amber-200">
                          {copy.statusUnverified}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#384638] tabular-nums">
                      {item.stringCount}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#526052] whitespace-nowrap">
                      {formatShortDate(item.updatedAt)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <a
                          href={`${webAppUrl}/portfolio/${encodeURIComponent(item.entitySlug)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={copy.openWebTitle}
                          className="p-1.5 rounded-lg border border-[#D7D2C5] text-[#526052] hover:bg-[#F3EFE4] hover:text-[#0C310A]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => setEditingId(item.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#D7D2C5] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0C310A] hover:bg-[#EDF4D4] cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>{copy.editBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingItem(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>{copy.deleteBtn}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <AdminPagination
          meta={meta}
          loading={loading}
          itemLabel="translations"
          pageSizeOptions={[10, 20, 50]}
          onPageChange={(nextPage) => setPage(nextPage)}
          onPageSizeChange={(nextLimit) => {
            setLimit(nextLimit);
            setPage(1);
          }}
        />
      </div>

      {/* 4. Paired Editor Modal */}
      {editingId && (
        <TranslationEditorModal
          translationId={editingId}
          onClose={() => setEditingId(null)}
          onSaved={(updated) => {
            setEditingId(null);
            setNotice(
              copy.savedNotice(updated.entitySlug, updated.locale.toUpperCase())
            );
            void Promise.all([loadTranslations(), loadCandidates()]);
            onMutated?.();
          }}
        />
      )}

      {/* 5. Delete Confirmation Modal (with explicit warning for manual/verified records) */}
      {deletingItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={copy.deleteModalTitle}
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E5E0D5] bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base font-bold text-[#0C310A]">{copy.deleteModalTitle}</h3>
              <button
                type="button"
                onClick={() => setDeletingItem(null)}
                aria-label={copy.closeModalAria}
                className="p-1 rounded-lg text-[#526052] hover:bg-[#F3EFE4] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-sm text-[#384638]">
              {copy.deleteConfirmBefore}{' '}
              <span className="font-mono font-semibold text-[#0C310A]">
                {deletingItem.entitySlug} ({deletingItem.locale.toUpperCase()})
              </span>
              {copy.deleteConfirmAfter}
            </p>

            {isHighRiskDelete && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                <span>{copy.deleteVerifiedWarning}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeletingItem(null)}
                disabled={deleting}
                className="rounded-lg border border-[#D7D2C5] bg-white px-4 py-2 text-sm font-medium text-[#384638] hover:bg-[#F3EFE4] cursor-pointer"
              >
                {copy.cancelBtn}
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 cursor-pointer disabled:opacity-50"
              >
                {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{copy.confirmDeleteBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
