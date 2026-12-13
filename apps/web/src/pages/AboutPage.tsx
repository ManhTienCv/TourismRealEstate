import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import corePagesRaw from '../data/corePagesData.json';
import { PreFooterBanner } from '../components/home/PreFooterBanner';
import { Footer } from '../components/common/Footer';
import { getLenis } from '../utils/smoothScroll';
import { useLocale } from '../i18n';
import { ABOUT_PAGE_VI } from '../i18n/aboutLegalVi';

interface PortableSpan {
  _type?: string;
  marks?: string[];
  text?: string;
}

interface PortableBlock {
  _type?: string;
  style?: string;
  children?: PortableSpan[];
}

interface AboutPageHeaderModule {
  _type: 'pageHeader';
  blockText?: PortableBlock[];
  illo?: { asset?: { url?: string } };
  wArrow?: boolean;
}

interface AboutTextBlockModule {
  _type: 'textBlock';
  blockText?: PortableBlock[];
}

interface AboutTeamGridModule {
  _type: 'teamGrid';
  headline?: string;
}

interface AboutListItem {
  blockText?: PortableBlock[];
}

interface AboutListModule {
  _type: 'list';
  listType?: string;
  blockText?: PortableBlock[];
  items?: AboutListItem[];
}

type AboutPageModule =
  | AboutPageHeaderModule
  | AboutTextBlockModule
  | AboutTeamGridModule
  | AboutListModule
  | { _type: string };

interface TeamMember {
  id: string;
  name: string;
  position: string;
  orderRank?: string;
  slug?: string;
  imageUrl?: string;
  blockText?: PortableBlock[];
}

interface CorePagesAboutDataset {
  about: {
    title?: string;
    pageModules?: AboutPageModule[];
  };
  team: TeamMember[];
}

const corePagesData = corePagesRaw as unknown as CorePagesAboutDataset;

function getBlockPlainText(block?: PortableBlock): string {
  if (!block || !Array.isArray(block.children)) return '';
  return block.children.map((span) => span.text || '').join('').trim();
}

function buildPortraitUrl(url: string | undefined, width = 720): string {
  if (!url) return '';
  if (!url.includes('cdn.sanity.io') || /\.svg(?:\?.*)?$/i.test(url)) {
    return url;
  }
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}w=${width}&q=85&auto=format`;
}

export const AboutPage: React.FC = () => {
  const { locale } = useLocale();
  const isVi = locale === 'vi';
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);

  useEffect(() => {
    document.title = isVi ? ABOUT_PAGE_VI.pageTitle : 'About Us — TIE';
  }, [isVi]);

  // Khóa cuộn nền + đóng modal tiểu sử khi nhấn phím Escape, dọn sạch trong cleanup
  useEffect(() => {
    if (!selectedMemberId) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const lenis = getLenis();
    lenis?.stop();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedMemberId(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      lenis?.start();
    };
  }, [selectedMemberId]);

  const {
    heroHeadline,
    heroIlloUrl,
    showHeroArrow,
    whyTitle,
    whyParagraphs,
    teamHeadline,
    beliefsHeadline,
    beliefsItems,
  } = useMemo(() => {
    const modules = corePagesData.about?.pageModules || [];

    const headerMod = modules.find(
      (m): m is AboutPageHeaderModule => m._type === 'pageHeader'
    );
    const textMod = modules.find(
      (m): m is AboutTextBlockModule => m._type === 'textBlock'
    );
    const teamMod = modules.find(
      (m): m is AboutTeamGridModule => m._type === 'teamGrid'
    );
    const listMod = modules.find(
      (m): m is AboutListModule => m._type === 'list'
    );

    const headerBlocks = headerMod?.blockText || [];
    const h1Block =
      headerBlocks.find((b) => b.style === 'h1') || headerBlocks[0];

    const textBlocks = textMod?.blockText || [];
    const titleBlock = textBlocks.find((b) => b.style === 'h4');
    const paragraphs = textBlocks
      .filter((b) => b !== titleBlock)
      .map((b) => getBlockPlainText(b))
      .filter(Boolean);

    const listTitleBlock = (listMod?.blockText || [])[0];
    const items = (listMod?.items || [])
      .map((entry) => {
        const blocks = entry.blockText || [];
        const itemHeading = blocks.find((b) => b.style === 'h5') || blocks[0];
        const itemBodyBlocks = blocks
          .filter((b) => b !== itemHeading)
          .map((b) => getBlockPlainText(b))
          .filter(Boolean);
        return {
          title: getBlockPlainText(itemHeading),
          body: itemBodyBlocks.join(' '),
        };
      })
      .filter((item) => item.title || item.body);

    return {
      heroHeadline: isVi ? ABOUT_PAGE_VI.heroHeadline : getBlockPlainText(h1Block),
      heroIlloUrl: headerMod?.illo?.asset?.url || '',
      showHeroArrow: Boolean(headerMod?.wArrow),
      whyTitle: isVi
        ? ABOUT_PAGE_VI.whyTitle
        : getBlockPlainText(titleBlock) || 'Why Does TIE Exist?',
      whyParagraphs: isVi ? ABOUT_PAGE_VI.whyParagraphs : paragraphs,
      teamHeadline: isVi
        ? ABOUT_PAGE_VI.teamHeadline
        : teamMod?.headline || 'Senior Team',
      beliefsHeadline: isVi
        ? ABOUT_PAGE_VI.beliefsHeadline
        : getBlockPlainText(listTitleBlock) || 'What We Believe',
      beliefsItems: isVi ? ABOUT_PAGE_VI.beliefsItems : items,
    };
  }, [isVi]);

  const teamMembers = useMemo(
    () =>
      (corePagesData.team || []).map((person) => {
        const viEntry = isVi ? ABOUT_PAGE_VI.teamById[person.id] : undefined;
        const rawBio = (person.blockText || [])
          .map((block) => getBlockPlainText(block))
          .filter(Boolean);
        return {
          ...person,
          position: viEntry?.position ?? person.position,
          bioParagraphs: viEntry?.bio ?? rawBio,
        };
      }),
    [isVi]
  );

  const selectedMember = useMemo(
    () => (selectedMemberId ? teamMembers.find((m) => m.id === selectedMemberId) ?? null : null),
    [selectedMemberId, teamMembers]
  );

  return (
    <div className="bg-[#FAF7ED] text-[#1E1414] min-h-screen font-sans selection:bg-[#CBE282] selection:text-[#0C310A]">
      {/* Section 1: Hero căn giữa có minh họa & mũi tên dẫn cuộn */}
      <section className="page-header page-header-centered w-illo w-arrow relative min-h-[82dvh] pt-[clamp(7.5rem,6rem+4vw,10rem)] pb-[clamp(6rem,5rem+3vw,8.5rem)] px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] flex flex-col items-center justify-center text-center">
        {heroIlloUrl && (
          <figure className="w-[clamp(12rem,9rem+10vw,20rem)] mb-8 m-0">
            <img
              src={heroIlloUrl}
              alt="TIE Team"
              className="w-full h-auto block select-none pointer-events-none"
              draggable={false}
            />
          </figure>
        )}

        <h1 className="font-serif font-normal text-[clamp(2.25rem,4.2vw,4.5rem)] leading-[1.08] tracking-[-0.03em] max-w-[920px] mx-auto text-[#0C310A]">
          {heroHeadline}
        </h1>

        {showHeroArrow && (
          <div
            aria-hidden="true"
            className="mt-10 md:mt-14 flex justify-center pointer-events-none select-none"
          >
            <svg
              viewBox="0 0 36 96"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="max-h-[6rem] h-[clamp(4.25rem,3.5rem+2vw,6rem)] w-auto"
            >
              <path
                d="M19.5 3C18.1 24.5 17.2 48.2 18.4 72.5C18.7 79.4 18.6 85.2 18.2 90.5"
                stroke="#57772E"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
              <path
                d="M9.5 80.5C13.2 83.2 16.4 87.3 18.2 92.2C20.2 87.4 23.6 83.5 27.6 80.8"
                stroke="#57772E"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        )}
      </section>

      {/* Section 2: Khối văn bản "Why Does TIE Exist?" */}
      <section className="text-block py-[clamp(3.5rem,2.5rem+3vw,5.5rem)] px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)]">
        <div className="max-w-[780px] min-[940px]:ml-[8.33%]">
          <h4 className="huts-h4 text-[#0C310A] mb-6">{whyTitle}</h4>
          {whyParagraphs.map((para, idx) => (
            <p
              key={idx}
              className="huts-p mb-5 leading-[1.7] text-[#664A42] last:mb-0"
            >
              {para}
            </p>
          ))}
        </div>
      </section>

      {/* Section 3: Lưới đội ngũ "Senior Team" */}
      <section className="team-grid py-[clamp(3.5rem,2.5rem+3vw,5.5rem)] px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)]">
        <h3 className="huts-h3 text-[#0C310A] mb-[clamp(2rem,1.5rem+2vw,3.5rem)]">
          {teamHeadline}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-[clamp(1rem,0.823944rem+0.751174vw,1.5rem)] gap-y-10">
          {teamMembers.map((person) => (
            <button
              key={person.id}
              type="button"
              onClick={() => setSelectedMemberId(person.id)}
              className="group text-left flex flex-col gap-y-4 cursor-pointer"
            >
              <figure className="w-full aspect-square rounded-[clamp(16px,13.1831px+0.751174vw,24px)] group-hover:rounded-[calc(1.5*clamp(16px,13.1831px+0.751174vw,24px))] [overflow:clip] bg-[#E9E4D4] transition-[border-radius,filter] duration-400 group-hover:brightness-[0.88] m-0">
                {person.imageUrl && (
                  <img
                    src={buildPortraitUrl(person.imageUrl, 720)}
                    alt={person.name}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover block"
                  />
                )}
              </figure>
              <h5 className="huts-h5 text-[#0C310A] group-hover:!text-[#57772E] transition-colors">
                {person.name}
              </h5>
              <p className="huts-p text-[#664A42] -mt-2">{person.position}</p>
              <span className="text-[13px] text-[#57772E] inline-flex items-center gap-1.5">
                {isVi ? ABOUT_PAGE_VI.readBioLabel : 'Read bio'}{' '}
                <span
                  aria-hidden="true"
                  className="transition-transform duration-200 group-hover:translate-x-0.5"
                >
                  →
                </span>
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Section 4: Danh sách đánh số "What We Believe" */}
      <section className="list py-[clamp(3.5rem,2.5rem+3vw,5.5rem)] px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)]">
        <div className="grid grid-cols-1 min-[940px]:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] gap-10 min-[940px]:gap-16 items-start">
          <div>
            <h3 className="huts-h3 text-[#0C310A]">{beliefsHeadline}</h3>
          </div>

          <div>
            {beliefsItems.map((item, idx) => (
              <div
                key={idx}
                className="border-t border-[#D0D4C8] last:border-b py-7 grid grid-cols-[3rem_1fr] gap-x-6 items-start"
              >
                <span className="font-serif text-[22px] text-[#57772E] leading-[1.2]">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div>
                  <h5 className="huts-h5 text-[#0C310A] mb-3">{item.title}</h5>
                  <p className="huts-p text-[#664A42]">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Modal tiểu sử chi tiết thành viên Senior Team */}
      <AnimatePresence>
        {selectedMember && (
          <motion.div
            key={selectedMember.id}
            role="dialog"
            aria-modal="true"
            aria-labelledby="team-bio-modal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.33, 1, 0.68, 1] }}
            onClick={() => setSelectedMemberId(null)}
            className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-6 bg-[#1E1414]/60 backdrop-blur-[10px]"
          >
            <motion.div
              data-lenis-prevent
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.98 }}
              transition={{ duration: 0.28, ease: [0.33, 1, 0.68, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative bg-[#FFFDF6] border border-[#D0D4C8] rounded-[24px] max-w-[740px] w-full max-h-[85dvh] overflow-y-auto p-6 md:p-10 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setSelectedMemberId(null)}
                aria-label={isVi ? ABOUT_PAGE_VI.closeBioAria : 'Close biography'}
                className="absolute top-5 right-5 w-10 h-10 rounded-full border border-[#D0D4C8] bg-[#FAF7ED] text-[#0C310A] hover:border-[#57772E] hover:text-[#57772E] transition-colors flex items-center justify-center text-[22px] leading-none cursor-pointer"
              >
                ×
              </button>

              <div className="flex flex-col sm:flex-row sm:items-center gap-5 pr-10 mb-7">
                {selectedMember.imageUrl && (
                  <figure className="w-20 h-20 sm:w-24 sm:h-24 rounded-[20px] [overflow:clip] bg-[#E9E4D4] shrink-0 m-0">
                    <img
                      src={buildPortraitUrl(selectedMember.imageUrl, 360)}
                      alt={selectedMember.name}
                      className="w-full h-full object-cover block"
                    />
                  </figure>
                )}
                <div>
                  <h4
                    id="team-bio-modal-title"
                    className="huts-h4 text-[#0C310A]"
                  >
                    {selectedMember.name}
                  </h4>
                  <p className="huts-p text-[#57772E] mt-1">
                    {selectedMember.position}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {selectedMember.bioParagraphs.map((para, idx) => (
                  <p
                    key={idx}
                    className="huts-p leading-[1.72] text-[#664A42]"
                  >
                    {para}
                  </p>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cuối trang chuẩn HUTS */}
      <div className="relative z-20">
        <PreFooterBanner />
        <Footer hasPreFooter />
      </div>
    </div>
  );
};

export default AboutPage;
