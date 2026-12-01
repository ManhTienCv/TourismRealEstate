import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { HutsButton } from '../components/common/HutsButton';

interface AuthUser {
  email: string;
  fullName: string;
  plan?: string;
  loggedInAt?: string;
}

interface PlannerStandardOption {
  slug: string;
  title: string;
  baseBeds: number;
  bathsLabel: string;
  baseSqft: number;
  baseCostLow: number;
  baseCostHigh: number;
  coverImg: string;
  axonImg: string;
  tagline: string;
}

interface PlannerAddon {
  id: string;
  label: string;
  extraSqft: number;
  extraCost: number;
  detail: string;
}

const AUTH_STORAGE_KEY = 'tie_auth_user';
const AUTH_EVENT = 'tie-auth-change';
const PLANNER_DRAFT_KEY = 'tie_space_planner_draft';

const PLANNER_STANDARDS: PlannerStandardOption[] = [
  {
    slug: 'adu',
    title: 'ADU',
    baseBeds: 1,
    bathsLabel: '1 Bath',
    baseSqft: 480,
    baseCostLow: 185000,
    baseCostHigh: 245000,
    coverImg: '/standards/covers/adu.jpg',
    axonImg: '/standards/axonometric/adu.png',
    tagline: 'Compact studio & guest dwelling for flexible backyard or phase-1 rural living.',
  },
  {
    slug: 'small-bar',
    title: 'Small Bar',
    baseBeds: 1,
    bathsLabel: '1 Bath',
    baseSqft: 820,
    baseCostLow: 310000,
    baseCostHigh: 395000,
    coverImg: '/standards/covers/small-bar.jpg',
    axonImg: '/standards/axonometric/small-bar.jpg',
    tagline: 'Linear cabin essentials with clean sightlines and tight structural efficiency.',
  },
  {
    slug: 'medium-bar',
    title: 'Medium Bar',
    baseBeds: 2,
    bathsLabel: '1.5 Bath',
    baseSqft: 1240,
    baseCostLow: 440000,
    baseCostHigh: 560000,
    coverImg: '/standards/covers/medium-bar.jpg',
    axonImg: '/standards/axonometric/medium-bar.jpg',
    tagline: 'Balanced 2.5-bedroom footprint built for weekend retreats or starter living.',
  },
  {
    slug: 'big-bar',
    title: 'Big Bar',
    baseBeds: 3,
    bathsLabel: '2 Bath',
    baseSqft: 1480,
    baseCostLow: 525000,
    baseCostHigh: 665000,
    coverImg: '/standards/covers/big-bar.jpg',
    axonImg: '/standards/axonometric/big-bar.jpg',
    tagline: 'Generous single-bar volume with private primary suite and open gathering hall.',
  },
  {
    slug: 'small-l',
    title: 'Small L',
    baseBeds: 2,
    bathsLabel: '1.5 Bath',
    baseSqft: 1360,
    baseCostLow: 490000,
    baseCostHigh: 620000,
    coverImg: '/standards/covers/small-l.jpg',
    axonImg: '/standards/axonometric/small-l.jpg',
    tagline: 'Dual-wing L-plan framing a sheltered courtyard deck and quiet bedroom wing.',
  },
  {
    slug: 'big-l',
    title: 'Big L',
    baseBeds: 3,
    bathsLabel: '2.5 Bath',
    baseSqft: 1860,
    baseCostLow: 650000,
    baseCostHigh: 820000,
    coverImg: '/standards/covers/big-l.jpg',
    axonImg: '/standards/axonometric/big-l.jpg',
    tagline: 'Our largest Standard footprint with expansive kitchen, dining, and primary wing.',
  },
  {
    slug: 'dogtrot',
    title: 'Dogtrot',
    baseBeds: 2,
    bathsLabel: '1.5 Bath',
    baseSqft: 1520,
    baseCostLow: 540000,
    baseCostHigh: 685000,
    coverImg: '/standards/covers/dogtrot.png',
    axonImg: '/standards/axonometric/dogtrot.jpg',
    tagline: 'Covered central breezeway separating social living from private sleeping quarters.',
  },
  {
    slug: 'village',
    title: 'Village',
    baseBeds: 3,
    bathsLabel: '2.5 Bath',
    baseSqft: 1980,
    baseCostLow: 710000,
    baseCostHigh: 900000,
    coverImg: '/standards/covers/village.jpg',
    axonImg: '/standards/axonometric/village.jpg',
    tagline: 'Clustered multi-pavilion layout ideal for compounds and shared family retreats.',
  },
];

const PLANNER_ADDONS: PlannerAddon[] = [
  {
    id: 'mudroom',
    label: 'Add Mudroom',
    extraSqft: 120,
    extraCost: 32000,
    detail: 'Bench storage, boot wash, and weatherproof entry lock',
  },
  {
    id: 'screened-porch',
    label: 'Screened Porch',
    extraSqft: 240,
    extraCost: 42000,
    detail: 'Three-season dining & lounging deck tied into main roofline',
  },
  {
    id: 'home-office-loft',
    label: 'Home Office Loft',
    extraSqft: 260,
    extraCost: 58000,
    detail: 'Acoustically separated studio workspace overlooking living hall',
  },
  {
    id: 'sauna-deck',
    label: 'Sauna Deck',
    extraSqft: 150,
    extraCost: 36000,
    detail: 'Cedar barrel/cabin sauna integrated with cold-plunge patio',
  },
  {
    id: 'solar-ready',
    label: 'Solar Ready',
    extraSqft: 0,
    extraCost: 14000,
    detail: 'Pre-wired conduit, EV charger subpanel, and battery-ready roof load',
  },
];

const BEDROOM_OPTIONS = ['Studio / 1 Bed', '2 Beds', '3 Beds', '4+ Beds'] as const;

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

function navigateSpa(targetPath: string, replace = false): void {
  if (typeof window === 'undefined') return;
  if (replace) {
    window.history.replaceState({}, '', targetPath);
  } else {
    window.history.pushState({}, '', targetPath);
  }
  window.dispatchEvent(new PopStateEvent('popstate'));
}

function formatUsdCompact(amount: number): string {
  return `$${Math.round(amount / 1000)}K`;
}

export const SpacePlannerPage: React.FC = () => {
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => readAuthUser());
  const [selectedSlug, setSelectedSlug] = useState<string>('medium-bar');
  const [previewMode, setPreviewMode] = useState<'axon' | 'cover'>('axon');
  const [selectedBedrooms, setSelectedBedrooms] = useState<string>('2 Beds');
  const [selectedAddons, setSelectedAddons] = useState<string[]>(['mudroom', 'screened-porch']);
  const [changeNotes, setChangeNotes] = useState('');

  useEffect(() => {
    document.title = 'Space Planner — TIE Tools';
  }, []);

  useEffect(() => {
    const syncAuth = () => setAuthUser(readAuthUser());
    window.addEventListener(AUTH_EVENT, syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener(AUTH_EVENT, syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  // Tự chuyển hướng sang /auth/register?return_to=%2Fspace-planner nếu chưa đăng nhập
  useEffect(() => {
    if (!authUser) {
      navigateSpa('/auth/register?return_to=%2Fspace-planner', true);
    }
  }, [authUser]);

  const activeStandard = useMemo(
    () =>
      PLANNER_STANDARDS.find((item) => item.slug === selectedSlug) || PLANNER_STANDARDS[2],
    [selectedSlug]
  );

  const handleSelectStandard = (std: PlannerStandardOption) => {
    setSelectedSlug(std.slug);
    if (std.baseBeds <= 1) setSelectedBedrooms('Studio / 1 Bed');
    else if (std.baseBeds === 2) setSelectedBedrooms('2 Beds');
    else setSelectedBedrooms('3 Beds');
  };

  const toggleAddon = (addonId: string) => {
    setSelectedAddons((prev) =>
      prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId]
    );
  };

  const { totalSqft, estLow, estHigh, activeAddonObjects } = useMemo(() => {
    const activeObjs = PLANNER_ADDONS.filter((a) => selectedAddons.includes(a.id));
    const extraSqft = activeObjs.reduce((sum, a) => sum + a.extraSqft, 0);
    const extraCost = activeObjs.reduce((sum, a) => sum + a.extraCost, 0);
    return {
      totalSqft: activeStandard.baseSqft + extraSqft,
      estLow: activeStandard.baseCostLow + extraCost,
      estHigh: activeStandard.baseCostHigh + extraCost,
      activeAddonObjects: activeObjs,
    };
  }, [activeStandard, selectedAddons]);

  const handleSpaLink = useCallback(
    (e: React.MouseEvent, targetPath: string) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }
      e.preventDefault();
      navigateSpa(targetPath);
    },
    []
  );

  const handleSignOut = () => {
    try {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new Event(AUTH_EVENT));
    navigateSpa('/tools');
  };

  const handleContinueOnboarding = (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    try {
      window.sessionStorage.setItem(
        PLANNER_DRAFT_KEY,
        JSON.stringify({
          standardSlug: activeStandard.slug,
          standardTitle: activeStandard.title,
          bedrooms: selectedBedrooms,
          addons: activeAddonObjects.map((a) => a.label),
          estimatedSqft: totalSqft,
          notes: changeNotes.trim(),
          savedAt: new Date().toISOString(),
        })
      );
    } catch {
      // Ignore storage errors
    }
    navigateSpa(`/get-started?standard=${encodeURIComponent(activeStandard.slug)}`);
  };

  if (!authUser) {
    return <div className="min-h-screen bg-[#FAF7ED]" />;
  }

  return (
    <div className="min-h-screen bg-[#FAF7ED] text-[#1E1414] font-sans selection:bg-[#CBE282] selection:text-[#0C310A]">
      {/* Header riêng cho TIE Space Planner */}
      <header className="border-b border-[#D0D4C8] bg-[#FAF7ED]/95 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-[1320px] mx-auto px-6 md:px-12 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <a
              href="/"
              onClick={(e) => handleSpaLink(e, '/')}
              className="inline-flex items-baseline no-underline"
            >
              <span className="font-sans font-black text-[20px] tracking-tight text-[#1E1414]">
                TIE
              </span>
              <span className="font-serif font-normal text-[21px] text-[#0C310A] ml-1.5">
                Space Planner
              </span>
            </a>

            <div className="hidden sm:flex items-center gap-5 text-[13.5px]">
              <a
                href="/tools"
                onClick={(e) => handleSpaLink(e, '/tools')}
                className="text-[#664A42] hover:text-[#0C310A] transition-colors no-underline"
              >
                TIE Tools
              </a>
              <a
                href="/"
                onClick={(e) => handleSpaLink(e, '/')}
                className="text-[#664A42] hover:text-[#0C310A] transition-colors no-underline"
              >
                TIE.com
              </a>
            </div>
          </div>

          <div className="flex items-center gap-3 text-[13.5px]">
            <span className="px-3.5 py-1.5 rounded-full bg-[#FFFDF6] border border-[#D0D4C8] text-[#0C310A] max-w-[200px] truncate">
              {authUser.email}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="text-[#664A42] hover:text-[#0C310A] underline underline-offset-4 cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1320px] mx-auto px-6 md:px-12 py-10 md:py-14">
        <div className="max-w-[740px] mb-10">
          <span className="text-[13.5px] font-medium text-[#57772E]">
            Signed in as {authUser.fullName || authUser.email} · {authUser.plan || 'Free Trial'}
          </span>
          <h1 className="huts-h2 text-[#0C310A] mt-2">
            Start from a proven layout, then tell us what you&apos;d change.
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_0.9fr] gap-10 items-start">
          {/* Cột trái: 3 bước cấu hình */}
          <div className="space-y-10">
            {/* Bước 1: Chọn 1 trong 8 TIE Standards */}
            <section>
              <div className="flex items-baseline justify-between mb-4">
                <h2 className="huts-h5 text-[#0C310A]">1. Choose a base TIE Standard</h2>
                <span className="text-[13px] text-[#664A42]">8 proven layouts</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                {PLANNER_STANDARDS.map((std) => {
                  const isSelected = std.slug === activeStandard.slug;
                  return (
                    <button
                      key={std.slug}
                      type="button"
                      onClick={() => handleSelectStandard(std)}
                      aria-pressed={isSelected}
                      className={`group rounded-[16px] border p-2.5 text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#FFFDF6] border-[#57772E] ring-1 ring-[#57772E]'
                          : 'bg-[#FFFDF6]/70 border-[#D0D4C8] hover:border-[#57772E]/60'
                      }`}
                    >
                      <div className="aspect-[4/3] rounded-[11px] overflow-hidden bg-[#EAE6DC] mb-2.5">
                        <img
                          src={std.coverImg}
                          alt={std.title}
                          loading="lazy"
                          className="w-full h-full object-cover block"
                        />
                      </div>
                      <div className="font-serif text-[16px] text-[#0C310A] leading-tight">
                        {std.title}
                      </div>
                      <div className="text-[12px] text-[#664A42] mt-0.5">
                        {std.baseSqft.toLocaleString()} sqft
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Bước 2: Số phòng ngủ & Tùy biến không gian */}
            <section className="bg-[#FFFDF6] border border-[#D0D4C8] rounded-[20px] p-6 md:p-7 space-y-6">
              <div>
                <h2 className="huts-h5 text-[#0C310A] mb-3">2. Target bedroom count</h2>
                <div className="flex flex-wrap gap-2.5">
                  {BEDROOM_OPTIONS.map((option) => {
                    const active = selectedBedrooms === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelectedBedrooms(option)}
                        className={`px-4 py-2 rounded-full text-[13.5px] border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#0C310A] text-[#FAF7ED] border-[#0C310A]'
                            : 'bg-[#FAF7ED] text-[#1E1414] border-[#D0D4C8] hover:border-[#57772E]'
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-5 border-t border-[#D0D4C8]">
                <h2 className="huts-h5 text-[#0C310A] mb-3">
                  3. Select architectural add-ons
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {PLANNER_ADDONS.map((addon) => {
                    const checked = selectedAddons.includes(addon.id);
                    return (
                      <button
                        key={addon.id}
                        type="button"
                        aria-pressed={checked}
                        onClick={() => toggleAddon(addon.id)}
                        className={`rounded-[14px] border p-4 text-left transition-colors cursor-pointer ${
                          checked
                            ? 'bg-[#EDF4D4]/75 border-[#57772E]'
                            : 'bg-[#FAF7ED] border-[#D0D4C8] hover:border-[#57772E]/70'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-[14.5px] text-[#0C310A]">
                            {addon.label}
                          </span>
                          <span className="text-[12px] text-[#57772E] font-medium">
                            {addon.extraSqft > 0 ? `+${addon.extraSqft} sqft` : 'Net-Zero'}
                          </span>
                        </div>
                        <p className="text-[12.5px] text-[#664A42] mt-1 leading-[1.45]">
                          {addon.detail}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-5 border-t border-[#D0D4C8]">
                <label
                  htmlFor="space-planner-notes"
                  className="block huts-h5 text-[#0C310A] mb-2"
                >
                  4. Tell us what you&apos;d change
                </label>
                <textarea
                  id="space-planner-notes"
                  rows={4}
                  value={changeNotes}
                  onChange={(e) => setChangeNotes(e.target.value)}
                  placeholder="E.g. Flip the kitchen to face south views, enlarge the primary closet, add a wood stove alcove..."
                  className="w-full rounded-[16px] bg-[#FAF7ED] border border-[#D0D4C8] focus:border-[#57772E] px-4 py-3 text-[14.5px] text-[#1E1414] placeholder:text-[#664A42]/60 outline-none resize-y"
                />
              </div>
            </section>
          </div>

          {/* Cột phải: Bảng tóm tắt cấu hình trực tiếp */}
          <aside className="lg:sticky lg:top-24 bg-[#FFFDF6] border border-[#D0D4C8] rounded-[24px] p-6 md:p-8 shadow-sm">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <span className="text-[12px] uppercase tracking-[0.08em] text-[#57772E] font-medium">
                  Active Layout
                </span>
                <h2 className="huts-h4 text-[#0C310A]">{activeStandard.title}</h2>
              </div>

              <div className="inline-flex rounded-full bg-[#FAF7ED] border border-[#D0D4C8] p-1 text-[12px]">
                <button
                  type="button"
                  onClick={() => setPreviewMode('axon')}
                  className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                    previewMode === 'axon'
                      ? 'bg-[#0C310A] text-[#FAF7ED]'
                      : 'text-[#664A42] hover:text-[#0C310A]'
                  }`}
                >
                  3D Plan
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('cover')}
                  className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                    previewMode === 'cover'
                      ? 'bg-[#0C310A] text-[#FAF7ED]'
                      : 'text-[#664A42] hover:text-[#0C310A]'
                  }`}
                >
                  Exterior
                </button>
              </div>
            </div>

            <div className="aspect-[16/11] rounded-[16px] overflow-hidden border border-[#D0D4C8] bg-white mb-5 flex items-center justify-center">
              <img
                src={previewMode === 'axon' ? activeStandard.axonImg : activeStandard.coverImg}
                alt={`${activeStandard.title} preview`}
                className={
                  previewMode === 'axon'
                    ? 'w-full h-full object-contain p-4'
                    : 'w-full h-full object-cover'
                }
              />
            </div>

            <p className="text-[14px] text-[#664A42] leading-[1.55] mb-5">
              {activeStandard.tagline}
            </p>

            <div className="grid grid-cols-2 gap-3 py-4 border-y border-[#D0D4C8] mb-5">
              <div>
                <span className="block text-[12px] text-[#664A42]">Estimated Area</span>
                <span className="font-serif text-[24px] text-[#0C310A]">
                  {totalSqft.toLocaleString()} sqft
                </span>
              </div>
              <div>
                <span className="block text-[12px] text-[#664A42]">Target Build Range</span>
                <span className="font-serif text-[24px] text-[#0C310A]">
                  {formatUsdCompact(estLow)}–{formatUsdCompact(estHigh)}
                </span>
              </div>
            </div>

            <div className="mb-6">
              <div className="text-[12.5px] font-medium text-[#0C310A] mb-2">
                Selected Specifications
              </div>
              <div className="flex flex-wrap gap-1.5">
                <span className="px-3 py-1 rounded-full text-[12px] bg-[#FAF7ED] border border-[#D0D4C8] text-[#1E1414]">
                  {selectedBedrooms}
                </span>
                <span className="px-3 py-1 rounded-full text-[12px] bg-[#FAF7ED] border border-[#D0D4C8] text-[#1E1414]">
                  {activeStandard.bathsLabel}
                </span>
                {activeAddonObjects.map((addon) => (
                  <span
                    key={addon.id}
                    className="px-3 py-1 rounded-full text-[12px] bg-[#CBE282]/45 border border-[#57772E]/30 text-[#0C310A]"
                  >
                    {addon.label}
                  </span>
                ))}
              </div>
            </div>

            <HutsButton
              variant="primary"
              withArrow
              href={`/get-started?standard=${encodeURIComponent(activeStandard.slug)}`}
              onClick={handleContinueOnboarding}
              className="w-full justify-center"
            >
              Continue to Project Onboarding
            </HutsButton>
          </aside>
        </div>
      </main>
    </div>
  );
};

export default SpacePlannerPage;
