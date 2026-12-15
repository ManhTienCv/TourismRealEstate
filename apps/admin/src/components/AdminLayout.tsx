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
  systemHealth?: AdminOverviewDto['systemHealth'] | null;
  onSelectPath: (path: string) => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

const TAB_ICONS: Record<AdminTabId, React.ComponentType<{ className?: string }>> = {
  overview: LayoutDashboard,
  leads: Users,
  estimates: Calculator,
  evaluations: Activity,
  parcels: MapPin,
  translations: Languages,
};

function getInitials(fullName?: string | null, email?: string): string {
  const source = (fullName || email || 'TA').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  activeTab,
  user,
  systemHealth,
  onSelectPath,
  onSignOut,
  children,
}) => {
  const { locale } = useAdminLocale();
  const t = ADMIN_I18N[locale];
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mainScrollRef = useRef<HTMLElement | null>(null);

  const currentTabCopy = t.tabs[activeTab];

  const dbHealthy = systemHealth?.database === 'ok';
  const mlOnline = systemHealth?.mlService?.status === 'online';
  const webEvaluatorUrl = `${getWebAppUrl()}/tools/land-evaluator`;
  const avatarText = getInitials(user.fullName, user.email);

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
              <span className="truncate">{tabCopy.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Pinned Admin Profile & Sign Out (Always visible inside viewport) */}
      <div
        data-testid="admin-sidebar-profile"
        className="shrink-0 border-t border-white/15 p-4 space-y-3 bg-[#092607]"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-10 w-10 rounded-full bg-[#CBE282] text-[#0C310A] font-bold text-sm flex items-center justify-center shrink-0">
            {avatarText}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="text-[0.84375rem] font-semibold text-white truncate">
                {user.fullName}
              </p>
              <span className="shrink-0 rounded bg-[#CBE282]/20 border border-[#CBE282]/40 px-1.5 py-0.5 text-xs font-semibold text-[#CBE282]">
                {user.role}
              </span>
            </div>
            <p className="text-xs text-[#D7E2D4] truncate mt-0.5">{user.email}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            onSignOut();
          }}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-[#9B2C1B] hover:border-[#9B2C1B] transition-colors cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.layout.signOut}</span>
        </button>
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
