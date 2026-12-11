import React, { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { apiClient, ApiHttpError, getAccessToken } from '../api/client';
import type { AdminOverviewDto, AuthUserDto } from '../api/types';
import { AdminEstimatesTab } from './AdminEstimatesTab';
import { AdminEvaluationsTab } from './AdminEvaluationsTab';
import { AdminLayout } from './AdminLayout';
import { AdminLeadsTab } from './AdminLeadsTab';
import { AdminLoginGate } from './AdminLoginGate';
import { AdminOverviewTab } from './AdminOverviewTab';
import { AdminParcelsTab } from './AdminParcelsTab';
import { ADMIN_TABS, resolveAdminTab } from './types';

export interface AdminAppProps {
  pathname: string;
  navigate: (to: string, replace?: boolean) => void;
}

export const AdminApp: React.FC<AdminAppProps> = ({ pathname, navigate }) => {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authUser, setAuthUser] = useState<AuthUserDto | null>(null);

  const [overview, setOverview] = useState<AdminOverviewDto | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);

  const resolvedTab = resolveAdminTab(pathname);
  const activeTab = resolvedTab ?? 'overview';

  // Fallback unknown /admin/* sub-routes (e.g. /admin/khong-ton-tai) cleanly to /admin
  useEffect(() => {
    if (resolvedTab === null) {
      navigate('/admin', true);
    }
  }, [resolvedTab, navigate]);

  // Verify live JWT session via /api/v1/auth/me (never fires /api/v1/admin/* unless role === ADMIN)
  useEffect(() => {
    let active = true;
    const verifySession = async () => {
      const token = getAccessToken();
      if (!token) {
        if (active) {
          setAuthUser(null);
          setCheckingAuth(false);
        }
        return;
      }
      try {
        const me = await apiClient.getMe();
        if (active) {
          setAuthUser(me.user);
        }
      } catch {
        if (active) {
          setAuthUser(null);
        }
      } finally {
        if (active) {
          setCheckingAuth(false);
        }
      }
    };
    void verifySession();
    return () => {
      active = false;
    };
  }, []);

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError(null);
    try {
      const data = await apiClient.getAdminOverview();
      setOverview(data);
    } catch (err) {
      if (err instanceof ApiHttpError && (err.status === 401 || err.status === 403)) {
        setOverview(null);
        if (err.status === 401) {
          setAuthUser(null);
        }
      } else {
        setOverviewError(
          err instanceof Error ? err.message : 'Failed to load admin overview.'
        );
      }
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  // Only fetch admin telemetry when verified as ADMIN
  useEffect(() => {
    if (authUser?.role === 'ADMIN') {
      void loadOverview();
    } else {
      setOverview(null);
      setOverviewError(null);
    }
  }, [authUser, loadOverview]);

  // Dynamic document.title per admin state & active tab
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (checkingAuth) {
      document.title = 'TIE Admin — Verifying Session';
      return;
    }
    if (!authUser) {
      document.title = 'TIE Admin — Sign In';
      return;
    }
    if (authUser.role !== 'ADMIN') {
      document.title = 'TIE Admin — Access Restricted (403)';
      return;
    }
    const tabDef = ADMIN_TABS.find((t) => t.id === activeTab);
    document.title = `TIE Admin — ${tabDef ? tabDef.title : 'Operations Overview'}`;
  }, [checkingAuth, authUser, activeTab]);

  const handleSignOut = async () => {
    await apiClient.logout();
    setAuthUser(null);
    setOverview(null);
    setOverviewError(null);
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#FAF7ED] text-[#0C310A] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 rounded-[17.5px] border border-[#DFDCD0] bg-[#FFFDF6] px-6 py-4 text-sm">
          <Loader2 className="h-4 w-4 animate-spin text-[#4A772F]" />
          <span>Verifying TIE administrator session...</span>
        </div>
      </div>
    );
  }

  if (!authUser || authUser.role !== 'ADMIN') {
    return (
      <AdminLoginGate
        currentUser={authUser}
        onAuthenticated={(user) => {
          setAuthUser(user);
        }}
        onSignedOut={() => {
          setAuthUser(null);
          setOverview(null);
          setOverviewError(null);
        }}
        onNavigatePublic={(to) => navigate(to)}
      />
    );
  }

  return (
    <AdminLayout
      activeTab={activeTab}
      user={authUser}
      systemHealth={overview?.systemHealth ?? null}
      onSelectTab={(path) => navigate(path)}
      onSignOut={handleSignOut}
    >
      {activeTab === 'overview' && (
        <AdminOverviewTab
          overview={overview}
          loading={overviewLoading}
          error={overviewError}
          onRefresh={() => void loadOverview()}
          onNavigateTab={(path) => navigate(path)}
        />
      )}
      {activeTab === 'leads' && <AdminLeadsTab />}
      {activeTab === 'estimates' && <AdminEstimatesTab />}
      {activeTab === 'evaluations' && <AdminEvaluationsTab />}
      {activeTab === 'parcels' && (
        <AdminParcelsTab onMutated={() => void loadOverview()} />
      )}
    </AdminLayout>
  );
};

export default AdminApp;
