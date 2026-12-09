import { Transform } from 'class-transformer';
import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

const CANONICAL_BEDROOM_LABELS = new Set([
  'studio / 1 bed',
  'studio',
  '1 bed',
  '1 beds',
  '2 beds',
  '2 bed',
  '3 beds',
  '3 bed',
  '4+ beds',
  '4 beds',
  '4+ bed',
  '4 bed',
]);

export const MAX_SPACE_PLAN_BEDROOMS = 12;

/**
 * Reads the raw query value BEFORE enableImplicitConversion turns "" into 0.
 * - undefined / null / "" -> undefined (filter omitted cleanly)
 * - boolean / array / non-numeric string -> NaN (rejected by @IsNumber / @IsInt with 400)
 */
export function TransformOptionalNumberQuery() {
  return Transform(({ obj, key }) => {
    const raw = obj?.[key];
    if (raw === undefined || raw === null) return undefined;
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (trimmed === '') return undefined;
      const parsed = Number(trimmed);
      return Number.isFinite(parsed) ? parsed : Number.NaN;
    }
    if (typeof raw === 'number') {
      return Number.isFinite(raw) ? raw : Number.NaN;
    }
    return Number.NaN;
  });
}

/**
 * Reads clustered spatial query params (lat, lng, radiusKm) BEFORE enableImplicitConversion.
 * - undefined / null -> undefined (spatial radius filter not requested)
 * - "" (empty string present in query, e.g. ?lat=&lng=105&radiusKm=50) -> NaN -> 400 Bad Request
 *   so missing coordinates never silently turn into 0° nor silently skip spatial filtering.
 */
export function TransformSpatialNumberQuery() {
  return Transform(({ obj, key }) => {
    const raw = obj?.[key];
    if (raw === undefined || raw === null) return undefined;
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (trimmed === '') return Number.NaN;
      const parsed = Number(trimmed);
      return Number.isFinite(parsed) ? parsed : Number.NaN;
    }
    if (typeof raw === 'number') {
      return Number.isFinite(raw) ? raw : Number.NaN;
    }
    return Number.NaN;
  });
}

/**
 * Reads JSON body numeric fields BEFORE enableImplicitConversion turns "" or boolean into 0/1.
 * Rejects "", booleans, arrays, non-numeric strings by returning NaN -> @IsNumber/@IsInt returns 400.
 */
export function TransformStrictNumberBody(options?: { allowNull?: boolean }) {
  const allowNull = Boolean(options?.allowNull);
  return Transform(({ obj, key }) => {
    const raw = obj?.[key];
    if (raw === undefined) return undefined;
    if (raw === null) return allowNull ? null : Number.NaN;
    if (typeof raw !== 'number' || !Number.isFinite(raw)) {
      return Number.NaN;
    }
    return raw;
  });
}

/**
 * Reads boolean query parameters BEFORE enableImplicitConversion turns "false"/"notabool" into true.
 * - undefined / null / "" -> undefined
 * - true / "true" / "1" -> true
 * - false / "false" / "0" -> false
 * - anything else (e.g. "notabool") -> returns raw string so @IsBoolean() rejects with 400.
 */
export function TransformStrictBooleanQuery() {
  return Transform(({ obj, key }) => {
    const raw = obj?.[key];
    if (raw === undefined || raw === null) return undefined;
    if (typeof raw === 'boolean') return raw;
    if (typeof raw === 'string') {
      const trimmed = raw.trim().toLowerCase();
      if (trimmed === '') return undefined;
      if (trimmed === 'true' || trimmed === '1') return true;
      if (trimmed === 'false' || trimmed === '0') return false;
      return raw;
    }
    return raw;
  });
}

/**
 * Preserves raw selectedBedrooms value from JSON body before implicit conversion.
 */
export function TransformSpacePlanBedrooms() {
  return Transform(({ obj, key }) => {
    const raw = obj?.[key];
    if (raw === undefined || raw === null) return undefined;
    if (typeof raw === 'boolean' || Array.isArray(raw) || typeof raw === 'object') {
      return '__INVALID_BEDROOMS_TYPE__';
    }
    const str = String(raw).trim();
    if (str === '') return undefined;
    return str;
  });
}

@ValidatorConstraint({ name: 'isValidSpacePlanBedrooms', async: false })
export class IsValidSpacePlanBedroomsConstraint
  implements ValidatorConstraintInterface
{
  validate(value: unknown): boolean {
    if (value === undefined || value === null) return true;
    if (typeof value !== 'string') return false;
    const trimmed = value.trim();
    if (!trimmed) return true;
    if (CANONICAL_BEDROOM_LABELS.has(trimmed.toLowerCase())) {
      return true;
    }
    if (!/^\d+$/.test(trimmed)) {
      return false;
    }
    const num = Number(trimmed);
    return Number.isInteger(num) && num >= 0 && num <= MAX_SPACE_PLAN_BEDROOMS;
  }

  defaultMessage(_args: ValidationArguments): string {
    return `selectedBedrooms must be an integer between 0 and ${MAX_SPACE_PLAN_BEDROOMS} or a valid Space Planner label ("Studio / 1 Bed", "2 Beds", "3 Beds", "4+ Beds").`;
  }
}

export function IsValidSpacePlanBedrooms(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName,
      options: validationOptions,
      constraints: [],
      validator: IsValidSpacePlanBedroomsConstraint,
    });
  };
}
