/// <reference types="vite/client" />
import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import type { GeoJSONSource, Map as MapLibreMap, MapMouseEvent } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Crosshair, LocateFixed, Maximize2 } from 'lucide-react';
import type { LandParcelDto } from '../../api/types';
import { useLocale } from '../../i18n';
import {
  applyHutsPastelTheme,
  FALLBACK_MAP_STYLE_URL,
  PRIMARY_MAP_STYLE_URL,
} from '../portfolio/mapStyle';
import { escapeHtml } from './printableDossier';
import { EvaluationInputMode, REGION_OPTIONS } from './types';

const POLYGON_SOURCE_ID = 'tie-land-polygons';
const POINT_SOURCE_ID = 'tie-land-points';
const CUSTOM_PIN_SOURCE_ID = 'tie-land-custom-pin';
const RADIUS_SOURCE_ID = 'tie-land-radius';

const LAYER_POLY_FILL = 'tie-land-poly-fill';
const LAYER_POLY_LINE = 'tie-land-poly-line';
const LAYER_POINT_HALO = 'tie-land-point-halo';
const LAYER_POINT_DOT = 'tie-land-point-dot';
const LAYER_CUSTOM_PIN = 'tie-land-custom-pin-dot';
const LAYER_RADIUS_FILL = 'tie-land-radius-fill';
const LAYER_RADIUS_LINE = 'tie-land-radius-line';

export interface LandGisMapProps {
  parcels: LandParcelDto[];
  selectedParcelCode: string | null;
  activeRegionCode: string;
  inputMode: EvaluationInputMode;
  customCoords: { lat: number; lng: number } | null;
  evaluatedParcel?: LandParcelDto | null;
  radiusCenter?: { lat: number; lng: number } | null;
  radiusKm?: number | null;
  onSelectParcel: (parcel: LandParcelDto) => void;
  onPickCustomCoords: (coords: { lat: number; lng: number }) => void;
}

function buildFallbackPolygon(lat: number, lng: number, areaM2: number): GeoJSON.Polygon {
  const halfSideM = Math.sqrt(Math.max(400, areaM2)) / 2;
  const dLat = halfSideM / 111320;
  const dLng = halfSideM / (111320 * Math.max(0.15, Math.cos((lat * Math.PI) / 180)));
  return {
    type: 'Polygon',
    coordinates: [
      [
        [lng - dLng, lat - dLat],
        [lng + dLng, lat - dLat],
        [lng + dLng, lat + dLat],
        [lng - dLng, lat + dLat],
        [lng - dLng, lat - dLat],
      ],
    ],
  };
}

function buildGeoCircle(
  lat: number,
  lng: number,
  radiusKm: number,
  steps = 48
): GeoJSON.FeatureCollection<GeoJSON.Polygon> {
  const coords: [number, number][] = [];
  const latRad = (lat * Math.PI) / 180;
  const dLat = radiusKm / 111.32;
  const dLng = radiusKm / (111.32 * Math.max(0.15, Math.cos(latRad)));

  for (let i = 0; i <= steps; i += 1) {
    const angle = (i / steps) * Math.PI * 2;
    coords.push([lng + dLng * Math.cos(angle), lat + dLat * Math.sin(angle)]);
  }

  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { radiusKm },
        geometry: {
          type: 'Polygon',
          coordinates: [coords],
        },
      },
    ],
  };
}

function parcelsToPolygonGeoJson(
  parcels: LandParcelDto[],
  selectedCode: string | null,
  evaluatedParcel?: LandParcelDto | null
): GeoJSON.FeatureCollection<GeoJSON.Geometry> {
  const features: GeoJSON.Feature<GeoJSON.Geometry>[] = parcels.map((parcel) => {
    const geom =
      parcel.boundaryGeoJson &&
      typeof parcel.boundaryGeoJson.type === 'string' &&
      Array.isArray((parcel.boundaryGeoJson as { coordinates?: unknown }).coordinates)
        ? (parcel.boundaryGeoJson as unknown as GeoJSON.Geometry)
        : buildFallbackPolygon(parcel.latitude, parcel.longitude, parcel.areaM2);

    return {
      type: 'Feature',
      geometry: geom,
      properties: {
        parcelCode: parcel.parcelCode,
        title: parcel.title,
        regionCode: parcel.regionCode,
        slopeDeg: parcel.slopeDeg,
        areaM2: parcel.areaM2,
        isSelected: selectedCode === parcel.parcelCode,
      },
    };
  });

  if (
    evaluatedParcel &&
    evaluatedParcel.parcelCode.startsWith('TIE-CUSTOM-') &&
    !parcels.some((p) => p.parcelCode === evaluatedParcel.parcelCode)
  ) {
    const geom =
      evaluatedParcel.boundaryGeoJson &&
      typeof evaluatedParcel.boundaryGeoJson.type === 'string'
        ? (evaluatedParcel.boundaryGeoJson as unknown as GeoJSON.Geometry)
        : buildFallbackPolygon(
            evaluatedParcel.latitude,
            evaluatedParcel.longitude,
            evaluatedParcel.areaM2
          );
    features.push({
      type: 'Feature',
      geometry: geom,
      properties: {
        parcelCode: evaluatedParcel.parcelCode,
        title: evaluatedParcel.title,
        regionCode: evaluatedParcel.regionCode,
        slopeDeg: evaluatedParcel.slopeDeg,
        areaM2: evaluatedParcel.areaM2,
        isSelected: true,
      },
    });
  }

  return {
    type: 'FeatureCollection',
    features,
  };
}

function parcelsToPointGeoJson(
  parcels: LandParcelDto[],
  selectedCode: string | null
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: 'FeatureCollection',
    features: parcels.map((parcel) => ({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [parcel.longitude, parcel.latitude],
      },
      properties: {
        parcelCode: parcel.parcelCode,
        title: parcel.title,
        slopeDeg: parcel.slopeDeg,
        isSelected: selectedCode === parcel.parcelCode,
      },
    })),
  };
}

function customPinToGeoJson(
  coords: { lat: number; lng: number } | null
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  if (!coords) {
    return { type: 'FeatureCollection', features: [] };
  }
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [coords.lng, coords.lat],
        },
        properties: { label: 'Custom Pin' },
      },
    ],
  };
}

export const LandGisMap: React.FC<LandGisMapProps> = ({
  parcels,
  selectedParcelCode,
  activeRegionCode,
  inputMode,
  customCoords,
  evaluatedParcel,
  radiusCenter,
  radiusKm,
  onSelectParcel,
  onPickCustomCoords,
}) => {
  const { locale } = useLocale();
  const isVi = locale === 'vi';
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const [isMapReady, setIsMapReady] = useState(false);

  const localeRef = useRef(locale);
  localeRef.current = locale;
  const parcelsRef = useRef(parcels);
  parcelsRef.current = parcels;
  const inputModeRef = useRef(inputMode);
  inputModeRef.current = inputMode;
  const onSelectParcelRef = useRef(onSelectParcel);
  onSelectParcelRef.current = onSelectParcel;
  const onPickCustomCoordsRef = useRef(onPickCustomCoords);
  onPickCustomCoordsRef.current = onPickCustomCoords;

  const polygonGeoJson = useMemo(
    () => parcelsToPolygonGeoJson(parcels, selectedParcelCode, evaluatedParcel),
    [parcels, selectedParcelCode, evaluatedParcel]
  );
  const pointGeoJson = useMemo(
    () => parcelsToPointGeoJson(parcels, selectedParcelCode),
    [parcels, selectedParcelCode]
  );
  const customPinGeoJson = useMemo(() => customPinToGeoJson(customCoords), [customCoords]);
  const radiusGeoJson = useMemo(() => {
    if (radiusCenter && radiusKm && radiusKm > 0) {
      return buildGeoCircle(radiusCenter.lat, radiusCenter.lng, radiusKm);
    }
    return { type: 'FeatureCollection' as const, features: [] };
  }, [radiusCenter, radiusKm]);

  const polygonGeoRef = useRef(polygonGeoJson);
  polygonGeoRef.current = polygonGeoJson;
  const pointGeoRef = useRef(pointGeoJson);
  pointGeoRef.current = pointGeoJson;
  const customPinRef = useRef(customPinGeoJson);
  customPinRef.current = customPinGeoJson;
  const radiusGeoRef = useRef(radiusGeoJson);
  radiusGeoRef.current = radiusGeoJson;

  // Mount MapLibre GL instance once
  useEffect(() => {
    const containerEl = containerRef.current;
    if (!containerEl) return;

    let primaryLoaded = false;
    let fallbackApplied = false;

    maplibregl.setWorkerUrl(maplibreWorkerUrl);

    const map = new maplibregl.Map({
      container: containerEl,
      style: PRIMARY_MAP_STYLE_URL,
      center: [105.382, 21.078],
      zoom: 11.4,
      minZoom: 2.2,
      maxZoom: 18,
      pitch: 0,
      bearing: 0,
      dragRotate: false,
      pitchWithRotate: false,
      attributionControl: false,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left');
    mapRef.current = map;

    const setupLayers = () => {
      applyHutsPastelTheme(map);

      if (!map.getSource(RADIUS_SOURCE_ID)) {
        map.addSource(RADIUS_SOURCE_ID, {
          type: 'geojson',
          data: radiusGeoRef.current,
        });
      }
      if (!map.getSource(POLYGON_SOURCE_ID)) {
        map.addSource(POLYGON_SOURCE_ID, {
          type: 'geojson',
          data: polygonGeoRef.current,
        });
      }
      if (!map.getSource(POINT_SOURCE_ID)) {
        map.addSource(POINT_SOURCE_ID, {
          type: 'geojson',
          data: pointGeoRef.current,
        });
      }
      if (!map.getSource(CUSTOM_PIN_SOURCE_ID)) {
        map.addSource(CUSTOM_PIN_SOURCE_ID, {
          type: 'geojson',
          data: customPinRef.current,
        });
      }

      if (!map.getLayer(LAYER_RADIUS_FILL)) {
        map.addLayer({
          id: LAYER_RADIUS_FILL,
          type: 'fill',
          source: RADIUS_SOURCE_ID,
          paint: {
            'fill-color': '#57772E',
            'fill-opacity': 0.08,
          },
        });
      }
      if (!map.getLayer(LAYER_RADIUS_LINE)) {
        map.addLayer({
          id: LAYER_RADIUS_LINE,
          type: 'line',
          source: RADIUS_SOURCE_ID,
          paint: {
            'line-color': '#57772E',
            'line-width': 1.75,
            'line-dasharray': [4, 3],
          },
        });
      }

      if (!map.getLayer(LAYER_POLY_FILL)) {
        map.addLayer({
          id: LAYER_POLY_FILL,
          type: 'fill',
          source: POLYGON_SOURCE_ID,
          paint: {
            'fill-color': [
              'case',
              ['==', ['get', 'isSelected'], true],
              '#0C310A',
              ['<=', ['get', 'slopeDeg'], 10],
              '#6E9B3B',
              ['<=', ['get', 'slopeDeg'], 18],
              '#C7922E',
              '#BF4A30',
            ],
            'fill-opacity': ['case', ['==', ['get', 'isSelected'], true], 0.45, 0.28],
          },
        });
      }

      if (!map.getLayer(LAYER_POLY_LINE)) {
        map.addLayer({
          id: LAYER_POLY_LINE,
          type: 'line',
          source: POLYGON_SOURCE_ID,
          paint: {
            'line-color': [
              'case',
              ['==', ['get', 'isSelected'], true],
              '#0C310A',
              '#3E5A20',
            ],
            'line-width': ['case', ['==', ['get', 'isSelected'], true], 3, 1.8],
          },
        });
      }

      if (!map.getLayer(LAYER_POINT_HALO)) {
        map.addLayer({
          id: LAYER_POINT_HALO,
          type: 'circle',
          source: POINT_SOURCE_ID,
          paint: {
            'circle-radius': ['case', ['==', ['get', 'isSelected'], true], 14, 9],
            'circle-color': ['case', ['==', ['get', 'isSelected'], true], '#D5E798', '#FFFDF6'],
            'circle-opacity': ['case', ['==', ['get', 'isSelected'], true], 0.85, 0.8],
            'circle-stroke-width': 1.5,
            'circle-stroke-color': '#0C310A',
          },
        });
      }

      if (!map.getLayer(LAYER_POINT_DOT)) {
        map.addLayer({
          id: LAYER_POINT_DOT,
          type: 'circle',
          source: POINT_SOURCE_ID,
          paint: {
            'circle-radius': ['case', ['==', ['get', 'isSelected'], true], 6.5, 4.5],
            'circle-color': [
              'case',
              ['==', ['get', 'isSelected'], true],
              '#0C310A',
              ['<=', ['get', 'slopeDeg'], 10],
              '#57772E',
              ['<=', ['get', 'slopeDeg'], 18],
              '#B97D19',
              '#B4432C',
            ],
          },
        });
      }

      if (!map.getLayer(LAYER_CUSTOM_PIN)) {
        map.addLayer({
          id: LAYER_CUSTOM_PIN,
          type: 'circle',
          source: CUSTOM_PIN_SOURCE_ID,
          paint: {
            'circle-radius': 8.5,
            'circle-color': '#B4432C',
            'circle-stroke-width': 3,
            'circle-stroke-color': '#FFFDF6',
          },
        });
      }
    };

    map.on('style.load', () => {
      primaryLoaded = true;
      setupLayers();
    });

    map.on('load', () => {
      setupLayers();
      map.resize();
      setIsMapReady(true);
    });

    map.on('error', () => {
      if (!primaryLoaded && !fallbackApplied) {
        fallbackApplied = true;
        map.setStyle(FALLBACK_MAP_STYLE_URL);
      }
    });

    const fallbackTimer = window.setTimeout(() => {
      if (!primaryLoaded && !fallbackApplied) {
        fallbackApplied = true;
        map.setStyle(FALLBACK_MAP_STYLE_URL);
      }
    }, 5500);

    const hoverPopup = new maplibregl.Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 14,
      maxWidth: '260px',
    });
    popupRef.current = hoverPopup;

    const handleEnterParcel = (e: MapMouseEvent) => {
      if (inputModeRef.current === 'catalog') {
        map.getCanvas().style.cursor = 'pointer';
      }
      const queryable = [LAYER_POINT_DOT, LAYER_POINT_HALO, LAYER_POLY_FILL].filter((id) =>
        Boolean(map.getLayer(id))
      );
      if (queryable.length === 0) return;
      const hits = map.queryRenderedFeatures(e.point, { layers: queryable });
      const code = hits[0]?.properties?.parcelCode;
      if (typeof code !== 'string') return;
      const matched = parcelsRef.current.find((p) => p.parcelCode === code);
      if (!matched) return;
      const vi = localeRef.current === 'vi';
      const font = vi
        ? "'Be Vietnam Pro', system-ui, sans-serif"
        : "system-ui, -apple-system, sans-serif";
      const html = `
        <div style="font-family:${font};color:#0C310A;font-size:12px;line-height:1.45;">
          <div style="font-weight:700;color:#57772E;">${escapeHtml(matched.parcelCode)} · ${escapeHtml(matched.regionCode)}</div>
          <div style="font-weight:600;margin-top:2px;">${escapeHtml(matched.title)}</div>
          <div style="color:#664A42;margin-top:3px;">
            ${escapeHtml(Math.round(matched.areaM2).toLocaleString(vi ? 'vi-VN' : 'en-US'))} m² ·
            ${vi ? 'Dốc' : 'Slope'} ${escapeHtml(matched.slopeDeg.toFixed(1))}° ·
            NDVI ${escapeHtml(matched.ndvi.toFixed(2))}
          </div>
        </div>
      `;
      hoverPopup.setLngLat([matched.longitude, matched.latitude]).setHTML(html).addTo(map);
    };
    const handleLeaveParcel = () => {
      map.getCanvas().style.cursor = inputModeRef.current === 'custom' ? 'crosshair' : '';
      hoverPopup.remove();
    };

    for (const lid of [LAYER_POLY_FILL, LAYER_POINT_HALO, LAYER_POINT_DOT]) {
      map.on('mouseenter', lid, handleEnterParcel);
      map.on('mouseleave', lid, handleLeaveParcel);
    }

    map.on('click', (e: MapMouseEvent) => {
      if (inputModeRef.current === 'custom') {
        onPickCustomCoordsRef.current({
          lat: Number(e.lngLat.lat.toFixed(6)),
          lng: Number(e.lngLat.lng.toFixed(6)),
        });
        return;
      }

      const queryable = [LAYER_POINT_DOT, LAYER_POINT_HALO, LAYER_POLY_FILL].filter((id) =>
        Boolean(map.getLayer(id))
      );
      if (queryable.length === 0) return;

      const hits = map.queryRenderedFeatures(e.point, { layers: queryable });
      if (hits.length === 0) return;
      const code = hits[0].properties?.parcelCode;
      if (typeof code !== 'string') return;
      const matched = parcelsRef.current.find((p) => p.parcelCode === code);
      if (matched) {
        onSelectParcelRef.current(matched);
      }
    });

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            map.resize();
          })
        : null;
    if (ro) ro.observe(containerEl);

    return () => {
      window.clearTimeout(fallbackTimer);
      ro?.disconnect();
      popupRef.current?.remove();
      popupRef.current = null;
      mapRef.current = null;
      setIsMapReady(false);
      map.remove();
    };
  }, []);

  // Sync cursor style when switching inputMode
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady) return;
    map.getCanvas().style.cursor = inputMode === 'custom' ? 'crosshair' : '';
  }, [inputMode, isMapReady]);

  // Sync GeoJSON sources reactively
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady) return;
    (map.getSource(POLYGON_SOURCE_ID) as GeoJSONSource | undefined)?.setData(polygonGeoJson);
    (map.getSource(POINT_SOURCE_ID) as GeoJSONSource | undefined)?.setData(pointGeoJson);
    (map.getSource(CUSTOM_PIN_SOURCE_ID) as GeoJSONSource | undefined)?.setData(customPinGeoJson);
    (map.getSource(RADIUS_SOURCE_ID) as GeoJSONSource | undefined)?.setData(radiusGeoJson);
  }, [polygonGeoJson, pointGeoJson, customPinGeoJson, radiusGeoJson, isMapReady]);

  // Fly/fit bounds when region changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady) return;

    if (activeRegionCode !== 'ALL') {
      const regionParcels = parcels.filter(
        (p) => p.regionCode.toUpperCase() === activeRegionCode.toUpperCase()
      );
      if (regionParcels.length >= 2) {
        const bounds = new maplibregl.LngLatBounds();
        for (const p of regionParcels) {
          bounds.extend([p.longitude, p.latitude]);
        }
        map.fitBounds(bounds, { padding: 68, maxZoom: 14.5, duration: 750 });
        return;
      }
      if (regionParcels.length === 1) {
        map.flyTo({
          center: [regionParcels[0].longitude, regionParcels[0].latitude],
          zoom: 15.2,
          duration: 750,
        });
        return;
      }
    }

    const regionCfg = REGION_OPTIONS.find((r) => r.code === activeRegionCode) || REGION_OPTIONS[0];
    map.flyTo({
      center: regionCfg.center,
      zoom: regionCfg.zoom,
      duration: 750,
    });
  }, [activeRegionCode, parcels, isMapReady]);

  // Zoom closely into selected parcel polygon so PostGIS boundary is clearly visible
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady || !selectedParcelCode || inputMode !== 'catalog') return;
    const selected = parcels.find((p) => p.parcelCode === selectedParcelCode);
    if (!selected) return;
    map.flyTo({
      center: [selected.longitude, selected.latitude],
      zoom: Math.max(map.getZoom(), 15.4),
      duration: 650,
    });
  }, [selectedParcelCode, inputMode, isMapReady]);

  const handleFocusSelected = () => {
    const map = mapRef.current;
    if (!map) return;
    if (inputMode === 'custom' && customCoords) {
      map.flyTo({ center: [customCoords.lng, customCoords.lat], zoom: 15.5, duration: 600 });
      return;
    }
    const selected = parcels.find((p) => p.parcelCode === selectedParcelCode);
    if (selected) {
      map.flyTo({ center: [selected.longitude, selected.latitude], zoom: 16.0, duration: 600 });
    }
  };

  const handleResetView = () => {
    const map = mapRef.current;
    if (!map) return;
    const regionCfg = REGION_OPTIONS.find((r) => r.code === activeRegionCode) || REGION_OPTIONS[0];
    map.flyTo({ center: regionCfg.center, zoom: regionCfg.zoom, duration: 650 });
  };

  return (
    <div
      data-lenis-prevent
      className="relative w-full h-[420px] sm:h-[480px] lg:h-[560px] rounded-[20px] [overflow:clip] border border-[#D0D4C8] bg-[#FAF9F5]"
    >
      <div ref={containerRef} className="absolute inset-0 w-full h-full" />

      {/* Top-Left Mode Indicator & Camera Controls */}
      <div className="absolute top-3.5 left-3.5 z-10 flex flex-wrap items-center gap-2 max-w-[calc(100%-56px)]">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFDF6]/95 backdrop-blur-sm border border-[#D0D4C8] px-3.5 py-1.5 text-[12px] font-medium text-[#0C310A] shadow-sm">
          {inputMode === 'custom' ? (
            <>
              <Crosshair className="w-3.5 h-3.5 text-[#B4432C]" aria-hidden="true" />
              <span>
                {isVi
                  ? 'Click bất kỳ điểm nào trên bản đồ để chấm tọa độ thẩm định'
                  : 'Click anywhere on map to drop evaluation pin'}
              </span>
            </>
          ) : (
            <>
              <span className="w-2.5 h-2.5 rounded-full bg-[#57772E]" aria-hidden="true" />
              <span>
                {isVi
                  ? `${parcels.length} thửa đất PostGIS · Click vào đa giác để chọn`
                  : `${parcels.length} PostGIS parcels visible · Click a parcel polygon`}
              </span>
            </>
          )}
        </span>

        <button
          type="button"
          onClick={handleFocusSelected}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFDF6]/95 hover:bg-[#D5E798] border border-[#D0D4C8] px-3 py-1.5 text-[12px] font-medium text-[#0C310A] transition-colors cursor-pointer shadow-sm"
        >
          <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isVi ? 'Phóng tới thửa' : 'Zoom to Parcel'}</span>
        </button>

        <button
          type="button"
          onClick={handleResetView}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFDF6]/95 hover:bg-[#D5E798] border border-[#D0D4C8] px-3 py-1.5 text-[12px] font-medium text-[#0C310A] transition-colors cursor-pointer shadow-sm"
        >
          <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isVi ? 'Toàn vùng' : 'Region View'}</span>
        </button>
      </div>

      {/* Bottom-Right Slope & Polygon Legend (offset cleanly above bottom-left map attribution) */}
      <div className="absolute bottom-10 right-3.5 z-10 rounded-[14px] bg-[#FFFDF6]/95 backdrop-blur-sm border border-[#D0D4C8] px-3.5 py-2.5 text-[12px] text-[#1E1414] shadow-sm">
        <div className="font-medium text-[#0C310A] mb-1.5">
          {isVi ? 'Phân cấp độ dốc DEM' : 'DEM Slope Classification'}
        </div>
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-[#6E9B3B] border border-[#3E5A20]" />
            <span>{isVi ? '≤ 10° Thoai thoải' : '≤ 10° Gentle'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-[#C7922E] border border-[#8A6114]" />
            <span>{isVi ? '10°–18° Dốc vừa' : '10°–18° Sloped'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-[#BF4A30] border border-[#7F2918]" />
            <span>{isVi ? '> 18° Dốc cao' : '> 18° Steep'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-[#0C310A] border border-[#0C310A]" />
            <span>{isVi ? 'Đang chọn' : 'Selected'}</span>
          </span>
        </div>
      </div>
    </div>
  );
};

export default LandGisMap;
