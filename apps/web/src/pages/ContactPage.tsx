import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ApiHttpError, apiClient } from '../api/client';
import corePagesRaw from '../data/corePagesData.json';
import { HutsButton } from '../components/common/HutsButton';
import {
  PortfolioDetailModules,
  PortfolioPageModule,
} from '../components/portfolio/PortfolioDetailModules';
import { PreFooterBanner } from '../components/home/PreFooterBanner';
import { Footer } from '../components/common/Footer';
import {
  CONTACT_FIELD_LABELS_VI,
  LocaleCurrencySwitcher,
  PARTNERSHIP_LABELS_I18N,
  useLocale,
} from '../i18n';

interface ContactBlockSpan {
  text?: string;
}

interface ContactHeaderItem {
  _type?: string;
  style?: string;
  children?: ContactBlockSpan[];
  text?: string;
  url?: string;
}

interface ContactPageHeaderModule {
  _type: 'pageHeader';
  layout?: string;
  blockText?: ContactHeaderItem[];
}

interface ContactFormField {
  fieldId: string;
  label: string;
  inputType?: string;
  required?: boolean;
}

interface CorePagesContactDataset {
  contact: {
    pageModules?: Array<ContactPageHeaderModule | PortfolioPageModule>;
  };
  contactForm: {
    title?: string;
    btnText?: string;
    successMessage?: string;
    fields?: ContactFormField[];
  };
}

const corePagesData = corePagesRaw as unknown as CorePagesContactDataset;

const PARTNERSHIP_TYPES = ['Realtor', 'Contractor', 'Landowner', 'Developer'] as const;
type PartnershipType = (typeof PARTNERSHIP_TYPES)[number];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function extractSpanText(item?: ContactHeaderItem): string {
  if (!item || !Array.isArray(item.children)) return '';
  return item.children.map((span) => span.text || '').join('').trim();
}

export const ContactPage: React.FC = () => {
  const { locale } = useLocale();
  const isVi = locale === 'vi';
  const formFields = useMemo(
    () => corePagesData.contactForm?.fields || [],
    []
  );

  const [values, setValues] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const field of formFields) {
      initial[field.fieldId] = '';
    }
    return initial;
  });
  const [partnershipType, setPartnershipType] = useState<PartnershipType | ''>('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<{
    name: string;
    email: string;
    partnershipType: string;
    referenceCode?: string;
  } | null>(null);

  useEffect(() => {
    document.title = isVi
      ? 'Liên hệ & Hợp tác Đối tác — TIE'
      : 'Contact & Partnerships — TIE';
  }, [isVi]);

  const { heroTitle, heroSubtitle, heroCtaText, heroCtaUrl, accordionModule } =
    useMemo(() => {
      const modules = corePagesData.contact?.pageModules || [];
      const headerMod = modules.find(
        (m): m is ContactPageHeaderModule => m._type === 'pageHeader'
      );
      const accordionMod = modules.find(
        (m): m is PortfolioPageModule => m._type === 'accordion'
      );

      const blocks = headerMod?.blockText || [];
      const h1Item = blocks.find((b) => b._type === 'block' && b.style === 'h1');
      const h6Item = blocks.find((b) => b._type === 'block' && b.style === 'h6');
      const buttonItem = blocks.find((b) => b._type === 'button');

      return {
        heroTitle:
          extractSpanText(h1Item) || 'Want to create design-build partnerships?',
        heroSubtitle: extractSpanText(h6Item),
        heroCtaText: buttonItem?.text || 'partner@tie.com',
        heroCtaUrl: buttonItem?.url || 'mailto:partner@tie.com',
        accordionModule: accordionMod || null,
      };
    }, []);

  const handleFieldChange = (fieldId: string, nextValue: string) => {
    setValues((prev) => ({ ...prev, [fieldId]: nextValue }));
    if (errors[fieldId]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[fieldId];
        return next;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;
    const nextErrors: Record<string, string> = {};

    for (const field of formFields) {
      const raw = (values[field.fieldId] || '').trim();
      const fieldLabel = isVi
        ? CONTACT_FIELD_LABELS_VI[field.fieldId]?.label || field.label
        : field.label;
      if (field.required && !raw) {
        nextErrors[field.fieldId] = isVi
          ? `Vui lòng nhập ${fieldLabel.toLowerCase()}.`
          : `Please enter your ${field.label.toLowerCase()}.`;
        continue;
      }
      if (field.inputType === 'email' && raw && !EMAIL_PATTERN.test(raw)) {
        nextErrors[field.fieldId] = isVi
          ? 'Vui lòng nhập địa chỉ email hợp lệ.'
          : 'Please enter a valid email address.';
      }
      if (field.inputType === 'tel' && raw) {
        const digitsCount = raw.replace(/\D/g, '').length;
        if (digitsCount < 7) {
          nextErrors[field.fieldId] = isVi
            ? 'Vui lòng nhập số điện thoại hợp lệ.'
            : 'Please enter a valid phone number.';
        }
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const firstName = (values.first_name || '').trim();
    const lastName = (values.last_name || '').trim();
    const fullName = `${firstName} ${lastName}`.trim();
    const emailValue = (values.email || '').trim().toLowerCase();
    const phoneValue = (values.phone || '').trim();
    const resolvedPartnerType = partnershipType || 'General Partner';
    const trimmedMessage = message.trim();
    const messageForApi =
      trimmedMessage ||
      `Partnership inquiry (${resolvedPartnerType}) submitted via TIE Contact page by ${fullName || emailValue}.`;

    setErrors({});
    setSubmitError('');
    setIsSubmitting(true);

    try {
      const saved = await apiClient.submitContactLead({
        fullName,
        email: emailValue,
        ...(phoneValue ? { phone: phoneValue } : {}),
        partnershipType: resolvedPartnerType,
        message: messageForApi,
        fields: {
          first_name: firstName,
          last_name: lastName,
          ...(trimmedMessage ? { hasCustomMessage: true } : { hasCustomMessage: false }),
        },
      });

      const trimmedPayload = {
        first_name: firstName,
        last_name: lastName,
        email: emailValue,
        phone: phoneValue,
        partnershipType: resolvedPartnerType,
        message: trimmedMessage,
        referenceCode: saved.referenceCode,
        submittedAt: new Date().toISOString(),
      };

      try {
        window.sessionStorage.setItem(
          'tie_partner_contact',
          JSON.stringify(trimmedPayload)
        );
      } catch {
        // Ignore storage quota or private-mode restrictions
      }

      setSubmittedRecord({
        name: fullName,
        email: emailValue,
        partnershipType: resolvedPartnerType,
        referenceCode: saved.referenceCode,
      });
    } catch (err) {
      if (err instanceof ApiHttpError) {
        setSubmitError(err.message || 'Please check your form details and try again.');
      } else {
        setSubmitError('Unable to reach the TIE server right now. Please try again in a moment.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    const resetValues: Record<string, string> = {};
    for (const field of formFields) {
      resetValues[field.fieldId] = '';
    }
    setValues(resetValues);
    setPartnershipType('');
    setMessage('');
    setErrors({});
    setSubmitError('');
    setSubmittedRecord(null);
  };

  return (
    <div className="bg-[#FAF7ED] text-[#1E1414] min-h-screen font-sans selection:bg-[#CBE282] selection:text-[#0C310A]">
      {/* Scoped i18n wrapper (excludes frozen PreFooterBanner & Footer) */}
      <div data-tie-locale={locale}>
        {/* Section 1: Hero chia 2 cột chuẩn page-header-split */}
        <section className="page-header page-header-split pt-[clamp(8.5rem,7rem+4vw,11.5rem)] pb-[clamp(4rem,3rem+3vw,6rem)] px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)]">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <span className="text-[13px] font-medium text-[#57772E]">
              {isVi ? 'Kết nối Đối tác & Dự án Nghỉ dưỡng' : 'Partnerships & Project Inquiries'}
            </span>
            <LocaleCurrencySwitcher showCurrency={false} compact />
          </div>

          <h1 className="huts-h2 max-w-[680px] text-[#0C310A]">
            {isVi
              ? 'Hợp tác phát triển kiến trúc nghỉ dưỡng & thẩm định quỹ đất cùng TIE?'
              : heroTitle}
          </h1>

          <div className="mt-12 min-[940px]:mt-16 min-[940px]:ml-auto min-[940px]:w-[48%]">
            {(heroSubtitle || isVi) && (
              <p className="font-serif text-[clamp(1.25rem,1.05rem+0.6vw,1.6rem)] leading-[1.45] text-[#0C310A] mb-8">
                {isVi
                  ? 'Chúng tôi đồng hành cùng chủ đất, môi giới vùng ven, nhà thầu thi công và nhà phát triển dự án tại Ba Vì, Sóc Sơn, Lương Sơn, Đà Lạt và Bảo Lộc.'
                  : heroSubtitle}
              </p>
            )}
            <HutsButton variant="primary" withArrow href={heroCtaUrl}>
              {heroCtaText}
            </HutsButton>
          </div>
        </section>

        {/* Section 2: Accordion "How we work with our partners" (EN editorial dataset) */}
        {!isVi && accordionModule && <PortfolioDetailModules modules={[accordionModule]} />}

        {/* Section 3: Biểu mẫu liên hệ đối tác (Simple Contact Form) */}
        <section className="px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] pb-[clamp(4rem,3rem+3vw,6rem)] pt-4">
          <div className="bg-[#FFFDF6] border border-[#D0D4C8] rounded-[clamp(16px,13.1831px+0.751174vw,24px)] p-[clamp(1.75rem,1.25rem+2vw,3.5rem)]">
            <div className="grid grid-cols-1 min-[940px]:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-10 items-start">
              {/* Cột trái: Giới thiệu + địa chỉ email trực tiếp */}
              <div>
                <span className="text-[14px] font-sans text-[#57772E] tracking-[0.01em]">
                  {isVi ? 'Liên hệ Đối tác' : 'Partner Inquiry'}
                </span>
                <h3 className="huts-h3 text-[#0C310A] mt-3">
                  {isVi ? 'Bắt đầu cuộc trao đổi.' : 'Start a conversation.'}
                </h3>
                <p className="huts-p text-[#664A42] mt-4 max-w-[440px] leading-[1.65]">
                  {isVi
                    ? 'Hãy chia sẻ thông tin về thửa đất, khu vực đầu tư hoặc kế hoạch hợp tác của bạn. Đội ngũ TIE sẽ rà soát và phản hồi trực tiếp.'
                    : 'Tell us a bit about your practice, parcel, or upcoming project. Our partnerships team reviews every inquiry and follows up directly.'}
                </p>

                <div className="mt-8 pt-6 border-t border-[#D0D4C8] flex flex-col gap-3">
                  <div>
                    <span className="block text-[12px] uppercase tracking-[0.06em] text-[#664A42]/80 mb-1">
                      {isVi ? 'Hợp tác dự án' : 'Partnerships'}
                    </span>
                    <a
                      href="mailto:partner@tie.com"
                      className="huts-p text-[#0C310A] hover:text-[#57772E] transition-colors underline underline-offset-4"
                    >
                      partner@tie.com
                    </a>
                  </div>
                  <div>
                    <span className="block text-[12px] uppercase tracking-[0.06em] text-[#664A42]/80 mb-1">
                      {isVi ? 'Liên hệ chung' : 'General Inquiries'}
                    </span>
                    <a
                      href="mailto:hello@tie.com"
                      className="huts-p text-[#0C310A] hover:text-[#57772E] transition-colors underline underline-offset-4"
                    >
                      hello@tie.com
                    </a>
                  </div>
                </div>
              </div>

              {/* Cột phải: Form 4 trường bắt buộc + Partnership Type + Message */}
              <div>
                <AnimatePresence mode="wait">
                  {submittedRecord ? (
                    <motion.div
                      key="contact-success"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -12 }}
                      transition={{ duration: 0.28, ease: [0.33, 1, 0.68, 1] }}
                      className="rounded-[20px] bg-[#FAF7ED] border border-[#57772E]/35 p-6 sm:p-8"
                    >
                      <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#CBE282]/55 text-[#0C310A] text-[12px] font-medium mb-4">
                        {isVi ? 'Đã tiếp nhận yêu cầu' : 'Inquiry Received'}
                        {submittedRecord.referenceCode
                          ? ` · ${submittedRecord.referenceCode}`
                          : ''}
                      </span>
                      <h4 className="huts-h4 text-[#0C310A] mb-3">
                        {isVi
                          ? `Cảm ơn ${submittedRecord.name || 'quý đối tác'}!`
                          : `Thanks, ${submittedRecord.name || 'partner'}!`}
                      </h4>
                      <p className="huts-p text-[#664A42] leading-[1.65] mb-6">
                        {isVi ? (
                          <>
                            Chúng tôi đã lưu yêu cầu hợp tác nhóm{' '}
                            <span className="text-[#0C310A] font-medium">
                              {PARTNERSHIP_LABELS_I18N[submittedRecord.partnershipType]?.vi ||
                                submittedRecord.partnershipType}
                            </span>{' '}
                            và sẽ liên hệ qua{' '}
                            <span className="text-[#0C310A] font-medium">
                              {submittedRecord.email}
                            </span>{' '}
                            trong thời gian sớm nhất.
                          </>
                        ) : (
                          <>
                            We&apos;ve saved your{' '}
                            <span className="text-[#0C310A] font-medium">
                              {submittedRecord.partnershipType}
                            </span>{' '}
                            inquiry and will reach out to{' '}
                            <span className="text-[#0C310A] font-medium">
                              {submittedRecord.email}
                            </span>{' '}
                            shortly.
                          </>
                        )}
                      </p>
                      <HutsButton
                        variant="secondary"
                        withArrow={false}
                        type="button"
                        onClick={handleReset}
                      >
                        {isVi ? 'Gửi yêu cầu khác' : 'Send another inquiry'}
                      </HutsButton>
                    </motion.div>
                  ) : (
                    <motion.form
                      key="contact-form"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.22 }}
                      onSubmit={handleSubmit}
                      noValidate
                      className="space-y-5"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {formFields.map((field) => {
                          const fieldError = errors[field.fieldId];
                          const viField = CONTACT_FIELD_LABELS_VI[field.fieldId];
                          const displayLabel = isVi && viField ? viField.label : field.label;
                          const displayPlaceholder =
                            isVi && viField ? viField.placeholder : field.label;
                          return (
                            <div key={field.fieldId} className="flex flex-col">
                              <label
                                htmlFor={`contact-${field.fieldId}`}
                                className="text-[13px] font-medium text-[#0C310A] mb-1.5 pl-2"
                              >
                                {displayLabel}
                                {field.required && (
                                  <span className="text-[#57772E] ml-0.5">*</span>
                                )}
                              </label>
                              <input
                                id={`contact-${field.fieldId}`}
                                name={field.fieldId}
                                type={field.inputType || 'text'}
                                required={Boolean(field.required)}
                                value={values[field.fieldId] || ''}
                                onChange={(e) =>
                                  handleFieldChange(field.fieldId, e.target.value)
                                }
                                placeholder={displayPlaceholder}
                                aria-invalid={Boolean(fieldError)}
                                className={`w-full rounded-full bg-[#FAF7ED] border px-5 py-3.5 text-[15px] text-[#1E1414] placeholder:text-[#664A42]/60 outline-none transition-colors ${
                                  fieldError
                                    ? 'border-[#B4432C] focus:border-[#B4432C]'
                                    : 'border-[#D0D4C8] focus:border-[#57772E]'
                                }`}
                              />
                              {fieldError && (
                                <span
                                  role="alert"
                                  className="text-[12px] text-[#B4432C] mt-1.5 pl-2"
                                >
                                  {fieldError}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Partnership Type (tùy chọn — giữ nguyên enum canonical gửi API) */}
                      <div>
                        <span className="block text-[13px] font-medium text-[#0C310A] mb-2 pl-2">
                          {isVi ? 'Nhóm đối tác' : 'Partnership Type'}{' '}
                          <span className="text-[#664A42]/70 font-normal">
                            {isVi ? '(tùy chọn)' : '(optional)'}
                          </span>
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {PARTNERSHIP_TYPES.map((typeOption) => {
                            const isSelected = partnershipType === typeOption;
                            return (
                              <button
                                key={typeOption}
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() =>
                                  setPartnershipType(isSelected ? '' : typeOption)
                                }
                                className={`px-4 py-2 rounded-full text-[13.5px] border transition-colors cursor-pointer ${
                                  isSelected
                                    ? 'bg-[#0C310A] text-[#FAF7ED] border-[#0C310A]'
                                    : 'bg-[#FAF7ED] text-[#1E1414] border-[#D0D4C8] hover:border-[#57772E]'
                                }`}
                              >
                                {PARTNERSHIP_LABELS_I18N[typeOption]?.[locale] || typeOption}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Message (không bắt buộc) */}
                      <div className="flex flex-col">
                        <label
                          htmlFor="contact-message"
                          className="text-[13px] font-medium text-[#0C310A] mb-1.5 pl-2"
                        >
                          {isVi ? 'Nội dung trao đổi' : 'Message'}{' '}
                          <span className="text-[#664A42]/70 font-normal">
                            {isVi ? '(tùy chọn)' : '(optional)'}
                          </span>
                        </label>
                        <textarea
                          id="contact-message"
                          name="message"
                          rows={4}
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          placeholder={
                            isVi
                              ? 'Chia sẻ ngắn gọn về khu vực, thửa đất hoặc ý tưởng hợp tác của bạn...'
                              : 'Share a quick overview of your region, site, or partnership idea...'
                          }
                          className="w-full rounded-[20px] bg-[#FAF7ED] border border-[#D0D4C8] focus:border-[#57772E] px-5 py-3.5 text-[15px] text-[#1E1414] placeholder:text-[#664A42]/60 outline-none transition-colors resize-y min-h-[116px]"
                        />
                      </div>

                      {submitError && (
                        <p role="alert" className="text-[13px] text-[#B4432C] pl-2">
                          {submitError}
                        </p>
                      )}

                      <div className="pt-2">
                        <HutsButton
                          variant="primary"
                          withArrow
                          type="submit"
                          className={isSubmitting ? 'opacity-65 pointer-events-none' : undefined}
                        >
                          {isSubmitting
                            ? isVi
                              ? 'Đang gửi...'
                              : 'Sending...'
                            : isVi
                              ? 'Gửi yêu cầu liên hệ'
                              : corePagesData.contactForm?.btnText || 'Submit'}
                        </HutsButton>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Cuối trang chuẩn Visual Freeze v1 — outside data-tie-locale */}
      <div className="relative z-20">
        <PreFooterBanner />
        <Footer hasPreFooter />
      </div>
    </div>
  );
};

export default ContactPage;
