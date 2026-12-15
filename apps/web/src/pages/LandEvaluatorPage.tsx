import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  FolderKanban,
  Layers,
  MapPin,
  Mountain,
  Navigation,
  Pentagon,
  Sparkles,
  Trees,
  Waves,
} from 'lucide-react';
import {
  ApiHttpError,
  EvaluateLandInput,
  GeoJsonPolygon,
  LandComparisonResponseDto,
  LandEvaluationReportDto,
  LandParcelDto,
  ModelBenchmarkResponseDto,
  SpatialExtractionResponseDto,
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
  INTENDED_USE_OPTIONS,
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

interface LandEvaluatorPrefillParams {
  regionCode: string;
  parcelCode: string;
  intendedUseSlug: string;
  targetBedrooms: number;
  budgetUsd: number | null;
  drawMode: boolean;
  hasPrefill: boolean;
}

function readInitialPrefillParams(): LandEvaluatorPrefillParams {
  if (typeof window === 'undefined') {
    return {
      regionCode: 'ALL',
      parcelCode: '',
      intendedUseSlug: 'second-home',
      targetBedrooms: 2,
      budgetUsd: null,
      drawMode: false,
      hasPrefill: false,
    };
  }
  const params = new URLSearchParams(window.location.search);
  const rawRegion = (params.get('region') || '').trim().toUpperCase();
  const validRegion = REGION_OPTIONS.some((r) => r.code === rawRegion) ? rawRegion : 'ALL';

  const rawParcel = (params.get('parcel') || '').trim().toUpperCase();

  const rawUse = (params.get('use') || '').trim().toLowerCase().replace(/_/g, '-');
  const validUse = INTENDED_USE_OPTIONS.some((u) => u.slug === rawUse) ? rawUse : 'second-home';

  const parsedBeds = Number(params.get('beds'));
  const validBeds =
    Number.isFinite(parsedBeds) && parsedBeds >= 1 && parsedBeds <= 6
      ? Math.round(parsedBeds)
      : 2;

  const parsedBudget = Number(params.get('budget'));
  const validBudget =
    Number.isFinite(parsedBudget) && parsedBudget >= 50000 && parsedBudget <= 20000000
      ? Math.round(parsedBudget)
      : null;

  const rawMode = (params.get('mode') || '').trim().toLowerCase();
  const hasRef = Boolean((params.get('ref') || '').trim());
  const drawMode = !hasRef && rawMode === 'draw';

  const hasPrefill = Boolean(
    !hasRef &&
      (validRegion !== 'ALL' ||
        rawParcel ||
        params.get('use') ||
        params.get('beds') ||
        validBudget !== null ||
        drawMode)
  );

  return {
    regionCode: validRegion,
    parcelCode: rawParcel,
    intendedUseSlug: validUse,
    targetBedrooms: validBeds,
    budgetUsd: validBudget,
    drawMode,
    hasPrefill,
  };
}

function buildClosedPolygonGeoJson(vertices: [number, number][]): GeoJsonPolygon {
  const cleaned = vertices.map(([lng, lat]) => [
    Number(lng.toFixed(6)),
    Number(lat.toFixed(6)),
  ]);
  const first = cleaned[0];
  const last = cleaned[cleaned.length - 1];
  const ring =
    first[0] === last[0] && first[1] === last[1] ? cleaned : [...cleaned, [first[0], first[1]]];
  return {
    type: 'Polygon',
    coordinates: [ring],
  };
}

function formatDistanceLocalized(meters: number, isVi: boolean): string {
  if (!Number.isFinite(meters)) return '—';
  if (meters >= 1000) {
    return `${(meters / 1000).toLocaleString(isVi ? 'vi-VN' : 'en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} km`;
  }
  return `${Math.round(meters).toLocaleString(isVi ? 'vi-VN' : 'en-US')} m`;
}

export const LandEvaluatorPage: React.FC = () => {
  const { locale, currency } = useLocale();
  const isVi = locale === 'vi';
  const initialRef = useMemo(() => readInitialRefCode(), []);
  const initialCompareRefs = useMemo(() => readInitialCompareRefs(), []);
  const initialPrefill = useMemo(() => readInitialPrefillParams(), []);

  const [activeRegionCode, setActiveRegionCode] = useState<string>(initialPrefill.regionCode);
  const [maxSlopeDeg, setMaxSlopeDeg] = useState<string>('');
  const [minAreaM2, setMinAreaM2] = useState<string>('');
  const [radiusKm, setRadiusKm] = useState<string>('');

  const [parcels, setParcels] = useState<LandParcelDto[]>([]);
  const [isLoadingParcels, setIsLoadingParcels] = useState<boolean>(true);
  const [selectedParcel, setSelectedParcel] = useState<LandParcelDto | null>(null);

  const [inputMode, setInputMode] = useState<EvaluationInputMode>(
    initialPrefill.drawMode ? 'custom' : 'catalog'
  );
  const [customCoords, setCustomCoords] = useState<{ lat: number; lng: number } | null>(() => {
    const regionCfg = REGION_OPTIONS.find((r) => r.code === initialPrefill.regionCode);
    if (regionCfg && regionCfg.code !== 'ALL') {
      return { lat: regionCfg.center[1], lng: regionCfg.center[0] };
    }
    return { lat: 21.0835, lng: 105.3672 };
  });

  const [useOverrides, setUseOverrides] = useState<boolean>(false);
  const [overrides, setOverrides] = useState<GisOverrideValues>(() =>
    extractOverridesFromParcel(null)
  );

  const [intendedUseSlug, setIntendedUseSlug] = useState<string>(initialPrefill.intendedUseSlug);
  const [targetBedrooms, setTargetBedrooms] = useState<number>(initialPrefill.targetBedrooms);
  const [prefillBudgetUsd] = useState<number | null>(initialPrefill.budgetUsd);
  const [finishTier, setFinishTier] = useState<'essential' | 'signature' | 'bespoke'>(
    'signature'
  );

  const [refLookupInput, setRefLookupInput] = useState<string>(initialRef);
  const [isLookingUpRef, setIsLookingUpRef] = useState<boolean>(false);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [report, setReport] = useState<LandEvaluationReportDto | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');

  // Phase 9.2 — WebGIS Draw Polygon & PostGIS Spatial Feature Extraction
  const [isDrawingPolygon, setIsDrawingPolygon] = useState<boolean>(initialPrefill.drawMode);
  const pendingParcelCodeRef = useRef<string>(initialPrefill.parcelCode);
  const [drawnVertices, setDrawnVertices] = useState<[number, number][]>([]);
  const [drawnPolygonGeoJson, setDrawnPolygonGeoJson] = useState<GeoJsonPolygon | null>(null);
  const [extractedSpatial, setExtractedSpatial] = useState<SpatialExtractionResponseDto | null>(
    null
  );
  const [isExtractingSpatial, setIsExtractingSpatial] = useState<boolean>(false);
  const [spatialExtractError, setSpatialExtractError] = useState<string>('');

  // Phase 9.2 — 4-Model Benchmark Panel (GroupKFold + GIS Ablation + 240-Scenario Validation)
  const [modelBenchmark, setModelBenchmark] = useState<ModelBenchmarkResponseDto | null>(null);
  const [isBenchmarkExpanded, setIsBenchmarkExpanded] = useState<boolean>(false);
  const [isLoadingBenchmark, setIsLoadingBenchmark] = useState<boolean>(false);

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

  // Fetch 4-model GroupKFold benchmark metrics from backend/ML service
  useEffect(() => {
    let cancelled = false;
    setIsLoadingBenchmark(true);
    apiClient
      .getModelBenchmark()
      .then((res) => {
        if (!cancelled) setModelBenchmark(res);
      })
      .catch(() => {
        // Non-blocking: benchmark drawer gracefully hides if ML metrics are unavailable
      })
      .finally(() => {
        if (!cancelled) setIsLoadingBenchmark(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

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
        const pendingCode = pendingParcelCodeRef.current;
        if (pendingCode) {
          pendingParcelCodeRef.current = '';
          const matchedPending = list.find(
            (p) => p.parcelCode.toUpperCase() === pendingCode
          );
          if (matchedPending) {
            setSelectedParcel(matchedPending);
            setOverrides(extractOverridesFromParcel(matchedPending));
            return;
          }
        }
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
    setIsDrawingPolygon(false);
    setDrawnVertices([]);
    setDrawnPolygonGeoJson(null);
    setExtractedSpatial(null);
    setSpatialExtractError('');
    setErrorMessage('');
  }, []);

  const handlePickCustomCoords = useCallback((coords: { lat: number; lng: number }) => {
    setInputMode('custom');
    setCustomCoords(coords);
    setDrawnVertices([]);
    setDrawnPolygonGeoJson(null);
    setExtractedSpatial(null);
    setSpatialExtractError('');
    setErrorMessage('');
  }, []);

  const handleToggleDrawPolygon = useCallback(() => {
    setSpatialExtractError('');
    setErrorMessage('');
    setIsDrawingPolygon((prev) => {
      const next = !prev;
      if (next) {
        setInputMode('custom');
        setDrawnVertices([]);
        setDrawnPolygonGeoJson(null);
        setExtractedSpatial(null);
      }
      return next;
    });
  }, []);

  const handleAddPolygonVertex = useCallback((vertex: [number, number]) => {
    setDrawnVertices((prev) => {
      const last = prev[prev.length - 1];
      if (
        last &&
        Math.abs(last[0] - vertex[0]) < 1e-6 &&
        Math.abs(last[1] - vertex[1]) < 1e-6
      ) {
        return prev;
      }
      return [...prev, vertex];
    });
    setSpatialExtractError('');
  }, []);

  const handleUndoPolygonVertex = useCallback(() => {
    setDrawnVertices((prev) => prev.slice(0, -1));
    setDrawnPolygonGeoJson(null);
    setExtractedSpatial(null);
    setSpatialExtractError('');
  }, []);

  const handleClearDrawnPolygon = useCallback(() => {
    setIsDrawingPolygon(false);
    setDrawnVertices([]);
    setDrawnPolygonGeoJson(null);
    setExtractedSpatial(null);
    setSpatialExtractError('');
  }, []);

  const handleFinishDrawPolygon = useCallback(async () => {
    if (drawnVertices.length < 3 || isExtractingSpatial) return;
    const closedPolygon = buildClosedPolygonGeoJson(drawnVertices);
    setDrawnPolygonGeoJson(closedPolygon);
    setIsDrawingPolygon(false);
    setSpatialExtractError('');
    setErrorMessage('');
    setIsExtractingSpatial(true);
    try {
      const extracted = await apiClient.extractSpatialFeatures({
        boundaryGeoJson: closedPolygon,
      });
      setExtractedSpatial(extracted);
      setInputMode('custom');
      setCustomCoords(extracted.centroid);
      setUseOverrides(false);
      setOverrides({
        areaM2: Math.round(extracted.parcelMorphology.areaM2),
        slopeDeg: Number(extracted.gisFeatures.slopeDeg.toFixed(1)),
        ndvi: Number(extracted.gisFeatures.ndvi.toFixed(2)),
        distRoadM: Math.round(extracted.gisFeatures.distRoadM),
        distPowerM: Math.round(extracted.gisFeatures.distPowerM),
        floodRiskIndex: Number(extracted.gisFeatures.floodRiskIndex.toFixed(2)),
      });
    } catch (err) {
      setExtractedSpatial(null);
      if (err instanceof ApiHttpError) {
        setSpatialExtractError(
          isVi
            ? `Đa giác không hợp lệ theo chuẩn PostGIS (${err.status}): ${err.message}. Hãy xóa đa giác tự cắt hoặc vẽ lại ranh giới khép kín hợp lệ.`
            : `PostGIS rejected polygon (${err.status}): ${err.message}. Please clear and draw a non-self-intersecting boundary.`
        );
      } else {
        setSpatialExtractError(
          isVi
            ? 'Không thể trích xuất đặc trưng không gian PostGIS. Vui lòng thử lại.'
            : 'Unable to extract PostGIS spatial features. Please retry.'
        );
      }
    } finally {
      setIsExtractingSpatial(false);
    }
  }, [drawnVertices, isExtractingSpatial, isVi]);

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

  const handleRunEvaluation = useCallback(
    async (preferDrawnPolygon = false) => {
      if (isEvaluating) return;
      setErrorMessage('');

      const payload: EvaluateLandInput = {
        intendedUseSlug,
        targetBedrooms,
        finishTier,
        ...(prefillBudgetUsd !== null ? { budgetUsd: prefillBudgetUsd } : {}),
      };

      const shouldUseDrawnPolygon =
        Boolean(drawnPolygonGeoJson) &&
        (preferDrawnPolygon || (inputMode === 'custom' && Boolean(extractedSpatial)));

      if (shouldUseDrawnPolygon && drawnPolygonGeoJson) {
        payload.boundaryGeoJson = drawnPolygonGeoJson;
        if (extractedSpatial?.regionCode) {
          payload.regionCode = extractedSpatial.regionCode;
        } else if (activeRegionCode !== 'ALL') {
          payload.regionCode = activeRegionCode;
        }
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
      } else if (inputMode === 'catalog') {
        if (!selectedParcel) {
          setErrorMessage(
            isVi
              ? 'Vui lòng chọn một thửa đất trên bản đồ hoặc từ danh mục trước khi thẩm định.'
              : 'Please select a parcel from the map or catalog list first.'
          );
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
          setErrorMessage(
            isVi
              ? 'Vui lòng chấm tọa độ hợp lệ trên bản đồ hoặc nhập cặp kinh/vĩ độ.'
              : 'Please drop a valid pin on the map or enter valid coordinates.'
          );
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
          setErrorMessage(
            err.message ||
              (isVi ? 'Yêu cầu thẩm định bị máy chủ từ chối.' : 'Evaluation request rejected by server.')
          );
        } else {
          setErrorMessage(
            isVi
              ? 'Không thể kết nối tới máy chủ thẩm định TIE. Vui lòng kiểm tra kết nối và thử lại.'
              : 'Unable to reach the TIE evaluation server. Please check your connection and retry.'
          );
        }
      } finally {
        setIsEvaluating(false);
      }
    },
    [
      isEvaluating,
      intendedUseSlug,
      targetBedrooms,
      finishTier,
      drawnPolygonGeoJson,
      extractedSpatial,
      inputMode,
      selectedParcel,
      useOverrides,
      overrides,
      customCoords,
      activeRegionCode,
      isVi,
    ]
  );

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
      {/* Safe top padding below fixed MegaMenuNavbar + extra bottom clearance when Compare Tray is pinned */}
      <div
        className={`max-w-[1400px] mx-auto px-[clamp(1.25rem,3vw,3.5rem)] pt-[96px] md:pt-[118px] ${
          pinnedRefs.length > 0 ? 'pb-28' : 'pb-16'
        }`}
      >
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
                isDrawingPolygon={isDrawingPolygon}
                drawnVertices={drawnVertices}
                drawnPolygonGeoJson={drawnPolygonGeoJson}
                isExtractingSpatial={isExtractingSpatial}
                onSelectParcel={handleSelectParcel}
                onPickCustomCoords={handlePickCustomCoords}
                onToggleDrawPolygon={handleToggleDrawPolygon}
                onAddPolygonVertex={handleAddPolygonVertex}
                onUndoPolygonVertex={handleUndoPolygonVertex}
                onClearDrawnPolygon={handleClearDrawnPolygon}
                onFinishDrawPolygon={() => {
                  void handleFinishDrawPolygon();
                }}
              />
            </Suspense>

            {/* Phase 9.2 — Drawn Polygon & PostGIS Spatial Feature Extraction Panel */}
            {(isDrawingPolygon ||
              drawnVertices.length > 0 ||
              extractedSpatial ||
              spatialExtractError) && (
              <section
                data-testid="postgis-extraction-panel"
                className="rounded-[20px] border border-[#57772E]/45 bg-[#FFFDF6] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2">
                    <Pentagon className="w-4 h-4 text-[#4A772F]" aria-hidden="true" />
                    <h2 className="font-serif text-[19px] text-[#0C310A] leading-snug">
                      {isVi
                        ? 'Trích xuất Đặc trưng Không gian PostGIS từ Đa giác'
                        : 'PostGIS Spatial Feature Extraction from Polygon'}
                    </h2>
                  </div>
                  {extractedSpatial && (
                    <span
                      data-testid="postgis-query-ms"
                      className="inline-flex items-center gap-1 rounded-full bg-[#EDF4D4] border border-[#57772E]/35 px-3 py-1 text-[11.5px] font-semibold font-mono text-[#0C310A]"
                    >
                      PostGIS · {extractedSpatial.postgisQueryMs.toFixed(2)} ms
                    </span>
                  )}
                </div>

                {spatialExtractError && (
                  <div
                    role="alert"
                    data-testid="polygon-error-banner"
                    className="rounded-[14px] border border-[#B4432C]/40 bg-[#FDE8E4] px-4 py-3 text-[13px] text-[#8A2616] flex flex-wrap items-center justify-between gap-2"
                  >
                    <span>{spatialExtractError}</span>
                    <button
                      type="button"
                      onClick={handleClearDrawnPolygon}
                      className="rounded-full bg-[#FFFDF6] border border-[#B4432C]/40 px-3 py-1 text-[12px] font-medium text-[#8A2616] hover:bg-[#FBD5CE] cursor-pointer"
                    >
                      {isVi ? 'Xóa & vẽ lại' : 'Clear & redraw'}
                    </button>
                  </div>
                )}

                {isDrawingPolygon && !extractedSpatial && (
                  <div className="rounded-[14px] bg-[#FAF7ED] border border-[#D0D4C8] px-4 py-3 text-[13px] text-[#664A42] space-y-2">
                    <p>
                      {isVi
                        ? 'Click trực tiếp lên bản đồ để đánh dấu từng đỉnh góc thửa đất (tối thiểu 3 đỉnh). Hệ thống sẽ tự động khép vòng GeoJSON Polygon và chạy truy vấn PostGIS (ST_Area, KNN, ST_DWithin 1km/3km, ST_Intersects).'
                        : 'Click directly on the map to place parcel boundary corners (minimum 3 vertices). The polygon ring auto-closes and triggers live PostGIS spatial queries (ST_Area, KNN, ST_DWithin 1km/3km, ST_Intersects).'}
                    </p>
                    {drawnVertices.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 text-[11.5px] font-mono text-[#0C310A]">
                        {drawnVertices.map((v, idx) => (
                          <span
                            key={`${v[0]}-${v[1]}-${idx}`}
                            className="rounded-full bg-[#FFFDF6] border border-[#D0D4C8] px-2.5 py-0.5"
                          >
                            P{idx + 1}: {v[1].toFixed(5)}, {v[0].toFixed(5)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {extractedSpatial && (
                  <div className="space-y-3.5">
                    {/* Morphology & Terrain Zone Summary */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[12.5px]">
                      <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-3 py-2.5">
                        <span className="block text-[11px] uppercase tracking-[0.04em] text-[#664A42]">
                          {isVi ? 'Diện tích (ST_Area)' : 'Area (ST_Area)'}
                        </span>
                        <span className="font-semibold text-[#0C310A] tabular-nums">
                          {Math.round(extractedSpatial.parcelMorphology.areaM2).toLocaleString(
                            isVi ? 'vi-VN' : 'en-US'
                          )}{' '}
                          m²
                        </span>
                        <span className="block text-[11px] text-[#57772E] tabular-nums">
                          {(extractedSpatial.parcelMorphology.areaM2 / 10000).toFixed(3)} ha
                        </span>
                      </div>
                      <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-3 py-2.5">
                        <span className="block text-[11px] uppercase tracking-[0.04em] text-[#664A42]">
                          {isVi ? 'Chu vi & Hình thái' : 'Perimeter & Shape'}
                        </span>
                        <span className="font-semibold text-[#0C310A] tabular-nums">
                          {Math.round(extractedSpatial.parcelMorphology.perimeterM).toLocaleString(
                            isVi ? 'vi-VN' : 'en-US'
                          )}{' '}
                          m
                        </span>
                        <span className="block text-[11px] text-[#664A42] tabular-nums">
                          {isVi ? 'Độ gọn' : 'Compactness'}:{' '}
                          {extractedSpatial.parcelMorphology.compactnessIndex.toFixed(2)}
                        </span>
                      </div>
                      <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-3 py-2.5">
                        <span className="block text-[11px] uppercase tracking-[0.04em] text-[#664A42]">
                          {isVi ? 'Địa hình nội suy' : 'Interpolated DEM'}
                        </span>
                        <span className="font-semibold text-[#0C310A] tabular-nums">
                          {extractedSpatial.gisFeatures.slopeDeg.toFixed(1)}° ·{' '}
                          {Math.round(extractedSpatial.gisFeatures.elevationM)} m
                        </span>
                        <span className="block text-[11px] text-[#57772E] tabular-nums">
                          NDVI {extractedSpatial.gisFeatures.ndvi.toFixed(2)} ·{' '}
                          {extractedSpatial.regionCode}
                        </span>
                      </div>
                      <div className="rounded-[12px] bg-[#FAF7ED] border border-[#D0D4C8]/80 px-3 py-2.5">
                        <span className="block text-[11px] uppercase tracking-[0.04em] text-[#664A42]">
                          {isVi ? 'Vùng đệm 1km / 3km' : 'Buffer 1km / 3km'}
                        </span>
                        <span className="font-semibold text-[#0C310A] tabular-nums">
                          {extractedSpatial.bufferMetrics.amenityCount1km} /{' '}
                          {extractedSpatial.bufferMetrics.amenityCount3km}{' '}
                          {isVi ? 'tiện ích' : 'amenities'}
                        </span>
                        <span className="block text-[11px] text-[#664A42] tabular-nums">
                          {extractedSpatial.bufferMetrics.tourismCount3km}{' '}
                          {isVi ? 'điểm du lịch (3km)' : 'tourism POIs (3km)'}
                        </span>
                      </div>
                    </div>

                    {/* Nearest Neighbors (PostGIS KNN <->) */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[12.5px]">
                      <div className="rounded-[12px] bg-[#FFFDF6] border border-[#D0D4C8] px-3 py-2.5 flex items-start gap-2">
                        <Navigation
                          className="w-3.5 h-3.5 text-[#57772E] mt-0.5 shrink-0"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <span className="block text-[11px] text-[#664A42]">
                            {isVi ? 'Đường bộ gần nhất (KNN)' : 'Nearest Road (KNN)'}
                          </span>
                          <span className="block font-medium text-[#0C310A] truncate">
                            {extractedSpatial.nearestRoad?.name || '—'}
                          </span>
                          <span className="text-[11.5px] font-semibold text-[#4A772F] tabular-nums">
                            {extractedSpatial.nearestRoad
                              ? formatDistanceLocalized(extractedSpatial.nearestRoad.distanceM, isVi)
                              : '—'}
                          </span>
                        </div>
                      </div>
                      <div className="rounded-[12px] bg-[#FFFDF6] border border-[#D0D4C8] px-3 py-2.5 flex items-start gap-2">
                        <Waves
                          className="w-3.5 h-3.5 text-[#57772E] mt-0.5 shrink-0"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <span className="block text-[11px] text-[#664A42]">
                            {isVi ? 'Mặt nước gần nhất (KNN)' : 'Nearest Water (KNN)'}
                          </span>
                          <span className="block font-medium text-[#0C310A] truncate">
                            {extractedSpatial.nearestWater?.name || '—'}
                          </span>
                          <span className="text-[11.5px] font-semibold text-[#4A772F] tabular-nums">
                            {extractedSpatial.nearestWater
                              ? formatDistanceLocalized(
                                  extractedSpatial.nearestWater.distanceM,
                                  isVi
                                )
                              : '—'}
                          </span>
                        </div>
                      </div>
                      <div className="rounded-[12px] bg-[#FFFDF6] border border-[#D0D4C8] px-3 py-2.5 flex items-start gap-2">
                        <Compass
                          className="w-3.5 h-3.5 text-[#57772E] mt-0.5 shrink-0"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <span className="block text-[11px] text-[#664A42]">
                            {isVi ? 'Điểm du lịch gần nhất' : 'Nearest Tourism Anchor'}
                          </span>
                          <span className="block font-medium text-[#0C310A] truncate">
                            {extractedSpatial.nearestTourism?.name || '—'}
                          </span>
                          <span className="text-[11.5px] font-semibold text-[#4A772F] tabular-nums">
                            {extractedSpatial.nearestTourism
                              ? formatDistanceLocalized(
                                  extractedSpatial.nearestTourism.distanceM,
                                  isVi
                                )
                              : '—'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {extractedSpatial.terrainZone && (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#664A42] pt-1">
                        <span className="inline-flex items-center gap-1.5">
                          <Trees className="w-3.5 h-3.5 text-[#57772E]" aria-hidden="true" />
                          <span>
                            {isVi ? 'Vùng địa hình khớp:' : 'Matched terrain zone:'}{' '}
                            <strong className="text-[#0C310A]">
                              {extractedSpatial.terrainZone.name}
                            </strong>{' '}
                            <span className="font-mono text-[11px] text-[#57772E]">
                              ({extractedSpatial.terrainZone.matchedBy})
                            </span>
                          </span>
                        </span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-[#D0D4C8]/80">
                      <span className="text-[12px] text-[#664A42]">
                        {isVi
                          ? 'Sẵn sàng chấm điểm LightGBM + SHAP trực tiếp từ ranh giới đa giác này.'
                          : 'Ready to run LightGBM + SHAP evaluation directly from this polygon boundary.'}
                      </span>
                      <button
                        type="button"
                        data-testid="evaluate-drawn-polygon-btn"
                        disabled={isEvaluating}
                        onClick={() => {
                          void handleRunEvaluation(true);
                        }}
                        className="inline-flex items-center gap-2 rounded-[104px] bg-[#0C310A] hover:bg-[#174814] disabled:opacity-50 px-5 py-2.5 text-[13px] font-semibold text-[#FAF7ED] transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#D5E798]" aria-hidden="true" />
                        <span>
                          {isEvaluating
                            ? isVi
                              ? 'Đang chấm điểm AI...'
                              : 'Scoring with AI...'
                            : isVi
                              ? 'Chấm điểm AI từ Đa giác này'
                              : 'Evaluate Drawn Polygon'}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </section>
            )}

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
        {/* Phase 9.2 — Collapsible 4-Model Benchmark & GIS Ablation Evidence Drawer */}
        {modelBenchmark && (
          <section className="mt-10 rounded-[22px] border border-[#D0D4C8] bg-[#FFFDF6] overflow-hidden">
            <button
              type="button"
              data-testid="toggle-model-benchmark-btn"
              aria-expanded={isBenchmarkExpanded}
              onClick={() => setIsBenchmarkExpanded((prev) => !prev)}
              className="w-full px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-[#FAF7ED]/80 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-full bg-[#EDF4D4] border border-[#57772E]/30 flex items-center justify-center shrink-0">
                  <BarChart3 className="w-4 h-4 text-[#0C310A]" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#57772E]">
                    {isVi
                      ? `Đối chứng 4 Thuật toán ML · GroupKFold(5) · ${modelBenchmark.modelVersion}`
                      : `4-Algorithm ML Benchmark · GroupKFold(5) · ${modelBenchmark.modelVersion}`}
                  </div>
                  <div className="font-serif text-[19px] text-[#0C310A] leading-snug">
                    {isVi
                      ? 'Bảng Thực nghiệm Đối chứng Mô hình, Ablation GIS & Kiểm định 240 Kịch bản'
                      : 'Model Comparison, GIS Feature Ablation & 240-Scenario Validation'}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <span className="rounded-full bg-[#EDF4D4] border border-[#57772E]/35 px-3 py-1 text-[12px] font-semibold text-[#0C310A] tabular-nums">
                  {modelBenchmark.metrics.selectedSuitabilityAlgorithm} · Acc{' '}
                  {(modelBenchmark.metrics.suitabilityAccuracy * 100).toFixed(1)}%
                </span>
                <span className="rounded-full bg-[#FAF7ED] border border-[#D0D4C8] px-3 py-1 text-[12px] font-medium text-[#0C310A] tabular-nums">
                  Top-3{' '}
                  {(
                    modelBenchmark.metrics.recommendationScenarioValidation.standardTop3Accuracy *
                    100
                  ).toFixed(1)}
                  %
                </span>
                <span className="rounded-full bg-[#FAF7ED] border border-[#D0D4C8] px-3 py-1 text-[12px] font-medium text-[#57772E] tabular-nums">
                  MAPE {modelBenchmark.metrics.costMapePct.toFixed(2)}%
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#D0D4C8] bg-[#FFFDF6] px-3 py-1 text-[12px] font-medium text-[#0C310A]">
                  <span>
                    {isBenchmarkExpanded
                      ? isVi
                        ? 'Thu gọn'
                        : 'Collapse'
                      : isVi
                        ? 'Xem bảng đối chứng'
                        : 'View Benchmark'}
                  </span>
                  {isBenchmarkExpanded ? (
                    <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </span>
              </div>
            </button>

            {isBenchmarkExpanded && (
              <div
                data-testid="model-benchmark-panel"
                className="px-5 sm:px-6 pb-6 pt-3 border-t border-[#D0D4C8] space-y-6"
              >
                {/* 1. 4-Algorithm GroupKFold(5) Table */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-[14px] font-semibold text-[#0C310A]">
                      {isVi
                        ? '1. Đối chứng 4 Thuật toán trên kiểm định chéo phân tầng không gian GroupKFold(5)'
                        : '1. Four-Algorithm Comparison via Spatial GroupKFold(5) by Region'}
                    </h3>
                    <span className="text-[12px] text-[#664A42] font-mono">
                      N = {modelBenchmark.metrics.datasetRows.toLocaleString(isVi ? 'vi-VN' : 'en-US')}{' '}
                      ({isVi ? 'nguồn' : 'source'}: {modelBenchmark.source})
                    </span>
                  </div>

                  <div className="overflow-x-auto rounded-[14px] border border-[#D0D4C8]">
                    <table className="w-full min-w-[640px] text-left border-collapse text-[13px]">
                      <thead>
                        <tr className="bg-[#FAF7ED] text-[#664A42] border-b border-[#D0D4C8]">
                          <th className="py-2.5 px-3.5 font-semibold">
                            {isVi ? 'Thuật toán' : 'Algorithm'}
                          </th>
                          <th className="py-2.5 px-3 font-semibold text-right">Accuracy</th>
                          <th className="py-2.5 px-3 font-semibold text-right">Macro-F1</th>
                          <th className="py-2.5 px-3 font-semibold text-right">ROC-AUC</th>
                          <th className="py-2.5 px-3 font-semibold text-right">R²</th>
                          <th className="py-2.5 px-3 font-semibold text-right">MAE</th>
                          <th className="py-2.5 px-3.5 font-semibold text-center">SHAP</th>
                        </tr>
                      </thead>
                      <tbody>
                        {modelBenchmark.metrics.spatialGroupKFoldBenchmark.map((row) => {
                          const isSelected =
                            row.algorithm === modelBenchmark.metrics.selectedSuitabilityAlgorithm;
                          return (
                            <tr
                              key={row.algorithm}
                              className={`border-b last:border-b-0 border-[#E2DDD5] ${
                                isSelected ? 'bg-[#EDF4D4]/75 font-medium' : 'bg-[#FFFDF6]'
                              }`}
                            >
                              <td className="py-2.5 px-3.5 text-[#0C310A]">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span>{row.displayName}</span>
                                  {isSelected && (
                                    <span className="rounded-full bg-[#0C310A] text-[#D5E798] px-2 py-0.5 text-[10.5px] font-semibold">
                                      {isVi ? 'Mô hình chọn' : 'Selected'}
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-2.5 px-3 text-right tabular-nums text-[#0C310A]">
                                {(row.accuracy * 100).toFixed(2)}%
                              </td>
                              <td className="py-2.5 px-3 text-right tabular-nums text-[#0C310A]">
                                {row.macroF1.toFixed(4)}
                              </td>
                              <td className="py-2.5 px-3 text-right tabular-nums text-[#0C310A]">
                                {row.rocAucOvrMacro.toFixed(4)}
                              </td>
                              <td className="py-2.5 px-3 text-right tabular-nums text-[#0C310A]">
                                {row.r2.toFixed(4)}
                              </td>
                              <td className="py-2.5 px-3 text-right tabular-nums text-[#0C310A]">
                                {row.mae.toFixed(3)}
                              </td>
                              <td className="py-2.5 px-3.5 text-center text-[12px]">
                                {row.treeExplainerCompatible ? (
                                  <span className="text-[#4A772F] font-semibold">TreeExplainer</span>
                                ) : (
                                  <span className="text-[#664A42]">Linear</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 2. GIS Ablation & 240-Scenario Validation Cards */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* GIS Ablation */}
                  <div className="rounded-[16px] border border-[#D0D4C8] bg-[#FAF7ED] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-[13.5px] font-semibold text-[#0C310A]">
                        {isVi
                          ? '2. Thực nghiệm Ablation vai trò đặc trưng không gian GIS'
                          : '2. GIS Spatial Feature Ablation Study'}
                      </h4>
                      <span className="text-[11.5px] font-mono text-[#57772E]">
                        {modelBenchmark.metrics.gisAblation.evaluatedAlgorithm}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 text-[12.5px]">
                      <div className="rounded-[12px] bg-[#FFFDF6] border border-[#57772E]/35 p-3 space-y-1">
                        <div className="text-[11px] font-semibold uppercase text-[#4A772F]">
                          {isVi
                            ? `Đủ đặc trưng GIS (${modelBenchmark.metrics.gisAblation.withGisFeatures.featureCount})`
                            : `With GIS (${modelBenchmark.metrics.gisAblation.withGisFeatures.featureCount} features)`}
                        </div>
                        <div className="text-[#0C310A] tabular-nums">
                          Acc:{' '}
                          <strong>
                            {(
                              modelBenchmark.metrics.gisAblation.withGisFeatures.accuracy * 100
                            ).toFixed(2)}
                            %
                          </strong>
                        </div>
                        <div className="text-[#664A42] tabular-nums">
                          Macro-F1:{' '}
                          {modelBenchmark.metrics.gisAblation.withGisFeatures.macroF1.toFixed(4)} ·
                          R²: {modelBenchmark.metrics.gisAblation.withGisFeatures.r2.toFixed(4)}
                        </div>
                        <div className="text-[#664A42] tabular-nums">
                          MAE: {modelBenchmark.metrics.gisAblation.withGisFeatures.mae.toFixed(3)}
                        </div>
                      </div>

                      <div className="rounded-[12px] bg-[#FFFDF6] border border-[#D0D4C8] p-3 space-y-1">
                        <div className="text-[11px] font-semibold uppercase text-[#664A42]">
                          {isVi
                            ? `Bỏ đặc trưng GIS (${modelBenchmark.metrics.gisAblation.withoutGisFeatures.featureCount})`
                            : `Without GIS (${modelBenchmark.metrics.gisAblation.withoutGisFeatures.featureCount} features)`}
                        </div>
                        <div className="text-[#0C310A] tabular-nums">
                          Acc:{' '}
                          <strong>
                            {(
                              modelBenchmark.metrics.gisAblation.withoutGisFeatures.accuracy * 100
                            ).toFixed(2)}
                            %
                          </strong>
                        </div>
                        <div className="text-[#664A42] tabular-nums">
                          Macro-F1:{' '}
                          {modelBenchmark.metrics.gisAblation.withoutGisFeatures.macroF1.toFixed(4)}{' '}
                          · R²:{' '}
                          {modelBenchmark.metrics.gisAblation.withoutGisFeatures.r2.toFixed(4)}
                        </div>
                        <div className="text-[#664A42] tabular-nums">
                          MAE:{' '}
                          {modelBenchmark.metrics.gisAblation.withoutGisFeatures.mae.toFixed(3)}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 text-[11.5px] font-semibold">
                      <span className="rounded-full bg-[#D5E798] text-[#0C310A] px-2.5 py-0.5 tabular-nums">
                        +{(modelBenchmark.metrics.gisAblation.gisLift.deltaAccuracy * 100).toFixed(1)}
                        % Acc
                      </span>
                      <span className="rounded-full bg-[#D5E798] text-[#0C310A] px-2.5 py-0.5 tabular-nums">
                        +{modelBenchmark.metrics.gisAblation.gisLift.deltaMacroF1.toFixed(3)}{' '}
                        Macro-F1
                      </span>
                      <span className="rounded-full bg-[#D5E798] text-[#0C310A] px-2.5 py-0.5 tabular-nums">
                        +{modelBenchmark.metrics.gisAblation.gisLift.deltaR2.toFixed(3)} R²
                      </span>
                      <span className="rounded-full bg-[#D5E798] text-[#0C310A] px-2.5 py-0.5 tabular-nums">
                        -{modelBenchmark.metrics.gisAblation.gisLift.deltaMae.toFixed(2)} MAE
                      </span>
                    </div>
                  </div>

                  {/* 240-Scenario Recommendation Validation + Cost GBR */}
                  <div className="rounded-[16px] border border-[#D0D4C8] bg-[#FAF7ED] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-[13.5px] font-semibold text-[#0C310A]">
                        {isVi
                          ? `3. Kiểm định ${modelBenchmark.metrics.recommendationScenarioValidation.scenarioCount} Kịch bản Tư vấn & Dự toán GBR`
                          : `3. ${modelBenchmark.metrics.recommendationScenarioValidation.scenarioCount}-Scenario Advisory & GBR Cost Accuracy`}
                      </h4>
                      {modelBenchmark.metrics.recommendationScenarioValidation.passedTarget && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#D5E798] text-[#0C310A] px-2.5 py-0.5 text-[11px] font-semibold">
                          <CheckCircle2 className="w-3 h-3 text-[#4A772F]" aria-hidden="true" />
                          <span>{isVi ? 'Đạt chỉ tiêu' : 'Target Met'}</span>
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 text-[12.5px]">
                      <div className="rounded-[12px] bg-[#FFFDF6] border border-[#D0D4C8] p-3">
                        <div className="text-[11px] text-[#664A42]">
                          {isVi ? 'Đề xuất Standard Top-3' : 'Standard Plan Top-3'}
                        </div>
                        <div className="text-[20px] font-semibold text-[#0C310A] tabular-nums">
                          {(
                            modelBenchmark.metrics.recommendationScenarioValidation
                              .standardTop3Accuracy * 100
                          ).toFixed(2)}
                          %
                        </div>
                        <div className="text-[11px] text-[#57772E] tabular-nums">
                          Top-1:{' '}
                          {(
                            modelBenchmark.metrics.recommendationScenarioValidation
                              .standardTop1Accuracy * 100
                          ).toFixed(1)}
                          % · {isVi ? 'Mục tiêu ≥ 85%' : 'Goal ≥ 85%'}
                        </div>
                      </div>

                      <div className="rounded-[12px] bg-[#FFFDF6] border border-[#D0D4C8] p-3">
                        <div className="text-[11px] text-[#664A42]">
                          {isVi ? 'Mô hình Giải pháp (Solution) Top-3' : 'Housing Solution Top-3'}
                        </div>
                        <div className="text-[20px] font-semibold text-[#0C310A] tabular-nums">
                          {(
                            modelBenchmark.metrics.recommendationScenarioValidation
                              .housingSolutionTop3Accuracy * 100
                          ).toFixed(2)}
                          %
                        </div>
                        <div className="text-[11px] text-[#57772E] tabular-nums">
                          Top-1:{' '}
                          {(
                            modelBenchmark.metrics.recommendationScenarioValidation
                              .housingSolutionTop1Accuracy * 100
                          ).toFixed(1)}
                          %
                        </div>
                      </div>
                    </div>

                    <div className="rounded-[12px] bg-[#FFFDF6] border border-[#57772E]/30 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                      <span className="text-[#664A42]">
                        {isVi
                          ? 'Mô hình dự toán chi phí GradientBoostingRegressor:'
                          : 'GradientBoostingRegressor site-prep cost model:'}
                      </span>
                      <span className="font-semibold text-[#0C310A] tabular-nums">
                        MAPE {modelBenchmark.metrics.costMapePct.toFixed(2)}% · R²{' '}
                        {modelBenchmark.metrics.costR2.toFixed(4)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
        {!modelBenchmark && isLoadingBenchmark && (
          <div className="mt-8 text-[12.5px] text-[#664A42]">
            {isVi ? 'Đang tải bảng đối chứng 4 mô hình ML...' : 'Loading 4-model ML benchmark...'}
          </div>
        )}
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
