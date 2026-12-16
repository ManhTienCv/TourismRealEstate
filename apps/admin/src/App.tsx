import React, { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { hasAuthTokens } from './api/authToken';
import { adminApi, ApiHttpError, subscribeSlowRequest } from './api/client';
import {
  AdminOverviewDto,
  AuthUserDto,
  resolveAdminTab,
} from './api/types';
import { ADMIN_I18N, useAdminLocale } from './i18n';
import { AdminLayout } from './components/AdminLayout';
import { AdminLoginGate } from './components/AdminLoginGate';
import { EstimatesPage } from './pages/EstimatesPage';
import { EvaluationsPage } from './pages/EvaluationsPage';
import { LeadsPage } from './pages/LeadsPage';
import { OverviewPage } from './pages/OverviewPage';
import { ParcelsPage } from './pages/ParcelsPage';
import { TranslationsPage } from './pages/TranslationsPage';

function readPathname(): string {
  if (typeof window === 'undefined') return '/';
  return window.location.pathname || '/';
}

export const App: React.FC = () => {
  const { locale } = useAdminLocale();
  const t = ADMIN_I18N[locale];
  const [pathname, setPathname] = useState<string>(readPathname);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authUser, setAuthUser] = useState<AuthUserDto | null>(null);

  const [overview, setOverview] = useState<AdminOverviewDto | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [isSlowRequest, setIsSlowRequest] = useState(false);

  useEffect(() => {
    return subscribeSlowRequest(setIsSlowRequest);
  }, []);

  // Single source of truth for navigation & active tab highlight
  const navigate = useCallback((to: string, replace = false) => {
    if (typeof window === 'undefined') return;
    if (replace) {
      window.history.replaceState({}, '', to);
    } else {
      window.history.pushState({}, '', to);
    }
    setPathname(window.location.pathname || '/');
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setPathname(readPathname());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const resolvedTab = resolveAdminTab(pathname);
  const activeTab = resolvedTab ?? 'overview';

  // Fallback unknown routes cleanly to "/" (Overview)
  useEffect(() => {
    if (resolvedTab === null) {
      navigate('/', true);
    }
  }, [resolvedTab, navigate]);

  // Verify live JWT session via /api/v1/auth/me (0 /api/v1/admin/* calls unless role === ADMIN)
  useEffect(() => {
    let mounted = true;
    const verify = async () => {
      if (!hasAuthTokens()) {
        if (mounted) {
          setAuthUser(null);
          setCheckingAuth(false);
        }
        return;
      }
      try {
        const me = await adminApi.getMe();
        if (mounted) {
          setAuthUser(me.user);
        }
      } catch {
        if (mounted) {
          setAuthUser(null);
        }
      } finally {
        if (mounted) {
          setCheckingAuth(false);
        }
      }
    };
    void verify();
    return () => {
      mounted = false;
    };
  }, []);

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError(null);
    try {
      const data = await adminApi.getOverview();
      setOverview(data);
    } catch (err) {
      if (err instanceof ApiHttpError && (err.status === 401 || err.status === 403)) {
        setOverview(null);
        if (err.status === 401) {
          setAuthUser(null);
        }
      } else {
        setOverviewError(
          err instanceof Error ? err.message : t.app.overviewLoadError
        );
      }
    } finally {
      setOverviewLoading(false);
    }
  }, [t.app.overviewLoadError]);

  useEffect(() => {
    if (authUser?.role === 'ADMIN') {
      void loadOverview();
    } else {
      setOverview(null);
      setOverviewError(null);
    }
  }, [authUser, loadOverview]);

  // Dynamic document.title
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (checkingAuth) {
      document.title = t.app.verifyingTitle;
      return;
    }
    if (!authUser) {
      document.title = t.app.signInTitle;
      return;
    }
    if (authUser.role !== 'ADMIN') {
      document.title = t.app.forbiddenTitle;
      return;
    }
    const tabCopy = t.tabs[activeTab];
    document.title = `${t.app.titlePrefix}${tabCopy.title}`;
  }, [checkingAuth, authUser, activeTab, t]);

  const handleSignOut = async () => {
    await adminApi.logout();
    setAuthUser(null);
    setOverview(null);
    setOverviewError(null);
    navigate('/', true);
  };

  if (checkingAuth) {
    return (
      <div className="h-screen w-screen bg-[#F6F4EC] text-[#182218] flex items-center justify-center p-6">
        <div className="inline-flex items-center gap-3 rounded-2xl border border-[#E5E0D5] bg-white px-6 py-4 text-sm font-medium shadow-sm">
          <Loader2 className="h-4 w-4 animate-spin text-[#2F5D28]" />
          <span>{t.app.verifyingMessage}</span>
        </div>
      </div>
    );
  }

  const slowNoticeBanner = isSlowRequest ? (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[60] max-w-sm rounded-xl border border-[#2F5D28]/35 bg-[#0C310A] text-[#FAF8F1] px-4 py-2.5 shadow-lg flex items-center gap-2.5 text-xs"
    >
      <Loader2 className="h-4 w-4 animate-spin text-[#CBE282] shrink-0" aria-hidden="true" />
      <span>
        {locale === 'vi'
          ? 'Hệ thống đang khởi động máy chủ (~15–30 giây), vui lòng chờ trong giây lát...'
          : 'Server is waking up (~15–30s), please wait a moment...'}
      </span>
    </div>
  ) : null;

  if (!authUser || authUser.role !== 'ADMIN') {
    return (
      <>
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
        />
        {slowNoticeBanner}
      </>
    );
  }

  return (
    <>
      <AdminLayout
        activeTab={activeTab}
        user={authUser}
        overview={overview}
        systemHealth={overview?.systemHealth ?? null}
        onSelectPath={(path) => navigate(path)}
        onSignOut={handleSignOut}
      >
        {activeTab === 'overview' && (
          <OverviewPage
            overview={overview}
            loading={overviewLoading}
            error={overviewError}
            onRefresh={() => void loadOverview()}
            onNavigate={(path) => navigate(path)}
          />
        )}
        {activeTab === 'leads' && <LeadsPage onMutated={() => void loadOverview()} />}
        {activeTab === 'estimates' && <EstimatesPage />}
        {activeTab === 'evaluations' && <EvaluationsPage />}
        {activeTab === 'parcels' && <ParcelsPage onMutated={() => void loadOverview()} />}
        {activeTab === 'translations' && <TranslationsPage onMutated={() => void loadOverview()} />}
      </AdminLayout>
      {slowNoticeBanner}
    </>
  );
};

export default App;
