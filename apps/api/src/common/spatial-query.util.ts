import { BadRequestException } from '@nestjs/common';

export interface ParsedBbox {
  minLng: number;
  minLat: number;
  maxLng: number;
  maxLat: number;
}

export interface ParsedRadius {
  lat: number;
  lng: number;
  radiusKm: number;
}

export function parseBboxParam(rawBbox?: string): ParsedBbox | null {
  if (rawBbox === undefined || rawBbox === null || rawBbox.trim() === '') {
    return null;
  }
  const parts = rawBbox.split(',').map((s) => s.trim());
  if (parts.length !== 4) {
    throw new BadRequestException(
      'Invalid bbox format. Expected "minLng,minLat,maxLng,maxLat" with 4 numeric values.'
    );
  }
  const nums = parts.map((p) => Number(p));
  if (nums.some((n) => !Number.isFinite(n))) {
    throw new BadRequestException(
      'Invalid bbox coordinates. All 4 bbox values must be valid finite numbers.'
    );
  }
  const [minLng, minLat, maxLng, maxLat] = nums;
  if (minLng < -180 || maxLng > 180 || minLat < -90 || maxLat > 90) {
    throw new BadRequestException(
      'Invalid bbox range. Longitude must be in [-180, 180] and latitude in [-90, 90].'
    );
  }
  if (minLng >= maxLng || minLat >= maxLat) {
    throw new BadRequestException(
      'Invalid bbox bounds: minLng must be < maxLng and minLat must be < maxLat.'
    );
  }
  return { minLng, minLat, maxLng, maxLat };
}

export function parseRadiusParams(input: {
  lat?: number;
  lng?: number;
  radiusKm?: number;
}): ParsedRadius | null {
  const hasLat = input.lat !== undefined && input.lat !== null;
  const hasLng = input.lng !== undefined && input.lng !== null;
  const hasRadius = input.radiusKm !== undefined && input.radiusKm !== null;

  if (!hasLat && !hasLng && !hasRadius) {
    return null;
  }
  if (!hasLat || !hasLng || !hasRadius) {
    throw new BadRequestException(
      'Spatial radius query requires all three parameters: lat, lng, and radiusKm.'
    );
  }
  const lat = Number(input.lat);
  const lng = Number(input.lng);
  const radiusKm = Number(input.radiusKm);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    !Number.isFinite(radiusKm) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180 ||
    radiusKm <= 0
  ) {
    throw new BadRequestException(
      'Invalid spatial radius parameters: lat in [-90, 90], lng in [-180, 180], radiusKm > 0.'
    );
  }
  return { lat, lng, radiusKm };
}
