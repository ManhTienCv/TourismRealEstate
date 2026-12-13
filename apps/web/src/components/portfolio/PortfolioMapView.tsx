/// <reference types="vite/client" />
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import type {
  GeoJSONSource,
  Map as MapLibreMap,
  MapMouseEvent,
} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { AnimatePresence, motion } from 'framer-motion';
import { getLocalizedVnPortfolioMeta } from '../../data/vnPortfolioDetails';
import { PORTFOLIO_UI_I18N, useLocale } from '../../i18n';
import {
  PortfolioCategory,
  PortfolioCountryFilter,
  PortfolioProjectItem,
} from './types';
import {
  applyHutsPastelTheme,
  CLUSTER_TEXT_OFFSET,
  createClusterBgImageData,
  createPinImageData,
  FALLBACK_MAP_STYLE_URL,
  getStyleSymbolFont,
  PRIMARY_MAP_STYLE_URL,
} from './mapStyle';

function getUniqueCategories(categories: PortfolioCategory[]): PortfolioCategory[] {
  const seen = new Set<string>();
  return categories.filter((cat) => {
    const normalizedTitle = cat.title.trim().toLowerCase();
    if (!normalizedTitle || seen.has(normalizedTitle)) {
      return false;
    }
    seen.add(normalizedTitle);
    return true;
  });
}

export interface PortfolioMapViewProps {
  projects: PortfolioProjectItem[];
  activeProjectTitle: string | null;
  countryScope?: PortfolioCountryFilter;
  isVisible?: boolean;
  embedded?: boolean;
  onSelectProject: (project: PortfolioProjectItem | null) => void;
  onNavigateDetail: (slug: string) => void;
}

function getCameraPresetForScope(
  scope: PortfolioCountryFilter,
  viewportWidth: number,
  embedded: boolean
): { center: [number, number]; zoom: number } {
  const isMobile = viewportWidth < 768;
  if (scope === 'US') {
    const zoom = embedded
      ? !isMobile
        ? 3.5
        : 2.6
      : viewportWidth >= 1100
        ? 4.0
        : isMobile
          ? 2.6
          : 3.5;
    return { center: [-96.2, 39.2], zoom };
  }
  if (scope === 'ALL') {
    const zoom = embedded
      ? !isMobile
        ? 4.6
        : 3.9
      : viewportWidth >= 1100
        ? 5.0
        : isMobile
          ? 4.2
          : 4.6;
    return { center: [106.5, 16.0], zoom };
  }
  // Mặc định VN: bao quát toàn bộ cụm Bắc Bộ (Ba Vì, Sóc Sơn, Hòa Bình, Tam Đảo) đến Tây Nguyên & Phú Quốc
  const zoom = embedded
    ? !isMobile
      ? 4.9
      : 4.2
    : viewportWidth >= 1100
      ? 5.45
      : isMobile
        ? 4.6
        : 5.0;
  return { center: [106.5, 16.0], zoom };
}

const SOURCE_ID = 'tie-projects';
const LAYER_CLUSTERS = 'project-clusters';
const LAYER_PINS = 'project-pins';
const LAYER_PIN_ACTIVE = 'project-pin-active';

type ProjectGeoJSON = GeoJSON.FeatureCollection<
  GeoJSON.Point,
  {
    id: string;
    slug: string;
    title: string;
    hidePage: boolean;
    isSelected: boolean;
  }
>;

function hasValidCoordinates(
  project: PortfolioProjectItem
): project is PortfolioProjectItem & { location: { lat: number; lng: number } } {
  return Boolean(
    project.location &&
      typeof project.location.lat === 'number' &&
      typeof project.location.lng === 'number' &&
      Number.isFinite(project.location.lat) &&
      Number.isFinite(project.location.lng)
  );
}

function toGeoJSON(
  projects: PortfolioProjectItem[],
  activeId: string
): ProjectGeoJSON {
  return {
    type: 'FeatureCollection',
    features: projects.filter(hasValidCoordinates).map((p) => ({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [p.location.lng, p.location.lat],
      },
      properties: {
        id: p.id,
        slug: p.slug,
        title: p.title,
        hidePage: p.hidePage,
        isSelected: activeId !== '' && p.id === activeId,
      },
    })),
  };
}

export const PortfolioMapView: React.FC<PortfolioMapViewProps> = ({
  projects,
  activeProjectTitle,
  countryScope = 'VN',
  isVisible = true,
  embedded = false,
  onSelectProject,
  onNavigateDetail,
}) => {
  const { locale } = useLocale();
  const copy = PORTFOLIO_UI_I18N[locale];
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const popupMarkerRef = useRef<maplibregl.Marker | null>(null);

  const [markerEl] = useState<HTMLDivElement | null>(() => {
    if (typeof document === 'undefined') return null;
    const el = document.createElement('div');
    el.className = 'tie-map-popup-marker';
    return el;
  });

  const [isMapReady, setIsMapReady] = useState(false);
  const [showCtrlScrollHint, setShowCtrlScrollHint] = useState(false);
  const ctrlScrollTimerRef = useRef<number | null>(null);
  const embeddedRef = useRef(embedded);
  embeddedRef.current = embedded;
  const countryScopeRef = useRef<PortfolioCountryFilter>(countryScope);
  countryScopeRef.current = countryScope;
  const prevCountryScopeRef = useRef<PortfolioCountryFilter>(countryScope);
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );

  const mappableProjects = useMemo(() => projects.filter(hasValidCoordinates), [projects]);

  const activeProject = useMemo(() => {
    if (!activeProjectTitle) return null;
    const normalized = activeProjectTitle.trim().toLowerCase();
    return (
      mappableProjects.find(
        (p) =>
          p.title.trim().toLowerCase() === normalized ||
          p.slug.trim().toLowerCase() === normalized
      ) || null
    );
  }, [mappableProjects, activeProjectTitle]);

  const activeId = activeProject?.id || '';

  // Luôn giữ ref mới nhất để event handler MapLibre không bị stale closure
  const projectsRef = useRef(mappableProjects);
  projectsRef.current = mappableProjects;

  const activeIdRef = useRef(activeId);
  activeIdRef.current = activeId;

  const activeProjectRef = useRef(activeProject);
  activeProjectRef.current = activeProject;

  const onSelectProjectRef = useRef(onSelectProject);
  onSelectProjectRef.current = onSelectProject;

  const initialDeepLinkHandledRef = useRef(false);
  const fallbackStyleAppliedRef = useRef(false);
  const primaryLoadedRef = useRef(false);

  // Theo dõi breakpoint desktop/mobile (>= 768px)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 768px)');
    const handleChange = () => setIsDesktop(mq.matches);
    handleChange();
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  // Khi chuyển từ Grid -> Map (isVisible false -> true), ép canvas vẽ lại sắc nét giữ nguyên 100% camera
  const prevVisibleRef = useRef<boolean>(isVisible);
  useEffect(() => {
    const wasVisible = prevVisibleRef.current;
    prevVisibleRef.current = isVisible;
    if (!wasVisible && isVisible && mapRef.current) {
      window.requestAnimationFrame(() => {
        mapRef.current?.resize();
      });
    }
  }, [isVisible]);

  // Nếu filter làm activeProject không còn nằm trong danh sách lọc khi Map đang hiện -> tự đóng Popup
  useEffect(() => {
    if (isVisible && activeProjectTitle && !activeProject) {
      onSelectProjectRef.current(null);
    }
  }, [isVisible, activeProjectTitle, activeProject]);

  // Khởi tạo MapLibre GL JS (chạy 1 lần khi mount)
  useEffect(() => {
    const containerEl = containerRef.current;
    if (!containerEl) return;

    primaryLoadedRef.current = false;
    fallbackStyleAppliedRef.current = false;

    maplibregl.setWorkerUrl(maplibreWorkerUrl);

    const width = window.innerWidth;
    const initialCamera = getCameraPresetForScope(countryScopeRef.current, width, embedded);
    const initialZoom = initialCamera.zoom;
    const minZoomLimit = 1.8;
    const maxZoomLimit = 16;

    const map = new maplibregl.Map({
      container: containerEl,
      style: PRIMARY_MAP_STYLE_URL,
      center: initialCamera.center,
      zoom: initialZoom,
      minZoom: minZoomLimit,
      maxZoom: maxZoomLimit,
      scrollZoom: false,
      fadeDuration: 0,
      pitch: 0,
      bearing: 0,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      attributionControl: false,
    });

    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left');
    mapRef.current = map;

    // Bộ Smooth Damped Wheel Zoom 60fps chạy bằng requestAnimationFrame bám dính tâm con trỏ chuột
    let targetZoom = initialZoom;
    let wheelRafId: number | null = null;
    let lastWheelFrameAt = 0;
    let anchorLngLat: maplibregl.LngLat | null = null;
    let anchorScreenPoint: [number, number] | null = null;
    let lastPointerClientX = Number.NaN;
    let lastPointerClientY = Number.NaN;

    const cancelWheelZoom = () => {
      if (wheelRafId !== null) {
        window.cancelAnimationFrame(wheelRafId);
        wheelRafId = null;
      }
      lastWheelFrameAt = 0;
      targetZoom = map.getZoom();
      anchorLngLat = null;
      anchorScreenPoint = null;
    };

    const stepWheelZoom = (now: number) => {
      if (!mapRef.current) {
        wheelRafId = null;
        return;
      }

      const dt = lastWheelFrameAt ? Math.min((now - lastWheelFrameAt) / 1000, 0.05) : 1 / 60;
      lastWheelFrameAt = now;

      const currentZoom = map.getZoom();
      const diff = targetZoom - currentZoom;

      if (Math.abs(diff) < 0.0015) {
        const finalZoom = Math.max(minZoomLimit, Math.min(maxZoomLimit, targetZoom));
        if (anchorLngLat && anchorScreenPoint) {
          const cameraOptions = map.calculateAnchoredCameraOptions({
            anchorLocation: anchorLngLat,
            anchorScreenPoint,
            zoom: finalZoom,
          });
          map.jumpTo(cameraOptions);
        } else {
          map.jumpTo({ zoom: finalZoom });
        }
        wheelRafId = null;
        lastWheelFrameAt = 0;
        return;
      }

      const nextZoom = Math.max(
        minZoomLimit,
        Math.min(maxZoomLimit, currentZoom + diff * (1 - Math.exp(-9.5 * dt)))
      );

      if (anchorLngLat && anchorScreenPoint) {
        const cameraOptions = map.calculateAnchoredCameraOptions({
          anchorLocation: anchorLngLat,
          anchorScreenPoint,
          zoom: nextZoom,
        });
        map.jumpTo(cameraOptions);
      } else {
        map.jumpTo({ zoom: nextZoom });
      }

      wheelRafId = window.requestAnimationFrame(stepWheelZoom);
    };

    const canvasContainer = map.getCanvasContainer();
    const handleWheel = (e: WheelEvent) => {
      const targetEl = e.target as HTMLElement | null;
      if (targetEl && !canvasContainer.contains(targetEl)) {
        return;
      }

      if (embeddedRef.current && !(e.ctrlKey || e.metaKey)) {
        setShowCtrlScrollHint(true);
        if (ctrlScrollTimerRef.current) {
          window.clearTimeout(ctrlScrollTimerRef.current);
        }
        ctrlScrollTimerRef.current = window.setTimeout(() => {
          setShowCtrlScrollHint(false);
          ctrlScrollTimerRef.current = null;
        }, 1200);
        return;
      }

      if (embeddedRef.current && (e.ctrlKey || e.metaKey)) {
        if (ctrlScrollTimerRef.current) {
          window.clearTimeout(ctrlScrollTimerRef.current);
          ctrlScrollTimerRef.current = null;
        }
        setShowCtrlScrollHint(false);
      }

      e.preventDefault();
      e.stopPropagation();

      let deltaY = e.deltaY;
      if (e.deltaMode === 1) deltaY *= 32;
      else if (e.deltaMode === 2) deltaY *= 400;
      if (deltaY === 0) return;

      const rect = canvasContainer.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;

      // Neo điểm địa lý dưới con trỏ chuột khi bắt đầu chuỗi zoom hoặc khi chuột dịch chuyển
      if (
        wheelRafId === null ||
        !anchorLngLat ||
        !anchorScreenPoint ||
        Math.abs(e.clientX - lastPointerClientX) > 1.5 ||
        Math.abs(e.clientY - lastPointerClientY) > 1.5
      ) {
        anchorScreenPoint = [px, py];
        anchorLngLat = map.unproject(anchorScreenPoint);
        lastPointerClientX = e.clientX;
        lastPointerClientY = e.clientY;
      }

      const zoomDelta =
        e.ctrlKey || e.metaKey
          ? -deltaY * 0.01
          : Math.abs(deltaY) >= 40
            ? Math.sign(-deltaY) * 0.65
            : -deltaY * 0.0085;

      const baseZoom = wheelRafId === null ? map.getZoom() : targetZoom;
      const clampedTarget = Math.max(minZoomLimit, Math.min(maxZoomLimit, baseZoom + zoomDelta));
      targetZoom = clampedTarget;

      if (Math.abs(targetZoom - map.getZoom()) < 0.0015 && wheelRafId === null) {
        return;
      }

      if (wheelRafId === null) {
        lastWheelFrameAt = 0;
        wheelRafId = window.requestAnimationFrame(stepWheelZoom);
      }
    };

    canvasContainer.addEventListener('wheel', handleWheel, { passive: false });
    map.on('dragstart', cancelWheelZoom);

    const setupProjectLayers = () => {
      applyHutsPastelTheme(map);
      const symbolFont = getStyleSymbolFont(map);

      if (!map.hasImage('pin-default')) {
        map.addImage('pin-default', createPinImageData(false), { pixelRatio: 2 });
      }
      if (!map.hasImage('pin-active')) {
        map.addImage('pin-active', createPinImageData(true), { pixelRatio: 2 });
      }
      if (!map.hasImage('cluster-bg')) {
        map.addImage('cluster-bg', createClusterBgImageData(), { pixelRatio: 2 });
      }

      if (!map.getSource(SOURCE_ID)) {
        map.addSource(SOURCE_ID, {
          type: 'geojson',
          data: toGeoJSON(projectsRef.current, activeIdRef.current),
          cluster: true,
          clusterMaxZoom: 12,
          clusterRadius: 58,
        });
      }

      if (!map.getLayer(LAYER_PINS)) {
        map.addLayer({
          id: LAYER_PINS,
          type: 'symbol',
          source: SOURCE_ID,
          filter: ['all', ['!', ['has', 'point_count']], ['!=', ['get', 'id'], activeIdRef.current]],
          layout: {
            'icon-image': 'pin-default',
            'icon-anchor': 'bottom',
            'icon-allow-overlap': true,
            'icon-ignore-placement': true,
          },
        });
      }

      if (!map.getLayer(LAYER_CLUSTERS)) {
        map.addLayer({
          id: LAYER_CLUSTERS,
          type: 'symbol',
          source: SOURCE_ID,
          filter: ['has', 'point_count'],
          layout: {
            'icon-image': 'cluster-bg',
            'icon-anchor': 'bottom',
            'icon-allow-overlap': true,
            'icon-ignore-placement': true,
            'text-field': ['to-string', ['get', 'point_count']],
            'text-font': symbolFont,
            'text-size': 12,
            'text-anchor': 'center',
            'text-offset': CLUSTER_TEXT_OFFSET,
            'text-allow-overlap': true,
            'text-ignore-placement': true,
          },
          paint: {
            'text-color': '#0C310A',
          },
        });
      }

      if (!map.getLayer(LAYER_PIN_ACTIVE)) {
        map.addLayer({
          id: LAYER_PIN_ACTIVE,
          type: 'symbol',
          source: SOURCE_ID,
          filter: ['all', ['!', ['has', 'point_count']], ['==', ['get', 'id'], activeIdRef.current]],
          layout: {
            'icon-image': 'pin-active',
            'icon-anchor': 'bottom',
            'icon-allow-overlap': true,
            'icon-ignore-placement': true,
          },
        });
      }

      // Đảm bảo cả 3 layer ghim/cụm luôn nằm trên cùng, không bị nhãn thành phố che khuất
      for (const id of [LAYER_PINS, LAYER_CLUSTERS, LAYER_PIN_ACTIVE]) {
        if (map.getLayer(id)) {
          try {
            map.moveLayer(id);
          } catch {
            // Ignore layer ordering issues
          }
        }
      }
    };

    map.on('style.load', () => {
      primaryLoadedRef.current = true;
      setupProjectLayers();
    });

    map.on('load', () => {
      setupProjectLayers();
      map.resize();
      setIsMapReady(true);

      const initialActive = activeProjectRef.current;
      if (initialActive && !initialDeepLinkHandledRef.current) {
        initialDeepLinkHandledRef.current = true;
        cancelWheelZoom();
        const isDesktopNow = containerEl.clientWidth >= 768;
        const viewportH = containerEl.clientHeight;
        map.flyTo({
          center: [initialActive.location.lng, initialActive.location.lat],
          zoom: 8.5,
          offset: isDesktopNow ? [-140, 0] : [0, -Math.round(viewportH * 0.16)],
          duration: 900,
        });
      }
    });

    map.on('error', (e) => {
      console.error('[PortfolioMapView error]', e.error || e);
      if (!primaryLoadedRef.current && !fallbackStyleAppliedRef.current) {
        fallbackStyleAppliedRef.current = true;
        map.setStyle(FALLBACK_MAP_STYLE_URL);
      }
    });

    // Fallback tự động nếu style chính phản hồi quá chậm (> 5s)
    const styleFallbackTimer = window.setTimeout(() => {
      if (!primaryLoadedRef.current && !fallbackStyleAppliedRef.current) {
        fallbackStyleAppliedRef.current = true;
        map.setStyle(FALLBACK_MAP_STYLE_URL);
      }
    }, 5000);

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            map.resize();
          })
        : null;
    if (resizeObserver) {
      resizeObserver.observe(containerEl);
    }

    const handleMouseEnter = () => {
      map.getCanvas().style.cursor = 'pointer';
    };
    const handleMouseLeave = () => {
      map.getCanvas().style.cursor = '';
    };

    for (const layerId of [LAYER_CLUSTERS, LAYER_PINS, LAYER_PIN_ACTIVE]) {
      map.on('mouseenter', layerId, handleMouseEnter);
      map.on('mouseleave', layerId, handleMouseLeave);
    }

    map.on('click', async (e: MapMouseEvent) => {
      const hitLayers = [LAYER_PIN_ACTIVE, LAYER_PINS, LAYER_CLUSTERS].filter((id) =>
        Boolean(map.getLayer(id))
      );
      if (hitLayers.length === 0) return;

      const features = map.queryRenderedFeatures(e.point, { layers: hitLayers });
      if (features.length === 0) {
        onSelectProjectRef.current(null);
        return;
      }

      const topFeature = features[0];
      const layerId = topFeature.layer?.id;
      const props = topFeature.properties || {};

      if (layerId === LAYER_CLUSTERS) {
        const clusterId = Number(props.cluster_id);
        const source = map.getSource(SOURCE_ID) as GeoJSONSource | undefined;
        if (!source || !Number.isFinite(clusterId)) return;

        try {
          const currentZoom = map.getZoom();
          const expansionZoom = await source.getClusterExpansionZoom(clusterId);
          const coords = (topFeature.geometry as GeoJSON.Point).coordinates as [number, number];
          const targetZoom = Math.min(
            Math.max(currentZoom + 1.8, Math.min(expansionZoom + 0.25, currentZoom + 2.6)),
            13.0
          );
          cancelWheelZoom();
          map.easeTo({
            center: coords,
            zoom: targetZoom,
            duration: 580,
            easing: (t) => 1 - Math.pow(1 - t, 3),
          });
        } catch {
          // Bỏ qua lỗi khi cluster vừa bị cập nhật
        }
        return;
      }

      const matched = projectsRef.current.find((p) => p.id === props.id);
      if (!matched) return;

      onSelectProjectRef.current(matched);
      const viewportH = containerEl.clientHeight;
      const isDesktopNow = window.innerWidth >= 768;
      cancelWheelZoom();

      if (isDesktopNow) {
        map.easeTo({
          center: [matched.location.lng, matched.location.lat],
          offset: [-175, 10],
          duration: 850,
          easing: (t) => 1 - Math.pow(1 - t, 3),
        });
      } else {
        map.easeTo({
          center: [matched.location.lng, matched.location.lat],
          offset: [0, -Math.round(viewportH * 0.16)],
          duration: 800,
          easing: (t) => 1 - Math.pow(1 - t, 3),
        });
      }
    });

    return () => {
      cancelWheelZoom();
      if (ctrlScrollTimerRef.current) {
        window.clearTimeout(ctrlScrollTimerRef.current);
        ctrlScrollTimerRef.current = null;
      }
      canvasContainer.removeEventListener('wheel', handleWheel);
      window.clearTimeout(styleFallbackTimer);
      resizeObserver?.disconnect();
      popupMarkerRef.current?.remove();
      popupMarkerRef.current = null;
      mapRef.current = null;
      setIsMapReady(false);
      map.remove();
    };
  }, []);

  // Cập nhật GeoJSON source mượt mà khi danh sách dự án sau lọc thay đổi
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady) return;
    const source = map.getSource(SOURCE_ID) as GeoJSONSource | undefined;
    if (source) {
      source.setData(toGeoJSON(mappableProjects, activeId));
    }
  }, [mappableProjects, activeId, isMapReady]);

  // Chuyển mượt camera khi người dùng đổi bộ lọc vùng (Vietnam | All | US)
  useEffect(() => {
    const prevScope = prevCountryScopeRef.current;
    prevCountryScopeRef.current = countryScope;
    if (prevScope === countryScope) return;
    const map = mapRef.current;
    if (!map || !isMapReady) return;
    const width = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const targetCamera = getCameraPresetForScope(countryScope, width, embeddedRef.current);
    map.flyTo({
      center: targetCamera.center,
      zoom: targetCamera.zoom,
      duration: 900,
      essential: true,
    });
  }, [countryScope, isMapReady]);

  // Đồng bộ highlight ghim đang chọn ngay lập tức không cần tạo lại source
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady) return;
    if (map.getLayer(LAYER_PINS)) {
      map.setFilter(LAYER_PINS, [
        'all',
        ['!', ['has', 'point_count']],
        ['!=', ['get', 'id'], activeId],
      ]);
    }
    if (map.getLayer(LAYER_PIN_ACTIVE)) {
      map.setFilter(LAYER_PIN_ACTIVE, [
        'all',
        ['!', ['has', 'point_count']],
        ['==', ['get', 'id'], activeId],
      ]);
    }
  }, [activeId, isMapReady]);

  // Neo Desktop Popup bằng native maplibregl.Marker bám chặt [lng, lat] ở 60fps mọi mức zoom
  useEffect(() => {
    const map = mapRef.current;
    if (isDesktop && isMapReady && activeProject?.location && map && markerEl) {
      if (!popupMarkerRef.current) {
        popupMarkerRef.current = new maplibregl.Marker({
          element: markerEl,
          anchor: 'left',
          offset: [26, -28],
        })
          .setLngLat([activeProject.location.lng, activeProject.location.lat])
          .addTo(map);
      } else {
        popupMarkerRef.current.setLngLat([
          activeProject.location.lng,
          activeProject.location.lat,
        ]);
      }
      return;
    }

    if (popupMarkerRef.current) {
      popupMarkerRef.current.remove();
      popupMarkerRef.current = null;
    }
  }, [activeProject, isDesktop, isMapReady, markerEl]);

  // Phím Escape đóng Popup (nhưng nhường ưu tiên nếu Filter Drawer đang mở)
  useEffect(() => {
    if (!activeProject) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (document.querySelector('[data-tie-filter-drawer="true"]')) return;
      onSelectProjectRef.current(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeProject]);

  const activeImageSrc = activeProject?.image
    ? activeProject.image.startsWith('http') && !activeProject.image.includes('?')
      ? `${activeProject.image}?w=700&q=80&auto=format`
      : activeProject.image
    : '';

  const renderPopupBody = (project: PortfolioProjectItem) => {
    const localizedMeta = getLocalizedVnPortfolioMeta(project.slug, locale);
    const displayTitle = localizedMeta?.title || project.title;
    const displayLocation = localizedMeta?.readableLocation || project.readableLocation;
    const uniqueCategories = getUniqueCategories(project.categories || []);

    return (
      <>
        <figure className="w-full aspect-[5/3.5] shrink-0 rounded-[8px] overflow-hidden bg-[#E9E4D4] relative">
          {activeImageSrc ? (
            <img
              src={activeImageSrc}
              alt={displayTitle}
              draggable={false}
              className="w-full h-full object-cover block select-none pointer-events-none"
            />
          ) : (
            <div className="w-full h-full bg-[#E9E4D4]" />
          )}

          {!isDesktop && (
            <button
              type="button"
              onClick={() => onSelectProject(null)}
              aria-label={copy.closePreviewAria}
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-[#FFFDF6]/90 text-[#1E1414] flex items-center justify-center shadow-sm cursor-pointer hover:bg-[#FFFDF6]"
            >
              <svg viewBox="0 0 18 18" className="w-4 h-4" fill="none" aria-hidden="true">
                <path
                  d="M2 2L16 16M16 2L2 16"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          )}
        </figure>

        <div className="flex flex-col gap-y-2">
          <p className="font-sans text-[18px] leading-[1.3] font-normal text-[#1E1414]">
            {displayTitle}
          </p>
          {displayLocation && (
            <p className="font-sans text-[13.5px] leading-[1.35] text-[#664A42]">
              {displayLocation}
            </p>
          )}
          {uniqueCategories.length > 0 && (
            <div className="inline-flex flex-wrap gap-2 mt-2">
              {uniqueCategories.map((cat) => (
                <span
                  key={cat.id}
                  className="text-[11.5px] text-[#1E1414] border border-[#D0D4C8] bg-[#FFFDF6]/40 rounded-full px-3 py-1 whitespace-nowrap"
                >
                  {copy.optionLabels[cat.title] || cat.title}
                </span>
              ))}
            </div>
          )}
        </div>

        {!project.hidePage && (
          <div className="border-t border-[#D0D4C8] pt-4 flex justify-center">
            <a
              href={`/portfolio/${project.slug}`}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                  return;
                }
                e.preventDefault();
                e.stopPropagation();
                onNavigateDetail(project.slug);
              }}
              className="inline-flex items-center gap-2 text-[14px] text-[#0C310A] hover:text-[#57772E] transition-colors cursor-pointer no-underline"
            >
              <span>{copy.explore}</span>
              <span aria-hidden="true">→</span>
            </a>
          </div>
        )}
      </>
    );
  };

  return (
    <section
      data-tie-locale={locale}
      {...(!embedded ? { 'data-lenis-prevent': true } : {})}
      className={`relative z-0 isolate [overflow:clip] bg-[#FAF9F5] ${
        embedded ? 'h-full w-full' : 'w-full h-[100dvh]'
      }`}
    >
      {/* MapLibre WebGL Container */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full" />

      {/* Thông báo hướng dẫn Ctrl + cuộn khi dùng bản đồ nhúng */}
      {embedded && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-[20] flex items-center justify-center bg-black/45 transition-opacity duration-300 ${
            showCtrlScrollHint ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <p className="text-[#FFFDF6] text-[16px] md:text-[18px] font-sans px-6 text-center">
            {copy.ctrlScrollHint}
          </p>
        </div>
      )}

      {/* Desktop Marker Popup (Render Portal thẳng vào native MapLibre Marker bám dính [lng, lat]) */}
      {isDesktop &&
        activeProject &&
        markerEl &&
        createPortal(
          <motion.div
            key={activeProject.id}
            data-tie-locale={locale}
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.18, ease: [0.33, 1, 0.68, 1] }}
            onDragStart={(e) => e.preventDefault()}
            onClick={(e) => e.stopPropagation()}
            className="marker-popup cursor-grab active:cursor-grabbing select-none w-[clamp(275px,23vw,340px)] bg-[#FFFDF6] rounded-[24px] p-4 flex flex-col gap-y-3.5 shadow-[0_93px_26px_rgba(0,0,0,0),0_60px_24px_rgba(0,0,0,0.01),0_34px_20px_rgba(0,0,0,0.05),0_15px_15px_rgba(0,0,0,0.09),0_4px_8px_rgba(0,0,0,0.1)]"
          >
            {renderPopupBody(activeProject)}
          </motion.div>,
          markerEl
        )}

      {/* Mobile Bottom Sheet Marker Popup (Portal ra document.body để trượt đè thanh đáy) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isVisible && !isDesktop && activeProject && (
              <motion.div
                key={`mobile-popup-${activeProject.id}`}
                data-tie-locale={locale}
                data-lenis-prevent
                initial={{ y: '125%' }}
                animate={{ y: '0%' }}
                exit={{ y: '125%' }}
                transition={{ duration: 0.4, ease: [0.645, 0.045, 0.355, 1] }}
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                className="marker-popup select-none fixed bottom-0 left-0 right-0 z-[110] w-full bg-[#FFFDF6] rounded-t-[24px] p-4 pb-12 flex flex-col gap-y-4 shadow-[0_-12px_36px_rgba(30,20,20,0.16)] max-h-[82dvh] overflow-y-auto"
              >
                {renderPopupBody(activeProject)}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
};

export default PortfolioMapView;
