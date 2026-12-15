import type {
  LandComparisonResponseDto,
  LandEvaluationReportDto,
  ShapExplanationDto,
} from '../../api/types';
import {
  formatDualCurrency,
  formatMoney,
  getEnergyPackageLabel,
  getExchangeRateNote,
  getFeatureLabelLocalized,
  getFoundationLabel,
  getFinishTierLabel,
  getGradeMetaLocalized,
  getHousingSolutionLabelLocalized,
  getPlanRationaleLocalized,
  getRiskFlagMessageLocalized,
  getRiskSeverityLocalized,
  type Currency,
  type DossierRenderOptions,
  type Locale,
} from '../../i18n';
import { STANDARD_PLAN_LABELS } from './types';

export const PRINT_FRAME_ID = 'tie-print-dossier-frame';

/**
 * Strictly escapes untrusted strings before interpolating into standalone print HTML/SVG.
 */
export function escapeHtml(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveOptions(options?: DossierRenderOptions): {
  locale: Locale;
  currency: Currency;
} {
  return {
    locale: options?.locale === 'vi' ? 'vi' : 'en',
    currency: options?.currency === 'VND' ? 'VND' : 'USD',
  };
}

function formatReportDate(iso: string | undefined, locale: Locale): string {
  const date = iso ? new Date(iso) : new Date();
  const localeTag = locale === 'vi' ? 'vi-VN' : 'en-US';
  if (Number.isNaN(date.getTime())) return new Date().toLocaleDateString(localeTag);
  return date.toLocaleString(localeTag, {
    year: 'numeric',
    month: 'long',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function buildPrintHeadFonts(locale: Locale): string {
  if (locale !== 'vi') return '';
  return `
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap" rel="stylesheet" />`;
}

function buildPrintCss(locale: Locale): string {
  const bodyFont =
    locale === 'vi'
      ? "'Be Vietnam Pro', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
      : '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
  const headingFont =
    locale === 'vi'
      ? "'Be Vietnam Pro', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
      : 'Georgia, "Times New Roman", serif';

  return `
  @page {
    size: A4;
    margin: 12mm;
  }
  * {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  body {
    margin: 0;
    padding: 0;
    background: #FFFFFF;
    color: #0C310A;
    font-family: ${bodyFont};
    font-size: 12px;
    line-height: 1.5;
  }
  .sheet {
    max-width: 100%;
    margin: 0 auto;
  }
  .header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
    padding-bottom: 12px;
    margin-bottom: 14px;
    border-bottom: 2px solid #0C310A;
  }
  .brand-kicker {
    font-size: 11px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #57772E;
    font-weight: 700;
    margin: 0 0 4px 0;
  }
  .title {
    font-family: ${headingFont};
    font-size: 21px;
    font-weight: 700;
    line-height: 1.22;
    color: #0C310A;
    margin: 0;
  }
  .subtitle {
    margin: 4px 0 0 0;
    font-size: 12px;
    color: #664A42;
  }
  .meta-box {
    text-align: right;
    font-size: 11.5px;
    color: #664A42;
    min-width: 205px;
  }
  .ref-pill {
    display: inline-block;
    padding: 3px 10px;
    border-radius: 999px;
    background: #0C310A;
    color: #D5E798;
    font-weight: 700;
    font-size: 12px;
    margin-bottom: 4px;
  }
  .engine-pill {
    display: inline-block;
    padding: 2px 9px;
    border-radius: 999px;
    background: #EDF4D4;
    border: 1px solid #57772E;
    color: #0C310A;
    font-weight: 600;
    font-size: 11px;
  }
  .card {
    background: #FAF7ED;
    border: 1px solid #DFDCD0;
    border-radius: 12px;
    padding: 12px 14px;
    margin-bottom: 12px;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .card-white {
    background: #FFFDF6;
    border: 1px solid #DFDCD0;
    border-radius: 12px;
    padding: 12px 14px;
    margin-bottom: 12px;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .section-title {
    font-family: ${headingFont};
    font-size: 14.5px;
    font-weight: 700;
    color: #0C310A;
    margin: 0 0 8px 0;
  }
  .grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }
  .grid-3 {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }
  .metric-cell {
    background: #FFFDF6;
    border: 1px solid #DFDCD0;
    border-radius: 8px;
    padding: 7px 9px;
  }
  .metric-label {
    display: block;
    font-size: 10.5px;
    color: #664A42;
    margin-bottom: 2px;
  }
  .metric-val {
    font-size: 12.5px;
    font-weight: 700;
    color: #0C310A;
  }
  .score-hero {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
  }
  .score-big {
    font-family: ${headingFont};
    font-size: 34px;
    line-height: 1;
    color: #0C310A;
    font-weight: 700;
  }
  .badge {
    display: inline-block;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 600;
    border: 1px solid #57772E;
    background: #EDF4D4;
    color: #0C310A;
  }
  .badge-best {
    display: inline-block;
    padding: 1px 7px;
    border-radius: 999px;
    font-size: 10px;
    font-weight: 700;
    background: #0C310A;
    color: #D5E798;
    margin-left: 5px;
  }
  .badge-warn {
    background: #FEF3C7;
    border-color: #D97706;
    color: #854D0E;
  }
  .badge-high {
    background: #FDE8E4;
    border-color: #B4432C;
    color: #8A2616;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 11.5px;
  }
  th, td {
    padding: 6px 8px;
    border-bottom: 1px solid #DFDCD0;
    text-align: left;
    vertical-align: top;
  }
  th {
    background: #FAF7ED;
    color: #664A42;
    font-weight: 600;
  }
  .num {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  .usd-sub {
    display: block;
    font-size: 10px;
    color: #664A42;
    font-weight: 400;
    margin-top: 1px;
  }
  .rate-note {
    margin: 8px 0 0 0;
    font-size: 10.5px;
    color: #664A42;
  }
  .total-row td {
    border-top: 2px solid #0C310A;
    border-bottom: none;
    font-weight: 700;
    font-size: 12.5px;
    padding-top: 8px;
  }
  .flag-item {
    border-radius: 8px;
    padding: 7px 10px;
    margin-bottom: 6px;
    border: 1px solid #DFDCD0;
    background: #FFFDF6;
  }
  .flag-high {
    background: #FDE8E4;
    border-color: #B4432C;
    color: #8A2616;
  }
  .flag-med {
    background: #FEF3C7;
    border-color: #D97706;
    color: #854D0E;
  }
  .footer {
    margin-top: 12px;
    padding-top: 8px;
    border-top: 1px solid #DFDCD0;
    display: flex;
    justify-content: space-between;
    font-size: 10.5px;
    color: #664A42;
  }
`;
}

function renderMoneyCellHtml(
  usdAmount: number,
  currency: Currency,
  locale: Locale,
  compact = false,
  bold = false
): string {
  const { primary, usdReference } = formatDualCurrency(usdAmount, currency, locale, { compact });
  const mainHtml = bold
    ? `<strong>${escapeHtml(primary)}</strong>`
    : escapeHtml(primary);
  return usdReference
    ? `${mainHtml}<span class="usd-sub">${escapeHtml(usdReference)}</span>`
    : mainHtml;
}

function renderShapExplanationsSvg(
  shapExplanations: ShapExplanationDto[],
  shapBaseValue: number | undefined,
  overallScore: number,
  locale: Locale
): string {
  const isVi = locale === 'vi';
  const numLocale = isVi ? 'vi-VN' : 'en-US';
  const topItems = [...(shapExplanations || [])]
    .sort((a, b) => Math.abs(b.shapValue) - Math.abs(a.shapValue))
    .slice(0, 6);

  if (topItems.length === 0) return '';

  const maxAbs = Math.max(0.25, ...topItems.map((item) => Math.abs(item.shapValue)));
  const rowHeight = 28;
  const svgHeight = topItems.length * rowHeight + 14;
  const centerX = 322;
  const halfMaxWidth = 112;

  const rowsSvg = topItems
    .map((item, idx) => {
      const y = idx * rowHeight + 8;
      const isPos = item.shapValue >= 0;
      const barW = Math.max(10, Math.round((Math.abs(item.shapValue) / maxAbs) * halfMaxWidth));
      const rectX = isPos ? centerX + 1 : centerX - 1 - barW;
      const fill = isPos ? '#4A772F' : '#B4432C';
      const signed = `${isPos ? '+' : ''}${item.shapValue.toFixed(2)}`;
      const valStr = Number.isInteger(item.value)
        ? item.value.toLocaleString(numLocale)
        : item.value.toLocaleString(numLocale, {
            minimumFractionDigits: 1,
            maximumFractionDigits: 2,
          });
      const rawLabel = `${idx + 1}. ${isVi ? item.labelVi : item.labelEn}`;
      const shortLabel = rawLabel.length > 26 ? `${rawLabel.slice(0, 25)}…` : rawLabel;
      const valDisplay = `${valStr}${item.unit ? ` ${item.unit}` : ''}`;

      return `
        <g transform="translate(0, ${y})">
          <text x="0" y="13" font-size="10.2" fill="#0C310A" font-weight="600">${escapeHtml(shortLabel)}</text>
          <text x="196" y="13" font-size="9.5" fill="#664A42" text-anchor="end">${escapeHtml(valDisplay)}</text>
          <rect x="${centerX - halfMaxWidth - 2}" y="3" width="${halfMaxWidth * 2 + 4}" height="12" rx="6" fill="#FAF7ED" stroke="#DFDCD0" stroke-width="0.8" />
          <rect x="${rectX}" y="3.5" width="${barW}" height="11" rx="4" fill="${fill}" />
          <text x="446" y="13" font-size="10.5" fill="${fill}" font-weight="700">${escapeHtml(signed)}</text>
        </g>
      `;
    })
    .join('');

  const baseSummary =
    typeof shapBaseValue === 'number' && Number.isFinite(shapBaseValue) && shapBaseValue > 0
      ? isVi
        ? `Điểm cơ sở (SHAP Base): ${shapBaseValue.toFixed(1)} → Dự báo: ${overallScore.toFixed(1)}`
        : `SHAP Base Value: ${shapBaseValue.toFixed(1)} → Predicted: ${overallScore.toFixed(1)}`
      : isVi
        ? `Điểm dự báo: ${overallScore.toFixed(1)}`
        : `Predicted Score: ${overallScore.toFixed(1)}`;

  const legendPos = isVi ? '+ Tăng độ phù hợp' : '+ Positive lift';
  const legendNeg = isVi ? '− Giảm độ phù hợp' : '− Negative penalty';
  const aria = isVi
    ? 'Biểu đồ SHAP có dấu theo shap.TreeExplainer'
    : 'Signed SHAP feature impact chart';

  const explanationRows = topItems
    .slice(0, 5)
    .map((item) => {
      const signed = `${item.shapValue >= 0 ? '+' : ''}${item.shapValue.toFixed(2)}`;
      const color = item.shapValue >= 0 ? '#4A772F' : '#B4432C';
      const title = isVi ? item.labelVi : item.labelEn;
      const detail = isVi ? item.explanationVi : item.explanationEn;
      return `<li style="margin-bottom:4px;font-size:11px;color:#664A42;"><strong style="color:#0C310A;">${escapeHtml(
        title
      )}</strong> (<span style="color:${color};font-weight:700;">${escapeHtml(
        signed
      )}</span>): ${escapeHtml(detail)}</li>`;
    })
    .join('');

  return `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;font-size:11px;background:#FAF7ED;border:1px solid #DFDCD0;border-radius:8px;padding:6px 10px;">
      <strong style="color:#0C310A;">${escapeHtml(baseSummary)}</strong>
      <span>
        <span style="display:inline-block;width:9px;height:9px;background:#4A772F;border-radius:2px;vertical-align:middle;margin-right:4px;"></span>
        <span style="color:#0C310A;margin-right:10px;">${escapeHtml(legendPos)}</span>
        <span style="display:inline-block;width:9px;height:9px;background:#B4432C;border-radius:2px;vertical-align:middle;margin-right:4px;"></span>
        <span style="color:#8A2616;">${escapeHtml(legendNeg)}</span>
      </span>
    </div>
    <svg viewBox="0 0 510 ${svgHeight}" width="100%" height="${svgHeight}" role="img" aria-label="${escapeHtml(aria)}">
      <line x1="${centerX}" y1="4" x2="${centerX}" y2="${svgHeight - 4}" stroke="#0C310A" stroke-opacity="0.45" stroke-width="1.2" />
      ${rowsSvg}
    </svg>
    <p style="margin:6px 0 4px 0;font-size:10.5px;color:#664A42;">${escapeHtml(
      isVi
        ? 'Diễn giải trực tiếp từ shap.TreeExplainer (tác động dương + cải thiện độ khả thi, tác động âm − phản ánh yếu tố kỹ thuật cần lưu ý):'
        : 'Direct shap.TreeExplainer rationale (+ improves buildability, − indicates engineering penalties):'
    )}</p>
    <ul style="margin:0;padding-left:16px;">
      ${explanationRows}
    </ul>
  `;
}

function renderFeatureContributionsSvg(
  contributions: Array<{ feature: string; impact: number }>,
  locale: Locale
): string {
  const top5 = [...(contributions || [])]
    .sort((a, b) => b.impact - a.impact)
    .slice(0, 5);

  if (top5.length === 0) {
    const emptyText =
      locale === 'vi'
        ? 'Chưa có dữ liệu phân rã mức độ ảnh hưởng đặc trưng.'
        : 'No feature contribution breakdown available.';
    return `<p style="margin:0;color:#664A42;font-size:11.5px;">${escapeHtml(emptyText)}</p>`;
  }

  const maxImpact = Math.max(0.01, ...top5.map((c) => c.impact));
  const rowHeight = 28;
  const height = top5.length * rowHeight + 8;
  const labelWidth = 195;
  const barMaxWidth = 245;

  const rows = top5
    .map((item, idx) => {
      const y = idx * rowHeight + 6;
      const pctText = `${(item.impact * 100).toFixed(1)}%`;
      const barWidth = Math.max(12, Math.round((item.impact / maxImpact) * barMaxWidth));
      const fill = idx === 0 ? '#0C310A' : '#57772E';
      const label = `${idx + 1}. ${getFeatureLabelLocalized(item.feature, locale)}`;

      return `
        <g transform="translate(0, ${y})">
          <text x="0" y="13" font-size="10.5" fill="#0C310A" font-weight="${idx === 0 ? '700' : '500'}">${escapeHtml(label)}</text>
          <rect x="${labelWidth}" y="3" width="${barMaxWidth}" height="12" rx="6" fill="#EAE5D7" />
          <rect x="${labelWidth}" y="3" width="${barWidth}" height="12" rx="6" fill="${fill}" />
          <text x="${labelWidth + barMaxWidth + 10}" y="13" font-size="11" fill="#0C310A" font-weight="700">${escapeHtml(pctText)}</text>
        </g>
      `;
    })
    .join('');

  const aria =
    locale === 'vi'
      ? 'Top 5 đặc trưng tác động cục bộ'
      : 'Top 5 Feature Contributions';

  return `
    <svg viewBox="0 0 510 ${height}" width="100%" height="${height}" role="img" aria-label="${escapeHtml(aria)}">
      ${rows}
    </svg>
  `;
}

function renderPillarBarsHtml(
  subScores: {
    topography: number;
    landscapeEcology: number;
    infrastructureAccess: number;
  },
  locale: Locale
): string {
  const pillars = [
    {
      label: locale === 'vi' ? 'Địa hình & Độ dốc (DEM)' : 'Topography (DEM)',
      val: subScores.topography,
    },
    {
      label:
        locale === 'vi'
          ? 'Cảnh quan & Sinh thái (NDVI / MNDWI)'
          : 'Landscape & Ecology (NDVI / MNDWI)',
      val: subScores.landscapeEcology,
    },
    {
      label: locale === 'vi' ? 'Khả năng kết nối Hạ tầng' : 'Infrastructure Access',
      val: subScores.infrastructureAccess,
    },
  ];

  return pillars
    .map((p) => {
      const pct = Math.max(0, Math.min(100, Math.round(p.val)));
      return `
        <div style="margin-bottom:7px;">
          <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:3px;">
            <span style="font-weight:600;color:#0C310A;">${escapeHtml(p.label)}</span>
            <span style="font-weight:700;color:#57772E;">${escapeHtml(p.val.toFixed(1))} / 100</span>
          </div>
          <div style="height:8px;width:100%;border-radius:999px;background:#EAE5D7;overflow:hidden;">
            <div style="height:100%;width:${pct}%;border-radius:999px;background:#57772E;"></div>
          </div>
        </div>
      `;
    })
    .join('');
}

export function buildSingleDossierHtml(
  report: LandEvaluationReportDto,
  options?: DossierRenderOptions
): string {
  const { locale, currency } = resolveOptions(options);
  const isVi = locale === 'vi';
  const isLiveMl =
    report.engineMode === 'ml-lightgbm' || report.engineMode === 'ml-random-forest';
  const gradeInfo = getGradeMetaLocalized(report.suitability.grade, locale);
  const applied = report.appliedGisFeatures || report.parcel;

  const riskHtml =
    report.suitability.riskFlags.length === 0
      ? `<div class="flag-item" style="background:#EDF4D4;border-color:#57772E;">${escapeHtml(
          isVi
            ? 'Không phát hiện cảnh báo nghiêm trọng về độ dốc, ngập úng hoặc tiếp cận hạ tầng trên thửa đất này.'
            : 'No critical slope, flood, or access hazards detected on this parcel.'
        )}</div>`
      : report.suitability.riskFlags
          .map((flag) => {
            const sev = (flag.severity || '').toLowerCase();
            const cls =
              sev === 'high' || sev === 'critical'
                ? 'flag-item flag-high'
                : sev === 'medium' || sev === 'warning'
                  ? 'flag-item flag-med'
                  : 'flag-item';
            const sevLabel = getRiskSeverityLocalized(flag.severity, locale).label;
            const localizedMsg = getRiskFlagMessageLocalized(flag, locale, {
              slopeDeg: applied.slopeDeg,
              distRoadM: applied.distRoadM,
              distPowerM: applied.distPowerM,
            });
            return isVi
              ? `<div class="${cls}"><strong>${escapeHtml(sevLabel)}:</strong> ${escapeHtml(
                  localizedMsg
                )}</div>`
              : `<div class="${cls}"><strong>${escapeHtml(flag.code)}</strong> (${escapeHtml(
                  sevLabel
                )}): ${escapeHtml(localizedMsg)}</div>`;
          })
          .join('');

  const top3Rows = report.recommendations
    .slice(0, 3)
    .map((rec, idx) => {
      const planLabel = STANDARD_PLAN_LABELS[rec.standardPlanSlug] || rec.standardPlanSlug;
      const foundLabel = getFoundationLabel(rec.recommendedFoundation, locale);
      const energyLabel = getEnergyPackageLabel(rec.recommendedEnergyPackage, locale);
      const rationale = getPlanRationaleLocalized(rec.standardPlanSlug, rec.rationale, locale);
      return `
        <tr>
          <td><strong>#${idx + 1} ${escapeHtml(planLabel)}</strong></td>
          <td class="num"><strong>${Math.round(rec.confidence * 100)}%</strong></td>
          <td>${escapeHtml(foundLabel)}</td>
          <td>${escapeHtml(energyLabel)}</td>
          <td>${escapeHtml(rationale)}</td>
        </tr>
      `;
    })
    .join('');

  const hasShap =
    Array.isArray(report.suitability.shapExplanations) &&
    report.suitability.shapExplanations.length > 0;
  const algoName = report.selectedSuitabilityAlgorithm || 'LightGBM';
  const engineLabel = isLiveMl
    ? isVi
      ? `AI Học máy: ${algoName}${hasShap ? ' + SHAP' : ''} + GBR`
      : `AI Engine: ${algoName}${hasShap ? ' + SHAP' : ''} + GBR`
    : isVi
      ? 'Dự phòng Địa kỹ thuật Tất định'
      : 'Geotech Deterministic Fallback';
  const primaryHousingRec = report.housingSolutionRecommendations?.[0] || null;
  const recommendedSolutionSlug =
    report.recommendedHousingSolutionSlug || primaryHousingRec?.housingSolutionSlug || null;

  const pricePerSqftDisplay = formatMoney(report.costEstimate.pricePerSqft, currency, locale, {
    compact: false,
  });
  const pricePerM2Display = formatMoney(
    Math.round(report.costEstimate.pricePerSqft / 0.092903),
    currency,
    locale,
    { compact: false }
  );
  const planDisplayName =
    STANDARD_PLAN_LABELS[report.recommendedPlan?.slug] || report.costEstimate.recommendedPlanName;
  const areaM2Rounded = Math.round(report.costEstimate.sqft * 0.092903);
  const finishLabel = getFinishTierLabel(report.costEstimate.finishTier, locale);
  const numberLocale = isVi ? 'vi-VN' : 'en-US';

  return `<!DOCTYPE html>
<html lang="${locale}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(
    isVi
      ? `Hồ sơ Thẩm định Khả thi TIE — ${report.referenceCode}`
      : `TIE Feasibility Dossier — ${report.referenceCode}`
  )}</title>${buildPrintHeadFonts(locale)}
  <style>${buildPrintCss(locale)}</style>
</head>
<body>
  <div class="sheet">
    <header class="header">
      <div>
        <p class="brand-kicker">${escapeHtml(
          isVi
            ? 'Nền tảng TIE PropTech · Hồ sơ Thẩm định AI/GIS & Dự toán Pro-Forma'
            : 'TIE PropTech Platform · Spatial AI & Pro-Forma Brief'
        )}</p>
        <h1 class="title">${escapeHtml(report.parcel.title || report.parcel.parcelCode)}</h1>
        <p class="subtitle">
          ${escapeHtml(isVi ? 'Mã thửa' : 'Parcel')} <strong>${escapeHtml(
            report.parcel.parcelCode
          )}</strong> · ${escapeHtml(isVi ? 'Vùng' : 'Region')} <strong>${escapeHtml(
            report.parcel.regionCode
          )}</strong>${
            report.parcel.addressText ? ` · ${escapeHtml(report.parcel.addressText)}` : ''
          }
        </p>
        <p class="subtitle">
          ${escapeHtml(isVi ? 'Tọa độ (WGS84)' : 'Coordinates (WGS84)')}: ${escapeHtml(
            report.parcel.latitude.toFixed(6)
          )}, ${escapeHtml(report.parcel.longitude.toFixed(6))} · ${escapeHtml(
            isVi ? 'Diện tích' : 'Area'
          )}: ${escapeHtml(Math.round(report.parcel.areaM2).toLocaleString(numberLocale))} m²
        </p>
      </div>
      <div class="meta-box">
        <div class="ref-pill">${escapeHtml(report.referenceCode)}</div>
        <div style="margin-bottom:4px;">
          <span class="engine-pill">${escapeHtml(engineLabel)}</span>
        </div>
        <div>${escapeHtml(isVi ? 'Phiên bản' : 'Model')}: <strong>${escapeHtml(
          report.modelVersion
        )}</strong></div>
        <div>${escapeHtml(isVi ? 'Ngày lập' : 'Issued')}: ${escapeHtml(
          formatReportDate(report.createdAt, locale)
        )}</div>
      </div>
    </header>

    <section class="card">
      <div class="score-hero">
        <div style="flex:1;">
          <h2 class="section-title" style="margin-bottom:6px;">${escapeHtml(
            isVi ? 'Đánh giá Độ khả thi Thửa đất' : 'Land Suitability Assessment'
          )}</h2>
          <div style="margin-bottom:8px;">
            <span class="badge">${escapeHtml(gradeInfo.short)} — ${escapeHtml(
              gradeInfo.label
            )}</span>
            <span class="badge ${report.suitability.buildable ? '' : 'badge-high'}" style="margin-left:6px;">
              ${escapeHtml(
                report.suitability.buildable
                  ? isVi
                    ? 'Đủ điều kiện xây dựng'
                    : 'Buildable Parcel'
                  : isVi
                    ? 'Cần giải pháp xử lý địa kỹ thuật'
                    : 'Mitigation Required'
              )}
            </span>
          </div>
          ${renderPillarBarsHtml(report.suitability.subScores, locale)}
        </div>
        <div class="metric-cell" style="text-align:center;min-width:130px;padding:12px 14px;">
          <span class="metric-label">${escapeHtml(isVi ? 'ĐIỂM TỔNG HỢP' : 'OVERALL SCORE')}</span>
          <div class="score-big">${escapeHtml(report.suitability.overallScore.toFixed(1))}</div>
          <span class="metric-label" style="margin-top:4px;color:#57772E;">${escapeHtml(
            isVi ? 'trên thang 100' : 'out of 100'
          )}</span>
        </div>
      </div>
    </section>

    ${
      hasShap
        ? `
    <section class="card-white">
      <h2 class="section-title">${escapeHtml(
        isVi ? 'Thông số DEM & Viễn thám Sentinel-2 Hiệu lực' : 'Applied DEM & Sentinel-2 GIS Features'
      )}</h2>
      <div class="grid-3">
        <div class="metric-cell"><span class="metric-label">${escapeHtml(
          isVi ? 'Độ dốc (DEM)' : 'Slope (DEM)'
        )}</span><span class="metric-val">${escapeHtml(applied.slopeDeg.toFixed(1))}°</span></div>
        <div class="metric-cell"><span class="metric-label">${escapeHtml(
          isVi ? 'Cao độ' : 'Elevation'
        )}</span><span class="metric-val">${escapeHtml(Math.round(applied.elevationM))} m</span></div>
        <div class="metric-cell"><span class="metric-label">${escapeHtml(
          isVi ? 'Hướng sườn' : 'Solar Aspect'
        )}</span><span class="metric-val">${escapeHtml(Math.round(applied.aspectDeg))}°</span></div>
        <div class="metric-cell"><span class="metric-label">NDVI</span><span class="metric-val">${escapeHtml(
          applied.ndvi.toFixed(2)
        )}</span></div>
        <div class="metric-cell"><span class="metric-label">MNDWI</span><span class="metric-val">${escapeHtml(
          applied.mndwi.toFixed(2)
        )}</span></div>
        <div class="metric-cell"><span class="metric-label">${escapeHtml(
          isVi ? 'Rủi ro ngập' : 'Flood Risk'
        )}</span><span class="metric-val">${escapeHtml(applied.floodRiskIndex.toFixed(2))}</span></div>
        <div class="metric-cell"><span class="metric-label">${escapeHtml(
          isVi ? 'Cách đường bộ' : 'Road Distance'
        )}</span><span class="metric-val">${escapeHtml(Math.round(applied.distRoadM))} m</span></div>
        <div class="metric-cell"><span class="metric-label">${escapeHtml(
          isVi ? 'Cách lưới điện' : 'Power Distance'
        )}</span><span class="metric-val">${escapeHtml(Math.round(applied.distPowerM))} m</span></div>
        <div class="metric-cell"><span class="metric-label">${escapeHtml(
          isVi ? 'Cách mặt nước' : 'Water Distance'
        )}</span><span class="metric-val">${escapeHtml(Math.round(applied.distWaterM))} m</span></div>
      </div>
    </section>

    <section class="card-white">
      <h2 class="section-title">${escapeHtml(
        isVi
          ? 'Giải thích Cục bộ SHAP có dấu (+ / -) — shap.TreeExplainer'
          : 'Signed Local SHAP Explainability (+ / -) — shap.TreeExplainer'
      )}</h2>
      ${renderShapExplanationsSvg(
        report.suitability.shapExplanations || [],
        report.suitability.shapBaseValue,
        report.suitability.overallScore,
        locale
      )}
    </section>
    `
        : `
    <div class="grid-2">
      <section class="card-white">
        <h2 class="section-title">${escapeHtml(
          isVi ? 'Thông số DEM & Viễn thám Sentinel-2 Hiệu lực' : 'Applied DEM & Sentinel-2 GIS Features'
        )}</h2>
        <div class="grid-3">
          <div class="metric-cell"><span class="metric-label">${escapeHtml(
            isVi ? 'Độ dốc (DEM)' : 'Slope (DEM)'
          )}</span><span class="metric-val">${escapeHtml(applied.slopeDeg.toFixed(1))}°</span></div>
          <div class="metric-cell"><span class="metric-label">${escapeHtml(
            isVi ? 'Cao độ' : 'Elevation'
          )}</span><span class="metric-val">${escapeHtml(Math.round(applied.elevationM))} m</span></div>
          <div class="metric-cell"><span class="metric-label">${escapeHtml(
            isVi ? 'Hướng sườn' : 'Solar Aspect'
          )}</span><span class="metric-val">${escapeHtml(Math.round(applied.aspectDeg))}°</span></div>
          <div class="metric-cell"><span class="metric-label">NDVI</span><span class="metric-val">${escapeHtml(
            applied.ndvi.toFixed(2)
          )}</span></div>
          <div class="metric-cell"><span class="metric-label">MNDWI</span><span class="metric-val">${escapeHtml(
            applied.mndwi.toFixed(2)
          )}</span></div>
          <div class="metric-cell"><span class="metric-label">${escapeHtml(
            isVi ? 'Rủi ro ngập' : 'Flood Risk'
          )}</span><span class="metric-val">${escapeHtml(applied.floodRiskIndex.toFixed(2))}</span></div>
          <div class="metric-cell"><span class="metric-label">${escapeHtml(
            isVi ? 'Cách đường bộ' : 'Road Distance'
          )}</span><span class="metric-val">${escapeHtml(Math.round(applied.distRoadM))} m</span></div>
          <div class="metric-cell"><span class="metric-label">${escapeHtml(
            isVi ? 'Cách lưới điện' : 'Power Distance'
          )}</span><span class="metric-val">${escapeHtml(Math.round(applied.distPowerM))} m</span></div>
          <div class="metric-cell"><span class="metric-label">${escapeHtml(
            isVi ? 'Cách mặt nước' : 'Water Distance'
          )}</span><span class="metric-val">${escapeHtml(Math.round(applied.distWaterM))} m</span></div>
        </div>
      </section>

      <section class="card-white">
        <h2 class="section-title">${escapeHtml(
          isVi ? 'Giải thích AI Cục bộ (Top 5 đặc trưng)' : 'Local AI Feature Contributions (Top 5)'
        )}</h2>
        ${renderFeatureContributionsSvg(report.suitability.featureContributions, locale)}
      </section>
    </div>
    `
    }

    ${
      recommendedSolutionSlug
        ? `
    <section class="card-white">
      <h2 class="section-title">${escapeHtml(
        isVi
          ? `Mô hình BĐS Nghỉ dưỡng Đề xuất: ${getHousingSolutionLabelLocalized(recommendedSolutionSlug, locale)}`
          : `Recommended Housing Solution: ${getHousingSolutionLabelLocalized(recommendedSolutionSlug, locale)}`
      )}</h2>
      ${
        primaryHousingRec
          ? `<p style="margin:0;font-size:11.5px;color:#664A42;">${escapeHtml(
              isVi ? primaryHousingRec.rationaleVi : primaryHousingRec.rationaleEn
            )} (${Math.round(primaryHousingRec.confidence * 100)}%)</p>`
          : ''
      }
    </section>
    `
        : ''
    }

    <section class="card-white">
      <h2 class="section-title">${escapeHtml(
        isVi ? 'Cảnh báo Địa kỹ thuật & Khuyến nghị Thực địa' : 'Geotechnical Alerts & Site Advisories'
      )}</h2>
      ${riskHtml}
    </section>

    <section class="card-white">
      <h2 class="section-title">${escapeHtml(
        isVi ? 'Top-3 Mẫu nhà Mô-đun TIE Đề xuất' : 'Top-3 Recommended TIE Modular Standards'
      )}</h2>
      <table>
        <thead>
          <tr>
            <th>${escapeHtml(isVi ? 'Hạng & Mẫu nhà' : 'Rank & Standard')}</th>
            <th class="num">${escapeHtml(isVi ? 'Độ phù hợp' : 'Match')}</th>
            <th>${escapeHtml(isVi ? 'Giải pháp móng' : 'Foundation')}</th>
            <th>${escapeHtml(isVi ? 'Gói năng lượng' : 'Energy Package')}</th>
            <th>${escapeHtml(isVi ? 'Cơ sở kỹ thuật đề xuất' : 'Engineering Rationale')}</th>
          </tr>
        </thead>
        <tbody>
          ${top3Rows}
        </tbody>
      </table>
    </section>

    <section class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px;">
        <h2 class="section-title" style="margin:0;">${escapeHtml(
          isVi
            ? `Dự toán Chi phí Pro-Forma Điều chỉnh Thực địa (${planDisplayName} · ${areaM2Rounded.toLocaleString(numberLocale)} m² · ${finishLabel})`
            : `Site-Adjusted Cost Pro-Forma (${report.costEstimate.recommendedPlanName} · ${report.costEstimate.sqft.toLocaleString('en-US')} sqft · ${finishLabel})`
        )}</h2>
        <span class="badge">${escapeHtml(
          isVi
            ? `Biên sai số mục tiêu ±${report.costEstimate.expectedVariancePct.toFixed(1)}% (< 5%)`
            : `Target Variance ±${report.costEstimate.expectedVariancePct.toFixed(1)}% (< 5%)`
        )}</span>
      </div>
      <table>
        <tbody>
          <tr>
            <td>${escapeHtml(
              isVi
                ? `Chi phí xây dựng mô-đun cơ sở (Hệ số khu vực ×${report.costEstimate.regionalHardCostMultiplier.toFixed(2)})`
                : `Base Modular Hard Cost (Regional Index ×${report.costEstimate.regionalHardCostMultiplier.toFixed(2)})`
            )}</td>
            <td class="num">${renderMoneyCellHtml(report.costEstimate.baseHardCost, currency, locale)}</td>
          </tr>
          <tr>
            <td>${escapeHtml(
              isVi
                ? 'Hoàn thiện nội thất & Lớp vỏ bao che kiến trúc'
                : 'Interior Finish & Architectural Cladding'
            )}</td>
            <td class="num">${renderMoneyCellHtml(report.costEstimate.finishAndCladdingCost, currency, locale)}</td>
          </tr>
          <tr>
            <td><strong>${escapeHtml(
              isVi
                ? 'Chi phí chuẩn bị mặt bằng, san nền & hạ tầng (AI GBR)'
                : 'ML Site Preparation, Grading & Utilities (GBR)'
            )}</strong></td>
            <td class="num">${renderMoneyCellHtml(report.costEstimate.sitePrepCost, currency, locale, false, true)}</td>
          </tr>
          <tr>
            <td>${escapeHtml(
              isVi
                ? 'Chi phí thiết kế kiến trúc, kết cấu & pháp lý (Soft Costs)'
                : 'Architectural Engineering & Soft Costs'
            )}</td>
            <td class="num">${renderMoneyCellHtml(report.costEstimate.softCost, currency, locale)}</td>
          </tr>
          <tr>
            <td>${escapeHtml(
              isVi ? 'Quỹ dự phòng phát sinh chủ đầu tư (5%)' : '5% Owner Contingency Reserve'
            )}</td>
            <td class="num">${renderMoneyCellHtml(report.costEstimate.contingencyCost, currency, locale)}</td>
          </tr>
          <tr class="total-row">
            <td>${escapeHtml(
              isVi
                ? `Tổng mức đầu tư ước tính trọn gói (${pricePerM2Display} / m²)`
                : `Estimated All-In Project Cost (${pricePerSqftDisplay} / sqft)`
            )}</td>
            <td class="num">${renderMoneyCellHtml(report.costEstimate.grandTotalCost, currency, locale, false, true)}</td>
          </tr>
        </tbody>
      </table>
      ${
        currency === 'VND'
          ? `<p class="rate-note">${escapeHtml(getExchangeRateNote(locale))}</p>`
          : ''
      }
    </section>

    <footer class="footer">
      <span>${escapeHtml(
        isVi
          ? 'Xuất từ Hệ thống AI & GIS Không gian TIE PropTech'
          : 'Generated by TIE PropTech Spatial AI & GIS Engine'
      )}</span>
      <span>${escapeHtml(
        isVi
          ? `Mã hồ sơ: ${report.referenceCode} · Báo cáo Khả thi Tiền thiết kế`
          : `Reference: ${report.referenceCode} · Pre-Design Feasibility Brief`
      )}</span>
    </footer>
  </div>
</body>
</html>`;
}

export function buildComparisonDossierHtml(
  comparison: LandComparisonResponseDto,
  options?: DossierRenderOptions
): string {
  const { locale, currency } = resolveOptions(options);
  const isVi = locale === 'vi';
  const numberLocale = isVi ? 'vi-VN' : 'en-US';
  const { items, highlights } = comparison;
  const bestLabel = isVi ? 'TỐI ƯU' : 'BEST';
  const bestTag = (isBest: boolean) =>
    isBest ? `<span class="badge-best">${bestLabel}</span>` : '';

  const colHeaders = items
    .map(
      (item) => `
      <th>
        <div style="font-size:12px;color:#0C310A;font-weight:700;">${escapeHtml(item.referenceCode)}</div>
        <div style="font-size:11px;color:#57772E;font-weight:600;">${escapeHtml(item.parcel.parcelCode)} · ${escapeHtml(item.parcel.regionCode)}</div>
        <div style="font-size:11px;color:#664A42;font-weight:400;">${escapeHtml(item.parcel.title)}</div>
      </th>
    `
    )
    .join('');

  const buildRow = (label: string, renderCell: (item: LandEvaluationReportDto) => string) => `
    <tr>
      <td style="font-weight:600;color:#664A42;width:24%;">${escapeHtml(label)}</td>
      ${items.map((item) => `<td>${renderCell(item)}</td>`).join('')}
    </tr>
  `;

  return `<!DOCTYPE html>
<html lang="${locale}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(
    isVi
      ? `Hồ sơ So sánh Thửa đất TIE — ${items.map((i) => i.referenceCode).join(' vs ')}`
      : `TIE Parcel Comparison Dossier — ${items.map((i) => i.referenceCode).join(' vs ')}`
  )}</title>${buildPrintHeadFonts(locale)}
  <style>${buildPrintCss(locale)}</style>
</head>
<body>
  <div class="sheet">
    <header class="header">
      <div>
        <p class="brand-kicker">${escapeHtml(
          isVi
            ? 'Nền tảng TIE PropTech · Ma trận Quyết định Đa thửa đất'
            : 'TIE PropTech Platform · Multi-Parcel Decision Matrix'
        )}</p>
        <h1 class="title">${escapeHtml(
          isVi
            ? 'So sánh Song song Độ khả thi & Dự toán Pro-Forma'
            : 'Side-by-Side Land Feasibility & Pro-Forma Comparison'
        )}</h1>
        <p class="subtitle">${escapeHtml(
          isVi
            ? `Đối chiếu ${items.length} thửa đất vùng ven theo địa hình DEM, sinh thái Sentinel-2, mẫu nhà AI đề xuất và tổng mức đầu tư điều chỉnh thực địa.`
            : `Comparing ${items.length} evaluated rural parcels across DEM topography, Sentinel-2 ecology, ML standard fit, and site-adjusted build cost.`
        )}</p>
      </div>
      <div class="meta-box">
        <div class="ref-pill">${escapeHtml(
          isVi ? `So sánh ${items.length} thửa đất` : `${items.length} Parcels Compared`
        )}</div>
        <div>${escapeHtml(isVi ? 'Ngày lập' : 'Issued')}: ${escapeHtml(
          formatReportDate(undefined, locale)
        )}</div>
      </div>
    </header>

    <section class="card-white">
      <h2 class="section-title">${escapeHtml(
        isVi ? 'Điểm Khả thi & Nguồn Mô hình AI' : 'Suitability Scores & Engine Provenance'
      )}</h2>
      <table>
        <thead>
          <tr><th>${escapeHtml(isVi ? 'Tiêu chí' : 'Criterion')}</th>${colHeaders}</tr>
        </thead>
        <tbody>
          ${buildRow(
            isVi ? 'Điểm khả thi tổng hợp' : 'Overall Suitability Score',
            (it) =>
              `<strong>${escapeHtml(it.suitability.overallScore.toFixed(1))} / 100</strong> (${escapeHtml(
                getGradeMetaLocalized(it.suitability.grade, locale).short
              )})${bestTag(highlights.highestOverallScoreRef === it.referenceCode)}`
          )}
          ${buildRow(
            isVi ? 'Địa hình (DEM)' : 'Topography (DEM)',
            (it) =>
              `${escapeHtml(it.suitability.subScores.topography.toFixed(1))} / 100${bestTag(
                highlights.highestTopographyRef === it.referenceCode
              )}`
          )}
          ${buildRow(
            isVi ? 'Cảnh quan & Sinh thái' : 'Landscape & Ecology',
            (it) =>
              `${escapeHtml(it.suitability.subScores.landscapeEcology.toFixed(1))} / 100${bestTag(
                highlights.highestEcologyRef === it.referenceCode
              )}`
          )}
          ${buildRow(
            isVi ? 'Kết nối Hạ tầng' : 'Infrastructure Access',
            (it) =>
              `${escapeHtml(it.suitability.subScores.infrastructureAccess.toFixed(1))} / 100${bestTag(
                highlights.highestInfrastructureRef === it.referenceCode
              )}`
          )}
          ${buildRow(
            isVi ? 'Mô hình AI / Phiên bản' : 'AI Engine / Version',
            (it) =>
              `${escapeHtml(
                it.engineMode === 'ml-lightgbm' || it.engineMode === 'ml-random-forest'
                  ? 'LightGBM + SHAP + GBR'
                  : isVi
                    ? 'Dự phòng Địa kỹ thuật'
                    : 'Geotech Fallback'
              )} (${escapeHtml(it.modelVersion)})`
          )}
          ${buildRow(
            isVi ? 'Cờ cảnh báo địa kỹ thuật' : 'Geotechnical Risk Flags',
            (it) =>
              isVi
                ? `${it.suitability.riskFlags.length} cảnh báo`
                : `${it.suitability.riskFlags.length} flag(s)`
          )}
        </tbody>
      </table>
    </section>

    <section class="card-white">
      <h2 class="section-title">${escapeHtml(
        isVi ? 'Đặc trưng Không gian GIS & Viễn thám' : 'Spatial GIS & Remote Sensing Features'
      )}</h2>
      <table>
        <thead>
          <tr><th>${escapeHtml(isVi ? 'Biến GIS' : 'GIS Variable')}</th>${colHeaders}</tr>
        </thead>
        <tbody>
          ${buildRow(
            isVi ? 'Diện tích thửa đất' : 'Parcel Area',
            (it) => `${escapeHtml(Math.round(it.parcel.areaM2).toLocaleString(numberLocale))} m²`
          )}
          ${buildRow(isVi ? 'Độ dốc địa hình (DEM)' : 'DEM Slope', (it) => {
            const slope = it.appliedGisFeatures?.slopeDeg ?? it.parcel.slopeDeg;
            return `<strong>${escapeHtml(slope.toFixed(1))}°</strong>${bestTag(
              highlights.lowestSlopeRef === it.referenceCode
            )}`;
          })}
          ${buildRow(
            isVi ? 'Cao độ (DEM)' : 'Elevation (DEM)',
            (it) =>
              `${escapeHtml(Math.round(it.appliedGisFeatures?.elevationM ?? it.parcel.elevationM))} m`
          )}
          ${buildRow(isVi ? 'Thực vật / Mặt nước (NDVI / MNDWI)' : 'Vegetation / Water (NDVI / MNDWI)', (it) => {
            const g = it.appliedGisFeatures || it.parcel;
            return `${escapeHtml(g.ndvi.toFixed(2))} / ${escapeHtml(g.mndwi.toFixed(2))}`;
          })}
          ${buildRow(isVi ? 'Khoảng cách Đường / Điện' : 'Road / Power Distance', (it) => {
            const g = it.appliedGisFeatures || it.parcel;
            return `${escapeHtml(Math.round(g.distRoadM))} m / ${escapeHtml(Math.round(g.distPowerM))} m`;
          })}
          ${buildRow(
            isVi ? 'Chỉ số rủi ro ngập lụt' : 'Flood Risk Index',
            (it) =>
              `${escapeHtml(
                (it.appliedGisFeatures?.floodRiskIndex ?? it.parcel.floodRiskIndex).toFixed(2)
              )}`
          )}
        </tbody>
      </table>
    </section>

    <section class="card">
      <h2 class="section-title">${escapeHtml(
        isVi ? 'Top-1 Mẫu nhà Mô-đun & Dự toán Pro-Forma' : 'Top-1 Modular Standard & Cost Pro-Forma'
      )}</h2>
      <table>
        <thead>
          <tr><th>${escapeHtml(isVi ? 'Kiến trúc & Ngân sách' : 'Architecture & Budget')}</th>${colHeaders}</tr>
        </thead>
        <tbody>
          ${buildRow(isVi ? 'Top-1 Mẫu nhà đề xuất' : 'Top-1 Recommended Standard', (it) => {
            const top = it.recommendations[0];
            const label =
              STANDARD_PLAN_LABELS[top?.standardPlanSlug || it.recommendedPlan.slug] ||
              it.recommendedPlan.name;
            const conf = top ? `${Math.round(top.confidence * 100)}%` : '—';
            return `<strong>${escapeHtml(label)}</strong> (${escapeHtml(conf)} ${escapeHtml(
              isVi ? 'phù hợp' : 'match'
            )})`;
          })}
          ${buildRow(isVi ? 'Giải pháp Móng & Năng lượng' : 'Foundation & Energy Package', (it) => {
            const top = it.recommendations[0];
            const found = top ? getFoundationLabel(top.recommendedFoundation, locale) : '—';
            const energy = top ? getEnergyPackageLabel(top.recommendedEnergyPackage, locale) : '—';
            return `${escapeHtml(found)} · ${escapeHtml(energy)}`;
          })}
          ${buildRow(isVi ? 'Chi phí xây dựng mô-đun cơ sở' : 'Base Modular Hard Cost', (it) =>
            renderMoneyCellHtml(it.costEstimate.baseHardCost, currency, locale, currency === 'VND')
          )}
          ${buildRow(isVi ? 'Chi phí chuẩn bị mặt bằng (AI GBR)' : 'ML Site Prep Cost (GBR)', (it) =>
            renderMoneyCellHtml(it.costEstimate.sitePrepCost, currency, locale, currency === 'VND')
          )}
          ${buildRow(isVi ? 'Tổng mức đầu tư ước tính' : 'Estimated All-In Total', (it) => {
            const totalHtml = renderMoneyCellHtml(
              it.costEstimate.grandTotalCost,
              currency,
              locale,
              currency === 'VND',
              true
            );
            return `${totalHtml}${bestTag(
              highlights.lowestGrandTotalCostRef === it.referenceCode
            )}`;
          })}
        </tbody>
      </table>
      ${
        currency === 'VND'
          ? `<p class="rate-note">${escapeHtml(getExchangeRateNote(locale))}</p>`
          : ''
      }
    </section>

    <footer class="footer">
      <span>${escapeHtml(
        isVi
          ? 'Xuất từ Hệ thống AI & GIS Không gian TIE PropTech'
          : 'Generated by TIE PropTech Spatial AI & GIS Engine'
      )}</span>
      <span>${escapeHtml(isVi ? 'Mã hồ sơ' : 'Refs')}: ${escapeHtml(
        items.map((i) => i.referenceCode).join(', ')
      )}</span>
    </footer>
  </div>
</body>
</html>`;
}

/**
 * Prints a standalone HTML/SVG dossier via a reusable hidden iframe so Chrome/Edge
 * print preview never blanks out (never removes the iframe synchronously after print()).
 */
function triggerIframePrint(
  html: string,
  meta: { type: 'single' | 'comparison'; refs: string[] }
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  let iframe = document.getElementById(PRINT_FRAME_ID) as HTMLIFrameElement | null;
  if (!iframe) {
    iframe = document.createElement('iframe');
    iframe.id = PRINT_FRAME_ID;
    iframe.setAttribute('aria-hidden', 'true');
    iframe.tabIndex = -1;
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.style.opacity = '0';
    iframe.style.pointerEvents = 'none';
    document.body.appendChild(iframe);
  }

  iframe.dataset.dossierType = meta.type;
  iframe.dataset.dossierRefs = meta.refs.join(',');
  iframe.dataset.renderedAt = new Date().toISOString();

  let printed = false;
  const invokePrint = () => {
    if (printed) return;
    printed = true;
    try {
      const win = iframe?.contentWindow;
      if (!win) return;
      win.focus();
      win.print();
    } catch {
      // Ignore environments where print dialog is unavailable
    }
  };

  iframe.onload = () => {
    window.setTimeout(invokePrint, 80);
  };

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (doc) {
    doc.open();
    doc.write(html);
    doc.close();
    window.setTimeout(invokePrint, 180);
  } else {
    iframe.srcdoc = html;
  }
}

export function printSingleDossier(
  report: LandEvaluationReportDto,
  options?: DossierRenderOptions
): string {
  const html = buildSingleDossierHtml(report, options);
  triggerIframePrint(html, {
    type: 'single',
    refs: [report.referenceCode],
  });
  return html;
}

export function printComparisonDossier(
  comparison: LandComparisonResponseDto,
  options?: DossierRenderOptions
): string {
  const html = buildComparisonDossierHtml(comparison, options);
  triggerIframePrint(html, {
    type: 'comparison',
    refs: comparison.items.map((item) => item.referenceCode),
  });
  return html;
}

// Convenient semantic aliases
export const printLandEvaluationDossier = printSingleDossier;
export const printLandComparisonDossier = printComparisonDossier;
