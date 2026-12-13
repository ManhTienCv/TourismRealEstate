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

const DARK_SLICE_COLORS = new Set(['#924D0C', '#57772E', '#BF2724']);

function getSliceLabelColor(bgColor: string): string {
  return DARK_SLICE_COLORS.has(bgColor.toUpperCase()) ? '#FFFDF6' : '#1E1414';
}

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

const CHART_ROWS_STYLES = `
.fr-rows-2col > li:nth-last-child(-n+2) {
  border-bottom: 1px solid #D0D4C8;
}
`;

export const FieldReportChartsStyles: React.FC = () => (
  <style dangerouslySetInnerHTML={{ __html: CHART_ROWS_STYLES }} />
);

const CARD_SHELL_CLASS =
  'flex flex-col h-full min-w-0 max-w-full overflow-hidden bg-[#FFFDF6] border border-[#D0D4C8] rounded-[clamp(16px,13.1831px+0.751174vw,24px)] p-[clamp(1.25rem,1.1rem+1.4vw,2.5rem)]';

const StatCard: React.FC<{ card: FieldReportStatCard }> = ({ card }) => {
  const rows = card.rows || [];
  const hasRows = Boolean(card.includeRows && rows.length > 0);

  return (
    <article className={CARD_SHELL_CLASS}>
      {card.statHeading && (
        <p className="font-sans text-[15px] leading-[1.4] text-[#1E1414]">{card.statHeading}</p>
      )}

      <div className="mt-auto pt-10">
        {card.statValue && (
          <p className="font-serif font-normal text-[#0C310A] text-[clamp(2.75rem,2.1rem+2.8vw,4.75rem)] leading-[1.05] tracking-[-0.02em] break-words">
            {card.statValue}
          </p>
        )}
        {card.statDescription && (
          <p className="huts-p mt-3 text-[#664A42]">{card.statDescription}</p>
        )}
      </div>

      {hasRows && (
        <div>
          {card.rowsHeading && (
            <p className="font-sans text-[14.5px] text-[#1E1414] mt-6">{card.rowsHeading}</p>
          )}
          <ul className="rows fr-rows-2col grid grid-cols-2 gap-x-5 mt-3">
            {rows.map((row, idx) => (
              <li
                key={`${row.name || 'row'}-${idx}`}
                className="border-t border-[#D0D4C8] py-2.5 flex items-baseline justify-between gap-2 text-[13.5px] leading-[1.35]"
              >
                <span className="text-[#664A42]/60 min-w-0 break-words">{row.name}</span>
                <span className="text-[#1E1414] shrink-0 tabular-nums">{row.value}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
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
      <div>
        {card.heading && (
          <p className="font-sans text-[15px] leading-[1.4] text-[#1E1414]">{card.heading}</p>
        )}
        {card.description && (
          <p className="text-[14px] leading-[1.5] text-[#664A42]/65 mt-3">{card.description}</p>
        )}

        {showRows && (
          <ul className="rows chart fr-rows-2col grid grid-cols-2 gap-x-5 mt-5">
            {data.map((item, idx) => {
              const color = CHART_COLORS[idx % CHART_COLORS.length];
              const displayName = item.name || item.label || '';
              return (
                <li
                  key={`${displayName}-${idx}`}
                  className="border-t border-[#D0D4C8] py-2 flex items-center gap-2.5 text-[13px] leading-[1.35] text-[#664A42]/75"
                >
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: color }}
                    className="w-3.5 h-3.5 rounded-[3px] shrink-0 border border-[#1E1414]/10"
                  />
                  <span className="min-w-0 break-words">{displayName}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Biểu đồ cột phía dưới */}
      <div className="mt-auto pt-8 min-w-0">
        <div className="bar-chart flex items-end gap-x-1.5 sm:gap-x-3.5 min-w-0">
          {data.map((item, idx) => {
            const color = CHART_COLORS[idx % CHART_COLORS.length];
            const heightPct = Math.max(4, Math.min(100, (item.value / maxValue) * 100));
            const pctValue = total > 0 ? Math.round((item.value / total) * 100) : 0;
            const valDisplay = item.label || String(item.value);

            return (
              <div
                key={`${item.name || item.label || 'bar'}-${idx}`}
                title={`${item.name || item.label || ''}: ${item.value}`}
                className="bar-wrapper flex-1 flex flex-col items-center gap-y-2.5 min-w-0"
              >
                <div className="bar-outer w-full h-[17rem] min-h-[17rem] bg-[#E9E6DF] rounded-[1rem] relative overflow-hidden">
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

                <div className="label text-[12px] sm:text-[13px] leading-[1.35] text-[#1E1414] text-center tabular-nums break-words">
                  {card.labelSuffix ? (
                    <>
                      <span className="block">{valDisplay}</span>
                      <span className="block text-[12px] text-[#664A42]">{card.labelSuffix}</span>
                    </>
                  ) : card.barLabelType === 'percentage' ? (
                    <span>{pctValue}%</span>
                  ) : card.barLabelType === 'custom' ? (
                    <span>{item.label || item.name || String(item.value)}</span>
                  ) : (
                    <span>{valDisplay}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {card.chartLabel && (
          <div className="border-t border-[#D0D4C8] mt-4 pt-3 text-center">
            <p className="font-sans text-[14px] text-[#664A42]">{card.chartLabel}</p>
          </div>
        )}
      </div>
    </article>
  );
};

const DONUT_CX = 130;
const DONUT_CY = 130;
const DONUT_RADIUS = 92;
const DONUT_STROKE_WIDTH = 54;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

const DonutChartCard: React.FC<{ card: FieldReportDonutChartCard }> = ({ card }) => {
  const data = useMemo(() => card.data || [], [card.data]);
  const total = useMemo(
    () => data.reduce((sum, item) => sum + Math.max(0, item.value || 0), 0),
    [data]
  );
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const segments = useMemo(() => {
    let accumulatedFrac = 0;
    return data.map((item, idx) => {
      const value = Math.max(0, item.value || 0);
      const fraction = total > 0 ? value / total : 0;
      const midFrac = accumulatedFrac + fraction / 2;
      const midRad = (-90 + midFrac * 360) * (Math.PI / 180);
      const textX = DONUT_CX + DONUT_RADIUS * Math.cos(midRad);
      const textY = DONUT_CY + DONUT_RADIUS * Math.sin(midRad);

      const dashLength = fraction * DONUT_CIRCUMFERENCE;
      const dashOffset = -(accumulatedFrac * DONUT_CIRCUMFERENCE);
      accumulatedFrac += fraction;

      const color = CHART_COLORS[idx % CHART_COLORS.length];

      return {
        item,
        idx,
        color,
        labelColor: getSliceLabelColor(color),
        dashLength,
        dashOffset,
        textX,
        textY,
      };
    });
  }, [data, total]);

  const activeSeg = hoveredIdx !== null ? segments[hoveredIdx] : null;

  return (
    <article className={CARD_SHELL_CLASS}>
      <div>
        {card.heading && (
          <p className="font-sans text-[15px] leading-[1.4] text-[#1E1414]">{card.heading}</p>
        )}
        {card.description && (
          <p className="text-[14px] leading-[1.5] text-[#664A42]/65 mt-3">{card.description}</p>
        )}

        <ul className="rows chart fr-rows-2col grid grid-cols-2 gap-x-5 mt-5">
          {segments.map((seg) => {
            const isHighlighted = hoveredIdx === seg.idx;
            return (
              <li
                key={`${seg.item.name || 'slice'}-${seg.idx}`}
                onMouseEnter={() => setHoveredIdx(seg.idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className={`border-t border-[#D0D4C8] py-2 flex items-center gap-2.5 text-[13px] leading-[1.35] text-[#664A42]/75 transition-opacity duration-200 cursor-default ${
                  hoveredIdx !== null && !isHighlighted ? 'opacity-55' : 'opacity-100'
                }`}
              >
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: seg.color }}
                  className="w-3.5 h-3.5 rounded-[3px] shrink-0 border border-[#1E1414]/10"
                />
                <span className="min-w-0 break-words">{seg.item.name}</span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* SVG Donut Chart */}
      <div className="mt-auto pt-6 w-full max-w-[280px] aspect-square mx-auto relative flex items-center justify-center">
        <svg
          viewBox="0 0 260 260"
          role="img"
          aria-label={card.heading || 'Construction Costs by Category'}
          className="w-full h-full overflow-hidden"
        >
          <circle
            cx={DONUT_CX}
            cy={DONUT_CY}
            r={DONUT_RADIUS}
            fill="#FFFDF6"
            stroke="#E9E6DF"
            strokeWidth={DONUT_STROKE_WIDTH}
          />

          <g transform={`rotate(-90 ${DONUT_CX} ${DONUT_CY})`}>
            {segments.map((seg) => {
              const isHovered = hoveredIdx === seg.idx;
              const dimmed = hoveredIdx !== null && !isHovered;
              return (
                <circle
                  key={`slice-${seg.idx}`}
                  cx={DONUT_CX}
                  cy={DONUT_CY}
                  r={DONUT_RADIUS}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={isHovered ? DONUT_STROKE_WIDTH + 4 : DONUT_STROKE_WIDTH}
                  strokeDasharray={`${seg.dashLength} ${Math.max(0, DONUT_CIRCUMFERENCE - seg.dashLength)}`}
                  strokeDashoffset={seg.dashOffset}
                  strokeLinecap="butt"
                  onMouseEnter={() => setHoveredIdx(seg.idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  style={{
                    opacity: dimmed ? 0.65 : 1,
                    transition:
                      'stroke-width 200ms cubic-bezier(0.33, 1, 0.68, 1), opacity 200ms ease',
                    cursor: 'pointer',
                  }}
                />
              );
            })}
          </g>

          {/* Tâm rỗng nền thẻ */}
          <circle cx={DONUT_CX} cy={DONUT_CY} r={63} fill="#FFFDF6" pointerEvents="none" />

          {/* In trực tiếp % ngay giữa từng lát màu */}
          {segments.map((seg) => (
            <text
              key={`pct-${seg.idx}`}
              x={seg.textX}
              y={seg.textY}
              fill={seg.labelColor}
              textAnchor="middle"
              dominantBaseline="central"
              className="font-sans text-[13px] font-normal pointer-events-none select-none tabular-nums"
            >
              {seg.item.value}%
            </text>
          ))}
        </svg>

        {activeSeg && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-14 text-center">
            <div className="flex flex-col items-center justify-center gap-0.5">
              <span className="font-serif text-[22px] leading-none text-[#0C310A] tabular-nums">
                {activeSeg.item.value}%
              </span>
              <span className="text-[11px] leading-[1.25] text-[#664A42] max-w-[100px]">
                {activeSeg.item.name}
              </span>
            </div>
          </div>
        )}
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
