import React, { useEffect, useMemo, useState } from 'react';
import onboardingQuizDataRaw from '../data/onboardingQuizData.json';
import {
  navigateSpa,
  PortfolioDetailModules,
  PortfolioPageModule,
  PortableTextBlock,
} from '../components/portfolio/PortfolioDetailModules';
import { HutsButton } from '../components/common/HutsButton';
import { PreFooterBanner } from '../components/home/PreFooterBanner';
import { Footer } from '../components/common/Footer';
import { LocaleCurrencySwitcher, useLocale } from '../i18n';

interface PageHeaderModule {
  _type: 'pageHeader';
  layout?: string;
  wArrow?: boolean;
  illo?: {
    asset?: {
      url?: string;
    };
  };
  blockText?: PortableTextBlock[];
}

interface SuccessPageData {
  id: string;
  title: string;
  slug: string;
  pageModules: Array<PageHeaderModule | PortfolioPageModule>;
}

interface AuthUser {
  email: string;
  fullName?: string;
}

const AUTH_STORAGE_KEY = 'tie_auth_user';
const AUTH_EVENT = 'tie-auth-change';

const successPage = (
  onboardingQuizDataRaw as {
    successPage: SuccessPageData;
  }
).successPage;

function readAuthUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    return parsed && typeof parsed.email === 'string' && parsed.email.trim() ? parsed : null;
  } catch {
    return null;
  }
}

function readSubmittedProfile(): {
  firstName: string;
  fullName: string;
  email: string;
  referenceCode: string;
} {
  if (typeof window === 'undefined') {
    return { firstName: '', fullName: '', email: '', referenceCode: '' };
  }
  try {
    const raw = sessionStorage.getItem('tie_onboarding_submission');
    if (!raw) return { firstName: '', fullName: '', email: '', referenceCode: '' };
    const parsed = JSON.parse(raw) as {
      answers?: Record<string, unknown>;
      referenceCode?: string | null;
    };
    const answers = parsed?.answers || {};
    const first = typeof answers.first_name === 'string' ? answers.first_name.trim() : '';
    const last = typeof answers.last_name === 'string' ? answers.last_name.trim() : '';
    const email =
      (typeof answers.user_email === 'string' && answers.user_email.trim()) ||
      (typeof answers.email === 'string' && answers.email.trim()) ||
      '';
    return {
      firstName: first,
      fullName: [first, last].filter(Boolean).join(' '),
      email,
      referenceCode:
        typeof parsed?.referenceCode === 'string' ? parsed.referenceCode.trim() : '',
    };
  } catch {
    return { firstName: '', fullName: '', email: '', referenceCode: '' };
  }
}

export const QuizSuccessPage: React.FC = () => {
  const { locale } = useLocale();
  const isVi = locale === 'vi';
  const submittedProfile = useMemo(() => readSubmittedProfile(), []);
  const firstName = submittedProfile.firstName;
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => readAuthUser());

  useEffect(() => {
    document.title = isVi
      ? 'Hành trình của bạn bắt đầu — TIE'
      : 'Your Journey Starts Now — TIE';
  }, [isVi]);

  useEffect(() => {
    const syncAuth = () => setAuthUser(readAuthUser());
    window.addEventListener(AUTH_EVENT, syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener(AUTH_EVENT, syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  const headerModule = useMemo(
    () =>
      successPage.pageModules.find((m): m is PageHeaderModule => m._type === 'pageHeader'),
    []
  );

  const restModules = useMemo<PortfolioPageModule[]>(() => {
    const others = successPage.pageModules.filter(
      (m): m is PortfolioPageModule => m._type !== 'pageHeader'
    );
    if (!firstName) return others;

    return others.map((mod, idx) => {
      if (idx !== 0 || mod._type !== 'textBlock' || !mod.blockText) return mod;
      return {
        ...mod,
        blockText: mod.blockText.map((item) => {
          if (item._type !== 'block' || !item.children) return item;
          return {
            ...item,
            children: item.children.map((span, sIdx) => {
              if (sIdx === 0 && typeof span.text === 'string' && span.text.startsWith('Thank you.')) {
                return {
                  ...span,
                  text: span.text.replace(/^Thank you\./, `Thank you, ${firstName}.`),
                };
              }
              return span;
            }),
          };
        }),
      };
    });
  }, [firstName]);

  const confirmationTextModules = useMemo(
    () => (restModules.length > 0 && restModules[0]._type === 'textBlock' ? [restModules[0]] : []),
    [restModules]
  );
  const trailingModules = useMemo(
    () =>
      restModules.length > 0 && restModules[0]._type === 'textBlock'
        ? restModules.slice(1)
        : restModules,
    [restModules]
  );

  const registerHref = useMemo(() => {
    const params = new URLSearchParams({ return_to: '/space-planner' });
    if (submittedProfile.email) params.set('email', submittedProfile.email);
    if (submittedProfile.fullName) params.set('name', submittedProfile.fullName);
    return `/auth/register?${params.toString()}`;
  }, [submittedProfile]);

  const headerLabel = useMemo(() => {
    const block = headerModule?.blockText?.find((b) => b.style === 'label');
    return (block?.children || []).map((c) => c.text || '').join('').trim();
  }, [headerModule]);

  const headerHeadline = useMemo(() => {
    const block = headerModule?.blockText?.find((b) => b.style === 'h1');
    return (block?.children || []).map((c) => c.text || '').join('').trim();
  }, [headerModule]);

  const illoUrl = headerModule?.illo?.asset?.url;

  return (
    <article className="bg-[#FAF7ED] text-[#1E1414] min-h-screen font-sans selection:bg-[#CBE282] selection:text-[#0C310A]">
      {/* Scoped i18n content wrapper (strictly excludes frozen PreFooterBanner & Footer) */}
      <div data-tie-locale={locale}>
        {/* 1. Centered Hero with SVG Illustration & H1 */}
        <section className="page-header page-header-centered w-illo min-h-[82svh] flex flex-col justify-center items-center text-center px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] pt-32 pb-12 gap-8">
          <div className="flex justify-center">
            <LocaleCurrencySwitcher showCurrency={false} compact />
          </div>

          {illoUrl && (
            <figure className="illo w-[200px] md:w-[270px] aspect-square flex items-center justify-center m-0">
              <img
                src={illoUrl}
                alt={headerHeadline || 'Journey starts now'}
                className="w-full h-full object-contain select-none pointer-events-none"
                decoding="async"
              />
            </figure>
          )}

          <div className="max-w-[920px] mx-auto flex flex-col items-center">
            {(headerLabel || isVi) && (
              <p className="label text-[#57772E] text-[15.5px] font-sans mb-3 font-normal tracking-wide">
                {isVi ? 'Đã tiếp nhận hồ sơ khởi tạo dự án' : headerLabel}
              </p>
            )}
            {(headerHeadline || isVi) && (
              <h1 className="huts-h1 text-[#0C310A]">
                {isVi ? 'Hành trình ngôi nhà của bạn bắt đầu từ đây.' : headerHeadline}
              </h1>
            )}
          </div>
        </section>

        {/* 2. Confirmation TextBlock */}
        {isVi ? (
          <section className="px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] pb-10">
            <div className="max-w-[720px] mx-auto text-center space-y-3">
              <p className="huts-p text-[#0C310A] text-[17px] leading-[1.65]">
                {firstName
                  ? `Cảm ơn ${firstName}. Hồ sơ nhu cầu dự án của bạn đã được lưu vào hệ thống TIE.`
                  : 'Cảm ơn bạn. Hồ sơ nhu cầu dự án của bạn đã được lưu vào hệ thống TIE.'}
              </p>
              <p className="huts-p text-[#664A42] leading-[1.65]">
                Đội ngũ kiến trúc sư và chuyên viên GIS của chúng tôi sẽ rà soát mục tiêu sử dụng,
                khu vực quỹ đất và ngân sách để phản hồi trong thời gian sớm nhất.
              </p>
            </div>
          </section>
        ) : (
          confirmationTextModules.length > 0 && (
            <div className="bg-[#FAF7ED]">
              <PortfolioDetailModules modules={confirmationTextModules} />
            </div>
          )
        )}

        {/* 2b. Cầu nối sang Cổng Tài Khoản & TIE Tools / Space Planner */}
        <section className="px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] pb-10">
          <div className="max-w-[820px] mx-auto rounded-[20px] bg-[#FFFDF6] border border-[#D0D4C8] p-7 md:p-9 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-[490px]">
              <span className="text-[13px] font-medium text-[#57772E]">
                {authUser
                  ? isVi
                    ? 'Đã mở khóa TIE Tools'
                    : 'TIE Tools Unlocked'
                  : isVi
                    ? 'Bước tiếp theo'
                    : 'Next Step'}
                {submittedProfile.referenceCode
                  ? ` · ${isVi ? 'Mã hồ sơ' : 'Ref'} ${submittedProfile.referenceCode}`
                  : ''}
              </span>
              <h3 className="huts-h4 text-[#0C310A] mt-1.5">
                {authUser
                  ? isVi
                    ? 'Tùy biến mặt bằng trong Space Planner'
                    : 'Customize your layout in Space Planner'
                  : isVi
                    ? 'Lưu hồ sơ dự án & mở khóa TIE Tools'
                    : 'Save your project profile & unlock TIE Tools'}
              </h3>
              <p className="huts-p text-[#664A42] mt-2 leading-[1.6]">
                {authUser
                  ? isVi
                    ? `Đang đăng nhập với ${authUser.email}. Mở ngay Space Planner để chọn mẫu TIE Standard và ghi chú các tùy biến mong muốn.`
                    : `Signed in as ${authUser.email}. Jump straight into Space Planner to start from a proven Standard and note any changes.`
                  : isVi
                    ? 'Lưu giữ toàn bộ câu trả lời khảo sát vào tài khoản cá nhân để mở TIE Space Planner và công cụ Thẩm định Đất AI & GIS.'
                    : 'Keep your onboarding answers on file and jump directly into TIE Space Planner to customize floorplans and estimate build budgets.'}
              </p>
            </div>

            <div className="shrink-0">
              {authUser ? (
                <HutsButton
                  variant="primary"
                  withArrow
                  href="/space-planner"
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                      return;
                    }
                    e.preventDefault();
                    navigateSpa('/space-planner');
                  }}
                >
                  {isVi ? 'Mở Space Planner' : 'Open Space Planner'}
                </HutsButton>
              ) : (
                <HutsButton
                  variant="primary"
                  withArrow
                  href={registerHref}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                      return;
                    }
                    e.preventDefault();
                    navigateSpa(registerHref);
                  }}
                >
                  {isVi ? 'Tạo tài khoản / Đăng nhập' : 'Create account / Sign in'}
                </HutsButton>
              )}
            </div>
          </div>
        </section>

        {/* 2c. BackAndForth (Find your land) */}
        {!isVi && trailingModules.length > 0 && (
          <div className="bg-[#FAF7ED]">
            <PortfolioDetailModules modules={trailingModules} />
          </div>
        )}

        {/* 3. Navigation Actions Back to Portfolio or Home */}
        <section className="px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] pb-16 pt-4 flex flex-wrap items-center justify-center gap-4">
          <HutsButton
            variant="primary"
            withArrow
            href={isVi ? '/tools/land-evaluator' : '/portfolio'}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                return;
              }
              e.preventDefault();
              navigateSpa(isVi ? '/tools/land-evaluator' : '/portfolio');
            }}
          >
            {isVi ? 'Mở Thẩm định Đất AI & GIS' : 'Explore Portfolio'}
          </HutsButton>

          <HutsButton
            variant="secondary"
            withArrow
            href="/"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                return;
              }
              e.preventDefault();
              navigateSpa('/');
            }}
          >
            {isVi ? 'Quay lại Trang chủ' : 'Back to Home'}
          </HutsButton>
        </section>
      </div>

      {/* 4. PreFooterBanner & Footer (100% Visual Freeze v1 — outside data-tie-locale) */}
      <div className="relative z-20">
        <PreFooterBanner />
        <Footer hasPreFooter />
      </div>
    </article>
  );
};

export default QuizSuccessPage;
