import type { Map as MapLibreMap } from 'maplibre-gl';

export const PRIMARY_MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/bright';
export const FALLBACK_MAP_STYLE_URL =
  'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json';

/**
 * Applies a calm warm-editorial cartography theme tailored for TIE GIS parcel selection.
 */
export function applyTieAdminMapTheme(map: MapLibreMap): void {
  const style = map.getStyle();
  if (!style || !Array.isArray(style.layers)) return;

  for (const layer of style.layers) {
    const id = layer.id.toLowerCase();
    const type = layer.type;

    if (
      id.includes('poi') ||
      id.includes('shop') ||
      id.includes('transit') ||
      id.includes('housenumber') ||
      id.includes('highway-shield') ||
      id.includes('road_shield')
    ) {
      try {
        map.setLayoutProperty(layer.id, 'visibility', 'none');
      } catch {
        // Ignore unsupported property
      }
      continue;
    }

    if (type === 'background') {
      try {
        map.setPaintProperty(layer.id, 'background-color', '#FAF8F1');
      } catch {
        // Ignore
      }
      continue;
    }

    if (type === 'fill') {
      if (id.includes('water') || id.includes('ocean') || id.includes('lake')) {
        try {
          map.setPaintProperty(layer.id, 'fill-color', '#A8D8D6');
        } catch {
          // Ignore
        }
      } else if (/(park|landcover|wood|forest|grass|nature)/.test(id)) {
        try {
          map.setPaintProperty(layer.id, 'fill-color', '#E2EFC6');
        } catch {
          // Ignore
        }
      }
    }
  }
}
