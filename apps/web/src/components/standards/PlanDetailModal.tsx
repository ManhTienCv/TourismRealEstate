import React, { useState } from 'react';
import { useConfiguratorStore } from '../../store/useConfiguratorStore';
import { X, Sparkles, Check } from 'lucide-react';
import { useLocale, formatMoney } from '../../i18n';
import { PLAN_MODAL_COPY_VI, PLAN_MODAL_UI_VI } from '../../i18n/standardsVi';

export const PlanDetailModal: React.FC = () => {
  const { selectedPlanForDetail, closePlanDetail, openConfigurator } = useConfiguratorStore();
  const { locale, currency } = useLocale();
  const isVi = locale === 'vi';
  const [activeViewMode, setActiveViewMode] = useState<'exterior' | 'axon3d' | 'floorplan'>('exterior');

  if (!selectedPlanForDetail) return null;

  const plan = selectedPlanForDetail;
  const viCopy = isVi ? PLAN_MODAL_COPY_VI[plan.slug] : undefined;
  const areaM2 = Math.round(plan.sqft * 0.0929);
  const widthM = (plan.footprint.widthFt * 0.3048).toFixed(1);
  const lengthM = (plan.footprint.lengthFt * 0.3048).toFixed(1);
  const ceilingM = (plan.ceilingHeightFt * 0.3048).toFixed(1);
  const formattedHardCost = formatMoney(plan.baseHardCost, currency, locale, {
    compact: currency === 'VND',
  });
  const description = viCopy?.description ?? plan.description;
  const architecturalNotes = viCopy?.architecturalNotes ?? plan.architecturalNotes;
  const features = viCopy?.features ?? plan.features;

  const handleConfigure = () => {
    closePlanDetail();
    openConfigurator(plan.slug);
  };

  return (
    <div
      data-tie-locale={locale}
      className="fixed inset-0 z-50 overflow-y-auto bg-tie-ink/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-fadeIn"
    >
      <div className="relative w-full max-w-5xl bg-tie-bg rounded-sm border border-tie-border shadow-tie-float overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Modal Top Header Bar */}
        <div className="bg-tie-surface px-4 sm:px-6 py-4 border-b border-tie-border flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center flex-wrap gap-2 sm:gap-3 min-w-0">
            <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-tie-pine text-tie-bg shrink-0">
              {plan.code}
            </span>
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-tie-ink">
              {plan.name}
            </h3>
            <span className="hidden sm:inline text-xs font-mono text-tie-muted">
              {isVi
                ? `• ${areaM2} m² • ${plan.bedrooms} ${PLAN_MODAL_UI_VI.bedsShort} / ${plan.bathrooms} ${PLAN_MODAL_UI_VI.bathsShort}`
                : `• ${plan.sqft.toLocaleString()} SQ FT • ${plan.bedrooms} BD / ${plan.bathrooms} BA`}
            </span>
          </div>

          <button
            onClick={closePlanDetail}
            aria-label={isVi ? PLAN_MODAL_UI_VI.closeBtn : 'Close'}
            className="p-1.5 rounded text-tie-muted hover:text-tie-ink hover:bg-tie-surface-light border border-transparent hover:border-tie-border transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="overflow-y-auto p-4 sm:p-6 space-y-8">
          {/* Main Visual Display with Dual-Image Switcher */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <span className="font-mono text-xs text-tie-muted uppercase tracking-wider">
                {isVi ? PLAN_MODAL_UI_VI.viewportLabel : 'Architectural Viewport'}
              </span>

              {/* View Switcher Pills */}
              <div className="flex flex-wrap items-center gap-1 p-1 bg-tie-surface rounded-sm border border-tie-border text-xs font-mono">
                <button
                  onClick={() => setActiveViewMode('exterior')}
                  className={`px-3 py-1 rounded-sm transition-all ${
                    activeViewMode === 'exterior'
                      ? 'bg-tie-pine text-tie-bg font-semibold'
                      : 'text-tie-muted hover:text-tie-ink'
                  }`}
                >
                  {isVi ? PLAN_MODAL_UI_VI.exteriorTab : 'Photographic Exterior'}
                </button>
                <button
                  onClick={() => setActiveViewMode('axon3d')}
                  className={`px-3 py-1 rounded-sm transition-all ${
                    activeViewMode === 'axon3d'
                      ? 'bg-tie-pine text-tie-bg font-semibold'
                      : 'text-tie-muted hover:text-tie-ink'
                  }`}
                >
                  {isVi ? PLAN_MODAL_UI_VI.axon3dTab : '3D Axonometric Diagram'}
                </button>
                <button
                  onClick={() => setActiveViewMode('floorplan')}
                  className={`px-3 py-1 rounded-sm transition-all ${
                    activeViewMode === 'floorplan'
                      ? 'bg-tie-pine text-tie-bg font-semibold'
                      : 'text-tie-muted hover:text-tie-ink'
                  }`}
                >
                  {isVi ? PLAN_MODAL_UI_VI.floorplanTab : 'Floor Plan Schematic'}
                </button>
              </div>
            </div>

            {/* Viewport Frame */}
            <div className="relative aspect-[16/9] w-full rounded-sm overflow-hidden border border-tie-border bg-tie-surface-light shadow-inner">
              {activeViewMode === 'exterior' && (
                <img
                  src={plan.exteriorImageUrl}
                  alt={isVi ? `Ngoại thất ${plan.name}` : `${plan.name} Exterior`}
                  className="w-full h-full object-cover transition-all duration-500 animate-fadeIn"
                />
              )}

              {activeViewMode === 'axon3d' && (
                <div className="w-full h-full flex items-center justify-center p-6 bg-tie-surface-light">
                  <img
                    src={plan.axon3dImageUrl}
                    alt={isVi ? `Trục đo 3D ${plan.name}` : `${plan.name} Axonometric Diagram`}
                    className="max-h-full max-w-full object-contain filter contrast-105 animate-fadeIn"
                  />
                  <div className="absolute bottom-4 left-4 bg-tie-bg/90 px-3 py-1.5 rounded-sm border border-tie-border text-xs font-mono text-tie-muted">
                    {isVi
                      ? PLAN_MODAL_UI_VI.axonCaption
                      : '3D Structural Axonometric • Module Boundary Lines'}
                  </div>
                </div>
              )}

              {activeViewMode === 'floorplan' && (
                <div className="w-full h-full flex items-center justify-center p-6 bg-tie-surface-light">
                  <img
                    src={plan.floorPlanUrl}
                    alt={isVi ? `Mặt bằng ${plan.name}` : `${plan.name} Architectural Floor Plan`}
                    className="max-h-full max-w-full object-contain filter grayscale contrast-125 animate-fadeIn"
                  />
                  <div className="absolute bottom-4 left-4 bg-tie-bg/90 px-3 py-1.5 rounded-sm border border-tie-border text-xs font-mono text-tie-muted">
                    {isVi
                      ? PLAN_MODAL_UI_VI.floorplanCaption
                      : 'Scale 1/4" = 1\'-0" • Architectural Layout'}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Key Architectural Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 bg-tie-surface rounded-sm border border-tie-border">
              <span className="font-mono text-[10px] uppercase text-tie-muted block mb-1">
                {isVi ? PLAN_MODAL_UI_VI.conditionedArea : 'Conditioned Area'}
              </span>
              <div className="font-mono text-xl font-bold text-tie-ink">
                {isVi ? (
                  <>
                    {areaM2} <span className="text-xs font-normal">m²</span>
                  </>
                ) : (
                  <>
                    {plan.sqft.toLocaleString()} <span className="text-xs font-normal">SQ FT</span>
                  </>
                )}
              </div>
            </div>

            <div className="p-4 bg-tie-surface rounded-sm border border-tie-border">
              <span className="font-mono text-[10px] uppercase text-tie-muted block mb-1">
                {isVi ? PLAN_MODAL_UI_VI.dimensionsFootprint : 'Dimensions Footprint'}
              </span>
              <div className="font-mono text-lg sm:text-xl font-bold text-tie-ink">
                {isVi ? (
                  <>
                    {widthM}m &times; {lengthM}m
                  </>
                ) : (
                  <>
                    {plan.footprint.widthFt}&apos; &times; {plan.footprint.lengthFt}&apos;
                  </>
                )}
              </div>
            </div>

            <div className="p-4 bg-tie-surface rounded-sm border border-tie-border">
              <span className="font-mono text-[10px] uppercase text-tie-muted block mb-1">
                {isVi ? PLAN_MODAL_UI_VI.ceilingVolume : 'Ceiling Volume'}
              </span>
              <div className="font-mono text-lg sm:text-xl font-bold text-tie-pine">
                {isVi ? (
                  <>
                    {ceilingM}m <span className="text-xs font-normal">{PLAN_MODAL_UI_VI.ceilingSuffix}</span>
                  </>
                ) : (
                  <>
                    {plan.ceilingHeightFt}&apos; <span className="text-xs font-normal">Vaulted</span>
                  </>
                )}
              </div>
            </div>

            <div className="p-4 bg-tie-surface rounded-sm border border-tie-border">
              <span className="font-mono text-[10px] uppercase text-tie-muted block mb-1">
                {isVi ? PLAN_MODAL_UI_VI.baseFabrication : 'Base Fabrication'}
              </span>
              <div className="font-mono text-lg sm:text-xl font-bold text-tie-terracotta">
                {formattedHardCost}
              </div>
            </div>
          </div>

          {/* Description & Narrative */}
          <div className="space-y-3">
            <h4 className="font-serif text-lg font-bold text-tie-ink">
              {isVi ? PLAN_MODAL_UI_VI.designIntentTitle : 'Design Intent & Spatial Logic'}
            </h4>
            <p className="text-sm text-tie-muted leading-relaxed font-sans">
              {description}
            </p>
            <div className="p-4 bg-tie-surface/60 rounded-sm border-l-2 border-tie-pine text-xs text-tie-muted font-sans">
              <strong className="text-tie-ink">
                {isVi ? PLAN_MODAL_UI_VI.engineeringNoteLabel : 'Architectural Engineering Note:'}
              </strong>{' '}
              {architecturalNotes}
            </div>
          </div>

          {/* Standard Inclusions */}
          <div className="space-y-3">
            <h4 className="font-serif text-lg font-bold text-tie-ink">
              {isVi ? PLAN_MODAL_UI_VI.standardInclusionsTitle : 'Standard Modular Inclusions'}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {features.map((feat, idx) => (
                <div key={idx} className="flex items-start space-x-2 text-xs text-tie-muted">
                  <Check className="w-4 h-4 text-tie-pine shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Modal Bottom Footer Actions */}
        <div className="bg-tie-surface px-4 sm:px-6 py-4 border-t border-tie-border flex items-center justify-between gap-3 shrink-0">
          <div className="font-mono text-xs text-tie-muted hidden sm:block">
            {isVi ? PLAN_MODAL_UI_VI.timelinePrefix : 'Estimated Fabrication & Set Timeline:'}{' '}
            <span className="font-bold text-tie-ink">
              {plan.baseTimelineWeeks} {isVi ? PLAN_MODAL_UI_VI.weeksSuffix : 'Weeks'}
            </span>
          </div>

          <div className="flex items-center space-x-3 w-full sm:w-auto">
            <button
              onClick={closePlanDetail}
              className="flex-1 sm:flex-initial px-4 py-2.5 rounded-sm border border-tie-border text-xs font-medium text-tie-muted hover:text-tie-ink hover:bg-tie-surface-light transition-colors"
            >
              {isVi ? PLAN_MODAL_UI_VI.closeBtn : 'Close'}
            </button>
            <button
              onClick={handleConfigure}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center px-6 py-2.5 rounded-sm bg-tie-pine hover:bg-tie-pine-hover text-tie-bg text-xs font-semibold shadow-tie-soft transition-all"
            >
              <Sparkles className="w-4 h-4 mr-1.5 text-tie-terracotta-light" />
              <span>{isVi ? PLAN_MODAL_UI_VI.configureBtn : 'Configure This Plan'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
