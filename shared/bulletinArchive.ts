// The whole visa bulletin history in one small object: every category and country
// the bulletin prints today, both charts, back to October 2015.
//
// Cutoffs sit still for months at a time, so a line is stored as its change points
// and the archive stays small enough to ship inside a page. The bulletin pages, the
// server and the static build all read this one shape.

import { daysBetween, monthFromIndex, monthIndex } from "./dates.js";
import { categoryCandidates, type BulletinData, type BulletinRow, type Chart, type CutoffPoint } from "./predict.js";

export type BulletinCategory = { code: string; slug: string; name: string; about: string; kind: "employment" | "family" };
export type BulletinCountry = { code: string; slug: string; name: string; short: string };

export const BULLETIN_CATEGORIES: BulletinCategory[] = [
  { code: "EB1", slug: "eb-1", name: "EB-1", about: "Priority workers", kind: "employment" },
  { code: "EB2", slug: "eb-2", name: "EB-2", about: "Advanced degree", kind: "employment" },
  { code: "EB3", slug: "eb-3", name: "EB-3", about: "Skilled workers", kind: "employment" },
  { code: "EW", slug: "eb-3-other-workers", name: "EB-3 Other", about: "Other workers", kind: "employment" },
  { code: "EB4", slug: "eb-4", name: "EB-4", about: "Special immigrants", kind: "employment" },
  { code: "EB5", slug: "eb-5", name: "EB-5", about: "Investors, unreserved", kind: "employment" },
  { code: "F1", slug: "f1", name: "F1", about: "Adult children of citizens", kind: "family" },
  { code: "F2A", slug: "f2a", name: "F2A", about: "Spouses and children of residents", kind: "family" },
  { code: "F2B", slug: "f2b", name: "F2B", about: "Adult children of residents", kind: "family" },
  { code: "F3", slug: "f3", name: "F3", about: "Married children of citizens", kind: "family" },
  { code: "F4", slug: "f4", name: "F4", about: "Siblings of citizens", kind: "family" },
];

export const BULLETIN_COUNTRIES: BulletinCountry[] = [
  { code: "ROW", slug: "rest-of-world", name: "All other countries", short: "Others" },
  { code: "CN", slug: "china", name: "China", short: "China" },
  { code: "IN", slug: "india", name: "India", short: "India" },
  { code: "MX", slug: "mexico", name: "Mexico", short: "Mexico" },
  { code: "PH", slug: "philippines", name: "Philippines", short: "Phil." },
];

/** The column a chargeability reads today. Countries without one of their own are "all other countries". */
export const columnFor = (chargeability: string | null): string =>
  BULLETIN_COUNTRIES.some((country) => country.code === chargeability) ? chargeability! : "ROW";

/** "YYYY-MM-DD", "C" (current), "U" (unavailable), or "" for a month the dataset has no row for. */
type Cutoff = string;
/** [months since the archive's first bulletin, cutoff from then on] */
type Step = [number, Cutoff];

export type BulletinArchive = {
  /** 'YYYY-MM' */
  first: string;
  last: string;
  /** The chart USCIS accepts filings under for `last`, when it has said so. */
  uscisChart: { family: Chart | null; employment: Chart | null };
  /** "EB2|CN" to its [final action, dates for filing] steps. */
  lines: Record<string, [Step[], Step[]]>;
};

const CHARTS: Chart[] = ["final_action", "dates_for_filing"];

const encode = (row: BulletinRow): Cutoff => (row.status === "current" ? "C" : row.status === "unavailable" ? "U" : (row.date ?? ""));

/** Null before the first sync, when there is no bulletin to show. */
export function buildBulletinArchive({ rows, uscisChart }: BulletinData): BulletinArchive | null {
  if (rows.length === 0) return null;
  const series = new Map<string, Map<number, Cutoff>>();
  let first = Infinity;
  let last = -Infinity;
  for (const row of rows) {
    const month = monthIndex(row.bulletin);
    first = Math.min(first, month);
    last = Math.max(last, month);
    const key = `${row.chart}|${row.category}|${row.country}`;
    let points = series.get(key);
    if (!points) series.set(key, (points = new Map()));
    points.set(month, encode(row));
  }

  const steps = (points: Map<number, Cutoff> | undefined): Step[] => {
    const out: Step[] = [];
    for (let month = first; month <= last; month += 1) {
      const value = points?.get(month) ?? "";
      if (value !== (out.at(-1)?.[1] ?? "")) out.push([month - first, value]);
    }
    return out;
  };

  const lines: BulletinArchive["lines"] = {};
  for (const category of BULLETIN_CATEGORIES) {
    for (const country of BULLETIN_COUNTRIES) {
      const [fad, dff] = CHARTS.map((chart) => {
        const name = categoryCandidates(category.code).find((c) => series.has(`${chart}|${c}|${country.code}`));
        return steps(series.get(`${chart}|${name}|${country.code}`));
      });
      if (fad.length || dff.length) lines[`${category.code}|${country.code}`] = [fad, dff];
    }
  }

  const newest = monthFromIndex(last);
  const chosen = uscisChart[newest];
  return {
    first: monthFromIndex(first),
    last: newest,
    uscisChart: { family: chosen?.family ?? null, employment: chosen?.employment ?? null },
    lines,
  };
}

/** One line, a point per bulletin, oldest first. Months with no row are left out. */
export function archiveSeries(archive: BulletinArchive, chart: Chart, category: string, country: string): CutoffPoint[] {
  const steps = archive.lines[`${category}|${country}`]?.[CHARTS.indexOf(chart)] ?? [];
  const first = monthIndex(archive.first);
  const end = monthIndex(archive.last) - first;
  const points: CutoffPoint[] = [];
  steps.forEach(([from, value], i) => {
    if (!value) return;
    const until = i + 1 < steps.length ? steps[i + 1][0] - 1 : end;
    for (let month = from; month <= until; month += 1) {
      points.push({
        bulletin: monthFromIndex(first + month),
        status: value === "C" ? "current" : value === "U" ? "unavailable" : "date",
        date: value === "C" || value === "U" ? null : value,
      });
    }
  });
  return points;
}

/** The archive's rows for one line, in the shape the prediction reads. */
export function archiveData(archive: BulletinArchive, category: BulletinCategory, country: string): BulletinData {
  return {
    rows: CHARTS.flatMap((chart) =>
      archiveSeries(archive, chart, category.code, country).map((point) => ({ ...point, chart, country, category: category.code, kind: category.kind })),
    ),
    uscisChart: { [archive.last]: archive.uscisChart },
  };
}

export type FiscalYear = {
  /** The year it ends in: FY 2027 runs from the October 2026 bulletin to September 2027. */
  year: number;
  end: CutoffPoint;
  /** From the end of the year before, so October's jump counts. Null when either end is not a date. */
  movedDays: number | null;
  /** Bulletins where the cutoff went backwards or closed. */
  setbacks: number;
};

const position = (p: CutoffPoint) => (p.status === "current" ? Infinity : p.date ? Date.parse(p.date) : -Infinity);

/** One row per federal fiscal year, newest first. Visa numbers reset every October, so that is how the cutoffs move. */
export function fiscalYears(series: CutoffPoint[]): FiscalYear[] {
  const years: FiscalYear[] = [];
  let before = series[0];
  series.forEach((point, i) => {
    const year = Math.floor((monthIndex(point.bulletin) + 3) / 12);
    if (years[0]?.year !== year) {
      before = years[0]?.end ?? point;
      years.unshift({ year, end: point, movedDays: null, setbacks: 0 });
    }
    const row = years[0];
    row.end = point;
    row.movedDays = before.date && point.date ? daysBetween(before.date, point.date) : null;
    if (i > 0 && position(point) < position(series[i - 1])) row.setbacks += 1;
  });
  return years;
}

// ---------------------------------------------------------------- pages

/** What a /bulletin address shows: everything, one country, or one category in one country. */
export type BulletinPage =
  | { kind: "all" }
  | { kind: "country"; country: BulletinCountry }
  | { kind: "line"; category: BulletinCategory; country: BulletinCountry };

export function pageSlug(page: BulletinPage): string {
  if (page.kind === "all") return "";
  return page.kind === "country" ? page.country.slug : `${page.category.slug}-${page.country.slug}`;
}

export const BULLETIN_PAGES: BulletinPage[] = [
  { kind: "all" },
  ...BULLETIN_COUNTRIES.map((country) => ({ kind: "country" as const, country })),
  ...BULLETIN_CATEGORIES.flatMap((category) => BULLETIN_COUNTRIES.map((country) => ({ kind: "line" as const, category, country }))),
];

const PAGE_BY_SLUG = new Map(BULLETIN_PAGES.map((page) => [pageSlug(page), page]));

/** An address nobody made falls back to the whole bulletin. */
export function pageFromSlug(slug: string): BulletinPage {
  return PAGE_BY_SLUG.get(slug.toLowerCase()) ?? { kind: "all" };
}
