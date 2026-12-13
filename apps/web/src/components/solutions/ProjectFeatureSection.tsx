import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import portfolioIndexRaw from '../../data/portfolioIndex.json';
import { useLocale } from '../../i18n';
import { translateCatalogTagVi } from '../../i18n/solutionsVi';

export interface ProjectFeatureItemData {
  _ref?: string;
  title: string;
  slug: string;
  image: string;
  interiorImage?: string;
  tags: string[];
}

interface PortfolioLookupEntry {
  id?: string;
  _id?: string;
  title?: string;
  slug?: string;
}

const PORTFOLIO_PROJECTS: PortfolioLookupEntry[] =
  (portfolioIndexRaw as { projects?: PortfolioLookupEntry[] }).projects || [];

const PROJECT_SLUG_BY_SLUG = new Map<string, string>();
const PROJECT_SLUG_BY_ID = new Map<string, string>();
const PROJECT_SLUG_BY_TITLE = new Map<string, string>();

for (const entry of PORTFOLIO_PROJECTS) {
  const cleanSlug = (entry.slug || '')
    .replace(/^\/?portfolio\/?/i, '')
    .replace(/^\/+|\/+$/g, '');
  if (!cleanSlug) continue;
  PROJECT_SLUG_BY_SLUG.set(cleanSlug.toLowerCase(), cleanSlug);
  const entryId = entry.id || entry._id;
  if (entryId) PROJECT_SLUG_BY_ID.set(entryId, cleanSlug);
  if (entry.title) PROJECT_SLUG_BY_TITLE.set(entry.title.trim().toLowerCase(), cleanSlug);
}

function resolveProjectSlug(project: ProjectFeatureItemData): string {
  const rawSlug = (project.slug || '')
    .replace(/^\/?portfolio\/?/i, '')
    .replace(/^\/+|\/+$/g, '');
  if (rawSlug) {
    const matched = PROJECT_SLUG_BY_SLUG.get(rawSlug.toLowerCase());
    if (matched) return matched;
  }
  if (project._ref) {
    const byId = PROJECT_SLUG_BY_ID.get(project._ref);
    if (byId) return byId;
  }
  const byTitle = PROJECT_SLUG_BY_TITLE.get((project.title || '').trim().toLowerCase());
  if (byTitle) return byTitle;
  return rawSlug;
}

export interface ProjectFeatureSectionProps {
  heading: string;
  includeInterior?: boolean;
  projects: ProjectFeatureItemData[];
}

interface ProjectCurtainItemProps {
  project: ProjectFeatureItemData;
  index: number;
  total: number;
  includeInterior?: boolean;
}

const ProjectCurtainItem: React.FC<ProjectCurtainItemProps> = ({
  project,
  index,
  total,
  includeInterior = false,
}) => {
  const itemRef = useRef<HTMLAnchorElement>(null);
  const { locale } = useLocale();
  const isVi = locale === 'vi';

  // Parallax độc lập cho từng ảnh dự án
  const { scrollYProgress } = useScroll({
    target: itemRef,
    offset: ['start end', 'end start'],
  });

  const y = useTransform(scrollYProgress, [0, 1], ['-10%', '10%']);

  const resolvedSlug = resolveProjectSlug(project);
  const targetHref = resolvedSlug ? `/portfolio/${resolvedSlug}` : '/portfolio';

  const handleProjectClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    if (typeof window === 'undefined') return;
    window.history.pushState({}, '', targetHref);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  // Tính toán class vị trí rèm dính trên Desktop (lg:)
  const isFirst = index === 0;
  const isLast = index === total - 1;

  let desktopCurtainClass = '';
  if (total === 1) {
    desktopCurtainClass = 'lg:top-0 lg:h-[200vh]';
  } else if (isFirst) {
    desktopCurtainClass = 'lg:top-0 lg:h-[200vh]';
  } else if (isLast) {
    desktopCurtainClass = 'lg:-top-[100vh] lg:h-[200vh]';
  } else {
    desktopCurtainClass = 'lg:-top-[100vh] lg:h-[300vh]';
  }

  return (
    <a
      ref={itemRef}
      href={targetHref}
      onClick={handleProjectClick}
      className="relative block w-full h-[85vh] lg:h-[100vh] [overflow:clip] bg-[#1E1414] select-none cursor-pointer no-underline"
    >
      {/* Ảnh nền Parallax tràn 120% chiều cao */}
      <motion.img
        src={`${project.image}?w=1600&q=85&auto=format`}
        alt={project.title}
        style={{ y }}
        className="absolute -top-[10%] left-0 w-full h-[120%] object-cover will-change-transform pointer-events-none select-none"
        decoding="async"
        loading="lazy"
      />

      {/* Lớp phủ tối tăng tương phản cho chữ */}
      <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-black/50 via-black/25 to-black/15" />

      {/* Khung nội dung Rèm dính (Curtain wipe wrapper) */}
      <div
        className={`absolute left-0 right-0 z-[2] inset-0 h-full lg:inset-auto lg:left-0 lg:right-0 pointer-events-none ${desktopCurtainClass}`}
      >
        {/* Khối chữ dính bên trong */}
        <div className="h-full lg:h-[100vh] lg:sticky lg:top-0 flex flex-col lg:flex-row justify-end lg:justify-between items-start lg:items-center gap-6 px-6 py-12 lg:px-[clamp(3rem,6vw,7rem)] box-border">
          {/* Bên trái: Tiêu đề h2 + Tags */}
          <div className="info-wrapper max-w-[560px] flex flex-col gap-5 pointer-events-auto">
            <h2 className="font-serif font-normal text-[#FFFDF6] text-[clamp(2.375rem,3.2vw+1.6rem,4.5rem)] leading-[1.02] tracking-[-0.025em] [text-wrap:balance]">
              {project.title}
            </h2>

            <div className="tag-wrapper flex flex-wrap gap-2">
              {project.tags.map((tag, tIdx) => (
                <span
                  key={tIdx}
                  className="px-3.5 py-1.5 rounded-full text-[12px] leading-[1.4] text-[#FFFDF6] bg-[#1E1414]/45 backdrop-blur-md border border-[#534E4A] font-sans"
                >
                  {isVi ? translateCatalogTagVi(tag) : tag}
                </span>
              ))}
            </div>
          </div>

          {/* Bên phải: Khung ảnh nội thất nổi 16/9 (nếu có và được bật) */}
          {includeInterior && project.interiorImage && (
            <div className="w-full lg:w-[42vw] max-w-[560px] aspect-video rounded-[16px] overflow-hidden shadow-2xl shrink-0 pointer-events-auto">
              <img
                src={`${project.interiorImage}?w=1200&q=85&auto=format`}
                alt={isVi ? `Nội thất ${project.title}` : `${project.title} interior`}
                className="w-full h-full object-cover"
                decoding="async"
                loading="lazy"
              />
            </div>
          )}
        </div>
      </div>
    </a>
  );
};

export const ProjectFeatureSection: React.FC<ProjectFeatureSectionProps> = ({
  heading,
  includeInterior = false,
  projects,
}) => {
  if (!projects || projects.length === 0) return null;

  return (
    <section className="relative z-0 pt-14 md:pt-20 pb-14 md:pb-[5.25rem] bg-[#FAF7ED]">
      {/* Tiêu đề section */}
      <h3 className="max-w-[820px] mx-auto px-6 text-center font-serif font-normal text-[#0C310A] text-[clamp(1.75rem,2.63vw+1.13rem,3.5rem)] leading-[1.1] tracking-[-0.03em] mb-10 md:mb-14">
        {heading}
      </h3>

      {/* Danh sách các dự án rèm trượt tràn viền */}
      <div className="w-full flex flex-col">
        {projects.map((project, index) => (
          <ProjectCurtainItem
            key={project.slug || `${project.title}-${index}`}
            project={project}
            index={index}
            total={projects.length}
            includeInterior={includeInterior}
          />
        ))}
      </div>
    </section>
  );
};

export default ProjectFeatureSection;
