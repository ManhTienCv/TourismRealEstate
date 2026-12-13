import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import type { Locale } from '../../../i18n';
import { renderBlockText } from './PortableTextRenderer';
import type { AdjacentSpacingMode, ImageSliderModule } from './types';
import {
  hasNonEmptyBlockText,
  MEDIA_RADIUS_CLASS,
  SECTION_PADDING_BOTTOM,
  SECTION_PADDING_X,
  SECTION_TOP_PADDING,
} from './utils';

const SLIDER_CLICK_COOLDOWN_MS = 350;
const SANITY_DIM_RE = /-(\d+)x(\d+)\.\w+(?:\?.*)?$/;

function parseSanityAspectRatio(url?: string): number {
  if (!url) return 1.5;
  const match = url.match(SANITY_DIM_RE);
  if (!match) return 1.5;
  const w = Number(match[1]);
  const h = Number(match[2]);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return 1.5;
  return w / h;
}

function buildImageSliderUrl(url: string, height = 960, quality = 85): string {
  try {
    const parsed = new URL(url);
    parsed.searchParams.delete('w');
    parsed.searchParams.set('h', String(height));
    parsed.searchParams.set('q', String(quality));
    parsed.searchParams.set('auto', 'format');
    return parsed.toString();
  } catch {
    const sep = url.includes('?') ? '&' : '?';
    return `${url}${sep}h=${height}&q=${quality}&auto=format`;
  }
}

export const ImageSliderSection: React.FC<{
  module: ImageSliderModule;
  spacing: AdjacentSpacingMode;
  locale: Locale;
}> = ({ module, spacing, locale }) => {
  const items = useMemo(
    () => (module.items || []).filter((item) => Boolean(item.image?.asset?.url)),
    [module.items]
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [slideTargets, setSlideTargets] = useState<number[]>([0]);
  const [cursorVisible, setCursorVisible] = useState(false);
  const [direction, setDirection] = useState<'prev' | 'next'>('next');

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const lastClickAtRef = useRef<number>(0);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const cursorX = useSpring(rawX, { stiffness: 380, damping: 34, mass: 0.2 });
  const cursorY = useSpring(rawY, { stiffness: 380, damping: 34, mass: 0.2 });

  useEffect(() => {
    slideRefs.current.length = items.length;
    setActiveIndex(0);
  }, [items]);

  useEffect(() => {
    const updateMetrics = () => {
      const viewportEl = viewportRef.current;
      const trackEl = trackRef.current;
      if (!viewportEl || !trackEl) return;

      const gutterPx = parseFloat(window.getComputedStyle(trackEl).paddingLeft) || 0;
      const maxTranslate = Math.max(0, trackEl.scrollWidth - viewportEl.clientWidth);

      const targets = items.map((_, i) => {
        const slideEl = slideRefs.current[i];
        if (!slideEl) return 0;
        const rawOffset = Math.max(0, slideEl.offsetLeft - gutterPx);
        return Math.min(rawOffset, maxTranslate);
      });

      setSlideTargets(targets.length > 0 ? targets : [0]);
      setActiveIndex((prev) => Math.min(prev, Math.max(0, items.length - 1)));
    };

    updateMetrics();

    const viewportEl = viewportRef.current;
    const trackEl = trackRef.current;
    if (!viewportEl || !trackEl) return;

    const ro = new ResizeObserver(updateMetrics);
    ro.observe(viewportEl);
    ro.observe(trackEl);
    window.addEventListener('resize', updateMetrics);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateMetrics);
    };
  }, [items]);

  const safeIndex = Math.min(activeIndex, Math.max(0, slideTargets.length - 1));
  const targetOffset = slideTargets[safeIndex] ?? 0;

  const stopIndices = useMemo(() => {
    if (slideTargets.length === 0) return [0];
    const stops: number[] = [0];
    let lastX = slideTargets[0] ?? 0;
    for (let i = 1; i < slideTargets.length; i++) {
      if (slideTargets[i] > lastX + 4) {
        stops.push(i);
        lastX = slideTargets[i];
      }
    }
    return stops;
  }, [slideTargets]);

  const nextSlideIndex = useMemo(() => {
    for (let i = safeIndex + 1; i < slideTargets.length; i++) {
      if (slideTargets[i] > targetOffset + 4) return i;
    }
    return -1;
  }, [safeIndex, slideTargets, targetOffset]);

  const prevSlideIndex = useMemo(() => {
    for (let i = safeIndex - 1; i >= 0; i--) {
      if (slideTargets[i] < targetOffset - 4) return i;
    }
    return -1;
  }, [safeIndex, slideTargets, targetOffset]);

  if (items.length === 0) return null;

  const hasMultipleStops = stopIndices.length > 1;
  const canGoPrev = prevSlideIndex !== -1;
  const canGoNext = nextSlideIndex !== -1;

  const handleMouseEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!hasMultipleStops) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    rawX.jump(x - 48);
    rawY.jump(y - 48);
    cursorX.jump(x - 48);
    cursorY.jump(y - 48);
    setDirection(x < rect.width / 2 ? 'prev' : 'next');
    setCursorVisible(true);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!hasMultipleStops) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    rawX.set(x - 48);
    rawY.set(y - 48);

    const nextDir = x < rect.width / 2 ? 'prev' : 'next';
    setDirection((prev) => (prev !== nextDir ? nextDir : prev));
    if (!cursorVisible) {
      cursorX.jump(x - 48);
      cursorY.jump(y - 48);
      setCursorVisible(true);
    }
  };

  const handleMouseLeave = () => {
    setCursorVisible(false);
  };

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!hasMultipleStops) return;
    const now = performance.now();
    if (now - lastClickAtRef.current < SLIDER_CLICK_COOLDOWN_MS) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    lastClickAtRef.current = now;

    if (clickX < rect.width / 2) {
      const lastStop = stopIndices[stopIndices.length - 1] ?? 0;
      setActiveIndex(prevSlideIndex !== -1 ? prevSlideIndex : lastStop);
    } else {
      setActiveIndex(nextSlideIndex !== -1 ? nextSlideIndex : 0);
    }
  };

  const isDimmed = (direction === 'prev' && !canGoPrev) || (direction === 'next' && !canGoNext);

  return (
    <section
      className={`image-slider ${SECTION_TOP_PADDING[spacing]} ${SECTION_PADDING_BOTTOM} [overflow-x:clip]`}
    >
      {hasNonEmptyBlockText(module.blockText) && (
        <div className={`${SECTION_PADDING_X} mb-[clamp(1.5rem,0.971831rem+2.25352vw,3rem)]`}>
          {renderBlockText(module.blockText, { locale })}
        </div>
      )}

      <div
        ref={viewportRef}
        onMouseEnter={handleMouseEnter}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onMouseDown={(e) => e.preventDefault()}
        onClick={handleTrackClick}
        className={`relative overflow-visible select-none ${hasMultipleStops ? 'cursor-pointer' : ''}`}
      >
        <motion.div
          ref={trackRef}
          animate={{ x: -targetOffset }}
          transition={{ duration: 0.6, ease: [0.45, 0, 0.2, 1] }}
          className={`relative flex w-max gap-[clamp(1rem,0.751174vw+0.823944rem,1.5rem)] ${SECTION_PADDING_X} will-change-transform`}
        >
          {items.map((item, idx) => {
            const url = item.image?.asset?.url;
            if (!url) return null;
            const ratio = parseSanityAspectRatio(url);
            return (
              <div
                key={idx}
                ref={(el) => {
                  slideRefs.current[idx] = el;
                }}
                className="w-[82vw] min-[940px]:w-max shrink-0 flex flex-col"
              >
                <figure
                  style={{ aspectRatio: String(ratio) }}
                  className={`w-full h-auto max-h-[68vh] min-[940px]:w-auto min-[940px]:h-[30rem] min-[940px]:max-h-none border border-[#D0D4C8] ${MEDIA_RADIUS_CLASS} bg-[#FFFDF6] m-0`}
                >
                  <img
                    src={buildImageSliderUrl(url, 960, 85)}
                    alt={item.caption || ''}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="block h-full w-full object-cover select-none pointer-events-none"
                  />
                </figure>
                {item.caption && (
                  <p className="mt-4 huts-p w-full min-[940px]:w-0 min-[940px]:min-w-full">
                    {item.caption}
                  </p>
                )}
              </div>
            );
          })}
        </motion.div>

        {hasMultipleStops && (
          <motion.div
            aria-hidden="true"
            style={{ x: cursorX, y: cursorY }}
            initial={false}
            animate={
              cursorVisible
                ? { scale: 1, opacity: isDimmed ? 0.55 : 1 }
                : { scale: 0, opacity: 0 }
            }
            transition={{ duration: 0.2, ease: [0.33, 1, 0.68, 1] }}
            className="hidden min-[940px]:flex pointer-events-none absolute top-0 left-0 z-30 w-[6rem] h-[6rem] p-[2rem] rounded-full border border-white bg-transparent backdrop-blur-[4px] mix-blend-difference items-center justify-center will-change-transform"
          >
            <motion.div
              animate={{ rotate: direction === 'prev' ? -180 : 0 }}
              transition={{ duration: 0.26, ease: [0.33, 1, 0.68, 1] }}
              className="w-full h-full flex items-center justify-center"
            >
              <svg
                width="19"
                height="18"
                viewBox="0 0 19 18"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-full h-full"
              >
                <path d="M0 8.99805H16.7802" stroke="#FFFDF6" strokeWidth="2" />
                <path
                  d="M11.0684 17.7976C11.0684 12.77 14.3032 8.99938 18.0001 8.99938C15.6895 8.41283 11.0684 5.83203 11.0684 0.201172"
                  stroke="#FFFDF6"
                  strokeWidth="2"
                />
              </svg>
            </motion.div>
          </motion.div>
        )}
      </div>

      {hasMultipleStops && (
        <div className="flex min-[940px]:hidden justify-center items-center gap-2 mt-6">
          {stopIndices.map((stopIdx) => {
            const isActiveDot = Math.abs((slideTargets[stopIdx] ?? 0) - targetOffset) <= 4;
            return (
              <button
                key={stopIdx}
                type="button"
                onClick={() => setActiveIndex(stopIdx)}
                aria-label={`Slide ${stopIdx + 1}`}
                className={`h-2 rounded-full transition-all duration-300 ${
                  isActiveDot ? 'w-6 bg-[#0C310A]' : 'w-2 bg-[#0C310A]/25'
                }`}
              />
            );
          })}
        </div>
      )}
    </section>
  );
};
