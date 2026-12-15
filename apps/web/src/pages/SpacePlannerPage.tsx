import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ApiHttpError,
  SpacePlanItem,
  StoredAuthUser,
  apiClient,
  clearAuthTokens,
  getStoredAuthUser,
  hasAuthTokens,
} from '../api/client';
import { HutsButton } from '../components/common/HutsButton';
import {
  BEDROOM_LABELS_VI,
  formatMoneyRange,
  getExchangeRateNote,
  LocaleCurrencySwitcher,
  SPACE_PLANNER_ADDONS_VI,
  SPACE_PLANNER_STANDARDS_VI,
  useLocale,
} from '../i18n';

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

function bedroomOptionToNumeric(option: string, fallback: number): number {
  const lower = option.trim().toLowerCase();
  if (lower.includes('studio') || lower.startsWith('1')) return 1;
  if (lower.startsWith('2')) return 2;
  if (lower.startsWith('3')) return 3;
  if (lower.startsWith('4')) return 4;
  const parsed = Number(option);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

function normalizeBedroomOption(raw: string | undefined, baseBeds: number): string {
  const lower = (raw || '').trim().toLowerCase();
  if (lower.includes('studio') || lower === '1' || lower.startsWith('1 ')) {
    return 'Studio / 1 Bed';
  }
  if (lower === '2' || lower.startsWith('2 ')) return '2 Beds';
  if (lower === '3' || lower.startsWith('3 ')) return '3 Beds';
  if (lower.startsWith('4')) return '4+ Beds';
  if (baseBeds <= 1) return 'Studio / 1 Bed';
  if (baseBeds === 2) return '2 Beds';
  return '3 Beds';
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

function readInitialPlannerPrefill(): {
  standardSlug: string;
  planName: string;
  bedrooms: string;
  hasPrefill: boolean;
} {
  if (typeof window === 'undefined') {
    return {
      standardSlug: 'medium-bar',
      planName: 'Medium Bar Concept',
      bedrooms: '2 Beds',
      hasPrefill: false,
    };
  }
  const params = new URLSearchParams(window.location.search);
  const rawStandard = (params.get('standard') || '').trim().toLowerCase().replace(/_/g, '-');
  const rawBeds = (params.get('beds') || '').trim();
  const matchedStd = PLANNER_STANDARDS.find((s) => s.slug === rawStandard);
  const targetStd = matchedStd || PLANNER_STANDARDS[2];
  const hasPrefill = Boolean(matchedStd || rawBeds);
  return {
    standardSlug: targetStd.slug,
    planName: `${targetStd.title} Concept`,
    bedrooms: rawBeds
      ? normalizeBedroomOption(rawBeds, targetStd.baseBeds)
      : normalizeBedroomOption(String(targetStd.baseBeds), targetStd.baseBeds),
    hasPrefill,
  };
}

function getCurrentPlannerReturnTo(): string {
  if (typeof window === 'undefined') return '/space-planner';
  const current = `${window.location.pathname}${window.location.search}`;
  return current.startsWith('/space-planner') ? current : '/space-planner';
}

export const SpacePlannerPage: React.FC = () => {
  const { locale, currency } = useLocale();
  const isVi = locale === 'vi';
  const numLocale = isVi ? 'vi-VN' : 'en-US';
  const initialPrefill = useMemo(() => readInitialPlannerPrefill(), []);
  const [authUser, setAuthUser] = useState<StoredAuthUser | null>(() =>
    hasAuthTokens() ? getStoredAuthUser() : null
  );
  const [isCheckingAuth, setIsCheckingAuth] = useState<boolean>(() => hasAuthTokens());

  const [savedPlans, setSavedPlans] = useState<SpacePlanItem[]>([]);
  const [activePlanId, setActivePlanId] = useState<string | null>(null);
  const [planName, setPlanName] = useState<string>(initialPrefill.planName);
  const [selectedSlug, setSelectedSlug] = useState<string>(initialPrefill.standardSlug);
  const [previewMode, setPreviewMode] = useState<'axon' | 'cover'>('axon');
  const [selectedBedrooms, setSelectedBedrooms] = useState<string>(initialPrefill.bedrooms);
  const [selectedAddons, setSelectedAddons] = useState<string[]>(['mudroom', 'screened-porch']);
  const [changeNotes, setChangeNotes] = useState('');
  const [latitudeInput, setLatitudeInput] = useState('');
  const [longitudeInput, setLongitudeInput] = useState('');

  const [isLoadingPlans, setIsLoadingPlans] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');

  const hydrateFromPlan = useCallback((plan: SpacePlanItem) => {
    const slug = plan.standardPlan?.slug || 'medium-bar';
    const std = PLANNER_STANDARDS.find((s) => s.slug === slug) || PLANNER_STANDARDS[2];
    setActivePlanId(plan.id);
    setPlanName(plan.name || `${std.title} Concept`);
    setSelectedSlug(std.slug);
    setPreviewMode(plan.previewMode === 'cover' ? 'cover' : 'axon');
    setSelectedBedrooms(normalizeBedroomOption(plan.selectedBedrooms, std.baseBeds));
    setSelectedAddons(
      Array.isArray(plan.selectedAddons)
        ? plan.selectedAddons.filter((id) => PLANNER_ADDONS.some((a) => a.id === id))
        : []
    );
    setChangeNotes(plan.changeNotes || '');
    setLatitudeInput(typeof plan.latitude === 'number' ? String(plan.latitude) : '');
    setLongitudeInput(typeof plan.longitude === 'number' ? String(plan.longitude) : '');
    setErrorMessage('');
  }, []);

  const resetToNewDraft = useCallback(() => {
    const std = PLANNER_STANDARDS.find((s) => s.slug === selectedSlug) || PLANNER_STANDARDS[2];
    setActivePlanId(null);
    setPlanName(`${std.title} Concept`);
    setChangeNotes('');
    setLatitudeInput('');
    setLongitudeInput('');
    setStatusMessage('');
    setErrorMessage('');
  }, [selectedSlug]);

  useEffect(() => {
    if (authUser) {
      document.title = isVi
        ? 'Thiết kế Mặt bằng Space Planner — TIE Tools'
        : 'Space Planner — TIE Tools';
    }
  }, [authUser, isVi]);

  useEffect(() => {
    let cancelled = false;

    const verifyAndLoad = async () => {
      const loginRedirect = `/auth/login?return_to=${encodeURIComponent(getCurrentPlannerReturnTo())}`;
      if (!hasAuthTokens()) {
        clearAuthTokens();
        if (!cancelled) {
          setAuthUser(null);
          setIsCheckingAuth(false);
          navigateSpa(loginRedirect, true);
        }
        return;
      }

      setIsCheckingAuth(true);
      try {
        const me = await apiClient.getMe();
        if (cancelled) return;
        setAuthUser({
          id: me.user.id,
          email: me.user.email,
          fullName: me.user.fullName,
          phone: me.user.phone,
          role: me.user.role,
          plan: me.user.role === 'ADMIN' ? 'Admin' : 'TIE Member',
        });
        setIsCheckingAuth(false);

        setIsLoadingPlans(true);
        try {
          const plans = await apiClient.getSpacePlans();
          if (cancelled) return;
          setSavedPlans(plans);
          if (plans.length > 0 && !initialPrefill.hasPrefill) {
            hydrateFromPlan(plans[0]);
          }
        } catch (plansErr) {
          if (!cancelled) {
            if (plansErr instanceof ApiHttpError && plansErr.status === 401) {
              clearAuthTokens();
              navigateSpa(loginRedirect, true);
              return;
            }
            setErrorMessage(
              plansErr instanceof Error
                ? plansErr.message
                : 'Unable to load your saved floor plans.'
            );
          }
        } finally {
          if (!cancelled) setIsLoadingPlans(false);
        }
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiHttpError && err.status === 401) {
          clearAuthTokens();
          setAuthUser(null);
          setIsCheckingAuth(false);
          navigateSpa(loginRedirect, true);
          return;
        }
        // Network error when offline: keep stored user if present, otherwise redirect
        const stored = getStoredAuthUser();
        if (stored) {
          setAuthUser(stored);
          setIsCheckingAuth(false);
          setErrorMessage('Server temporarily unavailable. Your local workspace is still active.');
        } else {
          clearAuthTokens();
          setAuthUser(null);
          setIsCheckingAuth(false);
          navigateSpa('/auth/login?return_to=%2Fspace-planner', true);
        }
      }
    };

    void verifyAndLoad();

    return () => {
      cancelled = true;
    };
  }, [hydrateFromPlan]);

  useEffect(() => {
    const syncAuth = () => {
      if (!hasAuthTokens()) {
        setAuthUser(null);
        return;
      }
      setAuthUser(getStoredAuthUser());
    };
    window.addEventListener(AUTH_EVENT, syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener(AUTH_EVENT, syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  const activeStandard = useMemo(
    () =>
      PLANNER_STANDARDS.find((item) => item.slug === selectedSlug) || PLANNER_STANDARDS[2],
    [selectedSlug]
  );

  const handleSelectStandard = (std: PlannerStandardOption) => {
    setSelectedSlug(std.slug);
    if (!activePlanId) {
      setPlanName(`${std.title} Concept`);
    }
    if (std.baseBeds <= 1) setSelectedBedrooms('Studio / 1 Bed');
    else if (std.baseBeds === 2) setSelectedBedrooms('2 Beds');
    else setSelectedBedrooms('3 Beds');
    setStatusMessage('');
  };

  const toggleAddon = (addonId: string) => {
    setSelectedAddons((prev) =>
      prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId]
    );
    setStatusMessage('');
  };

  const { totalSqft, estLow, estHigh, activeAddonObjects } = useMemo(() => {
    const activeObjs = PLANNER_ADDONS.filter((a) => selectedAddons.includes(a.id));
    const extraSqft = activeObjs.reduce((sum, a) => sum + a.extraSqft, 0);
    const extraCost = activeObjs.reduce((sum, a) => sum + a.extraCost, 0);
    const numericBeds = bedroomOptionToNumeric(selectedBedrooms, activeStandard.baseBeds);
    const extraBedSteps = Math.max(0, numericBeds - activeStandard.baseBeds);
    return {
      totalSqft: activeStandard.baseSqft + extraSqft + extraBedSteps * 140,
      estLow: activeStandard.baseCostLow + extraCost + extraBedSteps * 35000,
      estHigh: activeStandard.baseCostHigh + extraCost + extraBedSteps * 45000,
      activeAddonObjects: activeObjs,
    };
  }, [activeStandard, selectedAddons, selectedBedrooms]);

  const parseCoordinateInputs = (): {
    valid: boolean;
    error?: string;
    latitude?: number | null;
    longitude?: number | null;
  } => {
    const latStr = latitudeInput.trim();
    const lngStr = longitudeInput.trim();
    if (!latStr && !lngStr) {
      return activePlanId
        ? { valid: true, latitude: null, longitude: null }
        : { valid: true };
    }
    if (!latStr || !lngStr) {
      return {
        valid: false,
        error: isVi
          ? 'Vui lòng nhập đầy đủ cả vĩ độ và kinh độ, hoặc để trống cả hai ô.'
          : 'Please enter both latitude and longitude, or leave both blank.',
      };
    }
    const lat = Number(latStr);
    const lng = Number(lngStr);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      return {
        valid: false,
        error: isVi
          ? 'Vĩ độ (Latitude) phải là số hợp lệ trong khoảng từ -90 đến 90.'
          : 'Latitude must be a number between -90 and 90.',
      };
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      return {
        valid: false,
        error: isVi
          ? 'Kinh độ (Longitude) phải là số hợp lệ trong khoảng từ -180 đến 180.'
          : 'Longitude must be a number between -180 and 180.',
      };
    }
    return { valid: true, latitude: lat, longitude: lng };
  };

  const handleSavePlan = async (saveAsNew = false) => {
    if (isSaving) return;
    const trimmedName = planName.trim() || `${activeStandard.title} Concept`;
    const coordCheck = parseCoordinateInputs();
    if (!coordCheck.valid) {
      setErrorMessage(
        coordCheck.error || (isVi ? 'Tọa độ không hợp lệ.' : 'Invalid coordinates.')
      );
      return;
    }

    setErrorMessage('');
    setStatusMessage('');
    setIsSaving(true);

    try {
      if (!saveAsNew && activePlanId) {
        const updated = await apiClient.updateSpacePlan(activePlanId, {
          name: trimmedName,
          standardPlanSlug: activeStandard.slug,
          previewMode,
          selectedBedrooms,
          selectedAddons,
          changeNotes: changeNotes.trim(),
          latitude: coordCheck.latitude ?? null,
          longitude: coordCheck.longitude ?? null,
        });
        setSavedPlans((prev) => [
          updated,
          ...prev.filter((item) => item.id !== updated.id),
        ]);
        hydrateFromPlan(updated);
        setStatusMessage(
          isVi
            ? `Đã cập nhật bản vẽ "${updated.name}" (${updated.computedSqft.toLocaleString('vi-VN')} sqft · ${Math.round(updated.computedSqft * 0.092903).toLocaleString('vi-VN')} m²).`
            : `Updated "${updated.name}" (${updated.computedSqft.toLocaleString()} sqft).`
        );
      } else {
        const created = await apiClient.createSpacePlan({
          name: trimmedName,
          standardPlanSlug: activeStandard.slug,
          previewMode,
          selectedBedrooms,
          selectedAddons,
          ...(changeNotes.trim() ? { changeNotes: changeNotes.trim() } : {}),
          ...(typeof coordCheck.latitude === 'number' && typeof coordCheck.longitude === 'number'
            ? { latitude: coordCheck.latitude, longitude: coordCheck.longitude }
            : {}),
        });
        setSavedPlans((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
        hydrateFromPlan(created);
        setStatusMessage(
          isVi
            ? `Đã lưu bản vẽ "${created.name}" vào tài khoản TIE của bạn.`
            : `Saved "${created.name}" to your TIE account.`
        );
      }
    } catch (err) {
      if (err instanceof ApiHttpError && err.status === 401) {
        clearAuthTokens();
        navigateSpa('/auth/login?return_to=%2Fspace-planner', true);
        return;
      }
      setErrorMessage(
        err instanceof Error
          ? err.message
          : isVi
            ? 'Không thể lưu bản vẽ Space Plan vào lúc này.'
            : 'Unable to save Space Plan right now.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeletePlan = async (planId: string) => {
    if (isDeletingId) return;
    setErrorMessage('');
    setStatusMessage('');
    setIsDeletingId(planId);
    try {
      await apiClient.deleteSpacePlan(planId);
      setSavedPlans((prev) => {
        const next = prev.filter((item) => item.id !== planId);
        if (activePlanId === planId) {
          if (next.length > 0) {
            hydrateFromPlan(next[0]);
          } else {
            setActivePlanId(null);
            setPlanName(`${activeStandard.title} Concept`);
            setChangeNotes('');
            setLatitudeInput('');
            setLongitudeInput('');
          }
        }
        return next;
      });
      setStatusMessage(isVi ? 'Đã xóa bản vẽ đã lưu.' : 'Saved plan deleted.');
    } catch (err) {
      if (err instanceof ApiHttpError && err.status === 401) {
        clearAuthTokens();
        navigateSpa('/auth/login?return_to=%2Fspace-planner', true);
        return;
      }
      setErrorMessage(
        err instanceof Error
          ? err.message
          : isVi
            ? 'Không thể xóa bản vẽ Space Plan vào lúc này.'
            : 'Unable to delete Space Plan right now.'
      );
    } finally {
      setIsDeletingId(null);
    }
  };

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

  const handleSignOut = async () => {
    await apiClient.logout();
    setAuthUser(null);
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
          spacePlanId: activePlanId,
          planName: planName.trim() || `${activeStandard.title} Concept`,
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

  if (isCheckingAuth || !authUser) {
    return (
      <div
        data-tie-locale={locale}
        className="min-h-screen bg-[#FAF7ED] flex items-center justify-center p-6 font-sans text-[#664A42]"
      >
        <p className="text-[14px]">
          {isVi ? 'Đang xác thực phiên TIE của bạn...' : 'Verifying your TIE session...'}
        </p>
      </div>
    );
  }

  return (
    <div
      data-tie-locale={locale}
      className="min-h-screen bg-[#FAF7ED] text-[#1E1414] font-sans selection:bg-[#CBE282] selection:text-[#0C310A]"
    >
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
                href="/my-evaluations"
                onClick={(e) => handleSpaLink(e, '/my-evaluations')}
                className="text-[#664A42] hover:text-[#0C310A] transition-colors no-underline"
              >
                {isVi ? 'Tủ Hồ sơ' : 'My Dossier'}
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

          <div className="flex flex-wrap items-center gap-3 text-[13.5px]">
            <LocaleCurrencySwitcher compact />
            <a
              href="/my-evaluations"
              onClick={(e) => handleSpaLink(e, '/my-evaluations')}
              className="sm:hidden px-3 py-1.5 rounded-full bg-[#EDF4D4] border border-[#57772E]/30 text-[12px] font-medium text-[#0C310A] no-underline"
            >
              {isVi ? 'Tủ Hồ sơ' : 'My Dossier'}
            </a>
            <span className="px-3.5 py-1.5 rounded-full bg-[#FFFDF6] border border-[#D0D4C8] text-[#0C310A] max-w-[200px] truncate">
              {authUser.email}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="text-[#664A42] hover:text-[#0C310A] underline underline-offset-4 cursor-pointer"
            >
              {isVi ? 'Đăng xuất' : 'Sign out'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1320px] mx-auto px-6 md:px-12 py-10 md:py-14">
        <div className="max-w-[740px] mb-10">
          <span className="text-[13.5px] font-medium text-[#57772E]">
            {isVi ? 'Đang đăng nhập:' : 'Signed in as'} {authUser.fullName || authUser.email} ·{' '}
            {authUser.plan || 'TIE Member'}
          </span>
          <h1 className="huts-h2 text-[#0C310A] mt-2">
            {isVi
              ? 'Bắt đầu từ một mẫu mặt bằng chuẩn, sau đó tùy biến theo nhu cầu của bạn.'
              : "Start from a proven layout, then tell us what you'd change."}
          </h1>
        </div>

        {/* Saved Space Plans Bar (PostgreSQL/PostGIS Synced) */}
        <section className="mb-8 bg-[#FFFDF6] border border-[#D0D4C8] rounded-[20px] px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div>
              <span className="text-[12px] uppercase tracking-[0.08em] text-[#57772E] font-medium">
                {isVi ? 'Bản vẽ Mặt bằng Đã lưu' : 'Saved Floor Plans'}
              </span>
              <span className="ml-2 text-[13px] text-[#664A42]">
                {isLoadingPlans
                  ? isVi
                    ? 'Đang tải...'
                    : 'Loading...'
                  : isVi
                    ? `${savedPlans.length} bản vẽ đã lưu`
                    : `${savedPlans.length} saved ${savedPlans.length === 1 ? 'plan' : 'plans'}`}
              </span>
            </div>
            <button
              type="button"
              onClick={resetToNewDraft}
              className="px-3.5 py-1.5 rounded-full text-[12.5px] border border-[#D0D4C8] bg-[#FAF7ED] text-[#0C310A] hover:border-[#57772E] transition-colors cursor-pointer"
            >
              {isVi ? '+ Bản nháp mới' : '+ New Draft'}
            </button>
          </div>

          {savedPlans.length === 0 ? (
            <p className="text-[13.5px] text-[#664A42]">
              {isVi
                ? 'Chưa có bản vẽ mặt bằng nào được lưu. Hãy chọn một mẫu TIE Standard bên dưới và bấm “Lưu bản vẽ mặt bằng” để đồng bộ lên tài khoản.'
                : 'No saved floor plans yet. Configure a Standard below and click “Save Floor Plan” to store it in your account.'}
            </p>
          ) : (
            <div className="flex flex-wrap gap-2.5">
              {savedPlans.map((plan) => {
                const isSelected = plan.id === activePlanId;
                return (
                  <div
                    key={plan.id}
                    className={`inline-flex items-center gap-2 rounded-full border pl-4 pr-2 py-1.5 text-[13px] transition-colors ${
                      isSelected
                        ? 'bg-[#EDF4D4] border-[#57772E] text-[#0C310A]'
                        : 'bg-[#FAF7ED] border-[#D0D4C8] text-[#1E1414] hover:border-[#57772E]/70'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => hydrateFromPlan(plan)}
                      className="text-left cursor-pointer"
                    >
                      <span className="font-medium">{plan.name}</span>
                      <span className="text-[#664A42] ml-1.5">
                        ·{' '}
                        {isVi
                          ? `${Math.round(plan.computedSqft * 0.092903).toLocaleString(numLocale)} m²`
                          : `${plan.computedSqft.toLocaleString(numLocale)} sqft`}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePlan(plan.id)}
                      disabled={isDeletingId === plan.id}
                      aria-label={isVi ? `Xóa ${plan.name}` : `Delete ${plan.name}`}
                      className="w-6 h-6 rounded-full inline-flex items-center justify-center text-[12px] text-[#664A42] hover:bg-[#0C310A] hover:text-[#FAF7ED] disabled:opacity-45 transition-colors cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_0.9fr] gap-10 items-start">
          {/* Cột trái: 3 bước cấu hình */}
          <div className="space-y-10">
            {/* Bước 1: Chọn 1 trong 8 TIE Standards */}
            <section>
              <div className="flex items-baseline justify-between mb-4">
                <h2 className="huts-h5 text-[#0C310A]">
                  {isVi ? '1. Chọn mẫu TIE Standard nền tảng' : '1. Choose a base TIE Standard'}
                </h2>
                <span className="text-[13px] text-[#664A42]">
                  {isVi ? '8 mặt bằng tiêu chuẩn' : '8 proven layouts'}
                </span>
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
                        {isVi
                          ? `${Math.round(std.baseSqft * 0.092903).toLocaleString(numLocale)} m²`
                          : `${std.baseSqft.toLocaleString(numLocale)} sqft`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Bước 2: Số phòng ngủ & Tùy biến không gian */}
            <section className="bg-[#FFFDF6] border border-[#D0D4C8] rounded-[20px] p-6 md:p-7 space-y-6">
              <div>
                <h2 className="huts-h5 text-[#0C310A] mb-3">
                  {isVi ? '2. Số phòng ngủ mục tiêu' : '2. Target bedroom count'}
                </h2>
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
                        {isVi ? BEDROOM_LABELS_VI[option] || option : option}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-5 border-t border-[#D0D4C8]">
                <h2 className="huts-h5 text-[#0C310A] mb-3">
                  {isVi ? '3. Chọn các mô-đun kiến trúc mở rộng' : '3. Select architectural add-ons'}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {PLANNER_ADDONS.map((addon) => {
                    const checked = selectedAddons.includes(addon.id);
                    const viAddon = SPACE_PLANNER_ADDONS_VI[addon.id];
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
                            {isVi && viAddon ? viAddon.label : addon.label}
                          </span>
                          <span className="text-[12px] text-[#57772E] font-medium">
                            {addon.extraSqft > 0
                              ? isVi
                                ? `+${Math.round(addon.extraSqft * 0.092903)} m²`
                                : `+${addon.extraSqft} sqft`
                              : 'Net-Zero'}
                          </span>
                        </div>
                        <p className="text-[12.5px] text-[#664A42] mt-1 leading-[1.45]">
                          {isVi && viAddon ? viAddon.detail : addon.detail}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-5 border-t border-[#D0D4C8] space-y-4">
                <div>
                  <label
                    htmlFor="space-planner-notes"
                    className="block huts-h5 text-[#0C310A] mb-2"
                  >
                    {isVi
                      ? '4. Ghi chú điều chỉnh mặt bằng cho kiến trúc sư'
                      : "4. Tell us what you'd change"}
                  </label>
                  <textarea
                    id="space-planner-notes"
                    rows={4}
                    value={changeNotes}
                    onChange={(e) => setChangeNotes(e.target.value)}
                    placeholder={
                      isVi
                        ? 'Ví dụ: Xoay hướng bếp nhìn ra thung lũng phía Nam, mở rộng tủ đồ phòng ngủ chính, thêm góc lò sưởi...'
                        : 'E.g. Flip the kitchen to face south views, enlarge the primary closet, add a wood stove alcove...'
                    }
                    className="w-full rounded-[16px] bg-[#FAF7ED] border border-[#D0D4C8] focus:border-[#57772E] px-4 py-3 text-[14.5px] text-[#1E1414] placeholder:text-[#664A42]/60 outline-none resize-y"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <div>
                    <label
                      htmlFor="space-planner-name"
                      className="block text-[12px] font-medium text-[#0C310A] mb-1"
                    >
                      {isVi ? 'Tên bản vẽ' : 'Plan Name'}
                    </label>
                    <input
                      id="space-planner-name"
                      type="text"
                      value={planName}
                      onChange={(e) => setPlanName(e.target.value)}
                      placeholder={isVi ? 'Phương án Nhà vườn Ba Vì' : 'My Retreat Layout'}
                      className="w-full rounded-full bg-[#FAF7ED] border border-[#D0D4C8] focus:border-[#57772E] px-4 py-2 text-[13.5px] text-[#1E1414] outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="space-planner-lat"
                      className="block text-[12px] font-medium text-[#0C310A] mb-1"
                    >
                      {isVi ? 'Vĩ độ thửa đất (Tùy chọn)' : 'Parcel Latitude (Optional)'}
                    </label>
                    <input
                      id="space-planner-lat"
                      type="text"
                      inputMode="decimal"
                      value={latitudeInput}
                      onChange={(e) => setLatitudeInput(e.target.value)}
                      placeholder={isVi ? 'VD: 21.0835' : 'e.g. 41.8144'}
                      className="w-full rounded-full bg-[#FAF7ED] border border-[#D0D4C8] focus:border-[#57772E] px-4 py-2 text-[13.5px] text-[#1E1414] outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="space-planner-lng"
                      className="block text-[12px] font-medium text-[#0C310A] mb-1"
                    >
                      {isVi ? 'Kinh độ thửa đất (Tùy chọn)' : 'Parcel Longitude (Optional)'}
                    </label>
                    <input
                      id="space-planner-lng"
                      type="text"
                      inputMode="decimal"
                      value={longitudeInput}
                      onChange={(e) => setLongitudeInput(e.target.value)}
                      placeholder={isVi ? 'VD: 105.3672' : 'e.g. -74.7799'}
                      className="w-full rounded-full bg-[#FAF7ED] border border-[#D0D4C8] focus:border-[#57772E] px-4 py-2 text-[13.5px] text-[#1E1414] outline-none"
                    />
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Cột phải: Bảng tóm tắt cấu hình trực tiếp */}
          <aside className="lg:sticky lg:top-24 bg-[#FFFDF6] border border-[#D0D4C8] rounded-[24px] p-6 md:p-8 shadow-sm">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <span className="text-[12px] uppercase tracking-[0.08em] text-[#57772E] font-medium">
                  {isVi ? 'Mặt bằng đang chọn' : 'Active Layout'}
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
                  {isVi ? 'Phối cảnh 3D' : '3D Plan'}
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
                  {isVi ? 'Ngoại thất' : 'Exterior'}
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
              {isVi
                ? SPACE_PLANNER_STANDARDS_VI[activeStandard.slug]?.tagline || activeStandard.tagline
                : activeStandard.tagline}
            </p>

            <div className="grid grid-cols-2 gap-3 py-4 border-y border-[#D0D4C8] mb-5">
              <div>
                <span className="block text-[12px] text-[#664A42]">
                  {isVi ? 'Diện tích ước tính' : 'Estimated Area'}
                </span>
                <span className="font-serif text-[22px] sm:text-[24px] text-[#0C310A] tabular-nums">
                  {isVi
                    ? `${Math.round(totalSqft * 0.092903).toLocaleString(numLocale)} m²`
                    : `${totalSqft.toLocaleString(numLocale)} sqft`}
                </span>
              </div>
              <div>
                <span className="block text-[12px] text-[#664A42]">
                  {isVi ? 'Khoảng chi phí dự kiến' : 'Target Build Range'}
                </span>
                <span className="block font-serif text-[20px] sm:text-[22px] text-[#0C310A] tabular-nums leading-tight mt-0.5">
                  {formatMoneyRange(estLow, estHigh, currency, locale, true)}
                </span>
                {currency === 'VND' && (
                  <span className="block text-[12px] text-[#57772E] mt-0.5 tabular-nums">
                    ≈ {formatMoneyRange(estLow, estHigh, 'USD', locale, true)}
                  </span>
                )}
              </div>
            </div>

            {currency === 'VND' && (
              <p className="text-[12px] text-[#664A42] -mt-3 mb-4">
                {getExchangeRateNote(locale)}
              </p>
            )}

            <div className="mb-6">
              <div className="text-[12.5px] font-medium text-[#0C310A] mb-2">
                {isVi ? 'Thông số đã chọn' : 'Selected Specifications'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <span className="px-3 py-1 rounded-full text-[12px] bg-[#FAF7ED] border border-[#D0D4C8] text-[#1E1414]">
                  {isVi ? BEDROOM_LABELS_VI[selectedBedrooms] || selectedBedrooms : selectedBedrooms}
                </span>
                <span className="px-3 py-1 rounded-full text-[12px] bg-[#FAF7ED] border border-[#D0D4C8] text-[#1E1414]">
                  {isVi
                    ? SPACE_PLANNER_STANDARDS_VI[activeStandard.slug]?.bathsLabel ||
                      activeStandard.bathsLabel
                    : activeStandard.bathsLabel}
                </span>
                {activeAddonObjects.map((addon) => {
                  const viAddon = SPACE_PLANNER_ADDONS_VI[addon.id];
                  return (
                    <span
                      key={addon.id}
                      className="px-3 py-1 rounded-full text-[12px] bg-[#CBE282]/45 border border-[#57772E]/30 text-[#0C310A]"
                    >
                      {isVi && viAddon ? viAddon.label : addon.label}
                    </span>
                  );
                })}
              </div>
            </div>

            {errorMessage && (
              <p role="alert" className="text-[13px] text-[#B4432C] mb-3">
                {errorMessage}
              </p>
            )}
            {statusMessage && (
              <p className="text-[13px] text-[#57772E] font-medium mb-3">{statusMessage}</p>
            )}

            <div className="flex flex-wrap gap-2.5 mb-3">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleSavePlan(false)}
                className="flex-1 rounded-full bg-[#0C310A] hover:bg-[#57772E] disabled:opacity-60 text-[#FAF7ED] py-2.5 px-5 text-[13.5px] font-medium transition-colors cursor-pointer"
              >
                {isSaving
                  ? isVi
                    ? 'Đang lưu...'
                    : 'Saving...'
                  : activePlanId
                    ? isVi
                      ? 'Lưu thay đổi'
                      : 'Save Changes'
                    : isVi
                      ? 'Lưu bản vẽ mặt bằng'
                      : 'Save Floor Plan'}
              </button>
              {activePlanId && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleSavePlan(true)}
                  className="rounded-full border border-[#D0D4C8] bg-[#FAF7ED] hover:border-[#57772E] disabled:opacity-60 text-[#0C310A] py-2.5 px-4 text-[13px] font-medium transition-colors cursor-pointer"
                >
                  {isVi ? 'Lưu bản mới' : 'Save as New'}
                </button>
              )}
            </div>

            <HutsButton
              variant="primary"
              withArrow
              href={`/get-started?standard=${encodeURIComponent(activeStandard.slug)}`}
              onClick={handleContinueOnboarding}
              className="w-full justify-center"
            >
              {isVi ? 'Tiếp tục Khởi tạo Dự án' : 'Continue to Project Onboarding'}
            </HutsButton>
          </aside>
        </div>
      </main>
    </div>
  );
};

export default SpacePlannerPage;
