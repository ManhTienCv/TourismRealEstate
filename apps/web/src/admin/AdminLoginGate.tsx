import React, { useState } from 'react';
import { ArrowLeft, Loader2, Lock, LogOut, ShieldAlert, ShieldCheck } from 'lucide-react';
import { apiClient, ApiHttpError } from '../api/client';
import type { AuthUserDto } from '../api/types';

export interface AdminLoginGateProps {
  currentUser: AuthUserDto | null;
  onAuthenticated: (user: AuthUserDto) => void;
  onSignedOut: () => void;
  onNavigatePublic: (to: string) => void;
}

export const AdminLoginGate: React.FC<AdminLoginGateProps> = ({
  currentUser,
  onAuthenticated,
  onSignedOut,
  onNavigatePublic,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your admin email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const session = await apiClient.login({
        email: email.trim(),
        password,
      });
      setPassword('');
      onAuthenticated(session.user);
    } catch (err) {
      if (err instanceof ApiHttpError && err.status === 401) {
        setErrorMsg('Invalid email or password. Please verify your credentials.');
      } else {
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to sign in right now.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOutAndSwitch = async () => {
    setSigningOut(true);
    setErrorMsg(null);
    try {
      await apiClient.logout();
    } finally {
      setSigningOut(false);
      onSignedOut();
    }
  };

  // Authenticated but role !== ADMIN -> 403 Forbidden gate (fires ZERO /api/v1/admin/* calls)
  if (currentUser && currentUser.role !== 'ADMIN') {
    return (
      <div className="min-h-screen bg-[#FAF7ED] text-[#0C310A] flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-lg rounded-[20px] border border-[#DFDCD0] bg-[#FFFDF6] p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-5">
            <div className="h-11 w-11 rounded-full bg-[#FDE8E4] border border-[#B4432C]/30 flex items-center justify-center shrink-0">
              <ShieldAlert className="h-5 w-5 text-[#9B2C1B]" />
            </div>
            <div>
              <span className="inline-flex items-center rounded-full border border-[#B4432C]/30 bg-[#FDE8E4] px-2.5 py-0.5 text-xs font-medium text-[#9B2C1B]">
                403 — Admin Access Required
              </span>
              <h1 className="font-serif text-2xl text-[#0C310A] mt-1">
                Restricted Operations Area
              </h1>
            </div>
          </div>

          <p className="text-sm text-[#664A42] leading-relaxed mb-4">
            You are currently signed in as{' '}
            <strong className="text-[#0C310A]">{currentUser.email}</strong> with role{' '}
            <span className="inline-flex items-center rounded-md border border-[#DFDCD0] bg-[#FAF7ED] px-2 py-0.5 text-xs font-medium text-[#0C310A]">
              {currentUser.role}
            </span>
            . Only accounts with the <strong className="text-[#0C310A]">ADMIN</strong> role
            can access the TIE Admin Portal.
          </p>

          <div className="rounded-[14px] border border-[#DFDCD0] bg-[#FAF7ED] p-4 text-xs text-[#664A42] mb-6">
            Role-based access control (RBAC) is enforced on both the web portal and every{' '}
            <code className="text-[#0C310A] font-medium">/api/v1/admin/*</code> endpoint.
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => onNavigatePublic('/')}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-[104px] border border-[#DFDCD0] bg-[#FFFDF6] px-5 py-3 text-sm font-medium text-[#0C310A] hover:bg-[#FAF7ED] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to TIE
            </button>
            <button
              type="button"
              disabled={signingOut}
              onClick={handleSignOutAndSwitch}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-[104px] bg-[#0C310A] px-5 py-3 text-sm font-medium text-[#FAF7ED] hover:bg-[#174814] disabled:opacity-60 transition-colors"
            >
              {signingOut ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4" />
              )}
              Sign Out &amp; Switch Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7ED] text-[#0C310A] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md rounded-[20px] border border-[#DFDCD0] bg-[#FFFDF6] p-6 sm:p-8 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-full bg-[#0C310A] text-[#CBE282] flex items-center justify-center">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.12em] text-[#664A42] font-medium">
                TIE Platform
              </p>
              <h1 className="font-serif text-2xl leading-tight text-[#0C310A]">
                Admin Portal
              </h1>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigatePublic('/')}
            className="inline-flex items-center gap-1.5 rounded-[104px] border border-[#DFDCD0] bg-[#FAF7ED] px-3 py-1.5 text-xs font-medium text-[#0C310A] hover:bg-[#EDF4D4] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Site
          </button>
        </div>

        <p className="text-sm text-[#664A42] leading-relaxed mb-6">
          Sign in with an administrator account to manage leads, Pro-Forma estimates, AI
          land evaluations, and PostGIS catalog parcels.
        </p>

        {errorMsg && (
          <div
            role="alert"
            className="mb-4 rounded-[12px] border border-[#B4432C]/35 bg-[#FDE8E4] px-4 py-3 text-xs text-[#9B2C1B]"
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleLoginSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-xs font-medium text-[#0C310A] mb-1.5"
            >
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@tie.vn"
              className="w-full rounded-[12px] border border-[#DFDCD0] bg-[#FAF7ED] px-3.5 py-2.5 text-sm text-[#0C310A] placeholder:text-[#664A42]/60 focus:border-[#0C310A] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-medium text-[#0C310A] mb-1.5"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full rounded-[12px] border border-[#DFDCD0] bg-[#FAF7ED] px-3.5 py-2.5 text-sm text-[#0C310A] placeholder:text-[#664A42]/60 focus:border-[#0C310A] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-[104px] bg-[#0C310A] px-5 py-3 text-sm font-medium text-[#FAF7ED] hover:bg-[#174814] disabled:opacity-60 transition-colors mt-2"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Lock className="h-4 w-4" />
            )}
            Sign In to Admin Portal
          </button>
        </form>
      </div>
    </div>
  );
};
