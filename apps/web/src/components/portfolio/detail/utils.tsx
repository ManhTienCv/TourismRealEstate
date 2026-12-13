import React, { useEffect, useRef } from 'react';
import type { Locale } from '../../../i18n';
import type { AdjacentSpacingMode, PortableTextItem, SanityMedia } from './types';

export const SECTION_TOP_PADDING: Record<AdjacentSpacingMode, string> = {
  default: 'pt-[clamp(3rem,2.20775rem+3.38028vw,5.25rem)]',
  afterTextBlock: 'pt-[clamp(2rem,1.29577rem+3.0047vw,4rem)]',
  afterHeadlineTextBlock: 'pt-8 md:pt-10',
};

export const SECTION_PADDING_BOTTOM = 'pb-[clamp(3rem,2.20775rem+3.38028vw,5.25rem)]';
export const SECTION_PADDING_X = 'px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)]';
export const MEDIA_RADIUS_CLASS = 'rounded-[clamp(16px,13.1831px+0.751174vw,24px)] [overflow:clip]';
export const BLOCK_MARGIN_BOTTOM = 'mb-[clamp(1rem,0.823944rem+0.751174vw,1.5rem)] last:mb-0';

const STRUCTURAL_LABEL_VI: Record<string, string> = {
  overview: 'Tổng quan',
  'project overview': 'Tổng quan dự án',
  'floor plans': 'Mặt bằng thiết kế',
  'floor plan': 'Mặt bằng thiết kế',
  'project details': 'Thông số dự án',
  details: 'Thông số chi tiết',
  'related projects': 'Dự án liên quan',
  'more projects': 'Khám phá thêm dự án',
  'similar projects': 'Dự án tương tự',
  'all projects': 'Tất cả dự án',
  'learn more': 'Tìm hiểu thêm',
  'get started': 'Bắt đầu dự án',
  explore: 'Khám phá',
  size: 'Diện tích sàn',
  'lot size': 'Diện tích khu đất',
  location: 'Địa điểm',
  bedrooms: 'Số phòng ngủ',
  bathrooms: 'Số phòng tắm',
  standard: 'Mẫu tiêu chuẩn TIE',
  standards: 'Mẫu tiêu chuẩn TIE',
  'housing solution': 'Giải pháp nhà ở',
  environment: 'Môi trường cảnh quan',
  status: 'Trạng thái',
  year: 'Năm hoàn thiện',
  completed: 'Đã hoàn thiện',
  'in construction': 'Đang thi công',
  'design & permitting': 'Thiết kế & Pháp lý',
  forest: 'Rừng cây',
  wooded: 'Rừng cây',
  meadow: 'Đồng cỏ',
  mountain: 'Đồi núi',
  waterfront: 'Ven nước',
  custom: 'Thiết kế riêng',
  'second home': 'Nhà nghỉ cuối tuần',
  'starter home': 'Nhà khởi đầu',
  'forever home': 'Nhà ở lâu dài',
  'hybrid home': 'Nhà ở kết hợp',
  'investment property': 'BĐS đầu tư',
  'micro hospitality': 'Lưu trú sinh thái',
  'multi-generational compound': 'Tổ hợp đa thế hệ',
};

export function translateStructuralText(
  raw: string | undefined,
  locale: Locale | undefined
): string {
  if (!raw) return '';
  if (locale !== 'vi') return raw;
  const key = raw.trim().toLowerCase();
  return STRUCTURAL_LABEL_VI[key] || raw;
}

export function buildSanityImageUrl(url: string | undefined, width: number, quality = 85): string {
  if (!url) return '';
  try {
    const parsed = new URL(url);
    parsed.searchParams.set('w', String(width));
    parsed.searchParams.set('q', String(quality));
    parsed.searchParams.set('auto', 'format');
    return parsed.toString();
  } catch {
    const sep = url.includes('?') ? '&' : '?';
    return `${url}${sep}w=${width}&q=${quality}&auto=format`;
  }
}

export function normalizeInternalPath(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith('/')) return trimmed;
  let normalized = trimmed.replace(/^\/portfolio\/\?/, '/portfolio?');
  if (normalized.length > 1 && normalized.endsWith('/') && !normalized.includes('?')) {
    normalized = normalized.slice(0, -1);
  }
  return normalized;
}

export function navigateSpa(rawUrl: string): void {
  if (typeof window === 'undefined') return;
  const target = normalizeInternalPath(rawUrl);
  window.history.pushState({}, '', target);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export function hasNonEmptyBlockText(blocks?: PortableTextItem[]): boolean {
  if (!blocks || blocks.length === 0) return false;
  return blocks.some((item) => {
    if (item._type === 'button') return true;
    if (item._type === 'dataTable') return Boolean(item.rows && item.rows.length > 0);
    if (item._type === 'block') {
      const text = (item.children || []).map((c) => c.text || '').join('');
      return text.trim().length > 0;
    }
    return false;
  });
}

export function getMediaPosterUrl(media: SanityMedia | undefined, width = 1200): string | undefined {
  const url = media?.image?.asset?.url;
  return url ? buildSanityImageUrl(url, width, 82) : undefined;
}

export function resolveMediaHasContent(media?: SanityMedia): boolean {
  if (!media) return false;
  if (media.mediaType === 'video' && media.video?.asset?.url) return true;
  return Boolean(media.image?.asset?.url);
}

export interface AutoPauseVideoProps {
  src: string;
  poster?: string;
  className?: string;
  ariaLabel?: string;
  active?: boolean;
}

export const AutoPauseVideo: React.FC<AutoPauseVideoProps> = ({
  src,
  poster,
  className = 'w-full h-full object-cover block',
  ariaLabel,
  active = true,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const isIntersectingRef = useRef<boolean>(false);
  const activeRef = useRef<boolean>(active);
  activeRef.current = active;

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          isIntersectingRef.current = entry.isIntersecting;
          if (activeRef.current && entry.isIntersecting) {
            videoEl.play().catch(() => {
              // Ignore browser autoplay restrictions before interaction
            });
          } else {
            videoEl.pause();
          }
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(videoEl);

    return () => {
      isIntersectingRef.current = false;
      videoEl.pause();
      observer.disconnect();
    };
  }, [src]);

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    if (active && isIntersectingRef.current) {
      videoEl.play().catch(() => {
        // Ignore browser autoplay restrictions before interaction
      });
    } else {
      videoEl.pause();
    }
  }, [active]);

  return (
    <video
      ref={videoRef}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="metadata"
      aria-label={ariaLabel}
      className={className}
    />
  );
};

export const SingleMediaElement: React.FC<{ media: SanityMedia; altFallback?: string }> = ({
  media,
  altFallback = '',
}) => {
  if (media.mediaType === 'video' && media.video?.asset?.url) {
    return (
      <AutoPauseVideo
        src={media.video.asset.url}
        poster={getMediaPosterUrl(media, 1100)}
        ariaLabel={media.caption || altFallback}
        className="w-full h-full object-cover block"
      />
    );
  }
  const imageUrl = media.image?.asset?.url;
  if (!imageUrl) return null;
  return (
    <img
      src={buildSanityImageUrl(imageUrl, 1100, 85)}
      alt={media.caption || altFallback}
      loading="lazy"
      decoding="async"
      className="w-full h-full object-cover block"
    />
  );
};
