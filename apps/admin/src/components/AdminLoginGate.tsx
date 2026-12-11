import React, { useState } from 'react';
import { ExternalLink, Loader2, Lock, LogOut, ShieldAlert, ShieldCheck } from 'lucide-react';
import { adminApi, ApiHttpError, getWebAppUrl } from '../api/client';
import type { AuthUserDto } from '../api/types';

export interface AdminLoginGateProps {
  currentUser: AuthUserDto | null;
  onAuthenticated: (user: AuthUserDto) => void;
  onSignedOut: () => void;
}

export const AdminLoginGate: React.FC<AdminLoginGateProps> = ({
  currentUser,
  onAuthenticated,
  onSignedOut,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const webUrl = getWebAppUrl();

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your administrator email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const session = await adminApi.login({
        email: email.trim(),
        password,
      });
      setPassword('');
      onAuthenticated(session.user);
    } catch (err) {
      if (err instanceof ApiHttpError && err.status === 401) {
        setErrorMsg('Invalid email or password. Please verify your credentials.');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to sign in right now.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOutAndSwitch = async () => {
    setSigningOut(true);
    setErrorMsg(null);
    try {
      await adminApi.logout();
    } finally {
      setSigningOut(false);
      onSignedOut();
    }
  };

  // Authenticated non-ADMIN user -> 403 Forbidden gate (0 calls fired to /api/v1/admin/*)
  if (currentUser && currentUser.role !== 'ADMIN') {
    return (
      <div className="min-h-screen w-full bg-[#F6F4EC] text-[#182218] flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-lg rounded-2xl border border-[#E5E0D5] bg-white p-6 sm:p-8 shadow-sm">
          <div className="flex items-start gap-3.5 mb-5">
            <div className="h-11 w-11 rounded-xl bg-[#FDE8E4] border border-[#B4432C]/25 flex items-center justify-center shrink-0">
              <ShieldAlert className="h-5 w-5 text-[#9B2C1B]" aria-hidden="true" />
            </div>
            <div>
              <span className="inline-flex items-center rounded-full border border-[#B4432C]/30 bg-[#FDE8E4] px-2.5 py-0.5 text-xs font-semibold text-[#9B2C1B]">
                403 — Admin Access Required
              </span>
              <h1 className="text-xl font-semibold tracking-tight text-[#182218] mt-1.5">
                Restricted Operations Console
              </h1>
            </div>
          </div>

          <p className="text-sm text-[#5C655B] leading-relaxed mb-4">
            You are signed in as{' '}
            <strong className="font-semibold text-[#182218]">{currentUser.email}</strong> with role{' '}
            <span className="inline-flex items-center rounded-md border border-[#E5E0D5] bg-[#FAF8F1] px-2 py-0.5 font-mono text-xs font-semibold text-[#182218]">
              {currentUser.role}
            </span>
            . Only accounts holding the <strong className="text-[#0C310A]">ADMIN</strong> role can
            operate this workspace.
          </p>

          <div className="rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] p-3.5 text-xs text-[#5C655B] mb-6">
            Strict RBAC is enforced on both this standalone Admin app and every{' '}
            <code className="font-mono text-[#0C310A] font-medium">/api/v1/admin/*</code> endpoint.
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <a
              href={webUrl}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E0D5] bg-white px-4 py-2.5 text-sm font-medium text-[#182218] hover:bg-[#FAF8F1] transition-colors no-underline"
            >
              <span>Open TIE Site</span>
              <ExternalLink className="h-4 w-4 text-[#5C655B]" aria-hidden="true" />
            </a>
            <button
              type="button"
              disabled={signingOut}
              onClick={handleSignOutAndSwitch}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0C310A] px-4 py-2.5 text-sm font-medium text-[#FAF8F1] hover:bg-[#164513] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {signingOut ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4 text-[#CBE282]" />
              )}
              <span>Sign Out &amp; Switch Account</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#F6F4EC] text-[#182218] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md rounded-2xl border border-[#E5E0D5] bg-white shadow-sm overflow-hidden">
        <div className="bg-[#0C310A] px-6 py-6 text-[#FAF8F1]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[#CBE282] text-[#0C310A] flex items-center justify-center font-bold text-base shrink-0">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#CBE282]">
                  TIE PropTech
                </p>
                <h1 className="text-xl font-semibold tracking-tight text-white">
                  Operations Console
                </h1>
              </div>
            </div>

            <a
              href={webUrl}
              className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs font-medium text-[#FAF8F1] hover:bg-white/20 transition-colors no-underline"
            >
              <span>Site</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="p-6 sm:p-7">
          <p className="text-sm text-[#5C655B] leading-relaxed mb-5">
            Sign in with an <strong className="text-[#182218]">ADMIN</strong> account to manage
            leads, Pro-Forma estimates, AI land evaluations, and PostGIS catalog parcels.
          </p>

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-[#B4432C]/30 bg-[#FDE8E4] px-3.5 py-2.5 text-xs font-medium text-[#9B2C1B]"
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="tie-admin-email"
                className="block text-xs font-semibold uppercase tracking-wider text-[#5C655B] mb-1.5"
              >
                Admin Email
              </label>
              <input
                id="tie-admin-email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@tie.vn"
                className="w-full rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] px-3.5 py-2.5 text-sm text-[#182218] placeholder:text-[#5C655B]/60 focus:border-[#0C310A] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="tie-admin-password"
                className="block text-xs font-semibold uppercase tracking-wider text-[#5C655B] mb-1.5"
              >
                Password
              </label>
              <input
                id="tie-admin-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter administrator password"
                className="w-full rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] px-3.5 py-2.5 text-sm text-[#182218] placeholder:text-[#5C655B]/60 focus:border-[#0C310A] focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0C310A] px-4 py-3 text-sm font-semibold text-[#FAF8F1] hover:bg-[#164513] disabled:opacity-60 transition-colors mt-1 cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Lock className="h-4 w-4 text-[#CBE282]" />
              )}
              <span>Sign In to Operations Console</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
