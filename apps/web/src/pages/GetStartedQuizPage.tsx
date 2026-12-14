import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ApiHttpError, apiClient } from '../api/client';
import onboardingQuizDataRaw from '../data/onboardingQuizData.json';
import { HutsButton } from '../components/common/HutsButton';
import {
  formatQuizBudgetOptionLabel,
  LocaleCurrencySwitcher,
  QUIZ_BUDGET_VARIANT_DESC_VI,
  QUIZ_TRANSLATIONS_VI,
  useLocale,
  VN_LOCATION_SUGGESTIONS,
} from '../i18n';
import {
  navigateSpa,
  normalizeInternalPath,
  PortableTextBlock,
} from '../components/portfolio/PortfolioDetailModules';

interface QuizInputField {
  _type: string;
  fieldId: string;
  label: string;
  placeholder: string;
  inputType: string;
  type: string;
  required: boolean;
}

interface QuizOption {
  text: string;
  value: string;
  imageUrl?: string;
}

interface QuizQuestion {
  _type:
    | 'formQInputGroup'
    | 'formQBoolean'
    | 'formQMultiSelect'
    | 'formQOpenEnded'
    | 'formQScale'
    | string;
  questionId: string;
  bgColor: 'sand' | 'meadow' | 'sky' | 'sun-shine' | string;
  blockText: {
    label: string;
    headline: string;
    description: string;
    descriptionBlocks?: PortableTextBlock[];
  };
  required: boolean;
  fields?: QuizInputField[];
  options?: QuizOption[];
  scaleMin?: number;
  scaleMax?: number;
  startText?: string;
  endText?: string;
  variantOf?: string;
  variantLabel?: string;
}

interface OnboardingQuizDataset {
  meta: {
    title: string;
    btnText: string;
    successMessage: string;
  };
  baseQuestions: QuizQuestion[];
  budgetVariants: Record<string, QuizQuestion>;
}

const quizData = onboardingQuizDataRaw as OnboardingQuizDataset;

const BG_COLOR_MAP: Record<string, string> = {
  sand: '#FAF7ED',
  meadow: '#EDF4D4',
  sky: '#E8F0F8',
  'sun-shine': '#FCF9D4',
};

const SOLUTION_TO_USE_CASE: Record<string, string> = {
  'starter-home': 'starter_home',
  'forever-home': 'forever_home',
  'second-home': 'second_home',
  'hybrid-home': 'hybrid_home',
  adu: 'adu',
  adus: 'adu',
  'investment-property': 'investment_property',
  'income-property': 'investment_property',
  'micro-hospitality': 'microhospitality',
  'multi-generational': 'multi_generational_compound',
  'multi-gen-compound': 'multi_generational_compound',
  'multi-generation-compound': 'multi_generational_compound',
};

const USE_CASE_TO_BUDGET_VARIANT: Record<string, string> = {
  starter_home: 'The Starter Home',
  hybrid_home: 'Hybrid Home',
  microhospitality: 'Microhospitality',
  forever_home: 'Forever Home',
  adu: 'ADU',
  second_home: 'Second Home',
  multi_generational_compound: 'Multigenerational Compound',
  investment_property: 'Investment Property',
};

const US_STATES = [
  'Alabama',
  'Alaska',
  'Arizona',
  'Arkansas',
  'California',
  'Colorado',
  'Connecticut',
  'Delaware',
  'District of Columbia',
  'Florida',
  'Georgia',
  'Hawaii',
  'Idaho',
  'Illinois',
  'Indiana',
  'Iowa',
  'Kansas',
  'Kentucky',
  'Louisiana',
  'Maine',
  'Maryland',
  'Massachusetts',
  'Michigan',
  'Minnesota',
  'Mississippi',
  'Missouri',
  'Montana',
  'Nebraska',
  'Nevada',
  'New Hampshire',
  'New Jersey',
  'New Mexico',
  'New York',
  'North Carolina',
  'North Dakota',
  'Ohio',
  'Oklahoma',
  'Oregon',
  'Pennsylvania',
  'Rhode Island',
  'South Carolina',
  'South Dakota',
  'Tennessee',
  'Texas',
  'Utah',
  'Vermont',
  'Virginia',
  'Washington',
  'West Virginia',
  'Wisconsin',
  'Wyoming',
];

const STANDARD_MARKS = new Set([
  'strong',
  'b',
  'em',
  'i',
  'underline',
  'strike-through',
  'code',
]);

type QuizAnswers = Record<string, string | string[] | number>;

interface AuthUser {
  email: string;
  fullName?: string;
}

const AUTH_STORAGE_KEY = 'tie_auth_user';
const AUTH_EVENT = 'tie-auth-change';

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

function splitFullName(fullName?: string, isVi = false): { firstName: string; lastName: string } {
  const cleaned = (fullName || '').trim();
  if (!cleaned) return { firstName: '', lastName: '' };
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) {
    return { firstName: parts[0], lastName: '' };
  }
  if (isVi) {
    return {
      firstName: parts[parts.length - 1] || '',
      lastName: parts.slice(0, -1).join(' '),
    };
  }
  return {
    firstName: parts[0] || '',
    lastName: parts.slice(1).join(' '),
  };
}

function readInitialSolutionSlug(): string {
  if (typeof window === 'undefined') return '';
  const raw = new URLSearchParams(window.location.search).get('solution') || '';
  return raw.trim().toLowerCase();
}

function renderDescriptionBlock(block: PortableTextBlock): React.ReactNode {
  const markDefs = block.markDefs || [];
  const customOrder: string[] = [];
  for (const child of block.children || []) {
    for (const mark of child.marks || []) {
      if (!STANDARD_MARKS.has(mark) && !customOrder.includes(mark)) {
        customOrder.push(mark);
      }
    }
  }

  return (block.children || []).map((span, idx) => {
    let node: React.ReactNode = span.text || '';
    for (const mark of span.marks || []) {
      if (mark === 'strong' || mark === 'b') {
        node = <strong className="font-medium text-[#1E1414]">{node}</strong>;
        continue;
      }
      if (mark === 'em' || mark === 'i') {
        node = <em className="italic">{node}</em>;
        continue;
      }
      if (mark === 'underline') {
        node = <span className="underline">{node}</span>;
        continue;
      }

      const customIdx = customOrder.indexOf(mark);
      const def =
        markDefs.find((d) => d._key && d._key === mark) ||
        (customIdx >= 0 ? markDefs[customIdx] : undefined);
      const rawHref = def?.href || def?.url;

      if (rawHref) {
        const isInternal = rawHref.startsWith('/');
        const href = isInternal ? normalizeInternalPath(rawHref) : rawHref;
        node = (
          <a
            href={href}
            target={isInternal ? undefined : '_blank'}
            rel={isInternal ? undefined : 'noopener noreferrer'}
            onClick={
              isInternal
                ? (e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                      return;
                    }
                    e.preventDefault();
                    navigateSpa(href);
                  }
                : undefined
            }
            className="text-[#57772E] underline decoration-[#57772E]/50 underline-offset-4 hover:text-[#0C310A] transition-colors"
          >
            {node}
          </a>
        );
      }
    }
    return <React.Fragment key={span._key || idx}>{node}</React.Fragment>;
  });
}

function isFieldValueValid(field: QuizInputField, val: string): boolean {
  const trimmed = val.trim();
  if (field.required && trimmed.length === 0) return false;
  if (trimmed.length > 0 && field.inputType === 'email') {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
  }
  return true;
}

export const GetStartedQuizPage: React.FC = () => {
  const { locale, currency } = useLocale();
  const isVi = locale === 'vi';
  const initialSolution = useMemo(() => readInitialSolutionSlug(), []);
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => readAuthUser());

  const [step, setStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [answers, setAnswers] = useState<QuizAnswers>(() => {
    const initial: QuizAnswers = {};
    const mappedUseCase = SOLUTION_TO_USE_CASE[initialSolution];
    if (mappedUseCase) {
      initial.use_case = mappedUseCase;
    }
    const existingUser = readAuthUser();
    if (existingUser) {
      const { firstName, lastName } = splitFullName(existingUser.fullName, isVi);
      if (firstName) initial.first_name = firstName;
      if (lastName) initial.last_name = lastName;
      if (existingUser.email) initial.user_email = existingUser.email;
    }
    return initial;
  });

  useEffect(() => {
    document.title = isVi
      ? 'Bắt đầu Dự án — Khảo sát Nhu cầu — TIE'
      : 'Get Started — Onboarding Quiz — TIE';
  }, [isVi]);

  useEffect(() => {
    const syncAuth = () => {
      const nextUser = readAuthUser();
      setAuthUser(nextUser);
      if (nextUser) {
        const { firstName, lastName } = splitFullName(nextUser.fullName, isVi);
        const oppositeSplit = splitFullName(nextUser.fullName, !isVi);
        setAnswers((prev) => {
          const next: QuizAnswers = { ...prev };
          const matchesOppositeLocaleSplit =
            prev.first_name === oppositeSplit.firstName &&
            prev.last_name === oppositeSplit.lastName;
          if ((!prev.first_name && firstName) || matchesOppositeLocaleSplit) {
            next.first_name = firstName;
          }
          if ((!prev.last_name && lastName) || matchesOppositeLocaleSplit) {
            next.last_name = lastName;
          }
          if (!prev.user_email && nextUser.email) next.user_email = nextUser.email;
          return next;
        });
      }
    };
    syncAuth();
    window.addEventListener(AUTH_EVENT, syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener(AUTH_EVENT, syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, [isVi]);

  const baseQuestions = quizData.baseQuestions || [];
  const totalSteps = baseQuestions.length;

  const currentQuestion = useMemo<QuizQuestion | undefined>(() => {
    const baseQ = baseQuestions[step];
    if (!baseQ) return undefined;
    if (baseQ.questionId === 'budget') {
      const selectedUseCase = typeof answers.use_case === 'string' ? answers.use_case : '';
      const variantKey = USE_CASE_TO_BUDGET_VARIANT[selectedUseCase];
      if (variantKey && quizData.budgetVariants[variantKey]) {
        return quizData.budgetVariants[variantKey];
      }
    }
    return baseQ;
  }, [baseQuestions, step, answers.use_case]);

  const isCurrentValid = useMemo(() => {
    if (!currentQuestion) return false;

    if (currentQuestion._type === 'formQInputGroup') {
      const fields = currentQuestion.fields || [];
      return fields.every((field) => {
        const raw = answers[field.fieldId];
        const strVal = typeof raw === 'string' ? raw : '';
        return isFieldValueValid(field, strVal);
      });
    }

    if (currentQuestion._type === 'formQBoolean') {
      if (!currentQuestion.required) return true;
      const val = answers[currentQuestion.questionId];
      return typeof val === 'string' && val.trim().length > 0;
    }

    if (currentQuestion._type === 'formQMultiSelect') {
      if (!currentQuestion.required) return true;
      const val = answers[currentQuestion.questionId];
      return Array.isArray(val) && val.length > 0;
    }

    if (currentQuestion._type === 'formQOpenEnded') {
      if (!currentQuestion.required) return true;
      const val = answers[currentQuestion.questionId];
      return typeof val === 'string' && val.trim().length > 0;
    }

    if (currentQuestion._type === 'formQScale') {
      if (!currentQuestion.required) return true;
      return typeof answers[currentQuestion.questionId] === 'number';
    }

    return true;
  }, [currentQuestion, answers]);

  const handleClose = useCallback(() => {
    if (typeof window === 'undefined') return;
    const hasHistory =
      window.history.length > 1 &&
      (window.history.state !== null || document.referrer.startsWith(window.location.origin));
    if (hasHistory) {
      window.history.back();
    } else {
      navigateSpa('/');
    }
  }, []);

  const handleGoHome = useCallback((e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    navigateSpa('/');
  }, []);

  const handlePrev = useCallback(() => {
    setStep((prev) => Math.max(0, prev - 1));
  }, []);

  const handleSubmitQuiz = useCallback(async () => {
    if (isSubmitting) return;
    setSubmitError('');
    setIsSubmitting(true);

    const selectedUseCase = typeof answers.use_case === 'string' ? answers.use_case : '';
    const activeBudgetVariant = USE_CASE_TO_BUDGET_VARIANT[selectedUseCase] || null;

    const firstName = typeof answers.first_name === 'string' ? answers.first_name.trim() : '';
    const lastName = typeof answers.last_name === 'string' ? answers.last_name.trim() : '';
    const fullName =
      (isVi ? [lastName, firstName] : [firstName, lastName]).filter(Boolean).join(' ') ||
      authUser?.fullName?.trim() ||
      'TIE Prospective Client';
    const email =
      (typeof answers.user_email === 'string' && answers.user_email.trim().toLowerCase()) ||
      (typeof answers.email === 'string' && answers.email.trim().toLowerCase()) ||
      authUser?.email?.trim().toLowerCase() ||
      '';
    const phone = typeof answers.phone === 'string' ? answers.phone.trim() : '';
    const town = typeof answers.town === 'string' ? answers.town.trim() : '';
    const state = typeof answers.state === 'string' ? answers.state.trim() : '';
    const locationText = [town, state].filter(Boolean).join(', ');

    let referenceCode: string | null = null;
    let leadId: string | null = null;

    try {
      const saved = await apiClient.submitQuizLead({
        email,
        fullName,
        ...(phone ? { phone } : {}),
        ...(locationText ? { locationText } : {}),
        answers: {
          ...answers,
          ...(initialSolution ? { solutionContext: initialSolution } : {}),
          ...(activeBudgetVariant ? { activeBudgetVariant } : {}),
        },
      });
      referenceCode = saved.referenceCode;
      leadId = saved.id;
    } catch (err) {
      if (err instanceof ApiHttpError && err.status >= 400 && err.status < 500) {
        setSubmitError(
          err.message ||
            (isVi
              ? 'Vui lòng kiểm tra lại thông tin liên hệ trước khi gửi.'
              : 'Please review your contact details before submitting.')
        );
        setIsSubmitting(false);
        return;
      }
      // Offline / gateway fallback: still preserve submission locally and proceed smoothly
    }

    try {
      sessionStorage.setItem(
        'tie_onboarding_submission',
        JSON.stringify({
          submittedAt: new Date().toISOString(),
          solutionContext: initialSolution || null,
          activeBudgetVariant,
          referenceCode,
          leadId,
          answers,
        })
      );
    } catch {
      // Bỏ qua lỗi quota / privacy mode khi ghi sessionStorage
    }
    setIsSubmitting(false);
    navigateSpa(
      referenceCode
        ? `/results/success?ref=${encodeURIComponent(referenceCode)}`
        : '/results/success'
    );
  }, [answers, authUser, initialSolution, isSubmitting, isVi]);

  const handleNext = useCallback(() => {
    if (!isCurrentValid || isSubmitting) return;
    setSubmitError('');
    if (step >= totalSteps - 1) {
      void handleSubmitQuiz();
      return;
    }
    setStep((prev) => Math.min(totalSteps - 1, prev + 1));
  }, [isCurrentValid, isSubmitting, step, totalSteps, handleSubmitQuiz]);

  const handleBooleanSelect = useCallback(
    (questionId: string, optionValue: string) => {
      setAnswers((prev) => {
        const next: QuizAnswers = { ...prev, [questionId]: optionValue };
        if (questionId === 'use_case') {
          const variantKey = USE_CASE_TO_BUDGET_VARIANT[optionValue];
          const variantQ = variantKey ? quizData.budgetVariants[variantKey] : undefined;
          const prevBudget = typeof prev.budget === 'string' ? prev.budget : '';
          if (variantQ && prevBudget) {
            const stillExists = (variantQ.options || []).some((opt) => opt.value === prevBudget);
            if (!stillExists) {
              delete next.budget;
            }
          }
        }
        return next;
      });
    },
    []
  );

  const handleMultiSelectToggle = useCallback((questionId: string, optionValue: string) => {
    setAnswers((prev) => {
      const currentList = Array.isArray(prev[questionId]) ? (prev[questionId] as string[]) : [];
      const exists = currentList.includes(optionValue);
      const updated = exists
        ? currentList.filter((item) => item !== optionValue)
        : [...currentList, optionValue];
      return { ...prev, [questionId]: updated };
    });
  }, []);

  if (!currentQuestion) return null;

  const pageBgHex = BG_COLOR_MAP[currentQuestion.bgColor] || '#FAF7ED';
  const isLastStep = step === totalSteps - 1;
  const nextButtonText = isLastStep
    ? isSubmitting
      ? isVi
        ? 'Đang gửi...'
        : 'Submitting...'
      : isVi
        ? 'Hoàn tất gửi'
        : 'Submit'
    : isVi
      ? 'Câu tiếp theo'
      : 'Next Question';
  const scaleMin = currentQuestion.scaleMin ?? 1;
  const scaleMax = currentQuestion.scaleMax ?? 10;
  const currentScaleValue =
    typeof answers[currentQuestion.questionId] === 'number'
      ? (answers[currentQuestion.questionId] as number)
      : Math.round((scaleMin + scaleMax) / 2);

  const activeQuestionKey = `${step}-${currentQuestion.variantLabel || currentQuestion.questionId}`;
  const viQ = isVi ? QUIZ_TRANSLATIONS_VI[currentQuestion.questionId] : undefined;
  const budgetVariantViDesc =
    isVi && currentQuestion.questionId === 'budget' && currentQuestion.variantLabel
      ? QUIZ_BUDGET_VARIANT_DESC_VI[currentQuestion.variantLabel]
      : undefined;
  const displayLabel = viQ?.label ?? currentQuestion.blockText.label;
  const displayHeadline = viQ?.headline ?? currentQuestion.blockText.headline;
  const displayDescription =
    budgetVariantViDesc ?? viQ?.description ?? currentQuestion.blockText.description;
  const displayStartText = viQ?.startText ?? currentQuestion.startText;
  const displayEndText = viQ?.endText ?? currentQuestion.endText;
  const stateSuggestions = isVi ? VN_LOCATION_SUGGESTIONS : US_STATES;

  return (
    <div
      data-tie-locale={locale}
      style={{ backgroundColor: pageBgHex }}
      className="min-h-[100dvh] w-full [overflow-x:clip] flex flex-col justify-between transition-colors duration-500 text-[#1E1414] font-sans selection:bg-[#CBE282] selection:text-[#0C310A]"
    >
      {/* Datalist gợi ý địa điểm (50 bang Hoa Kỳ cho EN / Tỉnh thành nghỉ dưỡng Việt Nam cho VI) */}
      <datalist id="tie-us-states-datalist">
        {stateSuggestions.map((stateName) => (
          <option key={stateName} value={stateName} />
        ))}
      </datalist>

      {/* 1. Header Quiz cố định trên cùng */}
      <header className="px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] py-6 flex flex-wrap items-center justify-between gap-3">
        <a
          href="/"
          onClick={handleGoHome}
          aria-label={isVi ? 'Quay lại trang chủ TIE' : 'Return to TIE homepage'}
          className="font-sans font-black tracking-tight text-[28px] md:text-[32px] leading-none text-[#1E1414] hover:opacity-75 transition-opacity no-underline"
        >
          TIE
        </a>

        <div className="flex flex-wrap items-center gap-3">
          <LocaleCurrencySwitcher compact />
          {authUser ? (
            <a
              href="/space-planner"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                  return;
                }
                e.preventDefault();
                navigateSpa('/space-planner');
              }}
              className="hidden sm:inline-block max-w-[180px] truncate text-[13px] font-medium text-[#57772E] hover:text-[#0C310A] no-underline transition-colors"
            >
              {authUser.email}
            </a>
          ) : (
            <a
              href="/auth/login?return_to=%2Fget-started"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                  return;
                }
                e.preventDefault();
                navigateSpa('/auth/login?return_to=%2Fget-started');
              }}
              className="text-[13.5px] font-medium text-[#57772E] hover:text-[#0C310A] underline underline-offset-4 transition-colors"
            >
              {isVi ? 'Đăng nhập' : 'Sign in'}
            </a>
          )}
          <span
            aria-label={isVi ? 'Tiến độ khảo sát' : 'Quiz progress'}
            className="text-[14px] text-[#664A42] tabular-nums select-none"
          >
            {step + 1} / {totalSteps}
          </span>
          <button
            type="button"
            onClick={handleClose}
            aria-label={isVi ? 'Đóng khảo sát' : 'Close quiz'}
            className="w-11 h-11 rounded-full border border-[#1E1414]/40 flex items-center justify-center text-[#1E1414] hover:bg-[#1E1414] hover:text-[#FFFDF6] transition-colors cursor-pointer"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M1 1L13 13M13 1L1 13"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </header>

      {/* 2. Thân câu hỏi căn giữa */}
      <div className="flex-1 flex items-center justify-center px-6 py-8">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeQuestionKey}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.28, ease: [0.33, 1, 0.68, 1] }}
            className="max-w-[760px] w-full text-center mx-auto"
          >
            {displayLabel && (
              <p className="huts-p text-[#664A42]/80 mb-3">{displayLabel}</p>
            )}

            {displayHeadline && (
              <h1 className="huts-h2 text-[#0C310A] mb-3">{displayHeadline}</h1>
            )}

            {displayDescription && (
              <div className="mb-8 space-y-2">
                {!isVi && (currentQuestion.blockText.descriptionBlocks || []).length > 0 ? (
                  currentQuestion.blockText.descriptionBlocks!.map((block, bIdx) => (
                    <p
                      key={block._key || bIdx}
                      className="huts-p text-[#664A42] max-w-[560px] mx-auto"
                    >
                      {renderDescriptionBlock(block)}
                    </p>
                  ))
                ) : (
                  <p className="huts-p text-[#664A42] max-w-[560px] mx-auto">
                    {displayDescription}
                  </p>
                )}
              </div>
            )}

            {/* Kiểu 1: formQInputGroup */}
            {currentQuestion._type === 'formQInputGroup' && currentQuestion.fields && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleNext();
                }}
                className="flex flex-col gap-4 mt-6"
              >
                {currentQuestion.fields.map((field) => {
                  const val = typeof answers[field.fieldId] === 'string' ? (answers[field.fieldId] as string) : '';
                  const isStateField = field.type === 'state';
                  const viField = viQ?.fields?.[field.fieldId];
                  const fieldLabel = viField?.label || field.label;
                  const fieldPlaceholder = viField?.placeholder || field.placeholder;
                  return (
                    <input
                      key={field.fieldId}
                      type={field.inputType || 'text'}
                      name={field.fieldId}
                      aria-label={fieldLabel}
                      placeholder={
                        field.required ? `${fieldPlaceholder} *` : fieldPlaceholder
                      }
                      value={val}
                      list={isStateField ? 'tie-us-states-datalist' : undefined}
                      onChange={(e) =>
                        setAnswers((prev) => ({
                          ...prev,
                          [field.fieldId]: e.target.value,
                        }))
                      }
                      className="rounded-full bg-[#FFFDF6]/80 border border-[#D0D4C8] focus:border-[#57772E] px-6 py-4 text-[16px] text-[#1E1414] placeholder:text-[#664A42]/45 w-full max-w-[560px] mx-auto block outline-none transition-colors"
                    />
                  );
                })}
              </form>
            )}

            {/* Kiểu 2: formQBoolean */}
            {currentQuestion._type === 'formQBoolean' && currentQuestion.options && (
              <div className="flex flex-wrap justify-center gap-3 max-w-[680px] mx-auto mt-6">
                {currentQuestion.options.map((opt) => {
                  const isSelected = answers[currentQuestion.questionId] === opt.value;
                  const optionLabel =
                    currentQuestion.questionId === 'budget'
                      ? formatQuizBudgetOptionLabel(opt.value, opt.text, locale, currency)
                      : viQ?.options?.[opt.value] || opt.text;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => handleBooleanSelect(currentQuestion.questionId, opt.value)}
                      className={`rounded-full px-7 py-3.5 text-[15px] transition-colors cursor-pointer inline-flex items-center gap-2.5 border ${
                        isSelected
                          ? 'bg-[#D5E798] border-[#57772E] text-[#0C310A]'
                          : 'bg-[#FFFDF6]/75 border-[#D0D4C8] text-[#1E1414] hover:border-[#57772E]'
                      }`}
                    >
                      {opt.imageUrl && (
                        <img
                          src={opt.imageUrl}
                          alt=""
                          aria-hidden="true"
                          className="w-5 h-5 object-contain shrink-0 pointer-events-none select-none"
                        />
                      )}
                      <span>{optionLabel}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Kiểu 3: formQMultiSelect */}
            {currentQuestion._type === 'formQMultiSelect' && currentQuestion.options && (
              <div className="flex flex-wrap justify-center gap-3 max-w-[680px] mx-auto mt-6">
                {currentQuestion.options.map((opt) => {
                  const selectedList = Array.isArray(answers[currentQuestion.questionId])
                    ? (answers[currentQuestion.questionId] as string[])
                    : [];
                  const isSelected = selectedList.includes(opt.value);
                  const optionLabel = viQ?.options?.[opt.value] || opt.text;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() =>
                        handleMultiSelectToggle(currentQuestion.questionId, opt.value)
                      }
                      className={`rounded-full px-7 py-3.5 text-[15px] transition-colors cursor-pointer inline-flex items-center gap-2 border ${
                        isSelected
                          ? 'bg-[#D5E798] border-[#57772E] text-[#0C310A]'
                          : 'bg-[#FFFDF6]/75 border-[#D0D4C8] text-[#1E1414] hover:border-[#57772E]'
                      }`}
                    >
                      {isSelected && (
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 14 14"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                          aria-hidden="true"
                          className="shrink-0 text-[#57772E]"
                        >
                          <path
                            d="M2.5 7.5L5.5 10.5L11.5 3.5"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                      <span>{optionLabel}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Kiểu 4: formQOpenEnded */}
            {currentQuestion._type === 'formQOpenEnded' && (
              <div className="mt-6">
                <textarea
                  rows={4}
                  aria-label={displayHeadline || (isVi ? 'Câu trả lời của bạn' : 'Your response')}
                  placeholder={isVi ? 'Chia sẻ suy nghĩ của bạn tại đây...' : 'Share your thoughts here...'}
                  value={
                    typeof answers[currentQuestion.questionId] === 'string'
                      ? (answers[currentQuestion.questionId] as string)
                      : ''
                  }
                  onChange={(e) =>
                    setAnswers((prev) => ({
                      ...prev,
                      [currentQuestion.questionId]: e.target.value,
                    }))
                  }
                  className="w-full max-w-[580px] mx-auto block rounded-[24px] bg-[#FFFDF6]/80 border border-[#D0D4C8] focus:border-[#57772E] p-6 text-[16px] text-[#1E1414] placeholder:text-[#664A42]/45 outline-none resize-none transition-colors"
                />
              </div>
            )}

            {/* Kiểu 5: formQScale */}
            {currentQuestion._type === 'formQScale' && (
              <div className="w-full max-w-[580px] mx-auto mt-8 px-2">
                <div className="mb-4 flex items-center justify-center">
                  <span className="inline-flex items-center justify-center min-w-[44px] h-9 px-3 rounded-full bg-[#D5E798] border border-[#57772E] text-[14px] font-medium text-[#0C310A] tabular-nums">
                    {currentScaleValue} / {scaleMax}
                  </span>
                </div>
                <input
                  type="range"
                  min={scaleMin}
                  max={scaleMax}
                  step={1}
                  aria-label={displayHeadline || 'Privacy scale'}
                  value={currentScaleValue}
                  onChange={(e) =>
                    setAnswers((prev) => ({
                      ...prev,
                      [currentQuestion.questionId]: Number(e.target.value),
                    }))
                  }
                  className="w-full h-2 rounded-full appearance-none bg-[#D0D4C8] accent-[#57772E] cursor-pointer"
                />
                <div className="flex items-start justify-between gap-4 mt-4 text-left">
                  <span className="text-[13px] text-[#664A42] max-w-[42%] leading-[1.4]">
                    {displayStartText}
                  </span>
                  <span className="text-[13px] text-[#664A42] max-w-[42%] text-right leading-[1.4]">
                    {displayEndText}
                  </span>
                </div>
              </div>
            )}
            {submitError && (
              <p role="alert" className="mt-5 text-[13.5px] text-[#B4432C]">
                {submitError}
              </p>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* 3. Thanh điều hướng đáy cố định */}
      <footer className="px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] py-6 flex items-center justify-between gap-4">
        <div>
          {step > 0 && (
            <button
              type="button"
              onClick={handlePrev}
              className="rounded-full border border-[#D0D4C8] bg-[#FFFDF6]/70 px-6 py-3 text-[14px] text-[#1E1414] hover:border-[#57772E] transition-colors cursor-pointer"
            >
              &larr; {isVi ? 'Quay lại' : 'Previous'}
            </button>
          )}
        </div>

        <div>
          {isCurrentValid && !isSubmitting ? (
            <HutsButton
              variant="primary"
              withArrow
              type="button"
              onClick={handleNext}
            >
              {nextButtonText}
            </HutsButton>
          ) : (
            <button
              type="button"
              disabled
              aria-disabled="true"
              className="inline-flex items-center gap-2 opacity-45 border border-[#D0D4C8] bg-[#FFFDF6]/50 text-[#664A42] rounded-full px-6 py-3 text-[14px] cursor-not-allowed select-none"
            >
              <span>{nextButtonText}</span>
              <span
                aria-hidden="true"
                className="w-7 h-7 rounded-full border border-[#D0D4C8] inline-flex items-center justify-center"
              >
                <svg width="13" height="12" viewBox="0 0 19 18" fill="none">
                  <path d="M0 8.99805H16.7802" stroke="currentColor" strokeWidth="1.8" />
                  <path
                    d="M11.0684 17.7976C11.0684 12.77 14.3032 8.99938 18.0001 8.99938C15.6895 8.41283 11.0684 5.83203 11.0684 0.201172"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                </svg>
              </span>
            </button>
          )}
        </div>
      </footer>
    </div>
  );
};

export default GetStartedQuizPage;
