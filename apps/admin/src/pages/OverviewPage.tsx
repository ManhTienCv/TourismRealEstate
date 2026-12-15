import React from 'react';
import {
  Activity,
  ArrowUpRight,
  Building2,
  Calculator,
  Cpu,
  Database,
  MapPin,
  RefreshCw,
  Users,
} from 'lucide-react';
import { getWebAppUrl } from '../api/client';
import { AdminOverviewDto, formatDateTime, GRADE_BADGES } from '../api/types';
import { ADMIN_I18N, useAdminLocale } from '../i18n';

export interface OverviewPageProps {
  overview: AdminOverviewDto | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onNavigate: (path: string) => void;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  overview,
  loading,
  error,
  onRefresh,
  onNavigate,
}) => {
  const { locale } = useAdminLocale();
  const t = ADMIN_I18N[locale];
  const copy = t.overview;
  const webUrl = getWebAppUrl();

  if (loading && !overview) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-32 rounded-2xl border border-[#E5E0D5] bg-white animate-pulse"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="h-64 rounded-2xl border border-[#E5E0D5] bg-white animate-pulse" />
          <div className="h-64 rounded-2xl border border-[#E5E0D5] bg-white animate-pulse" />
          <div className="h-64 rounded-2xl border border-[#E5E0D5] bg-white animate-pulse" />
        </div>
      </div>
    );
  }

  if (error && !overview) {
    return (
      <div className="rounded-2xl border border-[#B4432C]/30 bg-[#FDE8E4] p-6 text-sm text-[#9B2C1B] flex flex-wrap items-center justify-between gap-4">
        <span>{error}</span>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0C310A] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{copy.retry}</span>
        </button>
      </div>
    );
  }

  if (!overview) return null;

  const {
    counts,
    leadsByType,
    evaluationsByEngine,
    averageSuitabilityByRegion,
    recentActivity,
    systemHealth,
  } = overview;

  const kpiCards = [
    {
      label: copy.kpiLeads,
      value: counts.leadsTotal,
      sub: copy.kpiLeadsSub(leadsByType.QUIZ, leadsByType.CONTACT, leadsByType.NEWSLETTER),
      icon: Users,
      path: '/leads',
    },
    {
      label: copy.kpiEstimates,
      value: counts.projectEstimates,
      sub: copy.kpiEstimatesSub(counts.spacePlans),
      icon: Calculator,
      path: '/estimates',
    },
    {
      label: copy.kpiEvaluations,
      value: counts.landEvaluations,
      sub: copy.kpiEvaluationsSub(
        evaluationsByEngine['ml-lightgbm'] ?? evaluationsByEngine['ml-random-forest'] ?? 0,
        evaluationsByEngine['deterministic-fallback'] || 0
      ),
      icon: Activity,
      path: '/evaluations',
    },
    {
      label: copy.kpiParcels,
      value: counts.catalogLandParcels,
      sub: copy.kpiParcelsSub(counts.portfolioProjects, counts.developmentOpportunities),
      icon: MapPin,
      path: '/parcels',
    },
  ];

  const maxLeadBucket = Math.max(
    1,
    leadsByType.QUIZ,
    leadsByType.CONTACT,
    leadsByType.NEWSLETTER
  );

  const leadBars = [
    { label: copy.channelQuiz, count: leadsByType.QUIZ, color: '#0C310A' },
    { label: copy.channelContact, count: leadsByType.CONTACT, color: '#2F5D28' },
    { label: copy.channelNewsletter, count: leadsByType.NEWSLETTER, color: '#89AC46' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Telemetry Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 rounded-xl border border-[#E5E0D5] bg-white px-3.5 py-2 text-xs text-[#5C655B]">
          <Building2 className="h-4 w-4 text-[#2F5D28]" aria-hidden="true" />
          <span>
            <strong className="font-semibold text-[#182218]">{counts.standardPlans}</strong>{' '}
            {copy.standardsLabel} ·{' '}
            <strong className="font-semibold text-[#182218]">{counts.users}</strong>{' '}
            {copy.usersLabel} ({counts.admins} {copy.adminsLabel}, {counts.clients}{' '}
            {copy.clientsLabel})
          </span>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={onRefresh}
          className="inline-flex items-center gap-2 rounded-xl border border-[#E5E0D5] bg-white hover:bg-[#EEF6DA] px-4 py-2 text-xs font-semibold text-[#0C310A] disabled:opacity-60 transition-colors cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{copy.refreshTelemetry}</span>
        </button>
      </div>

      {/* Equal-Height KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigate(card.path)}
              className="group text-left rounded-2xl border border-[#E5E0D5] bg-white p-5 flex flex-col justify-between min-h-[8.25rem] hover:border-[#0C310A]/40 hover:shadow-sm transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#5C655B]">
                  {card.label}
                </span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#FAF8F1] border border-[#E5E0D5] text-[#2F5D28] group-hover:bg-[#0C310A] group-hover:text-[#CBE282] transition-colors shrink-0">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <div className="mt-3">
                <p className="text-[1.75rem] font-bold tabular-nums leading-tight text-[#182218]">
                  {card.value.toLocaleString('en-US')}
                </p>
                <p className="text-xs text-[#5C655B] mt-1.5 truncate">{card.sub}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Analytics + Live 3-Tier Health */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <section className="rounded-2xl border border-[#E5E0D5] bg-white p-5">
          <h2 className="text-[0.9375rem] font-semibold text-[#182218]">{copy.leadsByChannelTitle}</h2>
          <p className="text-xs text-[#5C655B] mt-0.5 mb-5">{copy.leadsByChannelDesc}</p>
          <div className="space-y-4">
            {leadBars.map((item) => {
              const pct = Math.round((item.count / maxLeadBucket) * 100);
              return (
                <div key={item.label}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-[#182218]">{item.label}</span>
                    <span className="font-mono font-semibold tabular-nums text-[#5C655B]">
                      {item.count}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#FAF8F1] border border-[#E5E0D5] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${item.count > 0 ? Math.max(8, pct) : 0}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-[#E5E0D5] bg-white p-5">
          <h2 className="text-[0.9375rem] font-semibold text-[#182218]">{copy.avgByRegionTitle}</h2>
          <p className="text-xs text-[#5C655B] mt-0.5 mb-5">{copy.avgByRegionDesc}</p>
          {averageSuitabilityByRegion.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E5E0D5] bg-[#FAF8F1] p-5 text-xs text-[#5C655B] text-center leading-relaxed">
              {copy.avgByRegionEmptyBefore}
              <a
                href={`${webUrl}/tools/land-evaluator`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#0C310A] underline underline-offset-2"
              >
                {copy.avgByRegionEmptyLink}
              </a>
              {copy.avgByRegionEmptyAfter}
            </div>
          ) : (
            <div className="space-y-3.5">
              {averageSuitabilityByRegion.slice(0, 6).map((row) => (
                <div key={row.regionCode}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-mono font-medium text-[#182218]">
                      {row.regionCode}{' '}
                      <span className="font-sans text-[#5C655B] font-normal">
                        ({row.count})
                      </span>
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-[#182218]">
                      {row.avgScore.toFixed(1)} / 100
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#FAF8F1] border border-[#E5E0D5] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#2F5D28]"
                      style={{ width: `${Math.min(100, Math.max(4, row.avgScore))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[#E5E0D5] bg-white p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-[0.9375rem] font-semibold text-[#182218]">{copy.healthTitle}</h2>
            <p className="text-xs text-[#5C655B] mt-0.5 mb-5">{copy.healthDesc}</p>
            <div className="space-y-3">
              <div className="rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Database className="h-4 w-4 text-[#2F5D28] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#182218]">{copy.dbTitle}</p>
                    <p className="font-mono text-xs text-[#5C655B] truncate">
                      v{systemHealth.postgisVersion || 'N/A'}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold border ${
                    systemHealth.database === 'ok'
                      ? 'bg-[#E5F2C6] text-[#0C310A] border-[#2F5D28]/30'
                      : 'bg-[#FDE8E4] text-[#9B2C1B] border-[#B4432C]/30'
                  }`}
                >
                  {systemHealth.database === 'ok' ? copy.dbConnected : copy.dbDegraded}
                </span>
              </div>

              <div className="rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Cpu className="h-4 w-4 text-[#2F5D28] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#182218]">{copy.mlTitle}</p>
                    <p className="font-mono text-xs text-[#5C655B] truncate">
                      {systemHealth.mlService.modelVersion
                        ? `${systemHealth.mlService.modelVersion} · ${systemHealth.mlService.latencyMs ?? 0}ms`
                        : copy.mlFallbackActive}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold border ${
                    systemHealth.mlService.status === 'online'
                      ? 'bg-[#E5F2C6] text-[#0C310A] border-[#2F5D28]/30'
                      : 'bg-[#FEF3C7] text-[#92400E] border-[#D97706]/30'
                  }`}
                >
                  {systemHealth.mlService.status === 'online' ? copy.mlOnline : copy.mlOffline}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#E5E0D5] flex items-center justify-between text-xs text-[#5C655B] tabular-nums">
            <span>
              {copy.mlRuns(
                evaluationsByEngine['ml-lightgbm'] ?? evaluationsByEngine['ml-random-forest'] ?? 0
              )}
            </span>
            <span>{copy.fallbackRuns(evaluationsByEngine['deterministic-fallback'] || 0)}</span>
          </div>
        </section>
      </div>

      {/* Recent Activity 2-Column Row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <section className="rounded-2xl border border-[#E5E0D5] bg-white p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-[0.9375rem] font-semibold text-[#182218]">{copy.recentLeadsTitle}</h2>
            <button
              type="button"
              onClick={() => onNavigate('/leads')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2F5D28] hover:text-[#0C310A] cursor-pointer"
            >
              <span>{copy.viewAll}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {recentActivity.leads.length === 0 ? (
            <p className="text-xs text-[#5C655B] py-8 text-center rounded-xl bg-[#FAF8F1] border border-dashed border-[#E5E0D5]">
              {copy.emptyLeads}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E0D5] text-xs uppercase tracking-wider font-semibold text-[#5C655B]">
                    <th className="py-2 pr-3">{copy.colType}</th>
                    <th className="py-2 pr-3">{copy.colContact}</th>
                    <th className="py-2 text-right">{copy.colCreated}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E0D5]/70 text-[0.84375rem]">
                  {recentActivity.leads.map((lead) => (
                    <tr key={lead.id}>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        <span className="inline-flex rounded-full border border-[#E5E0D5] bg-[#FAF8F1] px-2.5 py-0.5 text-xs font-semibold text-[#182218]">
                          {t.leads.filters[lead.type as 'QUIZ' | 'CONTACT' | 'NEWSLETTER'] ||
                            lead.type}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3">
                        <p className="font-medium text-[#182218] truncate max-w-[13.75rem]">
                          {lead.fullName || lead.email}
                        </p>
                        <p className="text-xs text-[#5C655B] truncate max-w-[13.75rem]">
                          {lead.email}
                        </p>
                      </td>
                      <td className="py-2.5 text-right text-xs text-[#5C655B] whitespace-nowrap">
                        {formatDateTime(lead.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[#E5E0D5] bg-white p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-[0.9375rem] font-semibold text-[#182218]">
              {copy.recentEvaluationsTitle}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('/evaluations')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2F5D28] hover:text-[#0C310A] cursor-pointer"
            >
              <span>{copy.viewAll}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {recentActivity.evaluations.length === 0 ? (
            <p className="text-xs text-[#5C655B] py-8 text-center rounded-xl bg-[#FAF8F1] border border-dashed border-[#E5E0D5]">
              {copy.emptyEvaluations}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E0D5] text-xs uppercase tracking-wider font-semibold text-[#5C655B]">
                    <th className="py-2 pr-3">{copy.colReference}</th>
                    <th className="py-2 pr-3">{copy.colParcel}</th>
                    <th className="py-2 pr-3">{copy.colScore}</th>
                    <th className="py-2 text-right">{copy.colReport}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E0D5]/70 text-[0.84375rem]">
                  {recentActivity.evaluations.map((ev) => {
                    const gradeBadge = GRADE_BADGES[ev.grade] || {
                      label: ev.grade,
                      className: 'bg-[#FAF8F1] text-[#182218] border-[#E5E0D5]',
                    };
                    const gradeLabel = t.grades[ev.grade] || gradeBadge.label;
                    return (
                      <tr key={ev.id}>
                        <td className="py-2.5 pr-3 font-mono text-xs font-semibold text-[#0C310A] whitespace-nowrap">
                          {ev.referenceCode}
                        </td>
                        <td className="py-2.5 pr-3">
                          <p className="font-mono text-xs font-semibold text-[#182218] truncate max-w-[10.625rem]">
                            {ev.parcelCode}
                          </p>
                          <p className="text-xs text-[#5C655B]">{ev.regionCode}</p>
                        </td>
                        <td className="py-2.5 pr-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums ${gradeBadge.className}`}
                          >
                            {ev.suitabilityScore.toFixed(1)} · {gradeLabel}
                          </span>
                        </td>
                        <td className="py-2.5 text-right whitespace-nowrap">
                          <a
                            href={`${webUrl}/tools/land-evaluator?ref=${encodeURIComponent(
                              ev.referenceCode
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2F5D28] hover:text-[#0C310A] no-underline"
                          >
                            <span>{copy.openAction}</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
