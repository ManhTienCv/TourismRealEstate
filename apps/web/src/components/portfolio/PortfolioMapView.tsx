/// <reference types="vite/client" />
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import type {
  GeoJSONSource,
  Map as MapLibreMap,
  MapMouseEvent,
} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { AnimatePresence, motion } from 'framer-motion';
import { PortfolioProjectItem } from './types';
import {
  applyHutsPastelTheme,
  CLUSTER_TEXT_OFFSET,
  createClusterBgImageData,
  createPinImageData,
  FALLBACK_MAP_STYLE_URL,
  getStyleSymbolFont,
  PRIMARY_MAP_STYLE_URL,
} from './mapStyle';

export interface PortfolioMapViewProps {
  projects: PortfolioProjectItem[];
  activeProjectTitle: string | null;
  onSelectProject: (project: PortfolioProjectItem | null) => void;
  onNavigateDetail: (slug: string) => void;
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
  onSelectProject,
  onNavigateDetail,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  const [isMapReady, setIsMapReady] = useState(false);
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [popupPos, setPopupPos] = useState<{ left: number; top: number } | null>(null);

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

  // Nếu filter làm activeProject không còn nằm trong danh sách lọc -> tự đóng Popup
  useEffect(() => {
    if (activeProjectTitle && !activeProject) {
      onSelectProjectRef.current(null);
    }
  }, [activeProjectTitle, activeProject]);

  // Tính lại vị trí thẻ Popup cạnh ghim đang chọn trên Desktop
  const updatePopupPosition = useCallback(() => {
    const map = mapRef.current;
    const container = containerRef.current;
    const currentActive = activeProjectRef.current;

    if (!map || !container || !currentActive) {
      setPopupPos(null);
      return;
    }

    const pt = map.project([currentActive.location.lng, currentActive.location.lat]);
    const viewportW = container.clientWidth;
    const viewportH = container.clientHeight;
    const popupEl = popupRef.current;
    const popupW = popupEl?.offsetWidth || Math.min(355, Math.max(280, viewportW * 0.235));
    const popupH = popupEl?.offsetHeight || 360;

    let left = pt.x + 28;
    if (left + popupW > viewportW - 24) {
      left = pt.x - popupW - 28;
    }
    left = Math.max(16, Math.min(left, Math.max(16, viewportW - popupW - 16)));

    const rawTop = pt.y - 160;
    const maxTop = Math.max(96, viewportH - popupH - 96);
    const top = Math.max(96, Math.min(rawTop, maxTop));

    setPopupPos({ left, top });
  }, []);

  // Khởi tạo MapLibre GL JS (chạy 1 lần khi mount)
  useEffect(() => {
    const containerEl = containerRef.current;
    if (!containerEl) return;

    primaryLoadedRef.current = false;
    fallbackStyleAppliedRef.current = false;

    maplibregl.setWorkerUrl(maplibreWorkerUrl);

    const width = window.innerWidth;
    const isMobileInit = width < 768;
    const initialZoom = width >= 1100 ? 4.0 : isMobileInit ? 2.6 : 3.5;
    const minZoomLimit = isMobileInit ? 2.4 : 3.0;
    const maxZoomLimit = 16;

    const map = new maplibregl.Map({
      container: containerEl,
      style: PRIMARY_MAP_STYLE_URL,
      center: [-96.2, 39.2],
      zoom: initialZoom,
      minZoom: minZoomLimit,
      maxZoom: maxZoomLimit,
      scrollZoom: false,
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

      const zoomDelta = e.ctrlKey
        ? -deltaY * 0.01
        : Math.abs(deltaY) >= 40
          ? Math.sign(-deltaY) * 0.68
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
        map.flyTo({
          center: [initialActive.location.lng, initialActive.location.lat],
          zoom: 11,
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
          const expansionZoom = await source.getClusterExpansionZoom(clusterId);
          const coords = (topFeature.geometry as GeoJSON.Point).coordinates as [number, number];
          cancelWheelZoom();
          map.easeTo({
            center: coords,
            zoom: Math.min(expansionZoom + 0.6, 14),
            duration: 650,
          });
        } catch {
          // Bỏ qua lỗi khi cluster vừa bị cập nhật
        }
        return;
      }

      const matched = projectsRef.current.find((p) => p.id === props.id);
      if (!matched) return;

      onSelectProjectRef.current(matched);
      const isDesktopNow = window.innerWidth >= 768;
      cancelWheelZoom();
      map.easeTo({
        center: [matched.location.lng, matched.location.lat],
        zoom: Math.max(map.getZoom(), 9.5),
        offset: isDesktopNow ? [-120, 0] : [0, -80],
        duration: 650,
      });
    });

    const handleMove = () => {
      updatePopupPosition();
    };
    map.on('move', handleMove);
    map.on('resize', handleMove);

    return () => {
      cancelWheelZoom();
      canvasContainer.removeEventListener('wheel', handleWheel);
      window.clearTimeout(styleFallbackTimer);
      resizeObserver?.disconnect();
      mapRef.current = null;
      setIsMapReady(false);
      map.remove();
    };
  }, [updatePopupPosition]);

  // Cập nhật GeoJSON source mượt mà khi danh sách dự án sau lọc thay đổi
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady) return;
    const source = map.getSource(SOURCE_ID) as GeoJSONSource | undefined;
    if (source) {
      source.setData(toGeoJSON(mappableProjects, activeId));
    }
  }, [mappableProjects, activeId, isMapReady]);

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

  // Cập nhật tọa độ Popup khi chọn / bỏ chọn dự án hoặc thay đổi kích thước desktop
  useEffect(() => {
    if (!isDesktop || !activeProject) {
      setPopupPos(null);
      return;
    }
    updatePopupPosition();
    const rafId = window.requestAnimationFrame(updatePopupPosition);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeProject, isDesktop, isMapReady, updatePopupPosition]);

  // Phím Escape đóng Popup (nhưng nhường ưu tiên nếu Filter Drawer đang mở)
  useEffect(() => {
    if (!activeProject) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (document.querySelector('[aria-label="Filter Portfolio Projects"]')) return;
      onSelectProjectRef.current(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeProject]);

  const activeImageSrc = activeProject?.image
    ? activeProject.image.includes('?')
      ? activeProject.image
      : `${activeProject.image}?w=700&q=80&auto=format`
    : '';

  const renderPopupBody = (project: PortfolioProjectItem) => (
    <>
      <figure className="relative rounded-[8px] overflow-hidden bg-[#E9E4D4] aspect-[5/3.5]">
        {activeImageSrc ? (
          <img
            src={activeImageSrc}
            alt={project.title}
            className="w-full h-full object-cover block"
          />
        ) : (
          <div className="w-full h-full bg-[#E9E4D4]" />
        )}

        {!isDesktop && (
          <button
            type="button"
            onClick={() => onSelectProject(null)}
            aria-label="Close project preview"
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
          {project.title}
        </p>
        {project.readableLocation && (
          <p className="font-sans text-[13.5px] leading-[1.35] text-[#664A42]">
            {project.readableLocation}
          </p>
        )}
        {project.categories.length > 0 && (
          <div className="inline-flex flex-wrap gap-2 mt-2">
            {project.categories.map((cat) => (
              <span
                key={cat.id}
                className="text-[11.5px] text-[#1E1414] border border-[#D0D4C8] bg-[#FFFDF6]/40 rounded-full px-3 py-1 whitespace-nowrap"
              >
                {cat.title}
              </span>
            ))}
          </div>
        )}
      </div>

      {!project.hidePage && (
        <div className="border-t border-[#D0D4C8] pt-4 flex justify-center">
          <a
            href={`/portfolio/${project.slug}`}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                return;
              }
              e.preventDefault();
              onNavigateDetail(project.slug);
            }}
            className="inline-flex items-center gap-2 text-[14px] text-[#0C310A] hover:text-[#57772E] transition-colors cursor-pointer no-underline"
          >
            <span>Explore</span>
            <span aria-hidden="true">→</span>
          </a>
        </div>
      )}
    </>
  );

  return (
    <section
      data-lenis-prevent
      className="relative w-full h-[100dvh] [overflow:clip] bg-[#F8F7F3]"
    >
      {/* MapLibre WebGL Container */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full" />

      {/* Desktop Marker Popup */}
      <AnimatePresence>
        {isDesktop && activeProject && popupPos && (
          <motion.div
            key={`desktop-popup-${activeProject.id}`}
            ref={popupRef}
            initial={{ opacity: 0, scale: 0.96, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={{ duration: 0.2, ease: [0.33, 1, 0.68, 1] }}
            style={{ left: `${popupPos.left}px`, top: `${popupPos.top}px` }}
            className="marker-popup fixed z-[95] w-[clamp(280px,23.5vw,355px)] bg-[#FFFDF6] rounded-[24px] p-4 flex flex-col gap-y-4 shadow-[0_93px_26px_rgba(0,0,0,0),0_60px_24px_rgba(0,0,0,0.01),0_34px_20px_rgba(0,0,0,0.05),0_15px_15px_rgba(0,0,0,0.09),0_4px_8px_rgba(0,0,0,0.1)]"
          >
            {renderPopupBody(activeProject)}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Bottom Sheet Marker Popup */}
      <AnimatePresence>
        {!isDesktop && activeProject && (
          <motion.div
            key={`mobile-popup-${activeProject.id}`}
            data-lenis-prevent
            initial={{ y: '125%' }}
            animate={{ y: '0%' }}
            exit={{ y: '125%' }}
            transition={{ duration: 0.4, ease: [0.645, 0.045, 0.355, 1] }}
            className="marker-popup fixed bottom-0 left-0 right-0 z-[110] w-full bg-[#FFFDF6] rounded-t-[24px] p-4 pb-12 flex flex-col gap-y-4 shadow-[0_-12px_36px_rgba(30,20,20,0.16)] max-h-[82dvh] overflow-y-auto"
          >
            {renderPopupBody(activeProject)}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

export default PortfolioMapView;
