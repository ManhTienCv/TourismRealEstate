import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiHttpError, apiClient } from '../api/client';
import { LocaleCurrencySwitcher, useLocale } from '../i18n';

export interface AuthPageProps {
  mode: 'register' | 'login';
  redirectContext?: string;
}

const QUIZ_SUBMISSION_KEY = 'tie_onboarding_submission';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeReturnTo(raw: string | null): string {
  if (!raw) return '/space-planner';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return '/space-planner';
  }
  return trimmed;
}

function readQuizPrefill(): { email: string; fullName: string; phone: string } {
  if (typeof window === 'undefined') return { email: '', fullName: '', phone: '' };
  const params = new URLSearchParams(window.location.search);
  const queryEmail = (params.get('email') || '').trim();
  const queryName = (params.get('name') || '').trim();

  let quizEmail = '';
  let quizName = '';
  let quizPhone = '';
  try {
    const raw = window.sessionStorage.getItem(QUIZ_SUBMISSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { answers?: Record<string, unknown> };
      const answers = parsed?.answers || {};
      const first = typeof answers.first_name === 'string' ? answers.first_name.trim() : '';
      const last = typeof answers.last_name === 'string' ? answers.last_name.trim() : '';
      const combined = [first, last].filter(Boolean).join(' ');
      if (combined) quizName = combined;

      const rawEmail =
        (typeof answers.user_email === 'string' && answers.user_email.trim()) ||
        (typeof answers.email === 'string' && answers.email.trim()) ||
        '';
      if (rawEmail) quizEmail = rawEmail;

      const rawPhone = typeof answers.phone === 'string' ? answers.phone.trim() : '';
      if (rawPhone) quizPhone = rawPhone;
    }
  } catch {
    // Ignore storage read errors
  }

  return {
    email: queryEmail || quizEmail,
    fullName: queryName || quizName,
    phone: quizPhone,
  };
}

function navigateSpa(targetPath: string): void {
  if (typeof window === 'undefined') return;
  window.history.pushState({}, '', targetPath);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export const AuthPage: React.FC<AuthPageProps> = ({ mode, redirectContext }) => {
  const { locale } = useLocale();
  const isVi = locale === 'vi';
  const prefill = useMemo(() => readQuizPrefill(), []);
  const returnTo = useMemo(() => {
    if (typeof window === 'undefined') return '/space-planner';
    return sanitizeReturnTo(new URLSearchParams(window.location.search).get('return_to'));
  }, []);
  const resolvedContext = useMemo(() => {
    if (redirectContext?.trim()) return redirectContext.trim();
    if (
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('return_to') === '/space-planner'
    ) {
      return 'Space Planner';
    }
    return undefined;
  }, [redirectContext]);

  const [fullName, setFullName] = useState(prefill.fullName);
  const [email, setEmail] = useState(prefill.email);
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (resolvedContext) {
      document.title = isVi
        ? `${resolvedContext} — Đăng nhập — TIE Tools`
        : `${resolvedContext} — Sign in — TIE Tools`;
    } else {
      document.title = isVi
        ? mode === 'register'
          ? 'Tạo tài khoản — TIE Tools'
          : 'Đăng nhập — TIE Tools'
        : mode === 'register'
          ? 'Create your account — TIE Tools'
          : 'Sign in — TIE Tools';
    }
  }, [mode, resolvedContext, isVi]);

  const switchModeHref = useMemo(() => {
    const targetBase = mode === 'register' ? '/auth/login' : '/auth/register';
    const nextParams = new URLSearchParams();
    if (returnTo && returnTo !== '/space-planner') {
      nextParams.set('return_to', returnTo);
    } else if (
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).has('return_to')
    ) {
      nextParams.set('return_to', returnTo);
    }
    if (email.trim()) {
      nextParams.set('email', email.trim());
    }
    const qs = nextParams.toString();
    return qs ? `${targetBase}?${qs}` : targetBase;
  }, [mode, returnTo, email]);

  const handleSpaLink = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, targetPath: string) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }
      e.preventDefault();
      navigateSpa(targetPath);
    },
    []
  );

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanedEmail = email.trim().toLowerCase();
    const cleanedName = fullName.trim();

    if (mode === 'register' && cleanedName.length === 0) {
      setErrorMessage(isVi ? 'Vui lòng nhập họ và tên của bạn.' : 'Please enter your full name.');
      return;
    }
    if (!EMAIL_PATTERN.test(cleanedEmail)) {
      setErrorMessage(
        isVi ? 'Vui lòng nhập địa chỉ email hợp lệ.' : 'Please enter a valid email address.'
      );
      return;
    }
    if (mode === 'register' && password.length < 8) {
      setErrorMessage(
        isVi ? 'Mật khẩu phải có tối thiểu 8 ký tự.' : 'Password must be at least 8 characters.'
      );
      return;
    }
    if (mode === 'login' && password.length === 0) {
      setErrorMessage(isVi ? 'Vui lòng nhập mật khẩu.' : 'Please enter your password.');
      return;
    }

    setErrorMessage('');
    setIsSubmitting(true);

    try {
      if (mode === 'register') {
        await apiClient.register({
          fullName: cleanedName,
          email: cleanedEmail,
          password,
          ...(prefill.phone ? { phone: prefill.phone } : {}),
        });
      } else {
        await apiClient.login({
          email: cleanedEmail,
          password,
        });
      }
      navigateSpa(returnTo);
    } catch (err) {
      if (err instanceof ApiHttpError) {
        if (err.status === 401) {
          setErrorMessage(
            isVi ? 'Email hoặc mật khẩu không chính xác.' : err.message || 'Invalid email or password.'
          );
        } else if (err.status === 409) {
          setErrorMessage(
            isVi
              ? 'Email này đã được đăng ký. Vui lòng chuyển sang Đăng nhập.'
              : err.message ||
                  'An account with this email already exists. Please sign in instead.'
          );
        } else if (err.status === 502 || err.status === 503 || err.status === 504) {
          setErrorMessage(
            isVi
              ? 'Máy chủ API đang khởi động (cold start ~20–30 giây). Vui lòng bấm lại sau giây lát.'
              : err.message
          );
        } else if (err.status === 400) {
          const msg = err.message || '';
          if (isVi) {
            const lower = msg.toLowerCase();
            if (lower.includes('password') && lower.includes('8')) {
              setErrorMessage('Mật khẩu phải có tối thiểu 8 ký tự.');
            } else if (lower.includes('email')) {
              setErrorMessage('Địa chỉ email không hợp lệ.');
            } else if (lower.includes('fullname')) {
              setErrorMessage('Vui lòng nhập họ và tên hợp lệ.');
            } else {
              setErrorMessage(msg || 'Thông tin đăng ký chưa hợp lệ. Vui lòng kiểm tra lại.');
            }
          } else {
            setErrorMessage(msg || 'Please review your registration details and try again.');
          }
        } else {
          setErrorMessage(
            err.message ||
              (isVi ? 'Không thể hoàn tất xác thực lúc này.' : 'Unable to complete authentication.')
          );
        }
      } else if (err instanceof Error && err.name === 'AbortError') {
        setErrorMessage(
          isVi
            ? 'Máy chủ TIE đang khởi động lâu hơn dự kiến (cold start). Vui lòng thử bấm lại ngay.'
            : 'The TIE server took longer than expected to wake up (cold start). Please try again.'
        );
      } else {
        setErrorMessage(
          isVi
            ? 'Không thể kết nối máy chủ TIE. Vui lòng kiểm tra mạng hoặc thử lại sau giây lát.'
            : 'Unable to connect to the TIE server. Please try again in a moment.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      data-tie-locale={locale}
      className="min-h-[100dvh] bg-[#FAF7ED] flex flex-col items-center justify-center p-6 font-sans text-[#1E1414] selection:bg-[#CBE282] selection:text-[#0C310A]"
    >
      <div className="w-full max-w-[460px] flex justify-end mb-3">
        <LocaleCurrencySwitcher showCurrency={false} compact />
      </div>

      <div className="w-full max-w-[460px] bg-[#FFFDF6] rounded-[20px] border border-[#D0D4C8]/60 shadow-[0_12px_36px_rgba(30,20,20,0.06)] px-8 py-12 md:px-10 md:py-14 text-center">
        {/* Logo đầu thẻ */}
        <a
          href="/"
          onClick={(e) => handleSpaLink(e, '/')}
          className="inline-flex items-baseline justify-center no-underline hover:opacity-80 transition-opacity"
        >
          <span className="font-sans font-black text-[24px] tracking-tight text-[#1E1414]">
            TIE
          </span>
          <span className="font-serif font-normal text-[25px] text-[#1E1414] ml-1.5">
            Tools
          </span>
        </a>

        <h1
          className={`font-serif font-normal text-[1.75rem] md:text-[2rem] leading-[1.2] tracking-[-0.02em] text-[#0C310A] mt-4 ${
            resolvedContext ? 'mb-2' : 'mb-7'
          }`}
        >
          {isVi
            ? mode === 'register'
              ? 'Tạo tài khoản TIE'
              : 'Đăng nhập'
            : mode === 'register'
              ? 'Create your account'
              : 'Sign in'}
        </h1>

        {resolvedContext && (
          <p className="text-[14px] leading-[1.5] text-[#664A42] mb-6">
            {isVi
              ? `Đăng nhập hoặc tạo tài khoản để mở ${resolvedContext} và lưu cấu hình mặt bằng của bạn.`
              : `Sign in or create an account to open ${resolvedContext} and customize your floor plan.`}
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4 text-left">
          {mode === 'register' && (
            <div>
              <label
                htmlFor="auth-full-name"
                className="block text-[13px] font-medium text-[#0C310A] mb-1.5 pl-1"
              >
                {isVi ? 'Họ và tên' : 'Full Name'}
              </label>
              <input
                id="auth-full-name"
                name="fullName"
                type="text"
                autoComplete="name"
                required
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                placeholder={isVi ? 'Nguyễn Minh Anh' : 'Jane Doe'}
                className="w-full rounded-full bg-[#FAF7ED] border border-[#D0D4C8] focus:border-[#57772E] px-5 py-3 text-[15px] text-[#1E1414] placeholder:text-[#664A42]/55 outline-none transition-colors"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-[13px] font-medium text-[#0C310A] mb-1.5 pl-1"
            >
              Email
            </label>
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              placeholder={isVi ? 'ban@example.com' : 'you@example.com'}
              className="w-full rounded-full bg-[#FAF7ED] border border-[#D0D4C8] focus:border-[#57772E] px-5 py-3 text-[15px] text-[#1E1414] placeholder:text-[#664A42]/55 outline-none transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-[13px] font-medium text-[#0C310A] mb-1.5 pl-1"
            >
              {isVi ? 'Mật khẩu' : 'Password'}
            </label>
            <input
              id="auth-password"
              name="password"
              type="password"
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              required
              minLength={mode === 'register' ? 8 : 1}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              placeholder={
                isVi
                  ? mode === 'register'
                    ? 'Tối thiểu 8 ký tự'
                    : 'Nhập mật khẩu của bạn'
                  : mode === 'register'
                    ? 'At least 8 characters'
                    : 'Enter your password'
              }
              className="w-full rounded-full bg-[#FAF7ED] border border-[#D0D4C8] focus:border-[#57772E] px-5 py-3 text-[15px] text-[#1E1414] placeholder:text-[#664A42]/55 outline-none transition-colors"
            />
          </div>

          {errorMessage && (
            <p role="alert" className="text-[13px] text-[#B4432C] pl-1 pt-0.5">
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-2 rounded-full bg-[#57772E] hover:bg-[#476325] disabled:opacity-60 disabled:cursor-not-allowed text-white py-3.5 text-[15px] font-medium transition-colors cursor-pointer"
          >
            {isSubmitting
              ? isVi
                ? mode === 'register'
                  ? 'Đang tạo tài khoản...'
                  : 'Đang đăng nhập...'
                : mode === 'register'
                  ? 'Creating account...'
                  : 'Signing in...'
              : isVi
                ? mode === 'register'
                  ? 'Tạo tài khoản'
                  : 'Đăng nhập'
                : mode === 'register'
                  ? 'Create account'
                  : 'Sign in'}
          </button>
        </form>

        <p className="mt-6 text-[14px] text-[#664A42]">
          {isVi
            ? mode === 'register'
              ? 'Đã có tài khoản? '
              : 'Chưa có tài khoản? '
            : mode === 'register'
              ? 'Already have an account? '
              : "Don't have an account? "}
          <a
            href={switchModeHref}
            onClick={(e) => handleSpaLink(e, switchModeHref)}
            className="text-[#57772E] hover:text-[#0C310A] font-medium underline underline-offset-4 transition-colors"
          >
            {isVi
              ? mode === 'register'
                ? 'Đăng nhập'
                : 'Tạo tài khoản'
              : mode === 'register'
                ? 'Sign in'
                : 'Create account'}
          </a>
        </p>
      </div>

      <a
        href="/"
        onClick={(e) => handleSpaLink(e, '/')}
        className="mt-6 text-[13.5px] text-[#664A42] hover:text-[#0C310A] transition-colors no-underline"
      >
        {isVi ? '← Quay lại TIE' : '← Back to TIE'}
      </a>
    </div>
  );
};

export default AuthPage;
