import type { Map as MapLibreMap, StyleSpecification } from 'maplibre-gl';

export const PRIMARY_MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/bright';
export const FALLBACK_MAP_STYLE_URL =
  'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json';

export const CLUSTER_TEXT_OFFSET: [number, number] = [-0.5, -3.17];

export interface CanvasImageData {
  width: number;
  height: number;
  data: Uint8Array;
}

const CUSTOM_STATE_BORDER_LAYER_ID = 'tie-state-boundaries-fallback';
const CUSTOM_STATE_LABEL_LAYER_ID = 'tie-state-labels-fallback';

interface VectorSourceInfo {
  name: string;
  schema: 'protomaps' | 'openmaptiles';
}

/**
 * Tìm tên vector source chính của style đang tải (OpenFreeMap Bright dùng "openmaptiles", CARTO dùng "protomaps").
 */
function detectVectorSource(style: StyleSpecification): VectorSourceInfo | null {
  const sources = style.sources || {};
  for (const [name, sourceDef] of Object.entries(sources)) {
    if (sourceDef && sourceDef.type === 'vector') {
      const hasProtomapsBoundaries = style.layers?.some(
        (l) =>
          'source-layer' in l &&
          (l['source-layer'] === 'boundaries' || l['source-layer'] === 'places')
      );
      return {
        name,
        schema: name === 'protomaps' || hasProtomapsBoundaries ? 'protomaps' : 'openmaptiles',
      };
    }
  }
  return null;
}

/**
 * Trích xuất bộ text-font đang tồn tại trong các layer symbol không nghiêng của style để đảm bảo 100% có glyph.
 */
export function getStyleSymbolFont(map: MapLibreMap): string[] {
  const style = map.getStyle();
  if (!style || !Array.isArray(style.layers)) {
    return ['Noto Sans Regular'];
  }

  let fallbackFont: string[] | null = null;
  for (const layer of style.layers) {
    if (layer.type !== 'symbol') continue;
    const layout = layer.layout as Record<string, unknown> | undefined;
    const rawFont = layout?.['text-font'];
    if (
      Array.isArray(rawFont) &&
      rawFont.length > 0 &&
      rawFont.every((f) => typeof f === 'string')
    ) {
      const fontList = rawFont as string[];
      if (!fallbackFont) fallbackFont = fontList;
      if (
        /^(place|label)_(city|state|town)/i.test(layer.id) &&
        !fontList[0].toLowerCase().includes('italic')
      ) {
        return fontList;
      }
    }
  }

  return fallbackFont || ['Noto Sans Regular'];
}

function getFirstSymbolLayerId(style: StyleSpecification): string | undefined {
  return style.layers?.find((l) => l.type === 'symbol')?.id;
}

/**
 * Tô lại bảng màu Cartography tự nhiên chuẩn HUTS trên nền OpenFreeMap Bright (hoặc CARTO Positron fallback):
 * - Đất kem giấy #FAF9F5, nước #A8D8D6, sông suối #98CECC
 * - Mảng xanh rừng/công viên #E4F0CA chuyển độ mờ mượt theo zoom
 * - Đường cao tốc chính từ zoom >= 5, đường phụ từ zoom >= 8
 * - Ranh giới bang mảnh #CED3CE, tên bang IN HOA #7B817E, tên thành phố giữ Title Case tự nhiên.
 */
export function applyHutsPastelTheme(map: MapLibreMap): void {
  const style = map.getStyle();
  if (!style || !Array.isArray(style.layers)) return;

  const vectorSource = detectVectorSource(style);
  const symbolFont = getStyleSymbolFont(map);

  let hasStateBorderLayer = false;
  let hasStateLabelLayer = false;

  for (const layer of style.layers) {
    const id = layer.id.toLowerCase();
    const type = layer.type;
    const sourceLayer =
      'source-layer' in layer && typeof layer['source-layer'] === 'string'
        ? layer['source-layer'].toLowerCase()
        : '';

    // Ẩn các symbol gây rối (POI, sân bay, trạm trung chuyển, biển số cao tốc dày đặc, số nhà)
    if (
      id.includes('poi') ||
      id.includes('shop') ||
      id.includes('transit') ||
      id.includes('bus') ||
      id.includes('rail_station') ||
      id.includes('aerodrome') ||
      id.includes('airport') ||
      id.includes('housenumber') ||
      id.includes('highway-shield') ||
      id.includes('highway_shield') ||
      id.includes('road_shield') ||
      id.includes('road_oneway')
    ) {
      try {
        map.setLayoutProperty(layer.id, 'visibility', 'none');
      } catch {
        // Ignore unsupported layout property
      }
      continue;
    }

    if (type === 'background') {
      try {
        map.setPaintProperty(layer.id, 'background-color', '#FAF9F5');
      } catch {
        // Ignore unsupported paint property
      }
      continue;
    }

    if (type === 'fill') {
      if (id.includes('water_shadow') || /(^|[_-])(land|earth)($|[_-])/.test(id)) {
        continue;
      }

      if (id.includes('water') || id.includes('ocean') || id.includes('lake')) {
        try {
          map.setPaintProperty(layer.id, 'fill-color', '#A8D8D6');
        } catch {
          // Ignore unsupported paint property
        }
        continue;
      }

      if (
        /(park|landcover|wood|forest|grass|national_park|nature_reserve|glacier)/.test(id) ||
        sourceLayer === 'park' ||
        sourceLayer === 'landcover'
      ) {
        if (id.includes('sand')) {
          try {
            map.setPaintProperty(layer.id, 'fill-color', '#F4F1E6');
            map.setPaintProperty(layer.id, 'fill-opacity', 0.45);
          } catch {
            // Ignore unsupported paint property
          }
          continue;
        }
        try {
          map.setPaintProperty(layer.id, 'fill-color', '#E4F0CA');
          map.setPaintProperty(layer.id, 'fill-opacity', [
            'interpolate',
            ['linear'],
            ['zoom'],
            3,
            0.32,
            6,
            0.62,
            10,
            0.72,
          ]);
        } catch {
          // Ignore unsupported paint property
        }
        continue;
      }

      if (id.includes('building')) {
        try {
          map.setPaintProperty(layer.id, 'fill-color', '#EFECE4');
          map.setPaintProperty(layer.id, 'fill-opacity', 0.55);
        } catch {
          // Ignore unsupported paint property
        }
        continue;
      }

      if (id.includes('residential') || id.includes('landuse') || sourceLayer === 'landuse') {
        try {
          map.setPaintProperty(layer.id, 'fill-color', '#F4F2EA');
          map.setPaintProperty(layer.id, 'fill-opacity', 0.45);
        } catch {
          // Ignore unsupported paint property
        }
        continue;
      }

      if (id.includes('highway-area') || id.includes('road_area')) {
        try {
          map.setPaintProperty(layer.id, 'fill-color', '#ECEAE1');
        } catch {
          // Ignore unsupported paint property
        }
        continue;
      }
    }

    if (type === 'line') {
      if (id.includes('waterway') || id.includes('water') || id.includes('river')) {
        try {
          map.setPaintProperty(layer.id, 'line-color', '#98CECC');
          map.setPaintProperty(layer.id, 'line-opacity', 0.85);
        } catch {
          // Ignore unsupported paint property
        }
        continue;
      }

      if (id.includes('boundary') || id.includes('admin') || sourceLayer.includes('boundar')) {
        if (id.includes('county')) {
          try {
            map.setPaintProperty(layer.id, 'line-color', '#DCE0DB');
            map.setPaintProperty(layer.id, 'line-opacity', 0.45);
          } catch {
            // Ignore unsupported paint property
          }
          continue;
        }

        if (id.includes('outline')) {
          try {
            map.setLayoutProperty(layer.id, 'visibility', 'none');
          } catch {
            // Ignore unsupported layout property
          }
          continue;
        }

        const isCountryBorder =
          id.includes('country') || id.includes('boundary_2') || id.includes('admin_2');
        const isStateBorder =
          id.includes('state') ||
          id.includes('province') ||
          id.includes('boundary_3') ||
          id.includes('admin_4');

        try {
          map.setLayoutProperty(layer.id, 'visibility', 'visible');
        } catch {
          // Ignore unsupported layout property
        }

        if (isCountryBorder) {
          try {
            map.setLayerZoomRange(layer.id, 0, 24);
          } catch {
            // Ignore unsupported zoom range
          }
          try {
            map.setPaintProperty(layer.id, 'line-color', '#9AA29E');
            map.setPaintProperty(layer.id, 'line-width', 1.15);
            map.setPaintProperty(layer.id, 'line-opacity', 0.9);
          } catch {
            // Ignore unsupported paint property
          }
        } else if (isStateBorder) {
          hasStateBorderLayer = true;
          try {
            map.setLayerZoomRange(layer.id, 2.5, 24);
          } catch {
            // Ignore unsupported zoom range
          }
          if (vectorSource?.schema === 'protomaps' && id === 'boundary_state') {
            try {
              map.setFilter(layer.id, [
                'any',
                ['==', ['get', 'kind_detail'], 4],
                ['==', ['get', 'kind'], 'region'],
              ]);
            } catch {
              // Ignore unsupported filter
            }
          }
          try {
            map.setPaintProperty(layer.id, 'line-color', '#CED3CE');
            map.setPaintProperty(layer.id, 'line-width', 0.85);
            map.setPaintProperty(layer.id, 'line-opacity', 0.9);
          } catch {
            // Ignore unsupported paint property
          }
        } else {
          try {
            map.setLayerZoomRange(layer.id, 2.5, 24);
          } catch {
            // Ignore unsupported zoom range
          }
          try {
            map.setPaintProperty(layer.id, 'line-color', '#CED3CE');
            map.setPaintProperty(layer.id, 'line-width', 0.85);
            map.setPaintProperty(layer.id, 'line-opacity', 0.85);
          } catch {
            // Ignore unsupported paint property
          }
        }
        continue;
      }

      // Hệ thống đường cao tốc, quốc lộ và đường nhánh tự nhiên theo mức zoom
      if (
        !id.includes('rail') &&
        !id.includes('ferry') &&
        !id.includes('aeroway') &&
        !id.includes('cablecar') &&
        (sourceLayer === 'transportation' ||
          /(road|highway|motorway|trunk|primary|secondary|tertiary|minor|street|bridge|tunnel|link|path)/.test(
            id
          ))
      ) {
        const isCasing = id.includes('casing') || id.includes('_case');
        const isMajor =
          /(motorway|trunk|primary|mot|pri|highway-area)/.test(id) &&
          !/(secondary|tertiary|minor|service|track|path|link)/.test(id);

        if (isMajor) {
          try {
            map.setLayerZoomRange(layer.id, 4.5, 24);
          } catch {
            // Ignore unsupported zoom range
          }
          try {
            map.setPaintProperty(layer.id, 'line-color', isCasing ? '#DFDDD3' : '#ECEAE1');
            map.setPaintProperty(layer.id, 'line-opacity', [
              'interpolate',
              ['linear'],
              ['zoom'],
              4.5,
              0,
              6,
              0.85,
              10,
              1,
            ]);
          } catch {
            // Ignore unsupported paint property
          }
        } else {
          try {
            map.setLayerZoomRange(layer.id, 8, 24);
          } catch {
            // Ignore unsupported zoom range
          }
          try {
            map.setPaintProperty(layer.id, 'line-color', isCasing ? '#E5E3DA' : '#F0EEE6');
            map.setPaintProperty(layer.id, 'line-opacity', [
              'interpolate',
              ['linear'],
              ['zoom'],
              8,
              0,
              9.5,
              0.85,
              12,
              1,
            ]);
          } catch {
            // Ignore unsupported paint property
          }
        }
        continue;
      }

      if (id.includes('ferry')) {
        try {
          map.setPaintProperty(layer.id, 'line-color', '#94C9C7');
          map.setPaintProperty(layer.id, 'line-opacity', 0.45);
        } catch {
          // Ignore unsupported paint property
        }
        continue;
      }
    }

    if (type === 'symbol') {
      // 1) Tên bang / tỉnh -> IN HOA mảnh tinh tế ở zoom 3..8
      if (id.includes('state') || id.includes('province') || id.includes('admin_1')) {
        hasStateLabelLayer = true;
        try {
          map.setLayerZoomRange(layer.id, 3, 8);
        } catch {
          // Ignore unsupported zoom range
        }
        try {
          map.setLayoutProperty(layer.id, 'visibility', 'visible');
          map.setLayoutProperty(layer.id, 'text-transform', 'uppercase');
          map.setLayoutProperty(layer.id, 'text-letter-spacing', 0.08);
          map.setLayoutProperty(layer.id, 'text-size', [
            'interpolate',
            ['linear'],
            ['zoom'],
            3,
            9.5,
            6,
            12,
          ]);
        } catch {
          // Ignore unsupported layout property
        }
        try {
          map.setPaintProperty(layer.id, 'text-color', '#7B817E');
          map.setPaintProperty(layer.id, 'text-halo-color', '#FAF9F5');
          map.setPaintProperty(layer.id, 'text-halo-width', 1.5);
          map.setPaintProperty(layer.id, 'text-opacity', 0.95);
        } catch {
          // Ignore unsupported paint property
        }
        continue;
      }

      // 2) Tên quốc gia
      if (id.includes('country')) {
        try {
          map.setPaintProperty(layer.id, 'text-color', '#3A3F3C');
          map.setPaintProperty(layer.id, 'text-halo-color', '#FAF9F5');
          map.setPaintProperty(layer.id, 'text-halo-width', 1.8);
        } catch {
          // Ignore unsupported paint property
        }
        continue;
      }

      // 3) Tên thành phố, thủ phủ, thị trấn & làng -> Title Case tự nhiên (BẮT BUỘC text-transform: "none")
      if (
        id.includes('city') ||
        id.includes('town') ||
        id.includes('village') ||
        id.includes('capital') ||
        id.includes('hamlet') ||
        id.includes('suburb') ||
        id === 'label_other'
      ) {
        const isSmallTown =
          id.includes('town') ||
          id.includes('village') ||
          id.includes('hamlet') ||
          id.includes('suburb');

        if (id.includes('city') || id.includes('capital')) {
          try {
            map.setLayerZoomRange(layer.id, 3, 24);
          } catch {
            // Ignore unsupported zoom range
          }
        }
        try {
          map.setLayoutProperty(layer.id, 'visibility', 'visible');
          map.setLayoutProperty(layer.id, 'text-transform', 'none');
        } catch {
          // Ignore unsupported layout property
        }
        try {
          map.setPaintProperty(layer.id, 'text-color', isSmallTown ? '#666C68' : '#3B403D');
          map.setPaintProperty(layer.id, 'text-halo-color', '#FAF9F5');
          map.setPaintProperty(layer.id, 'text-halo-width', 1.6);
        } catch {
          // Ignore unsupported paint property
        }
        continue;
      }

      // 4) Nhãn sông hồ / đại dương / địa danh khác
      if (/(water|place|continent|label)/.test(id)) {
        try {
          map.setPaintProperty(layer.id, 'text-color', '#5D6C6B');
          map.setPaintProperty(layer.id, 'text-halo-color', '#FAF9F5');
          map.setPaintProperty(layer.id, 'text-halo-width', 1.5);
        } catch {
          // Ignore unsupported paint property
        }
      }
    }
  }

  const beforeSymbolId = getFirstSymbolLayerId(style);

  // Chủ động thêm ranh giới bang (admin_level == 4) nếu style JSON thiếu layer hiển thị
  if (!hasStateBorderLayer && vectorSource && !map.getLayer(CUSTOM_STATE_BORDER_LAYER_ID)) {
    try {
      map.addLayer(
        {
          id: CUSTOM_STATE_BORDER_LAYER_ID,
          type: 'line',
          source: vectorSource.name,
          'source-layer': vectorSource.schema === 'protomaps' ? 'boundaries' : 'boundary',
          minzoom: 2.5,
          maxzoom: 24,
          filter:
            vectorSource.schema === 'protomaps'
              ? ['==', ['get', 'kind_detail'], 4]
              : ['==', ['get', 'admin_level'], 4],
          paint: {
            'line-color': '#CED3CE',
            'line-width': 0.85,
            'line-opacity': 0.9,
          },
        },
        beforeSymbolId
      );
    } catch {
      // Ignore if source schema lacks boundary layer
    }
  }

  // Chủ động thêm nhãn tên bang IN HOA nếu style JSON chưa có layer tên bang riêng
  if (!hasStateLabelLayer && vectorSource && !map.getLayer(CUSTOM_STATE_LABEL_LAYER_ID)) {
    try {
      map.addLayer({
        id: CUSTOM_STATE_LABEL_LAYER_ID,
        type: 'symbol',
        source: vectorSource.name,
        'source-layer': vectorSource.schema === 'protomaps' ? 'places' : 'place',
        minzoom: 3,
        maxzoom: 8,
        filter:
          vectorSource.schema === 'protomaps'
            ? ['==', ['get', 'kind'], 'region']
            : ['==', ['get', 'class'], 'state'],
        layout: {
          'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']],
          'text-transform': 'uppercase',
          'text-font': symbolFont,
          'text-size': ['interpolate', ['linear'], ['zoom'], 3, 9.5, 6, 12],
          'text-letter-spacing': 0.08,
        },
        paint: {
          'text-color': '#7B817E',
          'text-halo-color': '#FAF9F5',
          'text-halo-width': 1.5,
          'text-opacity': 0.95,
        },
      });
    } catch {
      // Ignore if source schema lacks state place layer
    }
  }
}

/**
 * Vẽ đường viền giọt nước đối xứng có đỉnh tròn trên và mũi nhọn chạm đáy tại (cx, tipY).
 */
function traceTeardropPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  tipY: number
): void {
  const theta = 0.2 * Math.PI;
  const startAngle = Math.PI - theta;
  const endAngle = theta;
  const leftX = cx - r * Math.cos(theta);
  const leftY = cy + r * Math.sin(theta);

  ctx.beginPath();
  ctx.arc(cx, cy, r, startAngle, endAngle, false);
  ctx.bezierCurveTo(
    cx + r * 0.58,
    cy + r * 1.12,
    cx + r * 0.14,
    tipY - r * 0.48,
    cx,
    tipY
  );
  ctx.bezierCurveTo(
    cx - r * 0.14,
    tipY - r * 0.48,
    cx - r * 0.58,
    cy + r * 1.12,
    leftX,
    leftY
  );
  ctx.closePath();
}

/**
 * Sinh ảnh ghim đơn 2x (canvas 80x114px -> hiển thị 40x57px với pixelRatio: 2).
 */
export function createPinImageData(active = false): CanvasImageData {
  const width = 80;
  const height = 114;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { width, height, data: new Uint8Array(width * height * 4) };
  }

  ctx.scale(2, 2);

  const cx = 20;
  const cy = 19.5;
  const r = 16;
  const tipY = 55.5;

  traceTeardropPath(ctx, cx, cy, r, tipY);
  ctx.fillStyle = active ? '#0C310A' : '#57772E';
  ctx.fill();

  ctx.lineWidth = 1.5;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#FFFDF6';
  ctx.stroke();

  // Vòng tròn khoét màu kem giữa đầu ghim
  ctx.beginPath();
  ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFDF6';
  ctx.fill();

  const imageData = ctx.getImageData(0, 0, width, height);
  return {
    width: imageData.width,
    height: imageData.height,
    data: new Uint8Array(imageData.data.buffer),
  };
}

/**
 * Sinh ảnh nền tĩnh cho ghim cụm xếp lớp 2x (54x58px tại pixelRatio: 2),
 * tâm vòng tròn trắng đặt chuẩn tại (cx = 21, cy = 20) với bán kính 12.5px
 * để khớp chính xác text-offset [-0.5, -3.17] khi text-size = 12.
 */
export function createClusterBgImageData(): CanvasImageData {
  const width = 108;
  const height = 116;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { width, height, data: new Uint8Array(width * height * 4) };
  }

  ctx.scale(2, 2);

  const cx = 21;
  const cy = 20;
  const r = 18;
  const tipY = 56.5;

  // 2 lớp giọt nước viền xếp lệch sang phải (+10px và +5px)
  for (const offsetX of [10, 5]) {
    traceTeardropPath(ctx, cx + offsetX, cy, r, tipY);
    ctx.lineWidth = 3.2;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#FFFDF6';
    ctx.stroke();

    ctx.fillStyle = '#FFFDF6';
    ctx.fill();

    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#57772E';
    ctx.stroke();
  }

  // Giọt nước chính phía trước
  traceTeardropPath(ctx, cx, cy, r, tipY);
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#FFFDF6';
  ctx.stroke();

  ctx.fillStyle = '#57772E';
  ctx.fill();

  // Vòng tròn trắng nới rộng (r = 12.5px) để số cụm 2 chữ số nằm thoáng giữa tâm
  ctx.beginPath();
  ctx.arc(cx, cy, 12.5, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFDF6';
  ctx.fill();

  const imageData = ctx.getImageData(0, 0, width, height);
  return {
    width: imageData.width,
    height: imageData.height,
    data: new Uint8Array(imageData.data.buffer),
  };
}
