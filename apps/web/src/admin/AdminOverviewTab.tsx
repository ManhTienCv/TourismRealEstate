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
import type { AdminOverviewDto } from '../api/types';
import { formatDateTime, GRADE_BADGE_STYLES } from './types';

export interface AdminOverviewTabProps {
  overview: AdminOverviewDto | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onNavigateTab: (path: string) => void;
}

export const AdminOverviewTab: React.FC<AdminOverviewTabProps> = ({
  overview,
  loading,
  error,
  onRefresh,
  onNavigateTab,
}) => {
  if (loading && !overview) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-28 rounded-[17.5px] border border-[#DFDCD0] bg-[#FFFDF6] animate-pulse"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-64 rounded-[17.5px] border border-[#DFDCD0] bg-[#FFFDF6] animate-pulse" />
          <div className="h-64 rounded-[17.5px] border border-[#DFDCD0] bg-[#FFFDF6] animate-pulse" />
        </div>
      </div>
    );
  }

  if (error && !overview) {
    return (
      <div className="rounded-[17.5px] border border-[#B4432C]/35 bg-[#FDE8E4] p-6 text-sm text-[#9B2C1B] flex flex-wrap items-center justify-between gap-4">
        <span>{error}</span>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-2 rounded-[104px] bg-[#0C310A] px-4 py-2 text-xs font-medium text-[#FAF7ED]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      </div>
    );
  }

  if (!overview) return null;

  const { counts, leadsByType, evaluationsByEngine, averageSuitabilityByRegion, recentActivity, systemHealth } =
    overview;

  const kpiCards = [
    {
      label: 'Total Leads',
      value: counts.leadsTotal,
      sub: `${leadsByType.QUIZ} Quiz · ${leadsByType.CONTACT} Contact · ${leadsByType.NEWSLETTER} News`,
      icon: Users,
      onClick: () => onNavigateTab('/admin/leads'),
    },
    {
      label: 'Project Estimates',
      value: counts.projectEstimates,
      sub: `${counts.spacePlans} Saved Space Plans`,
      icon: Calculator,
      onClick: () => onNavigateTab('/admin/estimates'),
    },
    {
      label: 'AI Land Evaluations',
      value: counts.landEvaluations,
      sub: `${evaluationsByEngine['ml-random-forest'] || 0} ML RF · ${evaluationsByEngine['deterministic-fallback'] || 0} Fallback`,
      icon: Activity,
      onClick: () => onNavigateTab('/admin/evaluations'),
    },
    {
      label: 'Catalog GIS Parcels',
      value: counts.catalogLandParcels,
      sub: `${counts.portfolioProjects} Portfolio · ${counts.developmentOpportunities} Developments`,
      icon: MapPin,
      onClick: () => onNavigateTab('/admin/parcels'),
    },
  ];

  const maxLeadBucket = Math.max(
    1,
    leadsByType.QUIZ,
    leadsByType.CONTACT,
    leadsByType.NEWSLETTER
  );

  const leadBars = [
    { label: 'Onboarding Quiz', count: leadsByType.QUIZ, color: '#0C310A' },
    { label: 'Contact & Partner', count: leadsByType.CONTACT, color: '#4A772F' },
    { label: 'Newsletter', count: leadsByType.NEWSLETTER, color: '#9AB85A' },
  ];

  return (
    <div className="space-y-6">
      {/* Action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#664A42]">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DFDCD0] bg-[#FFFDF6] px-3 py-1">
            <Building2 className="h-3.5 w-3.5 text-[#4A772F]" />
            {counts.standardPlans} Standards · {counts.users} Users ({counts.admins} Admin, {counts.clients} Client)
          </span>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-[104px] border border-[#DFDCD0] bg-[#FFFDF6] px-4 py-2 text-xs font-medium text-[#0C310A] hover:bg-[#EDF4D4] disabled:opacity-60 transition-colors"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Telemetry
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className="group text-left rounded-[17.5px] border border-[#DFDCD0] bg-[#FFFDF6] p-5 hover:border-[#0C310A]/40 transition-colors"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-medium uppercase tracking-[0.06em] text-[#664A42]">
                  {card.label}
                </span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#FAF7ED] border border-[#DFDCD0] text-[#4A772F] group-hover:bg-[#0C310A] group-hover:text-[#CBE282] transition-colors">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="font-serif text-3xl text-[#0C310A] leading-none">
                {card.value.toLocaleString('en-US')}
              </p>
              <p className="text-xs text-[#664A42] mt-2.5 truncate">{card.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Analytics + Live Health Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Leads Breakdown */}
        <section className="rounded-[17.5px] border border-[#DFDCD0] bg-[#FFFDF6] p-5">
          <h2 className="font-serif text-lg text-[#0C310A] mb-1">
            Leads by Channel
          </h2>
          <p className="text-xs text-[#664A42] mb-5">
            Distribution across public conversion funnels
          </p>
          <div className="space-y-4">
            {leadBars.map((item) => {
              const pct = Math.round((item.count / maxLeadBucket) * 100);
              return (
                <div key={item.label}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-[#0C310A]">{item.label}</span>
                    <span className="text-[#664A42]">{item.count}</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#FAF7ED] border border-[#DFDCD0] overflow-hidden">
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

        {/* Regional Suitability Average */}
        <section className="rounded-[17.5px] border border-[#DFDCD0] bg-[#FFFDF6] p-5">
          <h2 className="font-serif text-lg text-[#0C310A] mb-1">
            Suitability by Region
          </h2>
          <p className="text-xs text-[#664A42] mb-5">
            Mean AI land suitability score (0–100) per corridor
          </p>
          {averageSuitabilityByRegion.length === 0 ? (
            <div className="rounded-[12px] border border-dashed border-[#DFDCD0] bg-[#FAF7ED] p-5 text-xs text-[#664A42] text-center">
              No land evaluations recorded yet. Run an assessment on{' '}
              <a
                href="/tools/land-evaluator"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-medium text-[#0C310A]"
              >
                Land Evaluator
              </a>{' '}
              to populate regional averages.
            </div>
          ) : (
            <div className="space-y-3.5">
              {averageSuitabilityByRegion.slice(0, 6).map((row) => (
                <div key={row.regionCode}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-[#0C310A]">
                      {row.regionCode}{' '}
                      <span className="text-[#664A42] font-normal">
                        ({row.count})
                      </span>
                    </span>
                    <span className="font-medium text-[#0C310A]">
                      {row.avgScore.toFixed(1)} / 100
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#FAF7ED] border border-[#DFDCD0] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#4A772F]"
                      style={{
                        width: `${Math.min(100, Math.max(4, row.avgScore))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Live System Health */}
        <section className="rounded-[17.5px] border border-[#DFDCD0] bg-[#FFFDF6] p-5 flex flex-col justify-between">
          <div>
            <h2 className="font-serif text-lg text-[#0C310A] mb-1">
              Live 3-Tier Health
            </h2>
            <p className="text-xs text-[#664A42] mb-5">
              PostgreSQL PostGIS spatial DB &amp; FastAPI ML microservice
            </p>
            <div className="space-y-3">
              <div className="rounded-[14px] border border-[#DFDCD0] bg-[#FAF7ED] p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Database className="h-4 w-4 text-[#4A772F] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#0C310A]">
                      PostgreSQL + PostGIS
                    </p>
                    <p className="text-xs text-[#664A42] truncate">
                      Version {systemHealth.postgisVersion || 'N/A'}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium border ${
                    systemHealth.database === 'ok'
                      ? 'bg-[#D5E798] text-[#0C310A] border-[#57772E]/35'
                      : 'bg-[#FDE8E4] text-[#9B2C1B] border-[#B4432C]/35'
                  }`}
                >
                  {systemHealth.database === 'ok' ? 'Connected' : 'Degraded'}
                </span>
              </div>

              <div className="rounded-[14px] border border-[#DFDCD0] bg-[#FAF7ED] p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Cpu className="h-4 w-4 text-[#4A772F] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#0C310A]">
                      Python FastAPI ML Engine
                    </p>
                    <p className="text-xs text-[#664A42] truncate">
                      {systemHealth.mlService.modelVersion
                        ? `${systemHealth.mlService.modelVersion} · ${systemHealth.mlService.latencyMs ?? 0}ms`
                        : 'Deterministic Geotech Fallback active'}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium border ${
                    systemHealth.mlService.status === 'online'
                      ? 'bg-[#D5E798] text-[#0C310A] border-[#57772E]/35'
                      : 'bg-[#FEF3C7] text-[#92400E] border-[#D97706]/35'
                  }`}
                >
                  {systemHealth.mlService.status === 'online' ? 'Online' : 'Offline'}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#DFDCD0] flex items-center justify-between text-xs text-[#664A42]">
            <span>ML RF Runs: {evaluationsByEngine['ml-random-forest'] || 0}</span>
            <span>Fallback Runs: {evaluationsByEngine['deterministic-fallback'] || 0}</span>
          </div>
        </section>
      </div>

      {/* Recent Activity Row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Recent Leads */}
        <section className="rounded-[17.5px] border border-[#DFDCD0] bg-[#FFFDF6] p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-serif text-lg text-[#0C310A]">Recent Leads</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('/admin/leads')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#4A772F] hover:text-[#0C310A]"
            >
              View All
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {recentActivity.leads.length === 0 ? (
            <p className="text-xs text-[#664A42] py-6 text-center rounded-[12px] bg-[#FAF7ED] border border-dashed border-[#DFDCD0]">
              No lead submissions recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DFDCD0] text-xs text-[#664A42]">
                    <th className="py-2 pr-3 font-medium">Type</th>
                    <th className="py-2 pr-3 font-medium">Contact</th>
                    <th className="py-2 font-medium text-right">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFDCD0]/60 text-xs">
                  {recentActivity.leads.map((lead) => (
                    <tr key={lead.id}>
                      <td className="py-2.5 pr-3">
                        <span className="inline-flex rounded-full border border-[#DFDCD0] bg-[#FAF7ED] px-2 py-0.5 text-xs font-medium text-[#0C310A]">
                          {lead.type}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3">
                        <p className="font-medium text-[#0C310A] truncate max-w-[200px]">
                          {lead.fullName || lead.email}
                        </p>
                        <p className="text-[#664A42] truncate max-w-[200px]">
                          {lead.email}
                        </p>
                      </td>
                      <td className="py-2.5 text-right text-[#664A42] whitespace-nowrap">
                        {formatDateTime(lead.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Recent AI Evaluations */}
        <section className="rounded-[17.5px] border border-[#DFDCD0] bg-[#FFFDF6] p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-serif text-lg text-[#0C310A]">
              Recent AI Evaluations
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('/admin/evaluations')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#4A772F] hover:text-[#0C310A]"
            >
              View All
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {recentActivity.evaluations.length === 0 ? (
            <p className="text-xs text-[#664A42] py-6 text-center rounded-[12px] bg-[#FAF7ED] border border-dashed border-[#DFDCD0]">
              No AI land evaluations recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DFDCD0] text-xs text-[#664A42]">
                    <th className="py-2 pr-3 font-medium">Reference</th>
                    <th className="py-2 pr-3 font-medium">Parcel</th>
                    <th className="py-2 pr-3 font-medium">Score</th>
                    <th className="py-2 font-medium text-right">Report</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFDCD0]/60 text-xs">
                  {recentActivity.evaluations.map((ev) => {
                    const gradeBadge = GRADE_BADGE_STYLES[ev.grade] || {
                      label: ev.grade,
                      className: 'bg-[#FAF7ED] text-[#0C310A] border-[#DFDCD0]',
                    };
                    return (
                      <tr key={ev.id}>
                        <td className="py-2.5 pr-3 font-medium text-[#0C310A] whitespace-nowrap">
                          {ev.referenceCode}
                        </td>
                        <td className="py-2.5 pr-3">
                          <p className="text-[#0C310A] font-medium truncate max-w-[170px]">
                            {ev.parcelCode}
                          </p>
                          <p className="text-[#664A42]">{ev.regionCode}</p>
                        </td>
                        <td className="py-2.5 pr-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${gradeBadge.className}`}
                          >
                            {ev.suitabilityScore.toFixed(1)} · {gradeBadge.label}
                          </span>
                        </td>
                        <td className="py-2.5 text-right whitespace-nowrap">
                          <a
                            href={`/tools/land-evaluator?ref=${encodeURIComponent(ev.referenceCode)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#4A772F] hover:text-[#0C310A]"
                          >
                            Open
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
