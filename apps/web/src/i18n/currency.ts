import type { Currency, Locale } from './types';

export const USD_TO_VND_RATE = 25_400;

export interface FormatMoneyOptions {
  compact?: boolean;
}

export function usdToVnd(usdAmount: number): number {
  const safe = Number.isFinite(usdAmount) ? usdAmount : 0;
  return Math.round(safe * USD_TO_VND_RATE);
}

/**
 * Formats a USD canonical amount into either USD or VND with full or compact representation.
 */
export function formatMoney(
  usdAmount: number,
  currency: Currency,
  locale: Locale = 'en',
  options?: FormatMoneyOptions
): string {
  const safeUsd = Number.isFinite(usdAmount) ? usdAmount : 0;
  const compact = Boolean(options?.compact);

  if (currency === 'USD') {
    if (compact) {
      const absUsd = Math.abs(safeUsd);
      if (absUsd >= 1_000_000) {
        return `$${(safeUsd / 1_000_000).toFixed(2)}M`;
      }
      if (absUsd >= 1_000) {
        return `$${Math.round(safeUsd / 1_000)}K`;
      }
    }
    return `$${Math.round(safeUsd).toLocaleString('en-US')}`;
  }

  const vnd = usdToVnd(safeUsd);
  const absVnd = Math.abs(vnd);

  if (compact) {
    if (absVnd >= 1_000_000_000) {
      const billions = vnd / 1_000_000_000;
      const formatted = billions.toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      return locale === 'vi' ? `${formatted} tỷ ₫` : `${formatted}B ₫`;
    }
    if (absVnd >= 1_000_000) {
      const millions = Math.round(vnd / 1_000_000);
      const formatted = millions.toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US');
      return locale === 'vi' ? `${formatted} tr ₫` : `${formatted}M ₫`;
    }
  }

  return `${vnd.toLocaleString('vi-VN')} ₫`;
}

/**
 * Formats a money range (e.g., Space Planner target build range) cleanly in USD or VND.
 */
export function formatMoneyRange(
  lowUsd: number,
  highUsd: number,
  currency: Currency,
  locale: Locale = 'en',
  compact = true
): string {
  const lowStr = formatMoney(lowUsd, currency, locale, { compact });
  const highStr = formatMoney(highUsd, currency, locale, { compact });
  return `${lowStr} – ${highStr}`;
}

/**
 * Returns primary formatted value plus optional canonical USD reference string when viewing in VND.
 */
export function formatDualCurrency(
  usdAmount: number,
  currency: Currency,
  locale: Locale = 'en',
  options?: FormatMoneyOptions
): { primary: string; usdReference: string | null } {
  const primary = formatMoney(usdAmount, currency, locale, options);
  if (currency === 'VND') {
    const usdStr = formatMoney(usdAmount, 'USD', locale, { compact: false });
    return {
      primary,
      usdReference: locale === 'vi' ? `≈ ${usdStr} USD` : `≈ ${usdStr} USD`,
    };
  }
  return { primary, usdReference: null };
}

export function getExchangeRateNote(locale: Locale): string {
  return locale === 'vi'
    ? 'Tỷ giá tham chiếu: 1 USD ≈ 25.400 VNĐ (dữ liệu mô hình ML gốc tính theo USD).'
    : 'Reference rate: 1 USD ≈ 25,400 VND (canonical ML model baseline is USD).';
}
