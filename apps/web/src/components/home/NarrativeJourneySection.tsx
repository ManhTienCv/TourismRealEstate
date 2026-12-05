import React, { useState, useRef } from 'react';
import { motion, PanInfo } from 'framer-motion';
import { DividerArrow } from './narrative/DoubleLoopArrow';
import { HutsButton } from '../common/HutsButton';
import { navigateSpa } from '../portfolio/PortfolioDetailModules';

// 3 ảnh gốc của HUTS cho bộ xếp chồng
const INITIAL_CARDS = [
  {
    id: 'card-1',
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/adec57220fd43008ea6d5e08e95bf76e0b84c0d2-3200x2133.jpg?w=1024&q=85&auto=format',
    alt: 'TIE Country Property Aerial View',
  },
  {
    id: 'card-2',
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/429ae55dedd3fdcda99c1bb5ad5dcadf0937262f-1440x800.png?w=1024&q=85&auto=format',
    alt: 'TIE Architectural Elevation Drawing',
  },
  {
    id: 'card-3',
    image: 'https://cdn.sanity.io/images/xi1ruvdt/production/b42fd76f6418c50eb7b7d84590c774a8915ae824-1440x810.jpg?w=1024&q=85&auto=format',
    alt: 'TIE Realized Country Residence',
  },
];

// Physical fan-out stacking offsets matching HUTS
const STACK_POSITIONS = [
  { rotate: 4, x: 0, y: 0, scale: 1 },
  { rotate: -6, x: -16, y: 12, scale: 0.98 },
  { rotate: 7, x: 14, y: -12, scale: 0.96 },
];

export const NarrativeJourneySection: React.FC = () => {
  const [cards, setCards] = useState(INITIAL_CARDS);
  const isDraggingRef = useRef(false);

  // Chuyển ảnh trên cùng xuống đáy xấp bài
  const moveTopCardToBack = () => {
    setCards((prev) => {
      const [first, ...rest] = prev;
      return [...rest, first];
    });
  };

  const handleDragStart = () => {
    isDraggingRef.current = true;
  };

  const handleDragEnd = (_: any, info: PanInfo) => {
    const distance = Math.hypot(info.offset.x, info.offset.y);
    if (distance > 50) {
      moveTopCardToBack();
    }
    setTimeout(() => {
      isDraggingRef.current = false;
    }, 50);
  };

  const handleClick = () => {
    if (!isDraggingRef.current) {
      moveTopCardToBack();
    }
  };

  const handleSeeProjects = (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    navigateSpa('/portfolio');
  };

  const handleHowItWorksClick = (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    navigateSpa('/the-tie-approach');
  };

  return (
    <section id="narrative-section" className="relative pt-0 pb-8 sm:pb-12 bg-[#FAF7ED] overflow-visible select-none">
      
      {/* ========================================================= */}
      {/* MŨI TÊN SỐ 1 (MẪU A — MŨI TÊN XOẮN) TRƯỚC "WE DO IT ACROSS THE COUNTRY" */}
      {/* ========================================================= */}
      <section className="divider-arrow flex justify-center items-center my-[-32px] lg:my-[-36px] relative z-10 pointer-events-none">
        <div className="h-[clamp(155px,24dvh,215px)] w-auto">
          <DividerArrow variant="loop" />
        </div>
      </section>

      {/* ========================================================= */}
      {/* KHỐI 1: "WE DO IT ACROSS THE COUNTRY" (LƯỚI 2 CỘT ĐẦY ĐẶN CHUẨN HUTS) */}
      {/* ========================================================= */}
      <div className="max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 items-center gap-12 lg:gap-16 xl:gap-20 px-[clamp(1.5rem,4.4vw,4rem)] py-10 lg:py-12">
          
          {/* CỘT TRÁI: KHUNG 3 ẢNH XẾP CHỒNG (~536px tại 1442x788, khớp HUTS) */}
          <div className="flex justify-center lg:justify-start py-2 lg:pl-2">
            <div className="relative w-[min(320px,84vw)] md:w-[min(clamp(360px,38vw,548px),68dvh)] aspect-square flex items-center justify-center select-none">
              {cards.map((card, index) => {
                const isTop = index === 0;
                const pos = STACK_POSITIONS[index] || { rotate: 0, x: 0, y: 0, scale: 0.95 };

                return (
                  <motion.div
                    key={card.id}
                    drag={isTop}
                    dragSnapToOrigin={true}
                    dragElastic={0.6}
                    dragMomentum={false}
                    onDragStart={handleDragStart}
                    onDragEnd={handleDragEnd}
                    onClick={isTop ? handleClick : undefined}
                    animate={{
                      x: pos.x,
                      y: pos.y,
                      rotate: pos.rotate,
                      scale: pos.scale,
                      zIndex: cards.length - index,
                    }}
                    whileDrag={{
                      scale: 1.05,
                      zIndex: 50,
                      cursor: 'grabbing',
                    }}
                    transition={{
                      type: 'spring',
                      stiffness: 260,
                      damping: 22,
                    }}
                    style={{
                      zIndex: cards.length - index,
                    }}
                    className={`absolute inset-0 rounded-[20px] overflow-hidden shadow-xl bg-[#FAF7ED] origin-center select-none ${
                      isTop ? 'cursor-grab active:cursor-grabbing shadow-2xl' : 'pointer-events-none'
                    }`}
                  >
                    <img
                      src={card.image}
                      alt={card.alt}
                      className="w-full h-full rounded-[20px] object-cover select-none pointer-events-none"
                      draggable={false}
                      loading={isTop ? 'eager' : 'lazy'}
                    />
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* CỘT PHẢI: BLOCK-TEXT & NÚT BẤM SEE OUR PROJECTS (h4=40px & p.large=22px chuẩn HUTS) */}
          <div className="block-text max-w-[540px]">
            <h3 className="text-[clamp(1.85rem,2.78vw,2.5rem)] leading-[1.1] tracking-[-0.02em] font-serif font-normal text-[#0C310A] mb-5">
              We do it across the country
            </h3>

            <p className="large text-[clamp(1.05rem,1.525vw,1.375rem)] leading-[1.4] text-[#664A42] mb-7">
              We focused exclusively on delivering in rural locations. Coast-to-coast, TIE crafts beautiful properties through guidance, intent, and care. Have a specific area or state in mind? We've either built there, or will soon.
            </p>

            {/* Nút bấm See Our Projects: Nút HUTS Scribble Fill Hover */}
            <HutsButton
              variant="secondary"
              withArrow={true}
              href="/portfolio"
              onClick={handleSeeProjects}
            >
              See Our Projects
            </HutsButton>
          </div>

        </div>
      </div>

      {/* ========================================================= */}
      {/* MŨI TÊN SỐ 2 (MẪU B — MŨI TÊN VẮT CHÉO TỪ PHẢI SANG TRÁI) */}
      {/* ========================================================= */}
      <section className="divider-arrow flex justify-center items-center my-[-30px] lg:my-[-36px] relative z-10 pointer-events-none">
        <div className="h-[clamp(150px,23dvh,210px)] w-auto">
          <DividerArrow variant="sweep" />
        </div>
      </section>

      {/* ========================================================= */}
      {/* KHỐI 2: "USING A PROCESS BUILT AROUND YOU" (h4=40px, p.large=22px, Sherpa đầy đặn ~536px) */}
      {/* ========================================================= */}
      <div id="process-section" className="max-w-[1340px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 items-center gap-10 lg:gap-14 xl:gap-16 px-[clamp(1.5rem,4.4vw,4rem)] py-8 lg:py-10">
          
          {/* CỘT TRÁI: BLOCK-TEXT & NÚT BẤM HOW IT WORKS */}
          <div className="block-text max-w-[445px] lg:justify-self-center">
            <h3 className="text-[clamp(1.85rem,2.78vw,2.5rem)] leading-[1.1] tracking-[-0.02em] font-serif font-normal text-[#0C310A] mb-5">
              Using a process built
              <br />
              around you
            </h3>

            <p className="large text-[clamp(1.05rem,1.525vw,1.375rem)] leading-[1.4] text-[#664A42] mb-7">
              We deliver properties differently think of us as your sherpa on the path to your perfect property. Our people-first process goes far beyond floor plans—we coordinate every player needed to take you from a spark of an idea to raw land to a finished home. It's a start-to-finish approach that's proven, vetted, and simply the best way to build.
            </p>

            {/* Nút bấm How It Works: Nút HUTS Scribble Fill Hover */}
            <HutsButton
              variant="secondary"
              withArrow={true}
              href="/the-tie-approach"
              onClick={handleHowItWorksClick}
            >
              How It Works
            </HutsButton>
          </div>

          {/* CỘT PHẢI: HÌNH MINH HỌA SHERPA BÊN LÒ SƯỞI HUTS GỐC */}
          <div className="flex justify-center">
            <img
              src="/illustrations/process-sherpa-fireplace.svg"
              alt="Architectural sherpa enjoying tea by a cozy fireplace"
              className="w-[clamp(340px,38vw,548px)] max-w-full max-h-[68dvh] h-auto object-contain select-none pointer-events-none"
            />
          </div>

        </div>
      </div>

    </section>
  );
};

export default NarrativeJourneySection;
