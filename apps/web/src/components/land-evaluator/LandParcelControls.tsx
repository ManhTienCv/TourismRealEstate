import React from 'react';
import {
  Compass,
  Crosshair,
  MapPin,
  RotateCcw,
  Search,
  Sliders,
  Sparkles,
} from 'lucide-react';
import type { LandParcelDto } from '../../api/types';
import {
  EvaluationInputMode,
  FINISH_TIER_OPTIONS,
  GisOverrideValues,
  INTENDED_USE_OPTIONS,
  REGION_OPTIONS,
} from './types';

export interface LandParcelControlsProps {
  activeRegionCode: string;
  maxSlopeDeg: string;
  minAreaM2: string;
  radiusKm: string;
  refLookupInput: string;
  isLookingUpRef: boolean;
  isLoadingParcels: boolean;
  parcels: LandParcelDto[];
  selectedParcel: LandParcelDto | null;
  inputMode: EvaluationInputMode;
  customCoords: { lat: number; lng: number } | null;
  useOverrides: boolean;
  overrides: GisOverrideValues;
  intendedUseSlug: string;
  targetBedrooms: number;
  finishTier: 'essential' | 'signature' | 'bespoke';
  isEvaluating: boolean;
  onRegionChange: (regionCode: string) => void;
  onMaxSlopeChange: (val: string) => void;
  onMinAreaChange: (val: string) => void;
  onRadiusKmChange: (val: string) => void;
  onRefLookupInputChange: (val: string) => void;
  onLookupReference: (e: React.FormEvent) => void;
  onSelectParcel: (parcel: LandParcelDto) => void;
  onInputModeChange: (mode: EvaluationInputMode) => void;
  onCustomCoordsChange: (coords: { lat: number; lng: number }) => void;
  onToggleOverrides: (enabled: boolean) => void;
  onOverrideFieldChange: <K extends keyof GisOverrideValues>(
    field: K,
    value: GisOverrideValues[K]
  ) => void;
  onResetOverrides: () => void;
  onIntendedUseChange: (slug: string) => void;
  onTargetBedroomsChange: (beds: number) => void;
  onFinishTierChange: (tier: 'essential' | 'signature' | 'bespoke') => void;
  onRunEvaluation: () => void;
}

const BEDROOM_CHOICES = [1, 2, 3, 4, 5, 6];
const RADIUS_CHOICES = [
  { value: '', label: 'Radius: Off' },
  { value: '10', label: 'Within 10 km' },
  { value: '25', label: 'Within 25 km' },
  { value: '50', label: 'Within 50 km' },
  { value: '100', label: 'Within 100 km' },
];

export const LandParcelControls: React.FC<LandParcelControlsProps> = ({
  activeRegionCode,
  maxSlopeDeg,
  minAreaM2,
  radiusKm,
  refLookupInput,
  isLookingUpRef,
  isLoadingParcels,
  parcels,
  selectedParcel,
  inputMode,
  customCoords,
  useOverrides,
  overrides,
  intendedUseSlug,
  targetBedrooms,
  finishTier,
  isEvaluating,
  onRegionChange,
  onMaxSlopeChange,
  onMinAreaChange,
  onRadiusKmChange,
  onRefLookupInputChange,
  onLookupReference,
  onSelectParcel,
  onInputModeChange,
  onCustomCoordsChange,
  onToggleOverrides,
  onOverrideFieldChange,
  onResetOverrides,
  onIntendedUseChange,
  onTargetBedroomsChange,
  onFinishTierChange,
  onRunEvaluation,
}) => {
  const canEvaluate =
    !isEvaluating &&
    ((inputMode === 'catalog' && Boolean(selectedParcel)) ||
      (inputMode === 'custom' && Boolean(customCoords)));

  return (
    <div className="space-y-5 min-w-0">
      {/* 1. Region Quick Selector & Spatial Filters Card */}
      <section className="bg-[#FFFDF6] border border-[#D0D4C8] rounded-[20px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-[#57772E]" aria-hidden="true" />
            <h2 className="font-serif text-[20px] leading-tight text-[#0C310A]">
              Region &amp; Spatial Query
            </h2>
          </div>

          {/* Reference Code Lookup */}
          <form onSubmit={onLookupReference} className="flex items-center gap-2 w-full sm:w-auto">
            <input
              type="text"
              value={refLookupInput}
              onChange={(e) => onRefLookupInputChange(e.target.value)}
              placeholder="Lookup TIE-LSE-..."
              aria-label="Lookup evaluation by reference code"
              className="flex-1 sm:w-[190px] rounded-full bg-[#FAF7ED] border border-[#D0D4C8] focus:border-[#57772E] px-4 py-1.5 text-[13px] text-[#1E1414] placeholder:text-[#664A42]/60 outline-none"
            />
            <button
              type="submit"
              disabled={isLookingUpRef || !refLookupInput.trim()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF7ED] hover:bg-[#D5E798] border border-[#D0D4C8] disabled:opacity-50 px-3.5 py-1.5 text-[13px] font-medium text-[#0C310A] transition-colors cursor-pointer shrink-0"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isLookingUpRef ? 'Loading...' : 'Load'}</span>
            </button>
          </form>
        </div>

        {/* Region Filter Pills */}
        <div className="flex flex-wrap gap-2" role="group" aria-label="Select land region">
          {REGION_OPTIONS.map((region) => {
            const isActive = activeRegionCode === region.code;
            return (
              <button
                key={region.code}
                type="button"
                aria-pressed={isActive}
                onClick={() => onRegionChange(region.code)}
                className={`px-3.5 py-1.5 rounded-full text-[13px] border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#0C310A] text-[#FAF7ED] border-[#0C310A] font-medium'
                    : 'bg-[#FAF7ED] text-[#1E1414] border-[#D0D4C8] hover:border-[#57772E]'
                }`}
              >
                {region.label}
              </button>
            );
          })}
        </div>

        {/* Numeric PostGIS Filters: maxSlopeDeg, minAreaM2, radiusKm */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#D0D4C8]/80">
          <div>
            <label
              htmlFor="filter-max-slope"
              className="block text-[12px] font-medium text-[#664A42] mb-1"
            >
              Max DEM Slope (°)
            </label>
            <input
              id="filter-max-slope"
              type="number"
              min={0}
              max={60}
              step={1}
              value={maxSlopeDeg}
              onChange={(e) => onMaxSlopeChange(e.target.value)}
              placeholder="Any slope"
              className="w-full rounded-full bg-[#FAF7ED] border border-[#D0D4C8] focus:border-[#57772E] px-4 py-2 text-[13.5px] text-[#1E1414] outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="filter-min-area"
              className="block text-[12px] font-medium text-[#664A42] mb-1"
            >
              Min Parcel Area (m²)
            </label>
            <input
              id="filter-min-area"
              type="number"
              min={100}
              max={100000}
              step={100}
              value={minAreaM2}
              onChange={(e) => onMinAreaChange(e.target.value)}
              placeholder="Any area"
              className="w-full rounded-full bg-[#FAF7ED] border border-[#D0D4C8] focus:border-[#57772E] px-4 py-2 text-[13.5px] text-[#1E1414] outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="filter-radius-km"
              className="block text-[12px] font-medium text-[#664A42] mb-1"
            >
              PostGIS Radius Filter
            </label>
            <select
              id="filter-radius-km"
              value={radiusKm}
              onChange={(e) => onRadiusKmChange(e.target.value)}
              className="w-full rounded-full bg-[#FAF7ED] border border-[#D0D4C8] focus:border-[#57772E] px-4 py-2 text-[13.5px] text-[#1E1414] outline-none cursor-pointer"
            >
              {RADIUS_CHOICES.map((opt) => (
                <option key={opt.value || 'off'} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* 2. Mode Switcher + Parcel List / Custom Pin Input */}
      <section className="bg-[#FFFDF6] border border-[#D0D4C8] rounded-[20px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-full bg-[#FAF7ED] border border-[#D0D4C8] p-1">
            <button
              type="button"
              onClick={() => onInputModeChange('catalog')}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[13px] font-medium transition-colors cursor-pointer ${
                inputMode === 'catalog'
                  ? 'bg-[#0C310A] text-[#FAF7ED]'
                  : 'text-[#664A42] hover:text-[#0C310A]'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Catalog Parcels ({parcels.length})</span>
            </button>
            <button
              type="button"
              onClick={() => onInputModeChange('custom')}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[13px] font-medium transition-colors cursor-pointer ${
                inputMode === 'custom'
                  ? 'bg-[#0C310A] text-[#FAF7ED]'
                  : 'text-[#664A42] hover:text-[#0C310A]'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Custom Map Pin</span>
            </button>
          </div>

          {selectedParcel && inputMode === 'catalog' && (
            <span className="text-[12px] font-medium text-[#57772E] px-3 py-1 rounded-full bg-[#EDF4D4]">
              Selected: {selectedParcel.parcelCode}
            </span>
          )}
        </div>

        {inputMode === 'catalog' ? (
          <>
            {isLoadingParcels ? (
              <div className="space-y-2.5 animate-pulse">
                <div className="h-14 rounded-[14px] bg-[#FAF7ED] border border-[#D0D4C8]/60" />
                <div className="h-14 rounded-[14px] bg-[#FAF7ED] border border-[#D0D4C8]/60" />
              </div>
            ) : parcels.length === 0 ? (
              <div className="rounded-[14px] bg-[#FAF7ED] border border-[#D0D4C8] p-4 text-[13.5px] text-[#664A42]">
                No digitized parcels matched your current spatial filter. Try widening Max Slope,
                Min Area, or switching back to All Regions.
              </div>
            ) : (
              <div
                data-lenis-prevent
                className="max-h-[240px] overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5"
              >
                {parcels.map((parcel) => {
                  const isSelected = selectedParcel?.parcelCode === parcel.parcelCode;
                  return (
                    <button
                      key={parcel.id}
                      type="button"
                      onClick={() => onSelectParcel(parcel)}
                      aria-pressed={isSelected}
                      className={`text-left rounded-[14px] border p-3.5 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#EDF4D4]/80 border-[#57772E] ring-1 ring-[#57772E]'
                          : 'bg-[#FAF7ED] border-[#D0D4C8] hover:border-[#57772E]/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-semibold text-[#57772E]">
                          {parcel.parcelCode}
                        </span>
                        <span className="text-[12px] text-[#664A42]">
                          {parcel.regionCode}
                        </span>
                      </div>
                      <div className="font-serif text-[16px] text-[#0C310A] leading-snug mt-0.5 line-clamp-1">
                        {parcel.title}
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[12px] text-[#664A42]">
                        <span>{Math.round(parcel.areaM2).toLocaleString()} m²</span>
                        <span>Slope {parcel.slopeDeg.toFixed(1)}°</span>
                        <span>NDVI {parcel.ndvi.toFixed(2)}</span>
                        {typeof parcel.distanceKm === 'number' && (
                          <span className="text-[#0C310A] font-medium">
                            {parcel.distanceKm.toFixed(1)} km
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Selected Parcel DEM / Sentinel-2 Telemetry Strip */}
            {selectedParcel && (
              <div className="rounded-[14px] bg-[#FAF7ED] border border-[#D0D4C8] p-4 space-y-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <div className="font-serif text-[18px] text-[#0C310A]">
                      {selectedParcel.title}
                    </div>
                    {selectedParcel.addressText && (
                      <div className="text-[13px] text-[#664A42]">{selectedParcel.addressText}</div>
                    )}
                  </div>
                  <span className="text-[12px] font-medium text-[#664A42]">
                    {selectedParcel.latitude.toFixed(4)}, {selectedParcel.longitude.toFixed(4)}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2 border-t border-[#D0D4C8]/80 text-[12.5px]">
                  <div>
                    <span className="block text-[12px] text-[#664A42]">Area</span>
                    <span className="font-medium text-[#0C310A]">
                      {Math.round(selectedParcel.areaM2).toLocaleString()} m²
                    </span>
                  </div>
                  <div>
                    <span className="block text-[12px] text-[#664A42]">Elevation</span>
                    <span className="font-medium text-[#0C310A]">
                      {Math.round(selectedParcel.elevationM)} m
                    </span>
                  </div>
                  <div>
                    <span className="block text-[12px] text-[#664A42]">DEM Slope</span>
                    <span className="font-medium text-[#0C310A]">
                      {selectedParcel.slopeDeg.toFixed(1)}°
                    </span>
                  </div>
                  <div>
                    <span className="block text-[12px] text-[#664A42]">NDVI / MNDWI</span>
                    <span className="font-medium text-[#0C310A]">
                      {selectedParcel.ndvi.toFixed(2)} / {selectedParcel.mndwi.toFixed(2)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[12px] text-[#664A42]">Road / Power</span>
                    <span className="font-medium text-[#0C310A]">
                      {Math.round(selectedParcel.distRoadM)}m / {Math.round(selectedParcel.distPowerM)}m
                    </span>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="rounded-[14px] bg-[#FAF7ED] border border-[#D0D4C8] p-4 space-y-3">
            <p className="text-[13.5px] text-[#664A42] leading-relaxed">
              Click any point on the WebGIS map above or enter WGS84 coordinates manually. PostGIS
              will interpolate regional DEM &amp; Sentinel-2 features from the nearest curated
              parcel and apply your What-If overrides below.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="custom-pin-lat"
                  className="block text-[12px] font-medium text-[#0C310A] mb-1"
                >
                  Latitude (-90..90)
                </label>
                <input
                  id="custom-pin-lat"
                  type="number"
                  step="0.0001"
                  value={customCoords?.lat ?? ''}
                  onChange={(e) => {
                    const nextLat = Number(e.target.value);
                    if (Number.isFinite(nextLat)) {
                      onCustomCoordsChange({
                        lat: nextLat,
                        lng: customCoords?.lng ?? 105.3672,
                      });
                    }
                  }}
                  placeholder="21.0835"
                  className="w-full rounded-full bg-[#FFFDF6] border border-[#D0D4C8] focus:border-[#57772E] px-4 py-2 text-[13.5px] text-[#1E1414] outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="custom-pin-lng"
                  className="block text-[12px] font-medium text-[#0C310A] mb-1"
                >
                  Longitude (-180..180)
                </label>
                <input
                  id="custom-pin-lng"
                  type="number"
                  step="0.0001"
                  value={customCoords?.lng ?? ''}
                  onChange={(e) => {
                    const nextLng = Number(e.target.value);
                    if (Number.isFinite(nextLng)) {
                      onCustomCoordsChange({
                        lat: customCoords?.lat ?? 21.0835,
                        lng: nextLng,
                      });
                    }
                  }}
                  placeholder="105.3672"
                  className="w-full rounded-full bg-[#FFFDF6] border border-[#D0D4C8] focus:border-[#57772E] px-4 py-2 text-[13.5px] text-[#1E1414] outline-none"
                />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 3. What-If GIS Overrides & Build Preferences + Evaluate Action */}
      <section className="bg-[#FFFDF6] border border-[#D0D4C8] rounded-[20px] p-5 space-y-5">
        {/* What-If GIS Overrides Accordion Toggle */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={useOverrides}
                onChange={(e) => onToggleOverrides(e.target.checked)}
                className="w-4 h-4 accent-[#57772E] cursor-pointer"
              />
              <Sliders className="w-4 h-4 text-[#57772E]" aria-hidden="true" />
              <span className="text-[14px] font-medium text-[#0C310A]">
                Enable What-If GIS Overrides (Sensitivity Simulation)
              </span>
            </label>

            {useOverrides && (
              <button
                type="button"
                onClick={onResetOverrides}
                className="inline-flex items-center gap-1 text-[12.5px] text-[#57772E] hover:text-[#0C310A] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset to Measured GIS</span>
              </button>
            )}
          </div>

          {useOverrides && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 rounded-[14px] bg-[#FAF7ED] border border-[#D0D4C8] p-4">
              <div>
                <label
                  htmlFor="override-slope"
                  className="flex justify-between text-[12px] font-medium text-[#0C310A] mb-1"
                >
                  <span>DEM Slope (°)</span>
                  <span className="text-[#57772E]">{overrides.slopeDeg.toFixed(1)}°</span>
                </label>
                <input
                  id="override-slope"
                  type="number"
                  min={0}
                  max={65}
                  step={0.5}
                  value={overrides.slopeDeg}
                  onChange={(e) =>
                    onOverrideFieldChange('slopeDeg', Math.min(65, Math.max(0, Number(e.target.value) || 0)))
                  }
                  className="w-full rounded-full bg-[#FFFDF6] border border-[#D0D4C8] px-3.5 py-1.5 text-[13px] text-[#1E1414] outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="override-ndvi"
                  className="flex justify-between text-[12px] font-medium text-[#0C310A] mb-1"
                >
                  <span>NDVI Vegetation</span>
                  <span className="text-[#57772E]">{overrides.ndvi.toFixed(2)}</span>
                </label>
                <input
                  id="override-ndvi"
                  type="number"
                  min={-1}
                  max={1}
                  step={0.05}
                  value={overrides.ndvi}
                  onChange={(e) =>
                    onOverrideFieldChange('ndvi', Math.min(1, Math.max(-1, Number(e.target.value) || 0)))
                  }
                  className="w-full rounded-full bg-[#FFFDF6] border border-[#D0D4C8] px-3.5 py-1.5 text-[13px] text-[#1E1414] outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="override-road"
                  className="flex justify-between text-[12px] font-medium text-[#0C310A] mb-1"
                >
                  <span>Dist. to Road (m)</span>
                  <span className="text-[#57772E]">{Math.round(overrides.distRoadM)} m</span>
                </label>
                <input
                  id="override-road"
                  type="number"
                  min={0}
                  max={20000}
                  step={25}
                  value={overrides.distRoadM}
                  onChange={(e) =>
                    onOverrideFieldChange('distRoadM', Math.min(20000, Math.max(0, Number(e.target.value) || 0)))
                  }
                  className="w-full rounded-full bg-[#FFFDF6] border border-[#D0D4C8] px-3.5 py-1.5 text-[13px] text-[#1E1414] outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="override-power"
                  className="flex justify-between text-[12px] font-medium text-[#0C310A] mb-1"
                >
                  <span>Dist. to Power (m)</span>
                  <span className="text-[#57772E]">{Math.round(overrides.distPowerM)} m</span>
                </label>
                <input
                  id="override-power"
                  type="number"
                  min={0}
                  max={20000}
                  step={25}
                  value={overrides.distPowerM}
                  onChange={(e) =>
                    onOverrideFieldChange('distPowerM', Math.min(20000, Math.max(0, Number(e.target.value) || 0)))
                  }
                  className="w-full rounded-full bg-[#FFFDF6] border border-[#D0D4C8] px-3.5 py-1.5 text-[13px] text-[#1E1414] outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="override-flood"
                  className="flex justify-between text-[12px] font-medium text-[#0C310A] mb-1"
                >
                  <span>Flood Risk (0–1)</span>
                  <span className="text-[#57772E]">{overrides.floodRiskIndex.toFixed(2)}</span>
                </label>
                <input
                  id="override-flood"
                  type="number"
                  min={0}
                  max={1}
                  step={0.05}
                  value={overrides.floodRiskIndex}
                  onChange={(e) =>
                    onOverrideFieldChange(
                      'floodRiskIndex',
                      Math.min(1, Math.max(0, Number(e.target.value) || 0))
                    )
                  }
                  className="w-full rounded-full bg-[#FFFDF6] border border-[#D0D4C8] px-3.5 py-1.5 text-[13px] text-[#1E1414] outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="override-area"
                  className="flex justify-between text-[12px] font-medium text-[#0C310A] mb-1"
                >
                  <span>Parcel Area (m²)</span>
                  <span className="text-[#57772E]">{Math.round(overrides.areaM2)} m²</span>
                </label>
                <input
                  id="override-area"
                  type="number"
                  min={100}
                  max={500000}
                  step={100}
                  value={overrides.areaM2}
                  onChange={(e) =>
                    onOverrideFieldChange(
                      'areaM2',
                      Math.min(500000, Math.max(100, Number(e.target.value) || 100))
                    )
                  }
                  className="w-full rounded-full bg-[#FFFDF6] border border-[#D0D4C8] px-3.5 py-1.5 text-[13px] text-[#1E1414] outline-none"
                />
              </div>
            </div>
          )}
        </div>

        {/* Client Build Preferences */}
        <div className="pt-4 border-t border-[#D0D4C8] grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="eval-intended-use"
              className="block text-[12.5px] font-medium text-[#0C310A] mb-1.5"
            >
              Intended Use
            </label>
            <select
              id="eval-intended-use"
              value={intendedUseSlug}
              onChange={(e) => onIntendedUseChange(e.target.value)}
              className="w-full rounded-full bg-[#FAF7ED] border border-[#D0D4C8] focus:border-[#57772E] px-4 py-2.5 text-[13.5px] text-[#1E1414] outline-none cursor-pointer"
            >
              {INTENDED_USE_OPTIONS.map((opt) => (
                <option key={opt.slug} value={opt.slug}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-[12.5px] font-medium text-[#0C310A] mb-1.5">
              Target Bedrooms
            </span>
            <div className="flex flex-wrap gap-1.5">
              {BEDROOM_CHOICES.map((beds) => {
                const active = targetBedrooms === beds;
                return (
                  <button
                    key={beds}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onTargetBedroomsChange(beds)}
                    className={`w-9 h-9 rounded-full text-[13px] font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0C310A] text-[#FAF7ED] border-[#0C310A]'
                        : 'bg-[#FAF7ED] text-[#1E1414] border-[#D0D4C8] hover:border-[#57772E]'
                    }`}
                  >
                    {beds}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-[12.5px] font-medium text-[#0C310A] mb-1.5">
              Interior Finish Tier
            </span>
            <div className="flex flex-wrap gap-1.5">
              {FINISH_TIER_OPTIONS.map((tier) => {
                const active = finishTier === tier.value;
                return (
                  <button
                    key={tier.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onFinishTierChange(tier.value)}
                    className={`px-3.5 py-2 rounded-full text-[13px] font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0C310A] text-[#FAF7ED] border-[#0C310A]'
                        : 'bg-[#FAF7ED] text-[#1E1414] border-[#D0D4C8] hover:border-[#57772E]'
                    }`}
                  >
                    {tier.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Submit Evaluation CTA */}
        <div className="pt-2">
          <button
            type="button"
            disabled={!canEvaluate}
            onClick={onRunEvaluation}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#0C310A] hover:bg-[#57772E] disabled:opacity-55 disabled:cursor-not-allowed text-[#FAF7ED] py-3.5 px-6 text-[15px] font-medium transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#D5E798]" aria-hidden="true" />
            <span>
              {isEvaluating
                ? 'Running AI & PostGIS Evaluation...'
                : 'Evaluate Parcel with AI & GIS Engine'}
            </span>
          </button>
        </div>
      </section>
    </div>
  );
};

export default LandParcelControls;
