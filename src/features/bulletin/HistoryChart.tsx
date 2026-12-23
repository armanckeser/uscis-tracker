import { useMemo, type KeyboardEvent, type PointerEvent } from "react";
import { useWidth } from "../../hooks/useWidth";
import { formatMonth } from "../../../shared/predict";
import { buildHistoryModel, type HistorySeries } from "./historyMath";

const HEIGHT = 260;
const MARGIN = { top: 16, right: 52, bottom: 24, left: 40 };

/**
 * One line's cutoffs in ink, the same category in the other countries behind it in
 * grey. The dashed diagonal is a cutoff with no wait. Scrubbing moves `month`, and
 * the country list under the chart reads that month out.
 */
export function HistoryChart({
  series,
  selected,
  last,
  months,
  month,
  onMonth,
  priorityDate,
  label,
}: {
  series: HistorySeries[];
  selected: string;
  last: string;
  months: number;
  /** The bulletin being read, or null for the newest. */
  month: string | null;
  onMonth: (month: string | null) => void;
  priorityDate: string | null;
  label: string;
}) {
  const { ref, width } = useWidth<HTMLDivElement>(640);
  const model = useMemo(
    () => buildHistoryModel({ series, selected, last, months, width, height: HEIGHT, priorityDate, margin: MARGIN }),
    [series, selected, last, months, width, priorityDate],
  );
  if (!model) return null;

  const { plot, noWait } = model;
  // Clear of the diagonal it names, which climbs under the words.
  const noWaitY = noWait.y1 + (noWait.y2 - noWait.y1) * (56 / (plot.right - plot.left)) - 8;
  const active = month === null ? null : (model.months.find((m) => m.bulletin === month) ?? null);
  const ordered = [...model.lines].sort((a, b) => Number(a.code === selected) - Number(b.code === selected));

  function scrub(event: PointerEvent<HTMLDivElement>) {
    if (!model) return;
    const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
    const nearest = model.months.reduce((best, m) => (Math.abs(m.x - x) < Math.abs(best.x - x) ? m : best));
    onMonth(nearest.bulletin);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!model) return;
    const end = model.months.length - 1;
    const at = active ? model.months.indexOf(active) : end;
    const to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: end }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    onMonth(model.months[Math.max(0, Math.min(end, to))].bulletin);
  }

  return (
    <div
      ref={ref}
      className="history-chart"
      tabIndex={0}
      role="group"
      aria-label={`${label}. Use the arrow keys to read each bulletin.`}
      onPointerMove={scrub}
      onPointerDown={scrub}
      onPointerLeave={() => onMonth(null)}
      onPointerCancel={() => onMonth(null)}
      onKeyDown={onKeyDown}
      onBlur={() => onMonth(null)}
    >
      <svg viewBox={`0 0 ${width} ${HEIGHT}`} width={width} height={HEIGHT} aria-hidden="true">
        {model.yTicks.map((tick) => (
          <g key={tick.label}>
            <line className="chart-grid" x1={plot.left} x2={plot.right} y1={tick.pos} y2={tick.pos} />
            <text className="chart-tick" x={plot.left - 8} y={tick.pos} textAnchor="end" dominantBaseline="middle">
              {tick.label}
            </text>
          </g>
        ))}
        {model.xTicks.map((tick) => (
          <text key={tick.label} className="chart-tick" x={tick.pos} y={HEIGHT - 6} textAnchor="middle">
            {tick.label}
          </text>
        ))}

        <line className="history-nowait" {...noWait} />
        {(model.priorityY === null || Math.abs(model.priorityY - noWaitY) > 24) && (
          <text className="chart-tick" x={plot.left + 4} y={noWaitY}>
            No wait
          </text>
        )}

        {ordered.map((line) => (
          <g key={line.code} className={line.code === selected ? "history-line is-selected" : "history-line"}>
            {line.paths.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
        ))}

        {model.priorityY !== null && (
          <>
            <line className="chart-pd" x1={plot.left} x2={plot.right} y1={model.priorityY} y2={model.priorityY} />
            <text className="chart-label" x={plot.left + 6} y={model.priorityY - 6}>
              Your date
            </text>
          </>
        )}

        {model.endLabels.map((end) => (
          <text key={end.code} className={end.code === selected ? "chart-label" : "chart-tick"} x={plot.right + 8} y={end.y} dominantBaseline="middle">
            {end.label}
          </text>
        ))}

        {active && (
          <g>
            <line className="chart-rule" x1={active.x} x2={active.x} y1={plot.top} y2={plot.bottom} />
            {ordered.map((line) => {
              const point = line.points.find((p) => p.bulletin === active.bulletin);
              if (!point || point.y === null) return null;
              return <circle key={line.code} className={line.code === selected ? "chart-dot" : "chart-dot is-quiet"} cx={point.x} cy={point.y} r={line.code === selected ? 4 : 3} />;
            })}
          </g>
        )}
      </svg>
      {active && (
        <span className="chart-tooltip" style={{ left: Math.max(48, Math.min(width - 48, active.x)) }}>
          {formatMonth(active.bulletin)}
        </span>
      )}
    </div>
  );
}

const SPARK = { width: 88, height: 32 };

/** The same shape at word size, for a list of lines. */
export function Sparkline({ series, last, months }: { series: HistorySeries; last: string; months: number }) {
  const model = buildHistoryModel({
    series: [series],
    selected: series.code,
    last,
    months,
    ...SPARK,
    margin: { top: 4, right: 4, bottom: 4, left: 2 },
  });
  if (!model) return <span className="sparkline" />;
  const end = model.lines[0].points.at(-1)!;
  return (
    <svg className="sparkline" viewBox={`0 0 ${SPARK.width} ${SPARK.height}`} width={SPARK.width} height={SPARK.height} aria-hidden="true">
      <line className="history-nowait" {...model.noWait} />
      <g className="history-line is-selected">
        {model.lines[0].paths.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      {end.y !== null && <circle className="chart-dot" cx={end.x} cy={end.y} r={3} />}
    </svg>
  );
}
