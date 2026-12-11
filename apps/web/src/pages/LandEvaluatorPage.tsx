import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FolderKanban, Layers, MapPin, Mountain, Sparkles } from 'lucide-react';
import {
  ApiHttpError,
  EvaluateLandInput,
  LandComparisonResponseDto,
  LandEvaluationReportDto,
  LandParcelDto,
  apiClient,
} from '../api/client';
import {
  getRegionalFieldContext,
  LocaleCurrencySwitcher,
  useLocale,
} from '../i18n';
import {
  LandComparisonPanel,
  MAX_COMPARE_REFS,
  readPinnedCompareRefs,
  writePinnedCompareRefs,
} from '../components/land-evaluator/LandComparisonPanel';
import { LandEvaluationReport } from '../components/land-evaluator/LandEvaluationReport';
import { LandParcelControls } from '../components/land-evaluator/LandParcelControls';
import { printSingleDossier } from '../components/land-evaluator/printableDossier';
import {
  EvaluationInputMode,
  extractOverridesFromParcel,
  GisOverrideValues,
  REGION_OPTIONS,
  STANDARD_PLAN_LABELS,
} from '../components/land-evaluator/types';

const LandGisMap = lazy(() =>
  import('../components/land-evaluator/LandGisMap').then((m) => ({
    default: m.LandGisMap,
  }))
);

function navigateSpa(targetPath: string): void {
  if (typeof window === 'undefined') return;
  window.history.pushState({}, '', targetPath);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

function readInitialRefCode(): string {
  if (typeof window === 'undefined') return '';
  return (new URLSearchParams(window.location.search).get('ref') || '').trim();
}

function readInitialCompareRefs(): string[] {
  if (typeof window === 'undefined') return [];
  const raw = (new URLSearchParams(window.location.search).get('compare') || '').trim();
  if (!raw) return [];
  return Array.from(
    new Set(
      raw
        .split(',')
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean)
    )
  ).slice(0, MAX_COMPARE_REFS);
}

export const LandEvaluatorPage: React.FC = () => {
  const { locale, currency } = useLocale();
  const isVi = locale === 'vi';
  const initialRef = useMemo(() => readInitialRefCode(), []);
  const initialCompareRefs = useMemo(() => readInitialCompareRefs(), []);

  const [activeRegionCode, setActiveRegionCode] = useState<string>('ALL');
  const [maxSlopeDeg, setMaxSlopeDeg] = useState<string>('');
  const [minAreaM2, setMinAreaM2] = useState<string>('');
  const [radiusKm, setRadiusKm] = useState<string>('');

  const [parcels, setParcels] = useState<LandParcelDto[]>([]);
  const [isLoadingParcels, setIsLoadingParcels] = useState<boolean>(true);
  const [selectedParcel, setSelectedParcel] = useState<LandParcelDto | null>(null);

  const [inputMode, setInputMode] = useState<EvaluationInputMode>('catalog');
  const [customCoords, setCustomCoords] = useState<{ lat: number; lng: number } | null>({
    lat: 21.0835,
    lng: 105.3672,
  });

  const [useOverrides, setUseOverrides] = useState<boolean>(false);
  const [overrides, setOverrides] = useState<GisOverrideValues>(() =>
    extractOverridesFromParcel(null)
  );

  const [intendedUseSlug, setIntendedUseSlug] = useState<string>('second-home');
  const [targetBedrooms, setTargetBedrooms] = useState<number>(2);
  const [finishTier, setFinishTier] = useState<'essential' | 'signature' | 'bespoke'>(
    'signature'
  );

  const [refLookupInput, setRefLookupInput] = useState<string>(initialRef);
  const [isLookingUpRef, setIsLookingUpRef] = useState<boolean>(false);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [report, setReport] = useState<LandEvaluationReportDto | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const [pinnedRefs, setPinnedRefs] = useState<string[]>(() => {
    if (initialCompareRefs.length >= 2) {
      writePinnedCompareRefs(initialCompareRefs);
      return initialCompareRefs;
    }
    return readPinnedCompareRefs();
  });
  const [comparisonData, setComparisonData] = useState<LandComparisonResponseDto | null>(null);
  const [isCompareOpen, setIsCompareOpen] = useState<boolean>(false);
  const [isLoadingCompare, setIsLoadingCompare] = useState<boolean>(false);
  const [compareError, setCompareError] = useState<string | null>(null);

  const initialRefLoadedRef = useRef<boolean>(false);
  const initialCompareLoadedRef = useRef<boolean>(false);

  useEffect(() => {
    document.title = isVi
      ? 'Thẩm định Thửa đất AI & GIS — TIE Tools'
      : 'AI & GIS Land Evaluator — TIE Tools';
  }, [isVi]);

  // Derive spatial anchor when PostGIS radius filter is enabled
  const activeRadiusCenter = useMemo<{ lat: number; lng: number } | null>(() => {
    if (!radiusKm) return null;
    if (inputMode === 'custom' && customCoords) {
      return customCoords;
    }
    if (selectedParcel) {
      return { lat: selectedParcel.latitude, lng: selectedParcel.longitude };
    }
    const regionCfg = REGION_OPTIONS.find((r) => r.code === activeRegionCode);
    if (regionCfg && regionCfg.code !== 'ALL') {
      return { lat: regionCfg.center[1], lng: regionCfg.center[0] };
    }
    return { lat: 21.078, lng: 105.382 };
  }, [radiusKm, inputMode, customCoords, selectedParcel, activeRegionCode]);

  // Fetch digitized PostGIS parcels whenever filters change
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setIsLoadingParcels(true);
      try {
        const parsedMaxSlope = maxSlopeDeg.trim() !== '' ? Number(maxSlopeDeg) : undefined;
        const parsedMinArea = minAreaM2.trim() !== '' ? Number(minAreaM2) : undefined;
        const parsedRadius = radiusKm.trim() !== '' ? Number(radiusKm) : undefined;

        const res = await apiClient.getLandParcels({
          ...(activeRegionCode !== 'ALL' ? { regionCode: activeRegionCode } : {}),
          ...(parsedMaxSlope !== undefined && Number.isFinite(parsedMaxSlope) && parsedMaxSlope >= 0
            ? { maxSlopeDeg: parsedMaxSlope }
            : {}),
          ...(parsedMinArea !== undefined && Number.isFinite(parsedMinArea) && parsedMinArea >= 0
            ? { minAreaM2: parsedMinArea }
            : {}),
          ...(parsedRadius !== undefined &&
          Number.isFinite(parsedRadius) &&
          parsedRadius > 0 &&
          activeRadiusCenter
            ? {
                lat: activeRadiusCenter.lat,
                lng: activeRadiusCenter.lng,
                radiusKm: parsedRadius,
              }
            : {}),
        });

        if (cancelled) return;
        const list = Array.isArray(res) ? res : res?.items || [];
        setParcels(list);
        setSelectedParcel((prev) => {
          if (prev && list.some((p) => p.parcelCode === prev.parcelCode)) {
            return list.find((p) => p.parcelCode === prev.parcelCode) || prev;
          }
          const nextFirst = list[0] || null;
          if (nextFirst) {
            setOverrides(extractOverridesFromParcel(nextFirst));
          }
          return nextFirst;
        });
      } catch (err) {
        if (!cancelled) {
          setErrorMessage(
            err instanceof Error
              ? err.message
              : 'Unable to load PostGIS parcels from the TIE server.'
          );
        }
      } finally {
        if (!cancelled) setIsLoadingParcels(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [activeRegionCode, maxSlopeDeg, minAreaM2, radiusKm, activeRadiusCenter]);

  const loadEvaluationByRef = useCallback(async (rawCode: string) => {
    const cleanCode = rawCode.trim();
    if (!cleanCode) return;
    setErrorMessage('');
    setIsLookingUpRef(true);
    try {
      const loaded = await apiClient.getLandEvaluation(cleanCode);
      setReport(loaded);
      setRefLookupInput(loaded.referenceCode);
      if (loaded.parcel) {
        if (loaded.parcel.parcelCode.startsWith('TIE-CUSTOM-')) {
          setInputMode('custom');
          setCustomCoords({ lat: loaded.parcel.latitude, lng: loaded.parcel.longitude });
        } else {
          setInputMode('catalog');
          setSelectedParcel(loaded.parcel);
        }
        setOverrides(extractOverridesFromParcel(loaded.parcel));
        if (
          loaded.parcel.regionCode &&
          REGION_OPTIONS.some((r) => r.code === loaded.parcel.regionCode)
        ) {
          setActiveRegionCode(loaded.parcel.regionCode);
        }
      }
      if (typeof window !== 'undefined') {
        window.history.replaceState(
          {},
          '',
          `/tools/land-evaluator?ref=${encodeURIComponent(loaded.referenceCode)}`
        );
      }
    } catch (err) {
      if (err instanceof ApiHttpError && err.status === 404) {
        setErrorMessage(`Evaluation report "${cleanCode}" was not found.`);
      } else {
        setErrorMessage(
          err instanceof Error ? err.message : 'Unable to load evaluation report.'
        );
      }
    } finally {
      setIsLookingUpRef(false);
    }
  }, []);

  const runCompare = useCallback(
    async (refsToCompare: string[], syncUrl = true) => {
      const normalized = Array.from(
        new Set(refsToCompare.map((r) => r.trim().toUpperCase()).filter(Boolean))
      ).slice(0, MAX_COMPARE_REFS);

      if (normalized.length < 2) {
        setCompareError('Select at least 2 evaluated parcels to compare.');
        setComparisonData(null);
        return;
      }

      setIsCompareOpen(true);
      setIsLoadingCompare(true);
      setCompareError(null);
      try {
        const res = await apiClient.compareLandEvaluations(normalized);
        setComparisonData(res);
        if (syncUrl && typeof window !== 'undefined') {
          window.history.replaceState(
            {},
            '',
            `/tools/land-evaluator?compare=${encodeURIComponent(normalized.join(','))}`
          );
        }
      } catch (err) {
        setComparisonData(null);
        setCompareError(
          err instanceof Error ? err.message : 'Unable to load side-by-side parcel comparison.'
        );
      } finally {
        setIsLoadingCompare(false);
      }
    },
    []
  );

  // Auto-load report if ?ref=TIE-LSE-... is present in URL
  useEffect(() => {
    if (initialRef && !initialRefLoadedRef.current) {
      initialRefLoadedRef.current = true;
      void loadEvaluationByRef(initialRef);
    }
  }, [initialRef, loadEvaluationByRef]);

  // Auto-open side-by-side comparison if ?compare=REF1,REF2 is present in URL
  useEffect(() => {
    if (initialCompareRefs.length >= 2 && !initialCompareLoadedRef.current) {
      initialCompareLoadedRef.current = true;
      void runCompare(initialCompareRefs, false);
    }
  }, [initialCompareRefs, runCompare]);

  const handleTogglePinCompare = useCallback((referenceCode: string) => {
    const clean = referenceCode.trim().toUpperCase();
    setPinnedRefs((prev) => {
      const next = prev.includes(clean)
        ? prev.filter((item) => item !== clean)
        : prev.length < MAX_COMPARE_REFS
          ? [...prev, clean]
          : prev;
      writePinnedCompareRefs(next);
      return next;
    });
  }, []);

  const handleRemoveCompareRef = useCallback(
    (referenceCode: string) => {
      const clean = referenceCode.trim().toUpperCase();
      setPinnedRefs((prev) => {
        const next = prev.filter((item) => item !== clean);
        writePinnedCompareRefs(next);
        if (isCompareOpen) {
          if (next.length >= 2) {
            void runCompare(next, true);
          } else {
            setIsCompareOpen(false);
            setComparisonData(null);
          }
        }
        return next;
      });
    },
    [isCompareOpen, runCompare]
  );

  const handleClearCompareRefs = useCallback(() => {
    setPinnedRefs([]);
    writePinnedCompareRefs([]);
    setComparisonData(null);
    setIsCompareOpen(false);
    setCompareError(null);
  }, []);

  const handleSelectParcel = useCallback((parcel: LandParcelDto) => {
    setInputMode('catalog');
    setSelectedParcel(parcel);
    setOverrides(extractOverridesFromParcel(parcel));
    setErrorMessage('');
  }, []);

  const handlePickCustomCoords = useCallback((coords: { lat: number; lng: number }) => {
    setInputMode('custom');
    setCustomCoords(coords);
    setErrorMessage('');
  }, []);

  const handleOverrideFieldChange = useCallback(
    <K extends keyof GisOverrideValues>(field: K, value: GisOverrideValues[K]) => {
      setOverrides((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  const handleResetOverrides = useCallback(() => {
    setOverrides(extractOverridesFromParcel(selectedParcel));
  }, [selectedParcel]);

  const handleLookupSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      void loadEvaluationByRef(refLookupInput);
    },
    [loadEvaluationByRef, refLookupInput]
  );

  const handleRunEvaluation = useCallback(async () => {
    if (isEvaluating) return;
    setErrorMessage('');

    const payload: EvaluateLandInput = {
      intendedUseSlug,
      targetBedrooms,
      finishTier,
    };

    if (inputMode === 'catalog') {
      if (!selectedParcel) {
        setErrorMessage('Please select a parcel from the map or catalog list first.');
        return;
      }
      payload.parcelCode = selectedParcel.parcelCode;
      if (useOverrides) {
        payload.areaM2 = overrides.areaM2;
        payload.gisOverrides = {
          slopeDeg: overrides.slopeDeg,
          ndvi: overrides.ndvi,
          distRoadM: overrides.distRoadM,
          distPowerM: overrides.distPowerM,
          floodRiskIndex: overrides.floodRiskIndex,
        };
      }
    } else {
      if (
        !customCoords ||
        !Number.isFinite(customCoords.lat) ||
        !Number.isFinite(customCoords.lng) ||
        customCoords.lat < -90 ||
        customCoords.lat > 90 ||
        customCoords.lng < -180 ||
        customCoords.lng > 180
      ) {
        setErrorMessage('Please drop a valid pin on the map or enter valid coordinates.');
        return;
      }
      payload.latitude = customCoords.lat;
      payload.longitude = customCoords.lng;
      if (activeRegionCode !== 'ALL') {
        payload.regionCode = activeRegionCode;
      }
      payload.areaM2 = overrides.areaM2;
      if (useOverrides) {
        payload.gisOverrides = {
          slopeDeg: overrides.slopeDeg,
          ndvi: overrides.ndvi,
          distRoadM: overrides.distRoadM,
          distPowerM: overrides.distPowerM,
          floodRiskIndex: overrides.floodRiskIndex,
        };
      }
    }

    setIsEvaluating(true);
    try {
      const result = await apiClient.evaluateLandParcel(payload);
      setReport(result);
      setRefLookupInput(result.referenceCode);
      if (typeof window !== 'undefined') {
        window.history.replaceState(
          {},
          '',
          `/tools/land-evaluator?ref=${encodeURIComponent(result.referenceCode)}`
        );
      }
    } catch (err) {
      if (err instanceof ApiHttpError) {
        setErrorMessage(err.message || 'Evaluation request rejected by server.');
      } else {
        setErrorMessage(
          'Unable to reach the TIE evaluation server. Please check your connection and retry.'
        );
      }
    } finally {
      setIsEvaluating(false);
    }
  }, [
    isEvaluating,
    intendedUseSlug,
    targetBedrooms,
    finishTier,
    inputMode,
    selectedParcel,
    useOverrides,
    overrides,
    customCoords,
    activeRegionCode,
  ]);

  const numericRadiusKm =
    radiusKm.trim() !== '' && Number.isFinite(Number(radiusKm)) ? Number(radiusKm) : null;

  const activeFieldContext = useMemo(() => {
    if (activeRegionCode !== 'ALL') {
      return getRegionalFieldContext(activeRegionCode);
    }
    if (selectedParcel?.regionCode) {
      return getRegionalFieldContext(selectedParcel.regionCode);
    }
    return null;
  }, [activeRegionCode, selectedParcel]);

  return (
    <div
      data-tie-locale={locale}
      className="min-h-screen bg-[#FAF7ED] text-[#1E1414] font-sans [overflow-x:clip] selection:bg-[#CBE282] selection:text-[#0C310A]"
    >
      {/* Safe top padding below fixed 86px MegaMenuNavbar (>= 22px clearance) */}
      <div className="max-w-[1400px] mx-auto px-[clamp(1.25rem,3vw,3.5rem)] pt-[108px] md:pt-[118px] pb-16">
        {/* Page Header */}
        <header className="mb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-7 border-b border-[#D0D4C8]">
          <div className="max-w-[760px] space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#57772E] font-medium">
              <a
                href="/tools"
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  navigateSpa('/tools');
                }}
                className="text-[#664A42] hover:text-[#0C310A] transition-colors no-underline"
              >
                ← TIE Tools
              </a>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {isVi
                    ? 'WebGIS PostGIS + Động cơ Học máy (ML)'
                    : 'PostGIS WebGIS + Machine Learning Engine'}
                </span>
              </span>
            </div>

            <h1 className="huts-h2 text-[#0C310A] leading-[1.08]">
              {isVi
                ? 'Thẩm định Độ khả thi Thửa đất AI & GIS'
                : 'AI & GIS Land Suitability Evaluator'}
            </h1>
            <p className="huts-p text-[#664A42] max-w-[680px]">
              {isVi
                ? 'Đánh giá trực tiếp các thửa đất số hóa vùng ven Việt Nam hoặc chấm tọa độ bất kỳ trên bản đồ để phân tích địa hình DEM, viễn thám Sentinel-2, đề xuất mẫu nhà mô-đun và dự toán chi phí Pro-Forma.'
                : 'Evaluate digitized rural parcels or drop a custom pin anywhere on the map to run live DEM topography, Sentinel-2 vegetation, Standard matching, and site-adjusted Pro-Forma estimates.'}
            </p>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-3 shrink-0">
            <LocaleCurrencySwitcher />
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href="/my-evaluations"
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  navigateSpa('/my-evaluations');
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0C310A] hover:bg-[#174814] px-4 py-2 text-[12.5px] font-medium text-[#FAF7ED] transition-colors no-underline"
              >
                <FolderKanban className="w-3.5 h-3.5 text-[#D5E798]" aria-hidden="true" />
                <span>{isVi ? 'Tủ Hồ sơ của tôi' : 'My Dossier'}</span>
              </a>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFDF6] border border-[#D0D4C8] px-4 py-2 text-[12.5px] font-medium text-[#0C310A]">
                <Sparkles className="w-3.5 h-3.5 text-[#57772E]" aria-hidden="true" />
                <span>
                  {isVi ? '5.200+ mẫu đất huấn luyện AI' : '5,200-Parcel ML Training Corpus'}
                </span>
              </span>
              <span className="inline-flex items-center rounded-full bg-[#EDF4D4] border border-[#57772E]/35 px-4 py-2 text-[12.5px] font-medium text-[#0C310A]">
                {isVi ? 'Sai số dự toán GBR < 5%' : 'GBR Cost Error < 5%'}
              </span>
            </div>
          </div>
        </header>

        {/* Global Error Banner */}
        {errorMessage && (
          <div
            role="alert"
            className="mb-6 rounded-[16px] border border-[#B4432C]/40 bg-[#FDE8E4] px-5 py-3.5 text-[14px] text-[#8A2616]"
          >
            {errorMessage}
          </div>
        )}

        {/* Interactive Split Workspace: Left (Map + Controls) | Right (AI Report) */}
        <div className="grid grid-cols-1 xl:grid-cols-[1.15fr_0.95fr] gap-8 items-start">
          {/* Left Column: MapLibre WebGIS + Regional Field Context + Controls */}
          <div className="space-y-6 min-w-0">
            <Suspense
              fallback={
                <div className="w-full h-[420px] sm:h-[480px] lg:h-[560px] rounded-[20px] border border-[#D0D4C8] bg-[#F2EFE4] flex items-center justify-center text-[14px] text-[#664A42]">
                  {isVi ? 'Đang tải bản đồ WebGIS tương tác...' : 'Loading interactive WebGIS map...'}
                </div>
              }
            >
              <LandGisMap
                parcels={parcels}
                selectedParcelCode={selectedParcel?.parcelCode ?? null}
                activeRegionCode={activeRegionCode}
                inputMode={inputMode}
                customCoords={inputMode === 'custom' ? customCoords : null}
                evaluatedParcel={report?.parcel ?? null}
                radiusCenter={activeRadiusCenter}
                radiusKm={numericRadiusKm}
                onSelectParcel={handleSelectParcel}
                onPickCustomCoords={handlePickCustomCoords}
              />
            </Suspense>

            {/* Regional Field Context Card (Full profile for 5 VN clusters; compact benchmark note for US) */}
            {activeFieldContext && (
              <section
                data-testid="vn-regional-context-card"
                data-region-code={activeFieldContext.code}
                className="rounded-[20px] border border-[#57772E]/35 bg-[#FFFDF6] p-5 space-y-3.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2.5">
                  <div className="space-y-0.5 min-w-0">
                    <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-[#57772E]">
                      <Mountain className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {activeFieldContext.country === 'VN'
                          ? isVi
                            ? 'Hồ sơ Bối cảnh Thực địa Việt Nam'
                            : 'Vietnam Regional Field Context'
                          : isVi
                            ? 'Vùng Đối chiếu Quốc tế (Benchmark)'
                            : 'International Benchmark Region'}
                      </span>
                    </div>
                    <h2 className="font-serif text-[20px] leading-snug text-[#0C310A]">
                      {activeFieldContext.name[locale]} ·{' '}
                      <span className="text-[15px] font-normal text-[#664A42]">
                        {activeFieldContext.province[locale]}
                      </span>
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EDF4D4] border border-[#57772E]/30 px-3 py-1 text-[12px] font-semibold text-[#0C310A] font-mono shrink-0">
                    <MapPin className="w-3 h-3 text-[#57772E]" aria-hidden="true" />
                    <span>{activeFieldContext.code}</span>
                  </span>
                </div>

                {activeFieldContext.country === 'VN' ? (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
                      <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-3.5 py-2.5">
                        <span className="block text-[12px] font-medium text-[#57772E]">
                          {isVi ? 'Kết nối giao thông' : 'Hub Connectivity'}
                        </span>
                        <span className="text-[#0C310A] leading-snug">
                          {activeFieldContext.distanceFromHub[locale]}
                        </span>
                      </div>
                      <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-3.5 py-2.5">
                        <span className="block text-[12px] font-medium text-[#57772E]">
                          {isVi ? 'Địa hình & Cao độ' : 'Elevation & Terrain'}
                        </span>
                        <span className="text-[#0C310A] leading-snug">
                          {activeFieldContext.elevationBand[locale]}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-[13px] text-[#664A42] leading-[1.55]">
                      <p>
                        <strong className="text-[#0C310A]">
                          {isVi ? 'Khí hậu & Cảnh quan: ' : 'Climate & Landscape: '}
                        </strong>
                        {activeFieldContext.terrainAndClimate[locale]}
                      </p>
                      <p>
                        <strong className="text-[#0C310A]">
                          {isVi ? 'Địa kỹ thuật & Móng: ' : 'Geotech & Foundation: '}
                        </strong>
                        {activeFieldContext.geotechAndFoundation[locale]}
                      </p>
                      <p>
                        <strong className="text-[#0C310A]">
                          {isVi ? 'Mô hình khai thác gợi ý: ' : 'Recommended Use Cases: '}
                        </strong>
                        {activeFieldContext.recommendedUseCases[locale]}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#D0D4C8]/80 text-[12px]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-medium text-[#664A42]">
                          {isVi ? 'Mẫu TIE ưu tiên:' : 'Priority Standards:'}
                        </span>
                        {activeFieldContext.recommendedStandards.map((slug) => (
                          <span
                            key={slug}
                            className="rounded-full bg-[#FAF7ED] border border-[#D0D4C8] px-2.5 py-0.5 font-medium text-[#0C310A]"
                          >
                            {STANDARD_PLAN_LABELS[slug] || slug}
                          </span>
                        ))}
                      </div>
                      <span className="text-[#57772E] font-medium">
                        {activeFieldContext.costMultiplierNote[locale]}
                      </span>
                    </div>
                  </>
                ) : (
                  <p className="text-[13px] text-[#664A42] leading-[1.55]">
                    {activeFieldContext.terrainAndClimate[locale]}{' '}
                    <span className="text-[#57772E] font-medium">
                      ({activeFieldContext.costMultiplierNote[locale]})
                    </span>
                  </p>
                )}
              </section>
            )}

            <LandParcelControls
              activeRegionCode={activeRegionCode}
              maxSlopeDeg={maxSlopeDeg}
              minAreaM2={minAreaM2}
              radiusKm={radiusKm}
              refLookupInput={refLookupInput}
              isLookingUpRef={isLookingUpRef}
              isLoadingParcels={isLoadingParcels}
              parcels={parcels}
              selectedParcel={selectedParcel}
              inputMode={inputMode}
              customCoords={customCoords}
              useOverrides={useOverrides}
              overrides={overrides}
              intendedUseSlug={intendedUseSlug}
              targetBedrooms={targetBedrooms}
              finishTier={finishTier}
              isEvaluating={isEvaluating}
              onRegionChange={(code) => {
                setActiveRegionCode(code);
                setErrorMessage('');
              }}
              onMaxSlopeChange={setMaxSlopeDeg}
              onMinAreaChange={setMinAreaM2}
              onRadiusKmChange={setRadiusKm}
              onRefLookupInputChange={setRefLookupInput}
              onLookupReference={handleLookupSubmit}
              onSelectParcel={handleSelectParcel}
              onInputModeChange={(mode) => {
                setInputMode(mode);
                setErrorMessage('');
              }}
              onCustomCoordsChange={setCustomCoords}
              onToggleOverrides={setUseOverrides}
              onOverrideFieldChange={handleOverrideFieldChange}
              onResetOverrides={handleResetOverrides}
              onIntendedUseChange={setIntendedUseSlug}
              onTargetBedroomsChange={setTargetBedrooms}
              onFinishTierChange={setFinishTier}
              onRunEvaluation={() => {
                void handleRunEvaluation();
              }}
            />
          </div>

          {/* Right Column: Live AI Suitability, Explainability, Top-3 Standards & Pro-Forma */}
          <div className="min-w-0">
            <LandEvaluationReport
              report={report}
              isEvaluating={isEvaluating}
              onNavigateSpa={navigateSpa}
              isPinnedForCompare={Boolean(
                report && pinnedRefs.includes(report.referenceCode.toUpperCase())
              )}
              canPinMore={pinnedRefs.length < MAX_COMPARE_REFS}
              onTogglePinCompare={handleTogglePinCompare}
              onExportPdf={(rep) => {
                printSingleDossier(rep, { locale, currency });
              }}
            />
          </div>
        </div>
      </div>

      {/* Multi-Parcel Comparison Tray & Side-by-Side Decision Matrix */}
      <LandComparisonPanel
        pinnedRefs={pinnedRefs}
        comparison={comparisonData}
        isOpen={isCompareOpen}
        isLoading={isLoadingCompare}
        error={compareError}
        onRemoveRef={handleRemoveCompareRef}
        onClearAll={handleClearCompareRefs}
        onOpenCompare={() => void runCompare(pinnedRefs, true)}
        onCloseCompare={() => setIsCompareOpen(false)}
        onSelectSingleReport={(item) => {
          setReport(item);
          setRefLookupInput(item.referenceCode);
        }}
      />
    </div>
  );
};

export default LandEvaluatorPage;
