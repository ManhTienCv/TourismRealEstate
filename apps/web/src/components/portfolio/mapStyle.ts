import type { Map as MapLibreMap, StyleSpecification } from 'maplibre-gl';

export const PRIMARY_MAP_STYLE_URL =
  'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json';
export const FALLBACK_MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';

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
 * Tìm tên vector source chính của style đang tải (CARTO dùng "protomaps", OpenFreeMap dùng "openmaptiles").
 */
function detectVectorSource(style: StyleSpecification): VectorSourceInfo | null {
  const sources = style.sources || {};
  for (const [name, sourceDef] of Object.entries(sources)) {
    if (sourceDef && sourceDef.type === 'vector') {
      const hasProtomapsBoundaries = style.layers?.some(
        (l) => 'source-layer' in l && (l['source-layer'] === 'boundaries' || l['source-layer'] === 'places')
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
    if (Array.isArray(rawFont) && rawFont.length > 0 && rawFont.every((f) => typeof f === 'string')) {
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
 * Tô lại bảng màu vector MapLibre chuẩn pastel HUTS:
 * - Đất sáng phẳng (#F8F7F3), nước xanh ngọc dịu (#A5D8D6), mảng cây rất nhẹ (#EDF3DF, opacity 0.25)
 * - Ranh giới quốc gia (#8A928E) & ranh giới các bang (#BCC2BE) hiện rõ từ zoom 0–24
 * - Tên bang IN HOA (#6B716E) và thành phố lớn (#383D3B) đầy đủ như HUTS.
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

    // Ẩn POI, sân bay, trạm trung chuyển, số nhà gây nhiễu
    if (
      id.includes('poi') ||
      id.includes('aerodrome') ||
      id.includes('transit') ||
      id.includes('airport') ||
      id.includes('housenumber')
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
        map.setPaintProperty(layer.id, 'background-color', '#F8F7F3');
      } catch {
        // Ignore unsupported paint property
      }
      continue;
    }

    if (type === 'fill') {
      if (
        id.includes('water_shadow') ||
        id.includes('ice_shelf') ||
        id.includes('glacier') ||
        /(^|[_-])(land|earth)($|[_-])/.test(id)
      ) {
        continue;
      }

      if (id.includes('water') || id.includes('ocean') || id.includes('lake')) {
        try {
          map.setPaintProperty(layer.id, 'fill-color', '#A5D8D6');
        } catch {
          // Ignore unsupported paint property
        }
        continue;
      }

      if (
        id === 'landcover' ||
        id === 'landcover_wood' ||
        /(park|wood|forest|grass|national_park|nature_reserve)/.test(id)
      ) {
        try {
          map.setPaintProperty(layer.id, 'fill-color', '#EDF3DF');
          map.setPaintProperty(layer.id, 'fill-opacity', 0.25);
        } catch {
          // Ignore unsupported paint property
        }
        continue;
      }

      if (id.includes('residential') || id === 'landuse') {
        try {
          map.setPaintProperty(layer.id, 'fill-color', '#F3F1EA');
          map.setPaintProperty(layer.id, 'fill-opacity', 0.35);
        } catch {
          // Ignore unsupported paint property
        }
        continue;
      }

      if (id.includes('building')) {
        try {
          map.setPaintProperty(layer.id, 'fill-color', '#EFECE3');
          map.setPaintProperty(layer.id, 'fill-opacity', 0.45);
        } catch {
          // Ignore unsupported paint property
        }
        continue;
      }
    }

    if (type === 'line') {
      if (id.includes('water') || id.includes('river')) {
        try {
          map.setPaintProperty(layer.id, 'line-color', '#9CD1CF');
        } catch {
          // Ignore unsupported paint property
        }
        continue;
      }

      if (id.includes('boundary') || id.includes('admin') || sourceLayer.includes('boundar')) {
        // Giữ ranh giới hạt (county) ở mức zoom sâu để không làm rối bản đồ toàn nước Mỹ
        if (id.includes('county')) {
          try {
            map.setPaintProperty(layer.id, 'line-color', '#D8DDD7');
            map.setPaintProperty(layer.id, 'line-opacity', 0.45);
          } catch {
            // Ignore unsupported paint property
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

        if (id.includes('outline')) {
          // Tắt viền halo mờ để đường biên giới sắc nét chuẩn HUTS
          try {
            map.setLayoutProperty(layer.id, 'visibility', 'none');
          } catch {
            // Ignore unsupported layout property
          }
          continue;
        }

        try {
          map.setLayerZoomRange(layer.id, 0, 24);
        } catch {
          // Ignore unsupported zoom range
        }
        try {
          map.setLayoutProperty(layer.id, 'visibility', 'visible');
        } catch {
          // Ignore unsupported layout property
        }

        if (isCountryBorder) {
          try {
            map.setPaintProperty(layer.id, 'line-color', '#8A928E');
            map.setPaintProperty(layer.id, 'line-width', 1.15);
            map.setPaintProperty(layer.id, 'line-opacity', 0.9);
          } catch {
            // Ignore unsupported paint property
          }
        } else if (isStateBorder) {
          hasStateBorderLayer = true;
          // CARTO Positron gốc ẩn boundary_state dưới zoom 6 bằng filter macroregion -> mở khóa kind_detail === 4 ở mọi zoom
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
            map.setPaintProperty(layer.id, 'line-color', '#BCC2BE');
            map.setPaintProperty(layer.id, 'line-width', 0.9);
            map.setPaintProperty(layer.id, 'line-opacity', 0.9);
          } catch {
            // Ignore unsupported paint property
          }
        } else {
          try {
            map.setPaintProperty(layer.id, 'line-color', '#BCC2BE');
            map.setPaintProperty(layer.id, 'line-width', 0.9);
            map.setPaintProperty(layer.id, 'line-opacity', 0.85);
          } catch {
            // Ignore unsupported paint property
          }
        }
        continue;
      }

      if (
        !id.includes('rail') &&
        !id.includes('ferry') &&
        !id.includes('aeroway') &&
        /(road|highway|transportation|bridge|tunnel|street|motorway|trunk|primary|secondary|tertiary|path)/.test(
          id
        )
      ) {
        const isMajorRoad =
          /(motorway|mot|trunk|pri|primary|highway)/.test(id) &&
          !id.includes('casing') &&
          !id.includes('_case');
        try {
          map.setPaintProperty(
            layer.id,
            'line-color',
            isMajorRoad ? '#FFFFFF' : '#EAE9E2'
          );
        } catch {
          // Ignore unsupported paint property
        }
        continue;
      }
    }

    if (type === 'symbol') {
      // 1) Nhãn tên bang / tỉnh -> IN HOA rõ nét ở zoom 2.5 - 9
      if (id.includes('state') || id.includes('province') || id.includes('admin_1')) {
        hasStateLabelLayer = true;
        try {
          map.setLayerZoomRange(layer.id, 2.5, 9);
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
          map.setPaintProperty(layer.id, 'text-color', '#6B716E');
          map.setPaintProperty(layer.id, 'text-halo-color', '#F8F7F3');
          map.setPaintProperty(layer.id, 'text-halo-width', 1.6);
          map.setPaintProperty(layer.id, 'text-opacity', 0.95);
        } catch {
          // Ignore unsupported paint property
        }
        continue;
      }

      // 2) Nhãn thành phố & thủ phủ -> hiện từ zoom 3
      if (id.includes('place_city') || id.includes('place_capital') || id.includes('label_city')) {
        try {
          map.setLayerZoomRange(layer.id, 3, 24);
        } catch {
          // Ignore unsupported zoom range
        }
        try {
          map.setLayoutProperty(layer.id, 'visibility', 'visible');
        } catch {
          // Ignore unsupported layout property
        }
        try {
          map.setPaintProperty(layer.id, 'text-color', '#383D3B');
          map.setPaintProperty(layer.id, 'text-halo-color', '#F8F7F3');
          map.setPaintProperty(layer.id, 'text-halo-width', 1.5);
        } catch {
          // Ignore unsupported paint property
        }
        continue;
      }

      // 3) Các nhãn địa danh còn lại (country, town, continent...)
      if (/(place|country|town|village|continent|label)/.test(id)) {
        try {
          map.setPaintProperty(layer.id, 'text-color', '#545956');
          map.setPaintProperty(layer.id, 'text-halo-color', '#F8F7F3');
          map.setPaintProperty(layer.id, 'text-halo-width', 1.5);
        } catch {
          // Ignore unsupported paint property
        }
      }
    }
  }

  const beforeSymbolId = getFirstSymbolLayerId(style);

  // Chủ động thêm layer ranh giới bang nếu style JSON thiếu layer hiển thị ở zoom thấp
  if (!hasStateBorderLayer && vectorSource && !map.getLayer(CUSTOM_STATE_BORDER_LAYER_ID)) {
    try {
      map.addLayer(
        {
          id: CUSTOM_STATE_BORDER_LAYER_ID,
          type: 'line',
          source: vectorSource.name,
          'source-layer': vectorSource.schema === 'protomaps' ? 'boundaries' : 'boundary',
          minzoom: 2,
          maxzoom: 24,
          filter:
            vectorSource.schema === 'protomaps'
              ? ['==', ['get', 'kind_detail'], 4]
              : ['==', ['get', 'admin_level'], 4],
          paint: {
            'line-color': '#BCC2BE',
            'line-width': 0.9,
            'line-opacity': 0.9,
          },
        },
        beforeSymbolId
      );
    } catch {
      // Ignore if source schema lacks boundary layer
    }
  }

  // Chủ động thêm layer tên bang IN HOA nếu style JSON chưa có layer tên bang riêng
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
          'text-color': '#6B716E',
          'text-halo-color': '#F8F7F3',
          'text-halo-width': 1.6,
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
 * để trống vòng tròn trắng #FFFDF6 ở tâm cho MapLibre render native text-field sắc nét.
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

  const cx = 21.5;
  const cy = 23;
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

  // Vòng tròn trắng lớn #FFFDF6 để trống ở giữa cho native text-field
  ctx.beginPath();
  ctx.arc(cx, cy, 12, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFDF6';
  ctx.fill();

  const imageData = ctx.getImageData(0, 0, width, height);
  return {
    width: imageData.width,
    height: imageData.height,
    data: new Uint8Array(imageData.data.buffer),
  };
}
