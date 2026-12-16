import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Calculator,
  Compass,
  Cpu,
  Database,
  ExternalLink,
  Languages,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Users,
  X,
} from 'lucide-react';
import { getWebAppUrl } from '../api/client';
import {
  ADMIN_TABS,
  AdminOverviewDto,
  AdminTabId,
  AuthUserDto,
} from '../api/types';
import { ADMIN_I18N, AdminLocaleSwitcher, useAdminLocale } from '../i18n';

export interface AdminLayoutProps {
  activeTab: AdminTabId;
  user: AuthUserDto;
  overview?: AdminOverviewDto | null;
  systemHealth?: AdminOverviewDto['systemHealth'] | null;
  onSelectPath: (path: string) => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

const SEEN_COUNTS_STORAGE_KEY = 'tie_admin_seen_counts_v1';

interface SeenTabCounts {
  estimates: number;
  evaluations: number;
  parcels: number;
}

function readSeenCounts(): SeenTabCounts | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SEEN_COUNTS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SeenTabCounts>;
    if (
      typeof parsed.estimates === 'number' &&
      typeof parsed.evaluations === 'number' &&
      typeof parsed.parcels === 'number'
    ) {
      return {
        estimates: parsed.estimates,
        evaluations: parsed.evaluations,
        parcels: parsed.parcels,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeSeenCounts(next: SeenTabCounts): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SEEN_COUNTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage restrictions
  }
}

const TAB_ICONS: Record<AdminTabId, React.ComponentType<{ className?: string }>> = {
  overview: LayoutDashboard,
  leads: Users,
  estimates: Calculator,
  evaluations: Activity,
  parcels: MapPin,
  translations: Languages,
};

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  activeTab,
  user,
  overview,
  systemHealth,
  onSelectPath,
  onSignOut,
  children,
}) => {
  const { locale } = useAdminLocale();
  const t = ADMIN_I18N[locale];
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [seenCounts, setSeenCounts] = useState<SeenTabCounts | null>(() => readSeenCounts());
  const mainScrollRef = useRef<HTMLElement | null>(null);

  const currentTabCopy = t.tabs[activeTab];
  const resolvedHealth = systemHealth ?? overview?.systemHealth ?? null;

  const dbHealthy = resolvedHealth?.database === 'ok';
  const mlOnline = resolvedHealth?.mlService?.status === 'online';
  const webEvaluatorUrl = `${getWebAppUrl()}/tools/land-evaluator`;

  const postgisShortLabel = (() => {
    const ver = resolvedHealth?.postgisVersion;
    if (!ver) return 'PostGIS';
    const shortVer = ver.split('.').slice(0, 2).join('.');
    return `PostGIS ${shortVer}`;
  })();

  const mlEngineShortLabel = (() => {
    const rawVer = resolvedHealth?.mlService?.modelVersion || '';
    const match = rawVer.match(/v(\d+\.\d+)/i);
    return match ? `LightGBM v${match[1]}` : 'LightGBM v2.0';
  })();

  // Initialize baseline seen totals on first session & mark active event-log tab as seen
  useEffect(() => {
    if (!overview) return;
    const totalEstimates = overview.counts.projectEstimates;
    const totalEvaluations = overview.counts.landEvaluations;
    const totalParcels =
      overview.counts.catalogLandParcels + (overview.pendingBadges?.customParcels ?? 0);

    setSeenCounts((prev) => {
      if (!prev) {
        const initial: SeenTabCounts = {
          estimates: totalEstimates,
          evaluations: totalEvaluations,
          parcels: totalParcels,
        };
        writeSeenCounts(initial);
        return initial;
      }

      const next: SeenTabCounts = {
        estimates: activeTab === 'estimates' ? totalEstimates : Math.min(prev.estimates, totalEstimates),
        evaluations:
          activeTab === 'evaluations'
            ? totalEvaluations
            : Math.min(prev.evaluations, totalEvaluations),
        parcels: activeTab === 'parcels' ? totalParcels : Math.min(prev.parcels, totalParcels),
      };

      if (
        next.estimates !== prev.estimates ||
        next.evaluations !== prev.evaluations ||
        next.parcels !== prev.parcels
      ) {
        writeSeenCounts(next);
        return next;
      }
      return prev;
    });
  }, [overview, activeTab]);

  const tabBadges: Record<AdminTabId, number> = (() => {
    if (!overview) {
      return {
        overview: 0,
        leads: 0,
        estimates: 0,
        evaluations: 0,
        parcels: 0,
        translations: 0,
      };
    }
    const leadsPending = overview.pendingBadges?.newLeads ?? 0;
    const translationsPending = overview.pendingBadges?.unverifiedTranslations ?? 0;
    const totalParcels =
      overview.counts.catalogLandParcels + (overview.pendingBadges?.customParcels ?? 0);

    const estimatesNew = seenCounts
      ? Math.max(0, overview.counts.projectEstimates - seenCounts.estimates)
      : 0;
    const evaluationsNew = seenCounts
      ? Math.max(0, overview.counts.landEvaluations - seenCounts.evaluations)
      : 0;
    const parcelsNew = seenCounts ? Math.max(0, totalParcels - seenCounts.parcels) : 0;

    const totalAttention =
      leadsPending + translationsPending + estimatesNew + evaluationsNew + parcelsNew;

    return {
      overview: totalAttention,
      leads: leadsPending,
      estimates: estimatesNew,
      evaluations: evaluationsNew,
      parcels: parcelsNew,
      translations: translationsPending,
    };
  })();

  // Reset independent content scroll container to top whenever route/tab switches
  useEffect(() => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTop = 0;
    }
  }, [activeTab]);

  const handleNavClick = (path: string) => {
    setMobileMenuOpen(false);
    onSelectPath(path);
  };

  const renderSidebarContent = (showCloseButton = false) => (
    <div className="h-full flex flex-col bg-[#0C310A] text-[#FAF8F1]">
      {/* Top Brand Header (Fixed) */}
      <div className="h-16 shrink-0 px-5 border-b border-white/10 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => handleNavClick('/')}
          className="flex items-center gap-3 text-left cursor-pointer"
        >
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#CBE282] text-[#0C310A] font-bold text-base shrink-0">
            T
          </span>
          <div className="min-w-0">
            <p className="text-base font-bold leading-none text-white tracking-tight">
              TIE
            </p>
            <p className="text-xs font-medium tracking-wider uppercase text-[#CBE282] mt-1">
              {t.layout.consoleSubtitle}
            </p>
          </div>
        </button>

        {showCloseButton && (
          <button
            type="button"
            aria-label={t.layout.closeMenuAria}
            onClick={() => setMobileMenuOpen(false)}
            className="p-2 rounded-lg text-[#D7E2D4] hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Middle Scrollable Navigation */}
      <nav
        aria-label={t.layout.navAria}
        className="flex-1 overflow-y-auto px-3 py-4 space-y-1"
      >
        {ADMIN_TABS.map((tab) => {
          const Icon = TAB_ICONS[tab.id];
          const isActive = tab.id === activeTab;
          const tabCopy = t.tabs[tab.id];
          const badgeCount = tabBadges[tab.id] || 0;
          return (
            <button
              key={tab.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              data-admin-tab={tab.id}
              data-active={isActive ? 'true' : 'false'}
              onClick={() => handleNavClick(tab.path)}
              className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-colors text-left cursor-pointer ${
                isActive
                  ? 'bg-[#CBE282] text-[#0C310A] font-semibold shadow-sm'
                  : 'text-[#D7E2D4] font-medium hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive ? 'text-[#0C310A]' : 'text-[#CBE282]'
                }`}
              />
              <span className="truncate flex-1">{tabCopy.label}</span>
              {badgeCount > 0 && (
                <span
                  aria-label={t.layout.newItemsAria(badgeCount)}
                  className={`ml-auto inline-flex items-center justify-center min-w-[1.375rem] h-5 px-1.5 rounded-full text-[0.6875rem] font-mono font-semibold tabular-nums shrink-0 ${
                    isActive
                      ? 'bg-[#0C310A] text-[#CBE282]'
                      : 'bg-[#CBE282] text-[#0C310A]'
                  }`}
                >
                  {badgeCount > 99 ? '99+' : badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Pinned Infrastructure Health & Compact Admin Account Card */}
      <div
        data-testid="admin-sidebar-profile"
        className="shrink-0 px-3 pb-3 pt-2.5 space-y-2.5 border-t border-white/10 bg-[#092607]/60"
      >
        <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3 space-y-2">
          <div className="flex items-center gap-1.5 text-[0.6875rem] font-semibold uppercase tracking-wider text-[#CBE282]">
            <Activity className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{t.layout.healthCardTitle}</span>
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[#D7E2D4]/85 truncate">{postgisShortLabel}</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[#FAF8F1] shrink-0">
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${
                    dbHealthy ? 'bg-[#CBE282]' : 'bg-amber-400'
                  }`}
                />
                <span>{dbHealthy ? t.layout.statusOnline : t.layout.statusDegraded}</span>
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[#D7E2D4]/85 truncate">{mlEngineShortLabel}</span>
              <span
                className={`font-mono shrink-0 tabular-nums ${
                  mlOnline ? 'text-[#CBE282]' : 'text-[#D7E2D4]/60'
                }`}
              >
                {mlOnline
                  ? resolvedHealth?.mlService?.latencyMs != null
                    ? `${resolvedHealth.mlService.latencyMs} ms`
                    : t.layout.statusOnline
                  : t.layout.statusOffline}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2.5 flex items-center justify-between gap-2.5">
          <div className="min-w-0 flex-1" title={user.fullName || user.email}>
            <p className="font-mono text-xs font-medium text-white truncate">
              {user.email}
            </p>
            <p className="text-[0.6875rem] font-semibold uppercase tracking-wider text-[#CBE282] mt-0.5">
              {user.role}
            </p>
          </div>

          <button
            type="button"
            aria-label={t.layout.signOut}
            title={t.layout.signOut}
            onClick={() => {
              setMobileMenuOpen(false);
              onSignOut();
            }}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#D7E2D4] hover:bg-[#9B2C1B] hover:text-white transition-colors shrink-0 cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[#F6F4EC] text-[#182218] font-sans">
      {/* Desktop Locked Left Sidebar */}
      <aside
        data-testid="admin-sidebar"
        className="hidden lg:flex lg:flex-col w-[16.25rem] shrink-0 h-screen"
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Slide-Out Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-[17rem] max-w-[85vw] h-screen shadow-2xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Right Column: Fixed 64px Topbar + Independent Scroll Main Workspace */}
      <div className="flex-1 min-w-0 h-screen flex flex-col overflow-hidden">
        <header
          data-testid="admin-topbar"
          className="h-16 shrink-0 bg-white/95 backdrop-blur border-b border-[#E5E0D5] px-4 sm:px-6 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label={t.layout.openMenuAria}
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden inline-flex items-center justify-center h-9 w-9 rounded-lg border border-[#E5E0D5] bg-[#FAF8F1] text-[#182218] shrink-0 cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-[#182218] truncate leading-tight">
                {currentTabCopy.title}
              </h1>
              <p className="text-xs text-[#5C655B] truncate hidden xl:block mt-0.5">
                {currentTabCopy.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                dbHealthy
                  ? 'border-[#2F5D28]/25 bg-[#EEF6DA] text-[#0C310A]'
                  : 'border-[#D97706]/35 bg-[#FEF3C7] text-[#92400E]'
              }`}
            >
              <Database className="h-3.5 w-3.5 text-[#2F5D28]" aria-hidden="true" />
              <span className="font-mono">
                PostGIS{' '}
                {systemHealth?.postgisVersion
                  ? systemHealth.postgisVersion
                  : dbHealthy
                    ? 'OK'
                    : '...'}
              </span>
            </span>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                mlOnline
                  ? 'border-[#2F5D28]/30 bg-[#E5F2C6] text-[#0C310A]'
                  : 'border-[#E5E0D5] bg-[#FAF8F1] text-[#5C655B]'
              }`}
            >
              <Cpu className="h-3.5 w-3.5 text-[#2F5D28]" aria-hidden="true" />
              <span>{mlOnline ? t.layout.mlOnline : t.layout.mlOffline}</span>
            </span>

            <a
              href={webEvaluatorUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] hover:bg-[#EEF6DA] px-3 py-1.5 text-xs font-semibold text-[#0C310A] transition-colors no-underline"
            >
              <Compass className="h-3.5 w-3.5 text-[#2F5D28]" aria-hidden="true" />
              <span>{t.layout.openWebGis}</span>
              <ExternalLink className="h-3 w-3 text-[#5C655B]" aria-hidden="true" />
            </a>

            <AdminLocaleSwitcher variant="light" />
          </div>
        </header>

        <main
          ref={mainScrollRef}
          data-testid="admin-main-scroll"
          className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-6 lg:p-8"
        >
          <div className="max-w-[90rem] mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
};
