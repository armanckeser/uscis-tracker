// Geometry for the cutoff history charts. Pure: series in, SVG path strings out.
//
// x is the bulletin month, y is the cutoff date, and both are days, so a line that
// is "current" (no wait) runs along the diagonal where the cutoff is today. How far
// a line sits below that diagonal is how long its queue is.

import { monthFromIndex, monthIndex } from "../../../shared/dates";
import type { CutoffPoint } from "../../../shared/predict";
import { dayNumber, type Tick } from "../prediction/chartMath";

export type HistorySeries = { code: string; label: string; points: CutoffPoint[] };

export type HistoryLine = {
  code: string;
  paths: string[];
  /** One per bulletin in the window. `y` is null when the line was closed that month. */
  points: (CutoffPoint & { x: number; y: number | null })[];
};

export type HistoryModel = {
  plot: { left: number; right: number; top: number; bottom: number };
  lines: HistoryLine[];
  /** Bulletin months in the window, oldest first, with their x. */
  months: { bulletin: string; x: number }[];
  /** Where a cutoff with no queue at all would run. */
  noWait: { x1: number; y1: number; x2: number; y2: number };
  priorityY: number | null;
  endLabels: { code: string; label: string; y: number }[];
  xTicks: Tick[];
  yTicks: Tick[];
};

const LABEL_GAP = 14;
const r = (n: number) => Math.round(n * 10) / 10;
const monthStart = (bulletin: string) => dayNumber(`${bulletin}-01`);
const valueOf = (p: CutoffPoint) => (p.status === "current" ? monthStart(p.bulletin) : p.date ? dayNumber(p.date) : null);

/** Every year in range, thinned so at most `most` labels show. */
function yearTicks(lo: number, hi: number, most: number, at: (day: number) => number): Tick[] {
  const years: number[] = [];
  for (let year = new Date(lo * 86_400_000).getUTCFullYear(); dayNumber(`${year}-01-01`) <= hi; year += 1) {
    if (dayNumber(`${year}-01-01`) >= lo) years.push(year);
  }
  const step = Math.ceil(years.length / most) || 1;
  // Count back from the newest year, so the recent end is always labelled.
  return years.filter((_, i) => (years.length - 1 - i) % step === 0).map((year) => ({ pos: r(at(dayNumber(`${year}-01-01`))), label: String(year) }));
}

export function buildHistoryModel({
  series,
  selected,
  last,
  months,
  width,
  height,
  priorityDate = null,
  margin,
}: {
  series: HistorySeries[];
  selected: string;
  /** Newest bulletin, 'YYYY-MM'. */
  last: string;
  /** How many bulletins back to show. */
  months: number;
  width: number;
  height: number;
  priorityDate?: string | null;
  margin: { top: number; right: number; bottom: number; left: number };
}): HistoryModel | null {
  const from = monthFromIndex(monthIndex(last) - months + 1);
  const windowed = series.map((s) => ({ ...s, points: s.points.filter((p) => p.bulletin >= from) })).filter((s) => s.points.length > 0);
  if (!windowed.some((s) => s.code === selected)) return null;

  const start = windowed.reduce((min, s) => (s.points[0].bulletin < min ? s.points[0].bulletin : min), last);
  const x0 = monthStart(start);
  const x1 = Math.max(monthStart(last), x0 + 1);
  const values = windowed.flatMap((s) => s.points.map(valueOf)).filter((v): v is number => v !== null);
  if (priorityDate) values.push(dayNumber(priorityDate));
  let lo = Math.min(...values, x1);
  let hi = Math.max(...values, x1);
  const pad = (hi - lo) * 0.04;
  lo -= pad;
  hi += pad;

  const plot = { left: margin.left, right: width - margin.right, top: margin.top, bottom: height - margin.bottom };
  const xOf = (day: number) => plot.left + ((day - x0) / (x1 - x0)) * (plot.right - plot.left);
  const yOf = (day: number) => plot.top + ((hi - day) / (hi - lo)) * (plot.bottom - plot.top);

  const lines = windowed.map((s): HistoryLine => {
    const points = s.points.map((p) => {
      const value = valueOf(p);
      return { ...p, x: r(xOf(monthStart(p.bulletin))), y: value === null ? null : r(yOf(value)) };
    });
    const paths: string[] = [];
    let path = "";
    points.forEach((p, i) => {
      const prev = points[i - 1];
      const joined = prev && prev.y !== null && monthIndex(p.bulletin) - monthIndex(prev.bulletin) === 1;
      if (p.y === null || !joined) {
        if (path) paths.push(path);
        path = p.y === null ? "" : `M${p.x} ${p.y}`;
      } else {
        // A cutoff holds until the next bulletin, then jumps. "Current" moves with the calendar.
        path += prev.status === "current" && p.status === "current" ? `L${p.x} ${p.y}` : `H${p.x}V${p.y}`;
      }
    });
    if (path) paths.push(path);
    return { code: s.code, paths, points };
  });

  // Names at the line ends: the selected line first, then whatever still has room.
  const ends = lines
    .map((line) => ({ code: line.code, label: series.find((s) => s.code === line.code)!.label, y: line.points.at(-1)!.y }))
    .filter((end): end is { code: string; label: string; y: number } => end.y !== null)
    .sort((a, b) => Number(b.code === selected) - Number(a.code === selected));
  const endLabels: HistoryModel["endLabels"] = [];
  for (const end of ends) if (endLabels.every((placed) => Math.abs(placed.y - end.y) >= LABEL_GAP)) endLabels.push(end);

  const span = monthIndex(last) - monthIndex(start);
  return {
    plot,
    lines,
    months: Array.from({ length: span + 1 }, (_, i) => {
      const bulletin = monthFromIndex(monthIndex(start) + i);
      return { bulletin, x: r(xOf(monthStart(bulletin))) };
    }),
    noWait: { x1: plot.left, y1: r(yOf(x0)), x2: plot.right, y2: r(yOf(x1)) },
    priorityY: priorityDate ? r(yOf(dayNumber(priorityDate))) : null,
    endLabels,
    xTicks: yearTicks(x0, x1, Math.max(2, Math.floor((plot.right - plot.left) / 56)), xOf),
    yTicks: yearTicks(lo, hi, 5, yOf),
  };
}
