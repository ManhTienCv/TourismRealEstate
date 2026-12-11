import React, { useState } from 'react';
import {
  Activity,
  Calculator,
  Compass,
  Cpu,
  Database,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Users,
  X,
} from 'lucide-react';
import type { AdminOverviewDto, AuthUserDto } from '../api/types';
import { ADMIN_TABS, AdminTabId } from './types';

export interface AdminLayoutProps {
  activeTab: AdminTabId;
  user: AuthUserDto;
  systemHealth?: AdminOverviewDto['systemHealth'] | null;
  onSelectTab: (path: string) => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

const TAB_ICONS: Record<AdminTabId, React.ComponentType<{ className?: string }>> = {
  overview: LayoutDashboard,
  leads: Users,
  estimates: Calculator,
  evaluations: Activity,
  parcels: MapPin,
};

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  activeTab,
  user,
  systemHealth,
  onSelectTab,
  onSignOut,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentTabDef =
    ADMIN_TABS.find((t) => t.id === activeTab) || ADMIN_TABS[0];

  const dbHealthy = systemHealth?.database === 'ok';
  const mlOnline = systemHealth?.mlService?.status === 'online';

  const handleNavClick = (path: string) => {
    setMobileMenuOpen(false);
    onSelectTab(path);
  };

  return (
    <div className="min-h-screen bg-[#FAF7ED] text-[#0C310A] flex flex-col lg:flex-row font-sans">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-[#DFDCD0] bg-[#FFFDF6]">
        <div className="px-6 py-6 border-b border-[#DFDCD0]">
          <button
            type="button"
            onClick={() => handleNavClick('/admin')}
            className="text-left group"
          >
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#0C310A] text-[#CBE282] font-serif text-base">
                T
              </span>
              <div>
                <p className="font-serif text-lg leading-none text-[#0C310A]">
                  TIE Admin
                </p>
                <p className="text-xs text-[#664A42] mt-1">Operations Console</p>
              </div>
            </div>
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1.5" aria-label="Admin navigation">
          {ADMIN_TABS.map((tab) => {
            const Icon = TAB_ICONS[tab.id];
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleNavClick(tab.path)}
                className={`w-full flex items-center gap-3 rounded-[14px] px-3.5 py-2.5 text-sm font-medium transition-colors text-left ${
                  isActive
                    ? 'bg-[#0C310A] text-[#FAF7ED]'
                    : 'text-[#0C310A] hover:bg-[#FAF7ED]'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-[#CBE282]' : 'text-[#4A772F]'
                  }`}
                />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#DFDCD0] space-y-2.5">
          <a
            href="/tools/land-evaluator"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-between rounded-[14px] border border-[#DFDCD0] bg-[#FAF7ED] px-3.5 py-2.5 text-xs font-medium text-[#0C310A] hover:bg-[#EDF4D4] transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <Compass className="h-4 w-4 text-[#4A772F]" />
              Land Evaluator
            </span>
            <ExternalLink className="h-3.5 w-3.5 text-[#664A42]" />
          </a>

          <div className="rounded-[14px] border border-[#DFDCD0] bg-[#FAF7ED] p-3">
            <p className="text-xs font-medium text-[#0C310A] truncate">
              {user.fullName}
            </p>
            <p className="text-xs text-[#664A42] truncate mt-0.5">{user.email}</p>
            <button
              type="button"
              onClick={onSignOut}
              className="mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-[104px] border border-[#DFDCD0] bg-[#FFFDF6] px-3 py-1.5 text-xs font-medium text-[#0C310A] hover:bg-[#FDE8E4] hover:border-[#B4432C]/30 hover:text-[#9B2C1B] transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Backdrop & Panel */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0C310A]/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] bg-[#FFFDF6] border-r border-[#DFDCD0] flex flex-col h-full">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#DFDCD0]">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#0C310A] text-[#CBE282] font-serif text-sm">
                  T
                </span>
                <span className="font-serif text-lg text-[#0C310A]">TIE Admin</span>
              </div>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-full hover:bg-[#FAF7ED] text-[#0C310A]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {ADMIN_TABS.map((tab) => {
                const Icon = TAB_ICONS[tab.id];
                const isActive = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleNavClick(tab.path)}
                    className={`w-full flex items-center gap-3 rounded-[12px] px-3.5 py-2.5 text-sm font-medium text-left ${
                      isActive
                        ? 'bg-[#0C310A] text-[#FAF7ED]'
                        : 'text-[#0C310A] hover:bg-[#FAF7ED]'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-[#CBE282]' : 'text-[#4A772F]'
                      }`}
                    />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#DFDCD0] space-y-2">
              <a
                href="/tools/land-evaluator"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-between rounded-[12px] border border-[#DFDCD0] bg-[#FAF7ED] px-3.5 py-2.5 text-xs font-medium text-[#0C310A]"
              >
                <span className="inline-flex items-center gap-2">
                  <Compass className="h-4 w-4 text-[#4A772F]" />
                  Open Land Evaluator
                </span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSignOut();
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-[104px] bg-[#0C310A] px-4 py-2.5 text-xs font-medium text-[#FAF7ED]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out ({user.fullName})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 border-b border-[#DFDCD0] bg-[#FFFDF6]/95 backdrop-blur-sm px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden inline-flex items-center justify-center h-9 w-9 rounded-[10px] border border-[#DFDCD0] bg-[#FAF7ED] text-[#0C310A] shrink-0"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <h1 className="font-serif text-xl sm:text-2xl leading-tight text-[#0C310A] truncate">
                  {currentTabDef.title}
                </h1>
                <p className="text-xs text-[#664A42] truncate hidden sm:block mt-0.5">
                  {currentTabDef.subtitle}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                  dbHealthy
                    ? 'border-[#57772E]/35 bg-[#EDF4D4] text-[#0C310A]'
                    : 'border-[#D97706]/35 bg-[#FEF3C7] text-[#92400E]'
                }`}
              >
                <Database className="h-3.5 w-3.5" />
                <span>
                  PostGIS{' '}
                  {systemHealth?.postgisVersion
                    ? systemHealth.postgisVersion
                    : dbHealthy
                      ? 'OK'
                      : 'Checking'}
                </span>
              </span>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                  mlOnline
                    ? 'border-[#57772E]/35 bg-[#D5E798] text-[#0C310A]'
                    : 'border-[#DFDCD0] bg-[#FAF7ED] text-[#664A42]'
                }`}
              >
                <Cpu className="h-3.5 w-3.5" />
                <span>
                  ML {mlOnline ? 'Online' : 'Fallback'}
                </span>
              </span>
            </div>
          </div>

          {/* Mobile Compact Quick Tabs */}
          <div className="flex lg:hidden items-center gap-1.5 mt-3 overflow-x-auto pb-1">
            {ADMIN_TABS.map((tab) => {
              const isActive = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleNavClick(tab.path)}
                  className={`shrink-0 rounded-[104px] px-3 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-[#0C310A] text-[#FAF7ED]'
                      : 'border border-[#DFDCD0] bg-[#FAF7ED] text-[#0C310A]'
                  }`}
                >
                  {tab.shortLabel}
                </button>
              );
            })}
          </div>
        </header>

        {/* Tab Workspace */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
