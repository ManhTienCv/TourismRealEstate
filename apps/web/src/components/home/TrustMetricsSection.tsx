import React from 'react';
import {
  TestimonialsCarousel,
  TestimonialCarouselItem,
} from '../common/TestimonialsCarousel';

// Vietnamese resort & second-home client voices aligned with TIE's spatial intelligence focus
const HOME_TESTIMONIALS: TestimonialCarouselItem[] = [
  {
    quote:
      'Before committing to our Ba Vi hillside parcel, TIE evaluated the slope, canopy cover, and access road in minutes. Their pre-design cost model kept our build within 4% of budget from foundation to handover.',
    author: 'Minh Tuan N.',
    location: 'Ba Vi, Hanoi',
    tag: 'Quin Pavilion Reference',
    image: '/vn-portfolio/vn-quin-pavilion-ba-vi/interior.jpg',
  },
  {
    quote:
      'We wanted a low-impact retreat among the pine hills of Da Lat without guesswork on site prep or drainage. Pairing GIS terrain data with a modular floorplan saved months of back-and-forth.',
    author: 'Lan Anh T.',
    location: 'Da Lat, Lam Dong',
    tag: 'Komorebi Homestay Reference',
    image: '/vn-portfolio/vn-komorebi-homestay-da-lat/interior.jpg',
  },
  {
    quote:
      'Evaluating three highland plots around Bao Loc side by side made our decision crystal clear. We picked the parcel with the strongest microclimate and road access, and launched our boutique stay right on schedule.',
    author: 'Hoang Nam P.',
    location: 'Bao Loc, Lam Dong',
    tag: 'Bao Loc House Reference',
    image: '/vn-portfolio/vn-bao-loc-house-lam-dong/interior.jpg',
  },
];

export const TrustMetricsSection: React.FC = () => {
  return (
    <section className="pt-4 pb-16 sm:pb-24 bg-[#FAF7ED] overflow-hidden select-none">
      {/* 1 & 2. Shared HUTS Testimonials Carousel with left-aligned header */}
      <TestimonialsCarousel
        title="But, don’t take it from us..."
        items={HOME_TESTIMONIALS}
        className="mb-14 sm:mb-20"
      />

      {/* 3. 4 MASSIVE STAT COUNTERS WITH HAIRLINE DIVIDERS (148px tại 1442px chuẩn HUTS) */}
      <div className="px-[clamp(1.5rem,4.4vw,4rem)]">
        <div className="max-w-[1300px] mx-auto grid grid-cols-1 md:grid-cols-2">
          {/* CELL 1: 200K+ */}
          <div className="min-h-[clamp(260px,38dvh,360px)] py-10 md:py-12 lg:py-14 md:pr-12 lg:pr-16 border-b md:border-r border-[#D0D4C8] flex flex-col justify-between gap-6">
            <span className="text-[15px] md:text-[16px] font-sans font-normal text-[#57772E] leading-[1.5] block">
              Still don&apos;t believe it?
            </span>

            <div className="space-y-4">
              <div className="font-serif text-[clamp(4.5rem,10.26vw,9.25rem)] font-normal tracking-[-0.015em] text-[#0C310A] leading-none select-none">
                200K+
              </div>

              <p className="text-[15px] md:text-[16px] font-sans text-[#664A42] leading-[1.5]">
                square feet currently under construction
              </p>
            </div>
          </div>

          {/* CELL 2: 18 with Two Hand-drawn Sparkle Stars */}
          <div className="min-h-[clamp(260px,38dvh,360px)] py-10 md:py-12 lg:py-14 md:pl-12 lg:pl-16 border-b border-[#D0D4C8] flex flex-col justify-between gap-6">
            <div className="h-6 hidden md:block" aria-hidden="true" />

            <div className="space-y-4">
              <div className="relative inline-flex items-baseline">
                <span className="font-serif text-[clamp(4.5rem,10.26vw,9.25rem)] font-normal tracking-[-0.015em] text-[#0C310A] leading-none select-none">
                  8+
                </span>

                {/* Hand-drawn Green Sparkle Stars SVG */}
                <svg
                  aria-hidden="true"
                  className="absolute -top-5 -right-12 sm:-right-14 w-11 h-11 sm:w-13 sm:h-13 text-[#57772E] overflow-visible pointer-events-none"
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

              <p className="text-[15px] md:text-[16px] font-sans text-[#664A42] leading-[1.5]">
                Vietnamese highland, rural &amp; coastal regions mapped with international benchmarks
              </p>
            </div>
          </div>

          {/* CELL 3: 5.0% */}
          <div className="min-h-[clamp(260px,38dvh,360px)] py-10 md:py-12 lg:py-14 md:pr-12 lg:pr-16 border-b md:border-b-0 md:border-r border-[#D0D4C8] flex flex-col justify-end gap-6">
            <div className="space-y-4">
              <div className="font-serif text-[clamp(4.5rem,10.26vw,9.25rem)] font-normal tracking-[-0.015em] text-[#0C310A] leading-none select-none">
                5.0%
              </div>

              <p className="text-[15px] md:text-[16px] font-sans text-[#664A42] leading-[1.5]">
                Average build costs are within 5% of our pre-design estimates
              </p>
            </div>
          </div>

          {/* CELL 4: 5,000+ with Hand-drawn Radiance Rays */}
          <div className="min-h-[clamp(260px,38dvh,360px)] py-10 md:py-12 lg:py-14 md:pl-12 lg:pl-16 flex flex-col justify-end gap-6">
            <div className="space-y-4">
              <div className="relative inline-flex items-baseline">
                <span className="font-serif text-[clamp(4.5rem,10.26vw,9.25rem)] font-normal tracking-[-0.015em] text-[#0C310A] leading-none select-none">
                  5,000+
                </span>

                {/* Hand-drawn Green Radiance Rays SVG */}
                <svg
                  aria-hidden="true"
                  className="absolute -top-3 -right-10 sm:-right-12 w-9 h-9 sm:w-11 sm:h-11 text-[#57772E] overflow-visible pointer-events-none"
                  viewBox="0 0 32 32"
                  fill="none"
                >
                  <path d="M 4 20 L 16 12" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                  <path d="M 4 27 L 18 27" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                  <path d="M 2 13 L 9 3" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                </svg>
              </div>

              <p className="text-[15px] md:text-[16px] font-sans text-[#664A42] leading-[1.5]">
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
