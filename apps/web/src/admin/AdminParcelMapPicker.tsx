/// <reference types="vite/client" />
import React, { useEffect, useMemo, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import type { GeoJSONSource, Map as MapLibreMap, MapMouseEvent } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Crosshair } from 'lucide-react';
import {
  applyHutsPastelTheme,
  FALLBACK_MAP_STYLE_URL,
  PRIMARY_MAP_STYLE_URL,
} from '../components/portfolio/mapStyle';
import { ADMIN_REGION_OPTIONS } from './types';

const PREVIEW_POLY_SOURCE = 'admin-picker-poly-src';
const PREVIEW_PIN_SOURCE = 'admin-picker-pin-src';
const PREVIEW_POLY_FILL = 'admin-picker-poly-fill';
const PREVIEW_POLY_LINE = 'admin-picker-poly-line';
const PREVIEW_PIN_LAYER = 'admin-picker-pin-circle';

export interface AdminParcelMapPickerProps {
  latitude: number;
  longitude: number;
  areaM2: number;
  regionCode: string;
  onPickCoords: (coords: { latitude: number; longitude: number }) => void;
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
}) => {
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
      applyHutsPastelTheme(map);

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
            'fill-color': '#57772E',
            'fill-opacity': 0.28,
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

    const resizeTimer = setTimeout(() => {
      map.resize();
    }, 150);

    return () => {
      clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
    };
    // Mount once per modal lifecycle; coordinates synced via sources below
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
    const map = mapRef.current;
    if (map) {
      map.flyTo({ center: opt.center, zoom: opt.zoom, duration: 700 });
    }
    onPickCoords({
      latitude: Number(opt.center[1].toFixed(6)),
      longitude: Number(opt.center[0].toFixed(6)),
    });
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0C310A]">
          <Crosshair className="h-3.5 w-3.5 text-[#4A772F]" />
          Click map to pick WGS84 coordinates (PostGIS Point &amp; Polygon preview)
        </span>
        <span className="text-xs text-[#664A42]">
          {safeLat.toFixed(5)}, {safeLng.toFixed(5)}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {ADMIN_REGION_OPTIONS.map((r) => (
          <button
            key={r.code}
            type="button"
            onClick={() => handleFlyRegion(r.code)}
            className={`rounded-[104px] px-2.5 py-1 text-xs font-medium transition-colors ${
              regionCode === r.code
                ? 'bg-[#0C310A] text-[#FAF7ED]'
                : 'border border-[#DFDCD0] bg-[#FAF7ED] text-[#0C310A] hover:bg-[#EDF4D4]'
            }`}
          >
            {r.code}
          </button>
        ))}
      </div>

      <div
        ref={containerRef}
        className="w-full h-56 sm:h-64 rounded-[14px] border border-[#DFDCD0] overflow-hidden cursor-crosshair bg-[#FAF9F5]"
      />
    </div>
  );
};
