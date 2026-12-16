import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Download,
  ExternalLink,
  Eye,
  Loader2,
  Save,
  Search,
  X,
} from 'lucide-react';
import { adminApi, getWebAppUrl } from '../api/client';
import {
  AdminLeadItem,
  formatDateTime,
  LeadStatus,
  PaginationMeta,
  triggerBlobDownload,
} from '../api/types';
import { AdminPagination } from '../components/AdminPagination';
import { ADMIN_I18N, useAdminLocale } from '../i18n';

type LeadFilterType = 'ALL' | 'QUIZ' | 'CONTACT' | 'NEWSLETTER';
type LeadStatusFilter = 'ALL' | LeadStatus;

const LEAD_STATUS_VALUES: LeadStatus[] = [
  'NEW',
  'CONTACTED',
  'EVALUATING',
  'PROPOSAL_SENT',
  'CLOSED',
];

const STATUS_BADGE_CLASSES: Record<LeadStatus, string> = {
  NEW: 'bg-[#EDF4D4] border-[#57772E]/35 text-[#0C310A]',
  CONTACTED: 'bg-[#E3EEF8] border-[#2E628E]/30 text-[#1D4466]',
  EVALUATING: 'bg-[#FEF3C7] border-[#B45309]/30 text-[#92400E]',
  PROPOSAL_SENT: 'bg-[#EDE9FE] border-[#6D28D9]/30 text-[#5B21B6]',
  CLOSED: 'bg-[#E5E7EB] border-[#4B5563]/30 text-[#1F2937]',
};

const BUDGET_TO_USD: Record<string, number> = {
  under_300k: 260000,
  '300k_400k': 350000,
  '400k_500k': 450000,
  '300k_500k': 400000,
  '500k_750k': 625000,
  '750k_1mm': 875000,
  '1mm_1.5mm': 1250000,
  '1.5mm+': 1750000,
};

const BEDROOM_TO_NUM: Record<string, number> = {
  studio: 1,
  one_bedroom: 1,
  two_bedrooms: 2,
  three_bedrooms: 3,
  '4_bedrooms': 4,
  multi_unit_development: 4,
};

const USE_CASE_TO_SLUG: Record<string, string> = {
  starter_home: 'starter-home',
  forever_home: 'forever-home',
  second_home: 'second-home',
  hybrid_home: 'hybrid-home',
  adu: 'adu',
  investment_property: 'investment-property',
  microhospitality: 'micro-hospitality',
  multi_generational_compound: 'multi-generational-compound',
};

function stripDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function inferRegionCode(locationText?: string | null): string | null {
  const norm = stripDiacritics(locationText || '');
  if (!norm) return null;
  if (norm.includes('ba vi') || norm.includes('bavi') || norm.includes('son tay')) return 'VN-BAVI';
  if (norm.includes('soc son') || norm.includes('socson')) return 'VN-SOCSON';
  if (norm.includes('luong son') || norm.includes('hoa binh')) return 'VN-LUONGSON';
  if (norm.includes('bao loc') || norm.includes('dambri')) return 'VN-BAOLOC';
  if (norm.includes('da lat') || norm.includes('dalat') || norm.includes('lam dong')) return 'VN-DALAT';
  if (norm.includes('catskill') || norm.includes('saugerties')) return 'US-CATSKILLS';
  if (norm.includes('hudson') || norm.includes('new york')) return 'US-HUDSON';
  return null;
}

function readAnswerStr(answers: Record<string, unknown>, key: string): string {
  const v = answers[key];
  if (typeof v === 'string') return v.trim();
  if (Array.isArray(v)) {
    return v
      .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
      .join(', ');
  }
  return '';
}

function buildWebGisUrlForLead(lead: AdminLeadItem): string {
  const baseUrl = `${getWebAppUrl()}/tools/land-evaluator`;
  const payload = lead.payload || {};
  const answers =
    payload.answers && typeof payload.answers === 'object' && !Array.isArray(payload.answers)
      ? (payload.answers as Record<string, unknown>)
      : {};

  const qs = new URLSearchParams();
  const rawLocation = readAnswerStr(answers, 'location') || lead.locationText || '';
  const regionCode = inferRegionCode(rawLocation);
  if (regionCode) qs.set('region', regionCode);

  const rawUse = readAnswerStr(answers, 'use_case').toLowerCase();
  const useSlug = USE_CASE_TO_SLUG[rawUse];
  if (useSlug) qs.set('use', useSlug);

  const rawBed = readAnswerStr(answers, 'bedroom').toLowerCase();
  const beds = BEDROOM_TO_NUM[rawBed];
  if (beds) qs.set('beds', String(beds));

  const rawBudget = readAnswerStr(answers, 'budget').toLowerCase();
  const budgetUsd = BUDGET_TO_USD[rawBudget];
  if (budgetUsd) qs.set('budget', String(budgetUsd));

  if (readAnswerStr(answers, 'own-land').toLowerCase() === 'yes') {
    qs.set('mode', 'draw');
  }

  const query = qs.toString();
  return query ? `${baseUrl}?${query}` : baseUrl;
}

export interface LeadsPageProps {
  onMutated?: () => void;
}

export const LeadsPage: React.FC<LeadsPageProps> = ({ onMutated }) => {
  const { locale } = useAdminLocale();
  const isVi = locale === 'vi';
  const copy = ADMIN_I18N[locale].leads;

  const [typeFilter, setTypeFilter] = useState<LeadFilterType>('ALL');
  const [statusFilter, setStatusFilter] = useState<LeadStatusFilter>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [items, setItems] = useState<AdminLeadItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedLead, setSelectedLead] = useState<AdminLeadItem | null>(null);

  // Mini-CRM Modal form state
  const [draftStatus, setDraftStatus] = useState<LeadStatus>('NEW');
  const [draftAssignedTo, setDraftAssignedTo] = useState('');
  const [draftAdminNotes, setDraftAdminNotes] = useState('');
  const [savingCrm, setSavingCrm] = useState(false);
  const [crmError, setCrmError] = useState<string | null>(null);
  const [crmNotice, setCrmNotice] = useState<string | null>(null);

  const loadLeads = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getLeads({
        type: typeFilter === 'ALL' ? undefined : typeFilter,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        q: appliedQuery || undefined,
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
  }, [typeFilter, statusFilter, appliedQuery, page, limit, copy.loadError]);

  useEffect(() => {
    void loadLeads();
  }, [loadLeads]);

  const openLeadModal = (lead: AdminLeadItem) => {
    setSelectedLead(lead);
    setDraftStatus(lead.status || 'NEW');
    setDraftAssignedTo(lead.assignedTo || '');
    setDraftAdminNotes(lead.adminNotes || '');
    setCrmError(null);
    setCrmNotice(null);
  };

  const handleSaveCrm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || savingCrm) return;
    setSavingCrm(true);
    setCrmError(null);
    setCrmNotice(null);
    try {
      const updated = await adminApi.updateLead(selectedLead.id, {
        status: draftStatus,
        assignedTo: draftAssignedTo.trim() || null,
        adminNotes: draftAdminNotes.trim() || null,
      });
      setSelectedLead(updated);
      setItems((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setCrmNotice(copy.savedNotice);
      onMutated?.();
    } catch (err) {
      setCrmError(err instanceof Error ? err.message : copy.saveError);
    } finally {
      setSavingCrm(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedQuery(searchInput.trim());
  };

  const handleExportCsv = async () => {
    setExporting(true);
    setError(null);
    try {
      const { blob, filename } = await adminApi.downloadLeadsCsv({
        type: typeFilter === 'ALL' ? undefined : typeFilter,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        q: appliedQuery || undefined,
      });
      triggerBlobDownload(blob, filename);
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.exportError);
    } finally {
      setExporting(false);
    }
  };

  const selectedStructuredFields = useMemo(() => {
    if (!selectedLead) return [];
    const payload = selectedLead.payload || {};
    const answers =
      payload.answers && typeof payload.answers === 'object' && !Array.isArray(payload.answers)
        ? (payload.answers as Record<string, unknown>)
        : null;

    if (selectedLead.type === 'QUIZ' && answers) {
      const ownLandRaw = readAnswerStr(answers, 'own-land').toLowerCase();
      const ownLandText =
        ownLandRaw === 'yes'
          ? isVi
            ? 'Đã có đất riêng'
            : 'Already owns land'
          : ownLandRaw === 'no'
            ? isVi
              ? 'Đang tìm quỹ đất'
              : 'Looking for land'
            : '—';

      return [
        { label: isVi ? 'Mục đích sử dụng' : 'Intended Use', value: readAnswerStr(answers, 'use_case') || '—' },
        { label: isVi ? 'Khu vực quan tâm' : 'Target Location', value: readAnswerStr(answers, 'location') || selectedLead.locationText || '—' },
        { label: isVi ? 'Ngân sách dự kiến' : 'Budget Range', value: readAnswerStr(answers, 'budget') || '—' },
        { label: isVi ? 'Quy mô phòng ngủ' : 'Bedrooms', value: readAnswerStr(answers, 'bedroom') || '—' },
        { label: isVi ? 'Tình trạng quỹ đất' : 'Land Status', value: ownLandText },
        { label: isVi ? 'Tiến độ mong muốn' : 'Timeline', value: readAnswerStr(answers, 'timing') || '—' },
        { label: isVi ? 'Hình khối ưu tiên' : 'Preferred Standard', value: readAnswerStr(answers, 'standard_base') || '—' },
        { label: isVi ? 'Nỗi lo lớn nhất' : 'Primary Concern', value: readAnswerStr(answers, 'concerns') || '—' },
        {
          label: isVi ? 'Link cảm hứng / Pinterest' : 'Inspiration / Pinterest',
          value: readAnswerStr(answers, 'inspiration') || (isVi ? 'Không đính kèm' : 'None provided'),
          wide: true,
        },
      ];
    }

    if (selectedLead.type === 'CONTACT') {
      return [
        {
          label: isVi ? 'Nhóm đối tác / nhu cầu' : 'Partnership / Inquiry Type',
          value: selectedLead.partnershipType || '—',
        },
        {
          label: isVi ? 'Nội dung lời nhắn' : 'Message',
          value: typeof payload.message === 'string' && payload.message.trim() ? payload.message : '—',
          wide: true,
        },
      ];
    }

    return [
      {
        label: isVi ? 'Nguồn đăng ký bản tin' : 'Newsletter Source',
        value: typeof payload.sourcePage === 'string' ? payload.sourcePage : '/footer',
      },
    ];
  }, [selectedLead, isVi]);

  const webGisUrl = useMemo(
    () => (selectedLead ? buildWebGisUrlForLead(selectedLead) : `${getWebAppUrl()}/tools/land-evaluator`),
    [selectedLead]
  );

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="rounded-2xl border border-[#E5E0D5] bg-white p-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['ALL', 'QUIZ', 'CONTACT', 'NEWSLETTER'] as LeadFilterType[]).map((t) => {
              const active = typeFilter === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setTypeFilter(t);
                    setPage(1);
                  }}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0C310A] text-[#CBE282]'
                      : 'border border-[#E5E0D5] bg-[#FAF8F1] text-[#182218] hover:bg-[#EEF6DA]'
                  }`}
                >
                  {copy.filters[t]}
                </button>
              );
            })}
          </div>

          <select
            aria-label={copy.statusFilterAria}
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as LeadStatusFilter);
              setPage(1);
            }}
            className="rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] px-3 py-1.5 text-xs font-semibold text-[#182218] focus:border-[#0C310A] focus:bg-white focus:outline-none cursor-pointer"
          >
            <option value="ALL">{copy.statusOptions.ALL}</option>
            {LEAD_STATUS_VALUES.map((st) => (
              <option key={st} value={st}>
                {copy.statusOptions[st]}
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

      {/* Table Card */}
      <div className="rounded-2xl border border-[#E5E0D5] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[51.25rem]">
            <thead>
              <tr className="border-b border-[#E5E0D5] bg-[#FAF8F1] text-xs uppercase tracking-wider font-semibold text-[#5C655B]">
                <th className="px-4 py-3">{copy.colType}</th>
                <th className="px-4 py-3">{copy.colStatus}</th>
                <th className="px-4 py-3">{copy.colContact}</th>
                <th className="px-4 py-3">{copy.colLocationPartner}</th>
                <th className="px-4 py-3">{copy.colRefAccount}</th>
                <th className="px-4 py-3">{copy.colSubmitted}</th>
                <th className="px-4 py-3 text-right">{copy.colInspect}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D5]/70 text-[0.84375rem]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-xs text-[#5C655B]">
                    <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2 text-[#2F5D28]" />
                    {copy.loading}
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-xs text-[#5C655B]">
                    {copy.empty}
                  </td>
                </tr>
              ) : (
                items.map((item) => {
                  const status = item.status || 'NEW';
                  return (
                    <tr key={item.id} className="hover:bg-[#FAF8F1]/80 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="inline-flex rounded-full border border-[#E5E0D5] bg-[#FAF8F1] px-2.5 py-0.5 text-xs font-semibold text-[#182218]">
                          {copy.filters[item.type as 'QUIZ' | 'CONTACT' | 'NEWSLETTER'] || item.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            STATUS_BADGE_CLASSES[status] || STATUS_BADGE_CLASSES.NEW
                          }`}
                        >
                          {copy.statusOptions[status] || status}
                        </span>
                        {item.assignedTo && (
                          <p className="text-[0.6875rem] text-[#5C655B] mt-0.5 truncate max-w-[8.75rem]">
                            {item.assignedTo}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#182218]">{item.fullName || '—'}</p>
                        <p className="text-xs text-[#5C655B]">{item.email}</p>
                      </td>
                      <td className="px-4 py-3 text-[#5C655B]">
                        {item.locationText || item.partnershipType || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs font-semibold text-[#182218]">
                          {item.referenceCode || '—'}
                        </p>
                        {item.user && (
                          <p className="text-xs text-[#2F5D28]">
                            {copy.linkedPrefix} {item.user.fullName}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#5C655B] whitespace-nowrap">
                        {formatDateTime(item.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openLeadModal(item)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E0D5] bg-[#FAF8F1] hover:bg-[#EEF6DA] px-3 py-1.5 text-xs font-semibold text-[#182218] cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5 text-[#2F5D28]" />
                          <span>{copy.payloadBtn}</span>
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
          itemLabel="leads"
          onPageChange={setPage}
          onPageSizeChange={(nextLimit) => {
            setLimit(nextLimit);
            setPage(1);
          }}
        />
      </div>

      {/* Lead Detail & Mini-CRM Modal (Sticky Header & Footer) */}
      {selectedLead && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
        >
          <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl border border-[#E5E0D5] bg-white overflow-hidden shadow-2xl">
            {/* Fixed Header */}
            <div className="shrink-0 px-6 py-4 border-b border-[#E5E0D5] flex items-center justify-between gap-3 bg-[#FAF8F1]">
              <div>
                <h3 className="text-base font-semibold text-[#182218]">{copy.modalTitle}</h3>
                <p className="text-xs text-[#5C655B] mt-0.5">
                  {copy.filters[selectedLead.type as 'QUIZ' | 'CONTACT' | 'NEWSLETTER'] ||
                    selectedLead.type}{' '}
                  · {selectedLead.email}
                  {selectedLead.referenceCode ? ` · ${selectedLead.referenceCode}` : ''}
                </p>
              </div>
              <button
                type="button"
                aria-label={copy.closeModalAria}
                onClick={() => setSelectedLead(null)}
                className="p-2 rounded-lg hover:bg-white text-[#182218] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
              {/* Contact summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] p-3">
                  <p className="text-[#5C655B]">{copy.fullName}</p>
                  <p className="font-semibold text-[#182218] mt-0.5 text-sm">
                    {selectedLead.fullName || '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] p-3">
                  <p className="text-[#5C655B]">{copy.phoneRef}</p>
                  <p className="font-mono font-semibold text-[#182218] mt-0.5 text-sm">
                    {selectedLead.phone || selectedLead.referenceCode || '—'}
                  </p>
                </div>
              </div>

              {/* Part 1: Structured Brief Summary */}
              <div className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#2F5D28]">
                  {copy.structuredSummaryTitle}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {selectedStructuredFields.map((field) => (
                    <div
                      key={field.label}
                      className={`rounded-xl border border-[#E5E0D5] bg-[#FAF8F1]/60 p-3 ${
                        field.wide ? 'sm:col-span-2' : ''
                      }`}
                    >
                      <p className="text-[0.6875rem] uppercase tracking-wide text-[#5C655B]">
                        {field.label}
                      </p>
                      <p className="font-medium text-[#182218] mt-0.5 break-words">{field.value}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Part 2: Mini-CRM Controls */}
              <form
                id="admin-lead-crm-form"
                onSubmit={handleSaveCrm}
                className="rounded-2xl border border-[#D0D4C8] bg-[#FAF8F1] p-4 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#0C310A]">
                    {copy.crmSectionTitle}
                  </p>
                  <a
                    href={webGisUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#0C310A]/25 bg-white hover:bg-[#EEF6DA] px-3 py-1.5 text-xs font-semibold text-[#0C310A] transition-colors no-underline"
                  >
                    <Compass className="h-3.5 w-3.5 text-[#2F5D28]" />
                    <span>{copy.openWebGisBtn}</span>
                    <ExternalLink className="h-3 w-3 text-[#5C655B]" />
                  </a>
                </div>

                {crmNotice && (
                  <div className="rounded-xl border border-[#57772E]/35 bg-[#EDF4D4] px-3.5 py-2.5 text-xs font-medium text-[#0C310A] flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#2F5D28] shrink-0" />
                    <span>{crmNotice}</span>
                  </div>
                )}

                {crmError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#B4432C]/30 bg-[#FDE8E4] px-3.5 py-2.5 text-xs font-medium text-[#9B2C1B]"
                  >
                    {crmError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="crm-status-select"
                      className="block text-xs font-semibold text-[#182218] mb-1.5"
                    >
                      {copy.crmStatusLabel}
                    </label>
                    <select
                      id="crm-status-select"
                      value={draftStatus}
                      onChange={(e) => setDraftStatus(e.target.value as LeadStatus)}
                      className="w-full rounded-xl border border-[#E5E0D5] bg-white px-3 py-2 text-xs font-medium text-[#182218] focus:border-[#0C310A] focus:outline-none cursor-pointer"
                    >
                      {LEAD_STATUS_VALUES.map((st) => (
                        <option key={st} value={st}>
                          {copy.statusOptions[st]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="crm-assignee-input"
                      className="block text-xs font-semibold text-[#182218] mb-1.5"
                    >
                      {copy.crmAssigneeLabel}
                    </label>
                    <input
                      id="crm-assignee-input"
                      type="text"
                      maxLength={120}
                      value={draftAssignedTo}
                      onChange={(e) => setDraftAssignedTo(e.target.value)}
                      placeholder={copy.crmAssigneePlaceholder}
                      className="w-full rounded-xl border border-[#E5E0D5] bg-white px-3 py-2 text-xs text-[#182218] placeholder:text-[#5C655B]/60 focus:border-[#0C310A] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="crm-notes-textarea"
                    className="block text-xs font-semibold text-[#182218] mb-1.5"
                  >
                    {copy.crmNotesLabel}
                  </label>
                  <textarea
                    id="crm-notes-textarea"
                    rows={3}
                    maxLength={2000}
                    value={draftAdminNotes}
                    onChange={(e) => setDraftAdminNotes(e.target.value)}
                    placeholder={copy.crmNotesPlaceholder}
                    className="w-full rounded-xl border border-[#E5E0D5] bg-white px-3 py-2 text-xs text-[#182218] placeholder:text-[#5C655B]/60 focus:border-[#0C310A] focus:outline-none resize-y"
                  />
                </div>
              </form>

              {/* Part 3: Collapsible Raw JSON Payload */}
              <details className="rounded-xl border border-[#E5E0D5] bg-[#FAF8F1]/60 p-3">
                <summary className="cursor-pointer text-xs font-semibold uppercase tracking-wider text-[#5C655B] select-none">
                  {copy.capturedPayload}
                </summary>
                <pre className="mt-3 rounded-xl border border-[#E5E0D5] bg-[#0C310A] text-[#FAF8F1] p-4 overflow-x-auto text-[0.71875rem] leading-relaxed font-mono">
                  {JSON.stringify(selectedLead.payload, null, 2)}
                </pre>
              </details>
            </div>

            {/* Fixed Footer */}
            <div className="shrink-0 px-6 py-3.5 border-t border-[#E5E0D5] bg-[#FAF8F1] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                className="rounded-xl border border-[#E5E0D5] bg-white hover:bg-[#EEF6DA] px-4 py-2 text-xs font-semibold text-[#182218] cursor-pointer"
              >
                {copy.closeBtn}
              </button>
              <button
                type="submit"
                form="admin-lead-crm-form"
                disabled={savingCrm}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0C310A] hover:bg-[#164513] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                {savingCrm ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#CBE282]" />
                ) : (
                  <Save className="h-3.5 w-3.5 text-[#CBE282]" />
                )}
                <span>{savingCrm ? copy.crmSavingBtn : copy.crmSaveBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
