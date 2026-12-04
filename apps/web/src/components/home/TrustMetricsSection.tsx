import React from 'react';
import { TestimonialsCarousel } from '../common/TestimonialsCarousel';
import { SERVICES_DATA } from '../how-it-works/howItWorksData';

// Sắp thứ tự đúng bản HUTS cho Trang chủ: [Lauren W., Steven D., Dan S.]
const [danTestimonial, laurenTestimonial, stevenTestimonial] =
  SERVICES_DATA.testimonials;
const HOME_TESTIMONIALS = [
  laurenTestimonial,
  stevenTestimonial,
  danTestimonial,
];

export const TrustMetricsSection: React.FC = () => {
  return (
    <section className="pt-4 pb-14 sm:pb-20 bg-[#FAF7ED] overflow-hidden select-none">
      {/* 1 & 2. Shared HUTS Testimonials Carousel with left-aligned header */}
      <TestimonialsCarousel
        title="But, don’t take it from us..."
        items={HOME_TESTIMONIALS}
        className="mb-12 sm:mb-16"
      />

      {/* 3. 4 MASSIVE STAT COUNTERS WITH HAIRLINE DIVIDERS (co giãn mềm vw/dvh khớp HUTS) */}
      <div className="px-[clamp(1rem,3vw,3rem)]">
        <div className="trust-metrics-grid max-w-[min(92vw,1220px)] mx-auto grid grid-cols-1 md:grid-cols-2">
          {/* CELL 1: 200K+ */}
          <div className="trust-metric-cell min-h-[clamp(200px,30dvh,300px)] py-8 md:py-10 lg:py-12 md:pr-10 lg:pr-14 border-b md:border-r border-[#D0D4C8] flex flex-col justify-between gap-6">
            <span className="text-[14px] md:text-[15px] font-sans font-medium text-[#57772E] block">
              Still don&apos;t believe it?
            </span>

            <div className="space-y-4">
              <div className="trust-metric-number font-serif text-[clamp(3.25rem,7.4vw,7.5rem)] font-normal tracking-[-0.03em] text-[#0C310A] leading-none select-none">
                200K+
              </div>

              <p className="text-[14px] sm:text-[15px] font-sans text-[#664A42] leading-relaxed">
                square feet currently under construction
              </p>
            </div>
          </div>

          {/* CELL 2: 18 with Two Hand-drawn Sparkle Stars */}
          <div className="trust-metric-cell min-h-[clamp(200px,30dvh,300px)] py-8 md:py-10 lg:py-12 md:pl-10 lg:pl-14 border-b border-[#D0D4C8] flex flex-col justify-between gap-6">
            <div className="h-5 hidden md:block" aria-hidden="true" />

            <div className="space-y-4">
              <div className="relative inline-flex items-baseline">
                <span className="trust-metric-number font-serif text-[clamp(3.25rem,7.4vw,7.5rem)] font-normal tracking-[-0.03em] text-[#0C310A] leading-none select-none">
                  18
                </span>

                {/* Hand-drawn Green Sparkle Stars SVG */}
                <svg
                  aria-hidden="true"
                  className="absolute -top-4 -right-10 sm:-right-12 w-9 h-9 sm:w-11 sm:h-11 text-[#57772E] overflow-visible pointer-events-none"
                  viewBox="0 0 40 40"
                  fill="none"
                >
                  <path
                    d="M 16 0 C 16 7, 21 12, 28 12 C 21 12, 16 17, 16 24 C 16 17, 11 12, 4 12 C 11 12, 16 7, 16 0 Z"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 30 18 C 30 22, 33 25, 37 25 C 33 25, 30 28, 30 32 C 30 28, 27 25, 23 25 C 27 25, 30 22, 30 18 Z"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              <p className="text-[14px] sm:text-[15px] font-sans text-[#664A42] leading-relaxed">
                States with active home design &amp; development projects
              </p>
            </div>
          </div>

          {/* CELL 3: 5.0% */}
          <div className="trust-metric-cell min-h-[clamp(200px,30dvh,300px)] py-8 md:py-10 lg:py-12 md:pr-10 lg:pr-14 border-b md:border-b-0 md:border-r border-[#D0D4C8] flex flex-col justify-end gap-6">
            <div className="space-y-4">
              <div className="trust-metric-number font-serif text-[clamp(3.25rem,7.4vw,7.5rem)] font-normal tracking-[-0.03em] text-[#0C310A] leading-none select-none">
                5.0%
              </div>

              <p className="text-[14px] sm:text-[15px] font-sans text-[#664A42] leading-relaxed">
                Average build costs are within 5% of our pre-design estimates
              </p>
            </div>
          </div>

          {/* CELL 4: 5,000+ with Hand-drawn Radiance Rays */}
          <div className="trust-metric-cell min-h-[clamp(200px,30dvh,300px)] py-8 md:py-10 lg:py-12 md:pl-10 lg:pl-14 flex flex-col justify-end gap-6">
            <div className="space-y-4">
              <div className="relative inline-flex items-baseline">
                <span className="trust-metric-number font-serif text-[clamp(3.25rem,7.4vw,7.5rem)] font-normal tracking-[-0.03em] text-[#0C310A] leading-none select-none">
                  5,000+
                </span>

                {/* Hand-drawn Green Radiance Rays SVG */}
                <svg
                  aria-hidden="true"
                  className="absolute -top-3 -right-9 sm:-right-11 w-8 h-8 sm:w-10 sm:h-10 text-[#57772E] overflow-visible pointer-events-none"
                  viewBox="0 0 32 32"
                  fill="none"
                >
                  <path d="M 4 20 L 16 12" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                  <path d="M 4 27 L 18 27" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                  <path d="M 2 13 L 9 3" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                </svg>
              </div>

              <p className="text-[14px] sm:text-[15px] font-sans text-[#664A42] leading-relaxed">
                Rural land parcels evaluated
              </p>
            </div>
          </div>
        </div>
      </div>

    </section>
  );
};

export default TrustMetricsSection;
