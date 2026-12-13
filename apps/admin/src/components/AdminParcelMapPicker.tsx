/// <reference types="vite/client" />
import React, { useEffect, useMemo, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import type { GeoJSONSource, Map as MapLibreMap, MapMouseEvent } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Crosshair } from 'lucide-react';
import { ADMIN_REGION_OPTIONS } from '../api/types';
import { ADMIN_I18N, useAdminLocale } from '../i18n';
import {
  applyTieAdminMapTheme,
  FALLBACK_MAP_STYLE_URL,
  PRIMARY_MAP_STYLE_URL,
} from './mapStyle';

const PREVIEW_POLY_SOURCE = 'tie-admin-picker-poly-src';
const PREVIEW_PIN_SOURCE = 'tie-admin-picker-pin-src';
const PREVIEW_POLY_FILL = 'tie-admin-picker-poly-fill';
const PREVIEW_POLY_LINE = 'tie-admin-picker-poly-line';
const PREVIEW_PIN_LAYER = 'tie-admin-picker-pin-circle';

export interface AdminParcelMapPickerProps {
  latitude: number;
  longitude: number;
  areaM2: number;
  regionCode: string;
  onPickCoords: (coords: { latitude: number; longitude: number }) => void;
  onQuickRegion?: (regionCode: string) => void;
}

function buildPreviewPolygon(
  lat: number,
  lng: number,
  areaM2: number
): GeoJSON.FeatureCollection<GeoJSON.Polygon> {
  const safeArea = Math.max(200, Math.min(500000, areaM2 || 1800));
  const halfWidthM = Math.sqrt(safeArea * 1.35) / 2.0;
  const halfHeightM = safeArea / (2.0 * halfWidthM) / 2.0;
  const dLat = halfHeightM / 111320.0;
  const dLng =
    halfWidthM / (111320.0 * Math.max(0.1, Math.cos((lat * Math.PI) / 180.0)));

  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {},
        geometry: {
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
        },
      },
    ],
  };
}

function buildPreviewPin(
  lat: number,
  lng: number
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'Point',
          coordinates: [lng, lat],
        },
      },
    ],
  };
}

export const AdminParcelMapPicker: React.FC<AdminParcelMapPickerProps> = ({
  latitude,
  longitude,
  areaM2,
  regionCode,
  onPickCoords,
  onQuickRegion,
}) => {
  const { locale } = useAdminLocale();
  const copy = ADMIN_I18N[locale].parcels;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const onPickRef = useRef(onPickCoords);
  onPickRef.current = onPickCoords;

  const safeLat = Number.isFinite(latitude) ? latitude : 21.0842;
  const safeLng = Number.isFinite(longitude) ? longitude : 105.3691;

  const polyGeo = useMemo(
    () => buildPreviewPolygon(safeLat, safeLng, areaM2),
    [safeLat, safeLng, areaM2]
  );
  const pinGeo = useMemo(
    () => buildPreviewPin(safeLat, safeLng),
    [safeLat, safeLng]
  );

  const polyRef = useRef(polyGeo);
  polyRef.current = polyGeo;
  const pinRef = useRef(pinGeo);
  pinRef.current = pinGeo;

  useEffect(() => {
    const containerEl = containerRef.current;
    if (!containerEl) return;

    let primaryLoaded = false;
    let fallbackApplied = false;

    maplibregl.setWorkerUrl(maplibreWorkerUrl);

    const map = new maplibregl.Map({
      container: containerEl,
      style: PRIMARY_MAP_STYLE_URL,
      center: [safeLng, safeLat],
      zoom: 13.5,
      minZoom: 2.5,
      maxZoom: 18,
      dragRotate: false,
      pitchWithRotate: false,
      attributionControl: false,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    mapRef.current = map;

    const mountLayers = () => {
      applyTieAdminMapTheme(map);

      if (!map.getSource(PREVIEW_POLY_SOURCE)) {
        map.addSource(PREVIEW_POLY_SOURCE, {
          type: 'geojson',
          data: polyRef.current,
        });
      }
      if (!map.getSource(PREVIEW_PIN_SOURCE)) {
        map.addSource(PREVIEW_PIN_SOURCE, {
          type: 'geojson',
          data: pinRef.current,
        });
      }

      if (!map.getLayer(PREVIEW_POLY_FILL)) {
        map.addLayer({
          id: PREVIEW_POLY_FILL,
          type: 'fill',
          source: PREVIEW_POLY_SOURCE,
          paint: {
            'fill-color': '#2F5D28',
            'fill-opacity': 0.25,
          },
        });
      }
      if (!map.getLayer(PREVIEW_POLY_LINE)) {
        map.addLayer({
          id: PREVIEW_POLY_LINE,
          type: 'line',
          source: PREVIEW_POLY_SOURCE,
          paint: {
            'line-color': '#0C310A',
            'line-width': 2.2,
          },
        });
      }
      if (!map.getLayer(PREVIEW_PIN_LAYER)) {
        map.addLayer({
          id: PREVIEW_PIN_LAYER,
          type: 'circle',
          source: PREVIEW_PIN_SOURCE,
          paint: {
            'circle-radius': 6.5,
            'circle-color': '#0C310A',
            'circle-stroke-color': '#CBE282',
            'circle-stroke-width': 2.5,
          },
        });
      }
    };

    map.on('style.load', () => {
      primaryLoaded = true;
      mountLayers();
    });

    map.on('error', () => {
      if (!primaryLoaded && !fallbackApplied) {
        fallbackApplied = true;
        map.setStyle(FALLBACK_MAP_STYLE_URL);
      }
    });

    map.on('click', (ev: MapMouseEvent) => {
      const nextLat = Number(ev.lngLat.lat.toFixed(6));
      const nextLng = Number(ev.lngLat.lng.toFixed(6));
      onPickRef.current({ latitude: nextLat, longitude: nextLng });
    });

    const resizeTimer = window.setTimeout(() => {
      map.resize();
    }, 150);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const polySrc = map.getSource(PREVIEW_POLY_SOURCE) as GeoJSONSource | undefined;
    if (polySrc) polySrc.setData(polyGeo);
    const pinSrc = map.getSource(PREVIEW_PIN_SOURCE) as GeoJSONSource | undefined;
    if (pinSrc) pinSrc.setData(pinGeo);
  }, [polyGeo, pinGeo]);

  const handleFlyRegion = (code: string) => {
    const opt = ADMIN_REGION_OPTIONS.find((r) => r.code === code);
    if (!opt) return;
    mapRef.current?.flyTo({ center: opt.center, zoom: opt.zoom, duration: 650 });
    onQuickRegion?.(code);
    onPickCoords({
      latitude: Number(opt.center[1].toFixed(6)),
      longitude: Number(opt.center[0].toFixed(6)),
    });
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#182218]">
          <Crosshair className="h-3.5 w-3.5 text-[#2F5D28]" aria-hidden="true" />
          {copy.mapPickerHint}
        </span>
        <span className="font-mono text-xs tabular-nums text-[#5C655B]">
          {safeLat.toFixed(5)}, {safeLng.toFixed(5)}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {ADMIN_REGION_OPTIONS.map((r) => (
          <button
            key={r.code}
            type="button"
            onClick={() => handleFlyRegion(r.code)}
            className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
              regionCode === r.code
                ? 'bg-[#0C310A] text-[#CBE282]'
                : 'border border-[#E5E0D5] bg-[#FAF8F1] text-[#182218] hover:bg-[#EEF6DA]'
            }`}
          >
            {r.code}
          </button>
        ))}
      </div>

      <div
        ref={containerRef}
        className="w-full h-56 rounded-xl border border-[#E5E0D5] overflow-hidden cursor-crosshair bg-[#FAF8F1]"
      />
    </div>
  );
};
