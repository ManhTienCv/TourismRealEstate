import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';

export const CHART_COLORS = [
  '#924D0C',
  '#FFFF84',
  '#D5E798',
  '#CDC1F0',
  '#57772E',
  '#BF2724',
  '#D7E2F6',
  '#F5FFD5',
] as const;

export interface FieldReportRowItem {
  _type?: string;
  name?: string;
  value?: string | number;
}

export interface FieldReportChartDatum {
  name?: string;
  label?: string;
  value: number;
}

export interface FieldReportStatCard {
  _type: 'stat';
  statHeading?: string;
  statDescription?: string;
  statValue?: string;
  includeRows?: boolean;
  rowsHeading?: string;
  rows?: FieldReportRowItem[];
  liveStat?: string;
}

export interface FieldReportBarChartCard {
  _type: 'barChart';
  heading?: string;
  description?: string;
  includeRows?: boolean;
  barLabelType?: 'value' | 'percentage' | 'custom' | string;
  chartLabel?: string;
  labelSuffix?: string;
  data?: FieldReportChartDatum[];
}

export interface FieldReportDonutChartCard {
  _type: 'donutChart';
  heading?: string;
  description?: string;
  data?: FieldReportChartDatum[];
}

export type FieldReportCard =
  | FieldReportStatCard
  | FieldReportBarChartCard
  | FieldReportDonutChartCard;

const CONTAINER_QUERY_STYLES = `
.fr-card-cq {
  container-type: inline-size;
}
.fr-card-stat-split,
.fr-card-chart-split,
.fr-card-donut-split {
  display: flex;
  flex-direction: column;
  gap: 2rem;
  height: 100%;
}
.fr-rows-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}
.fr-rows-grid > li:last-child {
  border-bottom: 1px solid #D0D4C8;
}
@container (min-width: 28rem) {
  .fr-rows-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 1.5rem;
  }
  .fr-rows-grid > li:nth-last-child(-n+2) {
    border-bottom: 1px solid #D0D4C8;
  }
}
@container (min-width: 48rem) {
  .fr-card-stat-split {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: end;
    gap: 2.5rem;
  }
  .fr-card-chart-split {
    display: flex;
    flex-direction: row;
    align-items: stretch;
    gap: 2.5rem;
  }
  .fr-card-chart-split > .fr-chart-info {
    flex: 1 1 0%;
    min-width: 0;
  }
  .fr-card-chart-split > .fr-chart-visual {
    flex: 1.15 1 0%;
    min-width: 0;
  }
  .fr-card-donut-split {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: center;
    gap: 2.5rem;
  }
}
`;

export const FieldReportChartsStyles: React.FC = () => (
  <style dangerouslySetInnerHTML={{ __html: CONTAINER_QUERY_STYLES }} />
);

const CARD_SHELL_CLASS =
  'fr-card-cq bg-[#FFFDF6] border border-[#D0D4C8] rounded-[clamp(16px,13.1831px+0.751174vw,24px)] p-[clamp(1.5rem,1.14789rem+1.50235vw,2.5rem)]';

function formatBarBottomLabel(
  item: FieldReportChartDatum,
  total: number,
  barLabelType?: string,
  labelSuffix?: string
): string {
  if (barLabelType === 'percentage') {
    const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
    return `${pct}%`;
  }
  if (barLabelType === 'custom') {
    return item.label || item.name || String(item.value);
  }
  const baseVal = item.label || String(item.value);
  if (labelSuffix === 'Week(s)') {
    return `${baseVal} Wks`;
  }
  return baseVal;
}

function formatBarLegendValue(
  item: FieldReportChartDatum,
  total: number,
  barLabelType?: string,
  labelSuffix?: string
): string {
  if (barLabelType === 'percentage') {
    const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
    return `${pct}%`;
  }
  if (labelSuffix) {
    return `${item.value} ${labelSuffix}`;
  }
  return String(item.value);
}

const StatCard: React.FC<{ card: FieldReportStatCard }> = ({ card }) => {
  const rows = card.rows || [];
  const hasRows = Boolean(card.includeRows && rows.length > 0);

  if (!hasRows) {
    return (
      <article className={CARD_SHELL_CLASS}>
        <div className="flex flex-col justify-between gap-y-10 h-full">
          <div>
            {card.statHeading && <h5 className="huts-h5">{card.statHeading}</h5>}
            {card.statDescription && (
              <p className="huts-p opacity-65 mt-3">{card.statDescription}</p>
            )}
          </div>
          {card.statValue && (
            <p className="font-serif font-normal text-[#0C310A] text-[clamp(3.25rem,2.4rem+3.2vw,5.25rem)] leading-none">
              {card.statValue}
            </p>
          )}
        </div>
      </article>
    );
  }

  return (
    <article className={CARD_SHELL_CLASS}>
      <div className="fr-card-stat-split">
        <div className="flex flex-col justify-between gap-y-8 h-full">
          <div>
            {card.statHeading && <h5 className="huts-h5">{card.statHeading}</h5>}
            {card.statDescription && (
              <p className="huts-p opacity-65 mt-3">{card.statDescription}</p>
            )}
          </div>
          {card.statValue && (
            <p className="font-serif font-normal text-[#0C310A] text-[clamp(3.25rem,2.4rem+3.2vw,5.25rem)] leading-none">
              {card.statValue}
            </p>
          )}
        </div>

        <div className="flex flex-col justify-end">
          {card.rowsHeading && (
            <p className="huts-p text-[#1E1414] font-normal">{card.rowsHeading}</p>
          )}
          <ul className="rows fr-rows-grid mt-4">
            {rows.map((row, idx) => (
              <li
                key={`${row.name || 'row'}-${idx}`}
                className="border-t border-[#D0D4C8] py-2.5 flex items-baseline justify-between gap-4 text-[14px] leading-[1.4]"
              >
                <span className="text-[#1E1414] opacity-50">{row.name}</span>
                <span className="text-[#1E1414] shrink-0 tabular-nums">{row.value}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </article>
  );
};

const BarChartCard: React.FC<{ card: FieldReportBarChartCard }> = ({ card }) => {
  const data = useMemo(() => card.data || [], [card.data]);
  const total = useMemo(() => data.reduce((sum, item) => sum + (item.value || 0), 0), [data]);
  const maxValue = useMemo(
    () => Math.max(...data.map((item) => item.value || 0), 1),
    [data]
  );

  const showRows = Boolean(card.includeRows && data.length > 0);

  return (
    <article className={CARD_SHELL_CLASS}>
      <div className={showRows ? 'fr-card-chart-split' : 'flex flex-col justify-between gap-y-8 h-full'}>
        {/* Left/Top: Title, description, color legend rows */}
        <div className="fr-chart-info flex flex-col justify-between gap-y-6">
          <div>
            {card.heading && <h5 className="huts-h5">{card.heading}</h5>}
            {card.description && (
              <p className="huts-p opacity-50 mt-3">{card.description}</p>
            )}
          </div>

          {showRows && (
            <ul className="rows chart fr-rows-grid">
              {data.map((item, idx) => {
                const color = CHART_COLORS[idx % CHART_COLORS.length];
                const displayName = item.name || item.label || '';
                const legendVal = formatBarLegendValue(
                  item,
                  total,
                  card.barLabelType,
                  card.labelSuffix
                );
                return (
                  <li
                    key={`${displayName}-${idx}`}
                    className="border-t border-[#D0D4C8] py-2.5 flex items-center justify-between gap-3 text-[14px] leading-[1.35]"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        aria-hidden="true"
                        style={{ backgroundColor: color }}
                        className="w-[14px] h-[14px] rounded-[3px] shrink-0 border border-[#1E1414]/10"
                      />
                      <span className="text-[#1E1414] opacity-50 truncate">{displayName}</span>
                    </span>
                    <span className="text-[#1E1414] shrink-0 tabular-nums">{legendVal}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Right/Bottom: Vertical Bar Chart */}
        <div className="fr-chart-visual flex flex-col justify-end">
          <div className="bar-chart min-h-[20rem] md:min-h-[24rem] flex items-stretch gap-x-[clamp(0.5rem,0.5rem+0.5vw,1.5rem)]">
            {data.map((item, idx) => {
              const color = CHART_COLORS[idx % CHART_COLORS.length];
              const heightPct = Math.max(4, Math.min(100, (item.value / maxValue) * 100));
              const bottomLabel = formatBarBottomLabel(
                item,
                total,
                card.barLabelType,
                card.labelSuffix
              );
              const barTitle = `${item.name || item.label || ''}: ${item.value}`;

              return (
                <div
                  key={`${item.name || item.label || 'bar'}-${idx}`}
                  title={barTitle}
                  className="bar-wrapper flex-1 flex flex-col items-center gap-y-3 min-w-0"
                >
                  <div className="bar-outer w-full flex-1 min-h-[15rem] md:min-h-[18rem] bg-[#E9E6DF] rounded-[1rem] relative overflow-hidden">
                    <motion.div
                      initial={{ height: '0%' }}
                      whileInView={{ height: `${heightPct}%` }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{
                        duration: 0.7,
                        delay: idx * 0.05,
                        ease: [0.33, 1, 0.68, 1],
                      }}
                      style={{ backgroundColor: color }}
                      className="bar-inner absolute bottom-0 left-0 right-0 rounded-[inherit]"
                    />
                  </div>
                  <span className="label text-[12px] md:text-[13px] leading-[1.3] text-[#664A42] whitespace-nowrap tabular-nums">
                    {bottomLabel}
                  </span>
                </div>
              );
            })}
          </div>

          {card.chartLabel && (
            <div className="border-t border-[#D0D4C8] mt-4 pt-4 text-center">
              <h4 className="huts-h5 opacity-50">{card.chartLabel}</h4>
            </div>
          )}
        </div>
      </div>
    </article>
  );
};

const DONUT_RADIUS = 86;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

const DonutChartCard: React.FC<{ card: FieldReportDonutChartCard }> = ({ card }) => {
  const data = useMemo(() => card.data || [], [card.data]);
  const total = useMemo(
    () => data.reduce((sum, item) => sum + Math.max(0, item.value || 0), 0),
    [data]
  );
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const segments = useMemo(() => {
    let accumulated = 0;
    return data.map((item, idx) => {
      const value = Math.max(0, item.value || 0);
      const fraction = total > 0 ? value / total : 0;
      const dashLength = fraction * DONUT_CIRCUMFERENCE;
      const dashOffset = -accumulated;
      accumulated += dashLength;
      return {
        item,
        idx,
        color: CHART_COLORS[idx % CHART_COLORS.length],
        dashLength,
        dashOffset,
        pct: total > 0 ? Math.round((value / total) * 100) : 0,
      };
    });
  }, [data, total]);

  const activeSeg = hoveredIdx !== null ? segments[hoveredIdx] : null;

  return (
    <article className={CARD_SHELL_CLASS}>
      <div className="fr-card-donut-split">
        {/* Left/Top: Title, Description & Color Legend */}
        <div className="flex flex-col justify-between gap-y-6 h-full">
          <div>
            {card.heading && <h5 className="huts-h5">{card.heading}</h5>}
            {card.description && (
              <p className="huts-p opacity-50 mt-4">{card.description}</p>
            )}
          </div>

          <ul className="rows chart fr-rows-grid">
            {segments.map((seg) => {
              const isHighlighted = hoveredIdx === seg.idx;
              return (
                <li
                  key={`${seg.item.name || 'slice'}-${seg.idx}`}
                  onMouseEnter={() => setHoveredIdx(seg.idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className={`border-t border-[#D0D4C8] py-2.5 flex items-center justify-between gap-3 text-[14px] leading-[1.35] transition-opacity duration-200 cursor-default ${
                    hoveredIdx !== null && !isHighlighted ? 'opacity-55' : 'opacity-100'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      aria-hidden="true"
                      style={{ backgroundColor: seg.color }}
                      className="w-[14px] h-[14px] rounded-[3px] shrink-0 border border-[#1E1414]/10"
                    />
                    <span className="text-[#1E1414] opacity-50 truncate">{seg.item.name}</span>
                  </span>
                  <span className="text-[#1E1414] shrink-0 tabular-nums">{seg.item.value}%</span>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Right/Bottom: SVG Donut Chart */}
        <div className="flex items-center justify-center">
          <div className="relative w-full max-w-[260px] aspect-square flex items-center justify-center">
            <svg
              viewBox="0 0 240 240"
              role="img"
              aria-label={card.heading || 'Construction Costs by Category'}
              className="w-full h-full overflow-visible"
            >
              {/* Nền vòng tròn rỗng giữ tone kem chuẩn thẻ */}
              <circle cx="120" cy="120" r={DONUT_RADIUS} fill="#FFFDF6" stroke="#E9E6DF" strokeWidth="44" />

              <g transform="rotate(-90 120 120)">
                {segments.map((seg) => {
                  const isHovered = hoveredIdx === seg.idx;
                  const dimmed = hoveredIdx !== null && !isHovered;
                  return (
                    <circle
                      key={`slice-${seg.idx}`}
                      cx="120"
                      cy="120"
                      r={DONUT_RADIUS}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={isHovered ? 48 : 44}
                      strokeDasharray={`${seg.dashLength} ${Math.max(0, DONUT_CIRCUMFERENCE - seg.dashLength)}`}
                      strokeDashoffset={seg.dashOffset}
                      strokeLinecap="butt"
                      onMouseEnter={() => setHoveredIdx(seg.idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      style={{
                        opacity: dimmed ? 0.65 : 1,
                        transition: 'stroke-width 200ms cubic-bezier(0.33, 1, 0.68, 1), opacity 200ms ease',
                        cursor: 'pointer',
                      }}
                    />
                  );
                })}
              </g>

              {/* Tâm rỗng màu nền thẻ */}
              <circle cx="120" cy="120" r="62" fill="#FFFDF6" pointerEvents="none" />
            </svg>

            {/* Hiển thị tên + % khi hover lát Donut */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-12 text-center">
              {activeSeg && (
                <div className="flex flex-col items-center justify-center gap-0.5 transition-opacity duration-200">
                  <span className="font-serif text-[22px] leading-none text-[#0C310A] tabular-nums">
                    {activeSeg.item.value}%
                  </span>
                  <span className="text-[11px] leading-[1.25] text-[#664A42] max-w-[100px]">
                    {activeSeg.item.name}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};

export const FieldReportCardView: React.FC<{ card: FieldReportCard }> = ({ card }) => {
  switch (card._type) {
    case 'stat':
      return <StatCard card={card} />;
    case 'barChart':
      return <BarChartCard card={card} />;
    case 'donutChart':
      return <DonutChartCard card={card} />;
    default:
      return null;
  }
};
