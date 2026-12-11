import type {
  LandComparisonResponseDto,
  LandEvaluationReportDto,
} from '../../api/types';
import {
  ENERGY_PACKAGE_LABELS,
  formatCurrencyUsd,
  formatFeatureLabel,
  FOUNDATION_LABELS,
  GRADE_META,
  STANDARD_PLAN_LABELS,
} from './types';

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

function formatReportDate(iso?: string): string {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) return new Date().toLocaleDateString('en-US');
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'long',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const SHARED_PRINT_CSS = `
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
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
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
    font-family: Georgia, "Times New Roman", serif;
    font-size: 22px;
    line-height: 1.18;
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
    min-width: 195px;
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
    font-family: Georgia, "Times New Roman", serif;
    font-size: 15px;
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
    font-family: Georgia, "Times New Roman", serif;
    font-size: 36px;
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
  .total-row td {
    border-top: 2px solid #0C310A;
    border-bottom: none;
    font-weight: 700;
    font-size: 13px;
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

function renderFeatureContributionsSvg(
  contributions: Array<{ feature: string; impact: number }>
): string {
  const top5 = [...(contributions || [])]
    .sort((a, b) => b.impact - a.impact)
    .slice(0, 5);

  if (top5.length === 0) {
    return `<p style="margin:0;color:#664A42;font-size:11.5px;">No feature contribution breakdown available.</p>`;
  }

  const maxImpact = Math.max(0.01, ...top5.map((c) => c.impact));
  const rowHeight = 28;
  const height = top5.length * rowHeight + 8;
  const labelWidth = 175;
  const barMaxWidth = 265;

  const rows = top5
    .map((item, idx) => {
      const y = idx * rowHeight + 6;
      const pctText = `${(item.impact * 100).toFixed(1)}%`;
      const barWidth = Math.max(12, Math.round((item.impact / maxImpact) * barMaxWidth));
      const fill = idx === 0 ? '#0C310A' : '#57772E';
      const label = `${idx + 1}. ${formatFeatureLabel(item.feature)}`;

      return `
        <g transform="translate(0, ${y})">
          <text x="0" y="13" font-size="11" fill="#0C310A" font-weight="${idx === 0 ? '700' : '500'}">${escapeHtml(label)}</text>
          <rect x="${labelWidth}" y="3" width="${barMaxWidth}" height="12" rx="6" fill="#EAE5D7" />
          <rect x="${labelWidth}" y="3" width="${barWidth}" height="12" rx="6" fill="${fill}" />
          <text x="${labelWidth + barMaxWidth + 10}" y="13" font-size="11" fill="#0C310A" font-weight="700">${escapeHtml(pctText)}</text>
        </g>
      `;
    })
    .join('');

  return `
    <svg viewBox="0 0 510 ${height}" width="100%" height="${height}" role="img" aria-label="Top 5 Feature Contributions">
      ${rows}
    </svg>
  `;
}

function renderPillarBarsHtml(subScores: {
  topography: number;
  landscapeEcology: number;
  infrastructureAccess: number;
}): string {
  const pillars = [
    { label: 'Topography (DEM)', val: subScores.topography },
    { label: 'Landscape & Ecology (NDVI / MNDWI)', val: subScores.landscapeEcology },
    { label: 'Infrastructure Access', val: subScores.infrastructureAccess },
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

export function buildSingleDossierHtml(report: LandEvaluationReportDto): string {
  const isLiveMl = report.engineMode === 'ml-random-forest';
  const gradeInfo = GRADE_META[report.suitability.grade] || {
    short: report.suitability.grade,
    label: 'Evaluated Site',
  };
  const applied = report.appliedGisFeatures || report.parcel;

  const riskHtml =
    report.suitability.riskFlags.length === 0
      ? `<div class="flag-item" style="background:#EDF4D4;border-color:#57772E;">No critical slope, flood, or access hazards detected on this parcel.</div>`
      : report.suitability.riskFlags
          .map((flag) => {
            const sev = (flag.severity || '').toLowerCase();
            const cls =
              sev === 'high' || sev === 'critical'
                ? 'flag-item flag-high'
                : sev === 'medium' || sev === 'warning'
                  ? 'flag-item flag-med'
                  : 'flag-item';
            return `<div class="${cls}"><strong>${escapeHtml(flag.code)}</strong> (${escapeHtml(
              flag.severity
            )}): ${escapeHtml(flag.message)}</div>`;
          })
          .join('');

  const top3Rows = report.recommendations
    .slice(0, 3)
    .map((rec, idx) => {
      const planLabel = STANDARD_PLAN_LABELS[rec.standardPlanSlug] || rec.standardPlanSlug;
      const foundLabel =
        FOUNDATION_LABELS[rec.recommendedFoundation] || rec.recommendedFoundation;
      const energyLabel =
        ENERGY_PACKAGE_LABELS[rec.recommendedEnergyPackage] || rec.recommendedEnergyPackage;
      return `
        <tr>
          <td><strong>#${idx + 1} ${escapeHtml(planLabel)}</strong></td>
          <td class="num"><strong>${Math.round(rec.confidence * 100)}%</strong></td>
          <td>${escapeHtml(foundLabel)}</td>
          <td>${escapeHtml(energyLabel)}</td>
          <td>${escapeHtml(rec.rationale)}</td>
        </tr>
      `;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>TIE Feasibility Dossier — ${escapeHtml(report.referenceCode)}</title>
  <style>${SHARED_PRINT_CSS}</style>
</head>
<body>
  <div class="sheet">
    <header class="header">
      <div>
        <p class="brand-kicker">TIE PropTech Platform · Spatial AI &amp; Pro-Forma Brief</p>
        <h1 class="title">${escapeHtml(report.parcel.title || report.parcel.parcelCode)}</h1>
        <p class="subtitle">
          Parcel <strong>${escapeHtml(report.parcel.parcelCode)}</strong> · Region <strong>${escapeHtml(
            report.parcel.regionCode
          )}</strong>${
            report.parcel.addressText ? ` · ${escapeHtml(report.parcel.addressText)}` : ''
          }
        </p>
        <p class="subtitle">
          Coordinates (WGS84): ${escapeHtml(report.parcel.latitude.toFixed(6))}, ${escapeHtml(
            report.parcel.longitude.toFixed(6)
          )} · Area: ${escapeHtml(Math.round(report.parcel.areaM2).toLocaleString('en-US'))} m²
        </p>
      </div>
      <div class="meta-box">
        <div class="ref-pill">${escapeHtml(report.referenceCode)}</div>
        <div style="margin-bottom:4px;">
          <span class="engine-pill">${escapeHtml(
            isLiveMl ? 'AI Engine: Random Forest + GBR' : 'Geotech Deterministic Fallback'
          )}</span>
        </div>
        <div>Model: <strong>${escapeHtml(report.modelVersion)}</strong></div>
        <div>Issued: ${escapeHtml(formatReportDate(report.createdAt))}</div>
      </div>
    </header>

    <section class="card">
      <div class="score-hero">
        <div style="flex:1;">
          <h2 class="section-title" style="margin-bottom:6px;">Land Suitability Assessment</h2>
          <div style="margin-bottom:8px;">
            <span class="badge">${escapeHtml(gradeInfo.short)} — ${escapeHtml(gradeInfo.label)}</span>
            <span class="badge ${report.suitability.buildable ? '' : 'badge-high'}" style="margin-left:6px;">
              ${report.suitability.buildable ? 'Buildable Parcel' : 'Mitigation Required'}
            </span>
          </div>
          ${renderPillarBarsHtml(report.suitability.subScores)}
        </div>
        <div class="metric-cell" style="text-align:center;min-width:130px;padding:12px 14px;">
          <span class="metric-label">OVERALL SCORE</span>
          <div class="score-big">${escapeHtml(report.suitability.overallScore.toFixed(1))}</div>
          <span class="metric-label" style="margin-top:4px;color:#57772E;">out of 100</span>
        </div>
      </div>
    </section>

    <div class="grid-2">
      <section class="card-white">
        <h2 class="section-title">Applied DEM &amp; Sentinel-2 GIS Features</h2>
        <div class="grid-3">
          <div class="metric-cell"><span class="metric-label">Slope (DEM)</span><span class="metric-val">${escapeHtml(applied.slopeDeg.toFixed(1))}°</span></div>
          <div class="metric-cell"><span class="metric-label">Elevation</span><span class="metric-val">${escapeHtml(Math.round(applied.elevationM))} m</span></div>
          <div class="metric-cell"><span class="metric-label">Solar Aspect</span><span class="metric-val">${escapeHtml(Math.round(applied.aspectDeg))}°</span></div>
          <div class="metric-cell"><span class="metric-label">NDVI</span><span class="metric-val">${escapeHtml(applied.ndvi.toFixed(2))}</span></div>
          <div class="metric-cell"><span class="metric-label">MNDWI</span><span class="metric-val">${escapeHtml(applied.mndwi.toFixed(2))}</span></div>
          <div class="metric-cell"><span class="metric-label">Flood Risk</span><span class="metric-val">${escapeHtml(applied.floodRiskIndex.toFixed(2))}</span></div>
          <div class="metric-cell"><span class="metric-label">Road Distance</span><span class="metric-val">${escapeHtml(Math.round(applied.distRoadM))} m</span></div>
          <div class="metric-cell"><span class="metric-label">Power Distance</span><span class="metric-val">${escapeHtml(Math.round(applied.distPowerM))} m</span></div>
          <div class="metric-cell"><span class="metric-label">Water Distance</span><span class="metric-val">${escapeHtml(Math.round(applied.distWaterM))} m</span></div>
        </div>
      </section>

      <section class="card-white">
        <h2 class="section-title">Local AI Feature Contributions (Top 5)</h2>
        ${renderFeatureContributionsSvg(report.suitability.featureContributions)}
      </section>
    </div>

    <section class="card-white">
      <h2 class="section-title">Geotechnical Alerts &amp; Site Advisories</h2>
      ${riskHtml}
    </section>

    <section class="card-white">
      <h2 class="section-title">Top-3 Recommended TIE Modular Standards</h2>
      <table>
        <thead>
          <tr>
            <th>Rank &amp; Standard</th>
            <th class="num">Match</th>
            <th>Foundation</th>
            <th>Energy Package</th>
            <th>Engineering Rationale</th>
          </tr>
        </thead>
        <tbody>
          ${top3Rows}
        </tbody>
      </table>
    </section>

    <section class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <h2 class="section-title" style="margin:0;">Site-Adjusted Cost Pro-Forma (${escapeHtml(report.costEstimate.recommendedPlanName)} · ${escapeHtml(report.costEstimate.sqft.toLocaleString('en-US'))} sqft · ${escapeHtml(report.costEstimate.finishTier)})</h2>
        <span class="badge">Target Variance ±${escapeHtml(report.costEstimate.expectedVariancePct.toFixed(1))}% (&lt; 5%)</span>
      </div>
      <table>
        <tbody>
          <tr>
            <td>Base Modular Hard Cost (Regional Index ×${escapeHtml(report.costEstimate.regionalHardCostMultiplier.toFixed(2))})</td>
            <td class="num">${escapeHtml(formatCurrencyUsd(report.costEstimate.baseHardCost))}</td>
          </tr>
          <tr>
            <td>Interior Finish &amp; Architectural Cladding</td>
            <td class="num">${escapeHtml(formatCurrencyUsd(report.costEstimate.finishAndCladdingCost))}</td>
          </tr>
          <tr>
            <td><strong>ML Site Preparation, Grading &amp; Utilities (GBR)</strong></td>
            <td class="num"><strong>${escapeHtml(formatCurrencyUsd(report.costEstimate.sitePrepCost))}</strong></td>
          </tr>
          <tr>
            <td>Architectural Engineering &amp; Soft Costs</td>
            <td class="num">${escapeHtml(formatCurrencyUsd(report.costEstimate.softCost))}</td>
          </tr>
          <tr>
            <td>5% Owner Contingency Reserve</td>
            <td class="num">${escapeHtml(formatCurrencyUsd(report.costEstimate.contingencyCost))}</td>
          </tr>
          <tr class="total-row">
            <td>Estimated All-In Project Cost (${escapeHtml(formatCurrencyUsd(report.costEstimate.pricePerSqft))} / sqft)</td>
            <td class="num">${escapeHtml(formatCurrencyUsd(report.costEstimate.grandTotalCost))}</td>
          </tr>
        </tbody>
      </table>
    </section>

    <footer class="footer">
      <span>Generated by TIE PropTech Spatial AI &amp; GIS Engine</span>
      <span>Reference: ${escapeHtml(report.referenceCode)} · Pre-Design Feasibility Brief</span>
    </footer>
  </div>
</body>
</html>`;
}

export function buildComparisonDossierHtml(comparison: LandComparisonResponseDto): string {
  const { items, highlights } = comparison;
  const bestTag = (isBest: boolean) =>
    isBest ? `<span class="badge-best">BEST</span>` : '';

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
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>TIE Parcel Comparison Dossier — ${escapeHtml(items.map((i) => i.referenceCode).join(' vs '))}</title>
  <style>${SHARED_PRINT_CSS}</style>
</head>
<body>
  <div class="sheet">
    <header class="header">
      <div>
        <p class="brand-kicker">TIE PropTech Platform · Multi-Parcel Decision Matrix</p>
        <h1 class="title">Side-by-Side Land Feasibility &amp; Pro-Forma Comparison</h1>
        <p class="subtitle">Comparing ${items.length} evaluated rural parcels across DEM topography, Sentinel-2 ecology, ML standard fit, and site-adjusted build cost.</p>
      </div>
      <div class="meta-box">
        <div class="ref-pill">${items.length} Parcels Compared</div>
        <div>Issued: ${escapeHtml(formatReportDate())}</div>
      </div>
    </header>

    <section class="card-white">
      <h2 class="section-title">Suitability Scores &amp; Engine Provenance</h2>
      <table>
        <thead>
          <tr><th>Criterion</th>${colHeaders}</tr>
        </thead>
        <tbody>
          ${buildRow('Overall Suitability Score', (it) => `<strong>${escapeHtml(it.suitability.overallScore.toFixed(1))} / 100</strong> (${escapeHtml((GRADE_META[it.suitability.grade]?.short || it.suitability.grade))})${bestTag(highlights.highestOverallScoreRef === it.referenceCode)}`)}
          ${buildRow('Topography (DEM)', (it) => `${escapeHtml(it.suitability.subScores.topography.toFixed(1))} / 100${bestTag(highlights.highestTopographyRef === it.referenceCode)}`)}
          ${buildRow('Landscape & Ecology', (it) => `${escapeHtml(it.suitability.subScores.landscapeEcology.toFixed(1))} / 100${bestTag(highlights.highestEcologyRef === it.referenceCode)}`)}
          ${buildRow('Infrastructure Access', (it) => `${escapeHtml(it.suitability.subScores.infrastructureAccess.toFixed(1))} / 100${bestTag(highlights.highestInfrastructureRef === it.referenceCode)}`)}
          ${buildRow('AI Engine / Version', (it) => `${escapeHtml(it.engineMode === 'ml-random-forest' ? 'Random Forest + GBR' : 'Geotech Fallback')} (${escapeHtml(it.modelVersion)})`)}
          ${buildRow('Geotechnical Risk Flags', (it) => `${it.suitability.riskFlags.length} flag(s)`)}
        </tbody>
      </table>
    </section>

    <section class="card-white">
      <h2 class="section-title">Spatial GIS &amp; Remote Sensing Features</h2>
      <table>
        <thead>
          <tr><th>GIS Variable</th>${colHeaders}</tr>
        </thead>
        <tbody>
          ${buildRow('Parcel Area', (it) => `${escapeHtml(Math.round(it.parcel.areaM2).toLocaleString('en-US'))} m²`)}
          ${buildRow('DEM Slope', (it) => {
            const slope = it.appliedGisFeatures?.slopeDeg ?? it.parcel.slopeDeg;
            return `<strong>${escapeHtml(slope.toFixed(1))}°</strong>${bestTag(highlights.lowestSlopeRef === it.referenceCode)}`;
          })}
          ${buildRow('Elevation (DEM)', (it) => `${escapeHtml(Math.round(it.appliedGisFeatures?.elevationM ?? it.parcel.elevationM))} m`)}
          ${buildRow('Vegetation / Water (NDVI / MNDWI)', (it) => {
            const g = it.appliedGisFeatures || it.parcel;
            return `${escapeHtml(g.ndvi.toFixed(2))} / ${escapeHtml(g.mndwi.toFixed(2))}`;
          })}
          ${buildRow('Road / Power Distance', (it) => {
            const g = it.appliedGisFeatures || it.parcel;
            return `${escapeHtml(Math.round(g.distRoadM))} m / ${escapeHtml(Math.round(g.distPowerM))} m`;
          })}
          ${buildRow('Flood Risk Index', (it) => `${escapeHtml((it.appliedGisFeatures?.floodRiskIndex ?? it.parcel.floodRiskIndex).toFixed(2))}`)}
        </tbody>
      </table>
    </section>

    <section class="card">
      <h2 class="section-title">Top-1 Modular Standard &amp; Cost Pro-Forma</h2>
      <table>
        <thead>
          <tr><th>Architecture &amp; Budget</th>${colHeaders}</tr>
        </thead>
        <tbody>
          ${buildRow('Top-1 Recommended Standard', (it) => {
            const top = it.recommendations[0];
            const label = STANDARD_PLAN_LABELS[top?.standardPlanSlug || it.recommendedPlan.slug] || it.recommendedPlan.name;
            const conf = top ? `${Math.round(top.confidence * 100)}%` : '—';
            return `<strong>${escapeHtml(label)}</strong> (${escapeHtml(conf)} match)`;
          })}
          ${buildRow('Foundation & Energy Package', (it) => {
            const top = it.recommendations[0];
            const found = top ? FOUNDATION_LABELS[top.recommendedFoundation] || top.recommendedFoundation : '—';
            const energy = top ? ENERGY_PACKAGE_LABELS[top.recommendedEnergyPackage] || top.recommendedEnergyPackage : '—';
            return `${escapeHtml(found)} · ${escapeHtml(energy)}`;
          })}
          ${buildRow('Base Modular Hard Cost', (it) => escapeHtml(formatCurrencyUsd(it.costEstimate.baseHardCost)))}
          ${buildRow('ML Site Prep Cost (GBR)', (it) => escapeHtml(formatCurrencyUsd(it.costEstimate.sitePrepCost)))}
          ${buildRow('Estimated All-In Total', (it) => `<strong>${escapeHtml(formatCurrencyUsd(it.costEstimate.grandTotalCost))}</strong> (${escapeHtml(formatCurrencyUsd(it.costEstimate.pricePerSqft))}/sqft)${bestTag(highlights.lowestGrandTotalCostRef === it.referenceCode)}`)}
        </tbody>
      </table>
    </section>

    <footer class="footer">
      <span>Generated by TIE PropTech Spatial AI &amp; GIS Engine</span>
      <span>Refs: ${escapeHtml(items.map((i) => i.referenceCode).join(', '))}</span>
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
    // Fallback if onload doesn't fire after document.write in some browsers
    window.setTimeout(invokePrint, 180);
  } else {
    iframe.srcdoc = html;
  }
}

export function printSingleDossier(report: LandEvaluationReportDto): string {
  const html = buildSingleDossierHtml(report);
  triggerIframePrint(html, {
    type: 'single',
    refs: [report.referenceCode],
  });
  return html;
}

export function printComparisonDossier(comparison: LandComparisonResponseDto): string {
  const html = buildComparisonDossierHtml(comparison);
  triggerIframePrint(html, {
    type: 'comparison',
    refs: comparison.items.map((item) => item.referenceCode),
  });
  return html;
}
