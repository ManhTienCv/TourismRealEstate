import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Loader2, Search, ShieldCheck, X } from 'lucide-react';
import { adminApi, ApiHttpError } from '../api/client';
import type { AdminTranslationDetail } from '../api/types';
import { ADMIN_I18N, useAdminLocale } from '../i18n';

export interface TranslationEditorModalProps {
  translationId: string;
  onClose: () => void;
  onSaved: (updated: AdminTranslationDetail) => void;
}

export const TranslationEditorModal: React.FC<TranslationEditorModalProps> = ({
  translationId,
  onClose,
  onSaved,
}) => {
  const { locale } = useAdminLocale();
  const copy = ADMIN_I18N[locale].translations;

  const [detail, setDetail] = useState<AdminTranslationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [titleValue, setTitleValue] = useState('');
  const [locationValue, setLocationValue] = useState('');
  const [isVerified, setIsVerified] = useState(true);
  const [editedMap, setEditedMap] = useState<Record<string, string>>({});
  const [entryFilter, setEntryFilter] = useState('');

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await adminApi.getTranslationDetail(translationId);
        if (!active) return;
        setDetail(res);
        setTitleValue(res.title || '');
        setLocationValue(res.readableLocation || '');
        setIsVerified(true);
        const initial: Record<string, string> = {};
        for (const entry of res.entries) {
          initial[entry.key] = entry.translatedText;
        }
        setEditedMap(initial);
      } catch (err) {
        if (!active) return;
        setLoadError(
          err instanceof ApiHttpError || err instanceof Error ? err.message : copy.detailLoadError
        );
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [translationId, copy.detailLoadError]);

  const filteredEntries = useMemo(() => {
    if (!detail) return [];
    const q = entryFilter.trim().toLowerCase();
    if (!q) return detail.entries;
    return detail.entries.filter(
      (entry) =>
        entry.sourceText.toLowerCase().includes(q) ||
        (editedMap[entry.key] || '').toLowerCase().includes(q)
    );
  }, [detail, entryFilter, editedMap]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || saving) return;

    setSaving(true);
    setSaveError(null);
    try {
      const changedStrings: Record<string, string> = {};
      for (const entry of detail.entries) {
        const nextVal = (editedMap[entry.key] ?? '').trim();
        if (nextVal.length > 0 && nextVal !== entry.translatedText.trim()) {
          changedStrings[entry.key] = nextVal;
        }
      }

      const payload: {
        title?: string;
        readableLocation?: string;
        strings?: Record<string, string>;
        isVerified: boolean;
      } = {
        isVerified,
      };

      if (titleValue.trim() && titleValue.trim() !== detail.title.trim()) {
        payload.title = titleValue.trim();
      }
      if (locationValue.trim() && locationValue.trim() !== detail.readableLocation.trim()) {
        payload.readableLocation = locationValue.trim();
      }
      if (Object.keys(changedStrings).length > 0) {
        payload.strings = changedStrings;
      }

      const updated = await adminApi.updateTranslation(detail.id, payload);
      onSaved(updated);
    } catch (err) {
      setSaveError(
        err instanceof ApiHttpError || err instanceof Error ? err.message : copy.saveError
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={copy.editorModalTitle}
    >
      <form
        onSubmit={handleSave}
        className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border border-[#E5E0D5] bg-white shadow-xl overflow-hidden"
      >
        {/* Fixed Modal Header */}
        <div className="shrink-0 px-5 sm:px-6 py-4 border-b border-[#E5E0D5] bg-[#FAF8F1] flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base sm:text-lg font-bold text-[#0C310A] truncate">
                {copy.editorModalTitle}
              </h3>
              {detail && (
                <>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold uppercase bg-[#0C310A] text-[#FAF8F1]">
                    {detail.sourceLocale.toUpperCase()} → {detail.locale.toUpperCase()}
                  </span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border border-[#D7D2C5] bg-white text-[#526052]">
                    {detail.provider === 'manual' ? copy.providerManual : copy.providerGemini}
                    {detail.modelName ? ` · ${detail.modelName}` : ''}
                  </span>
                </>
              )}
            </div>
            <p className="text-xs text-[#664A42] mt-1 font-mono truncate">
              {detail ? `${detail.entityType}/${detail.entitySlug}` : translationId}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.closeModalAria}
            className="p-2 rounded-lg text-[#526052] hover:bg-[#ECE7D9] hover:text-[#0C310A] cursor-pointer shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Modal Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2.5 text-sm text-[#526052]">
              <Loader2 className="h-4 w-4 animate-spin text-[#2F5D28]" />
              <span>{copy.loadingDetail}</span>
            </div>
          ) : loadError || !detail ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {loadError || copy.detailLoadError}
            </div>
          ) : (
            <>
              {saveError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                  {saveError}
                </div>
              )}

              {/* Metadata inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-[#E5E0D5] bg-[#FAF8F1]/60 p-4">
                <div>
                  <label className="block text-xs font-semibold text-[#526052] mb-1">
                    {copy.fieldTitle}
                  </label>
                  <input
                    type="text"
                    value={titleValue}
                    onChange={(e) => setTitleValue(e.target.value)}
                    className="w-full rounded-lg border border-[#D7D2C5] bg-white px-3 py-2 text-sm text-[#182218] focus:border-[#0C310A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#526052] mb-1">
                    {copy.fieldLocation}
                  </label>
                  <input
                    type="text"
                    value={locationValue}
                    onChange={(e) => setLocationValue(e.target.value)}
                    className="w-full rounded-lg border border-[#D7D2C5] bg-white px-3 py-2 text-sm text-[#182218] focus:border-[#0C310A] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#0C310A] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isVerified}
                      onChange={(e) => setIsVerified(e.target.checked)}
                      className="h-4 w-4 rounded border-[#D7D2C5] accent-[#0C310A]"
                    />
                    <ShieldCheck className="h-4 w-4 text-[#2F5D28]" />
                    <span>{copy.verifyCheckboxLabel}</span>
                  </label>
                  <span className="text-xs text-[#664A42]">
                    {copy.entriesCount(detail.entries.length)}
                  </span>
                </div>
              </div>

              {/* Filter inside paired entries */}
              <div className="relative">
                <Search className="h-4 w-4 text-[#748074] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={entryFilter}
                  onChange={(e) => setEntryFilter(e.target.value)}
                  placeholder={copy.filterEntriesPlaceholder}
                  className="w-full rounded-lg border border-[#D7D2C5] bg-white pl-9 pr-3 py-2 text-sm text-[#182218] focus:border-[#0C310A] focus:outline-none"
                />
              </div>

              {/* 1-to-1 Paired Source <-> Translated Editor */}
              {filteredEntries.length === 0 ? (
                <p className="text-sm text-[#664A42] py-6 text-center">{copy.noMatchingEntries}</p>
              ) : (
                <div className="space-y-3">
                  {filteredEntries.map((entry, idx) => {
                    const value = editedMap[entry.key] ?? '';
                    const isLong =
                      entry.sourceText.length > 90 || value.length > 90;
                    return (
                      <div
                        key={`${idx}-${entry.key.slice(0, 32)}`}
                        className="grid grid-cols-1 md:grid-cols-2 gap-3 rounded-xl border border-[#E5E0D5] bg-white p-3.5"
                      >
                        <div className="space-y-1">
                          <span className="block text-[0.6875rem] font-semibold uppercase tracking-wide text-[#664A42]">
                            {copy.sourceColumnLabel} ({detail.sourceLocale.toUpperCase()}) #{idx + 1}
                          </span>
                          <div className="rounded-lg bg-[#FAF8F1] border border-[#ECE7D9] px-3 py-2 text-xs sm:text-sm text-[#384638] leading-relaxed whitespace-pre-wrap break-words">
                            {entry.sourceText}
                          </div>
                        </div>

                        <div className="space-y-1">
                          <span className="block text-[0.6875rem] font-semibold uppercase tracking-wide text-[#2F5D28]">
                            {copy.targetColumnLabel} ({detail.locale.toUpperCase()})
                          </span>
                          {isLong ? (
                            <textarea
                              rows={3}
                              value={value}
                              onChange={(e) =>
                                setEditedMap((prev) => ({
                                  ...prev,
                                  [entry.key]: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-[#D7D2C5] bg-white px-3 py-2 text-xs sm:text-sm text-[#182218] leading-relaxed focus:border-[#0C310A] focus:outline-none resize-y"
                            />
                          ) : (
                            <input
                              type="text"
                              value={value}
                              onChange={(e) =>
                                setEditedMap((prev) => ({
                                  ...prev,
                                  [entry.key]: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-[#D7D2C5] bg-white px-3 py-2 text-xs sm:text-sm text-[#182218] focus:border-[#0C310A] focus:outline-none"
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        {/* Fixed Modal Footer */}
        <div className="shrink-0 px-5 sm:px-6 py-4 border-t border-[#E5E0D5] bg-[#FAF8F1] flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#664A42]">{copy.safePatchHint}</p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-[#D7D2C5] bg-white px-4 py-2 text-sm font-medium text-[#384638] hover:bg-[#F3EFE4] cursor-pointer disabled:opacity-50"
            >
              {copy.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={loading || !detail || saving}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0C310A] px-4 py-2 text-sm font-semibold text-[#FAF8F1] hover:bg-[#164A13] cursor-pointer disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-[#CBE282]" />
              )}
              <span>{copy.saveBtn}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
