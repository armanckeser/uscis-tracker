import { describe, expect, it } from "vitest";
import { buildHistoryModel } from "../src/features/bulletin/historyMath.js";
import { moveOver, officialBulletinUrl, spanText } from "../src/features/bulletin/bulletinCopy.js";
import { monthFromIndex, monthIndex } from "../shared/dates.js";
import type { CutoffPoint } from "../shared/predict.js";
import { prerenderBulletin } from "../src/prerender.js";

function series(first: string, values: string[]): CutoffPoint[] {
  return values.map((value, i) => ({
    bulletin: monthFromIndex(monthIndex(first) + i),
    status: value === "C" ? "current" : value === "U" ? "unavailable" : "date",
    date: value === "C" || value === "U" ? null : value,
  }));
}

const box = { width: 300, height: 200, margin: { top: 0, right: 0, bottom: 0, left: 0 } };
const model = (points: CutoffPoint[], over = {}) =>
  buildHistoryModel({ series: [{ code: "CN", label: "China", points }], selected: "CN", last: points.at(-1)!.bulletin, months: 1200, ...box, ...over })!;

describe("history chart", () => {
  it("draws_a_line_with_no_wait_along_the_diagonal", () => {
    // Regression guarded: "current" has no date, and drawing it at the top of the
    // chart made a line that never moved look like one that had jumped years.
    const { lines, noWait } = model(series("2024-01", Array.from({ length: 13 }, () => "C")));
    const at = (x: number) => noWait.y1 + ((noWait.y2 - noWait.y1) * (x - noWait.x1)) / (noWait.x2 - noWait.x1);
    for (const point of lines[0].points) expect(Math.abs(point.y! - at(point.x))).toBeLessThan(0.2);
  });

  it("breaks_the_line_in_a_month_the_category_was_closed", () => {
    const { lines } = model(series("2024-06", ["2020-01-01", "2020-02-01", "U", "2020-02-01"]));
    expect(lines[0].paths).toHaveLength(2);
    expect(lines[0].points[2].y).toBeNull();
  });

  it("shows_only_the_months_asked_for", () => {
    expect(model(series("2024-01", Array.from({ length: 40 }, () => "2020-01-01")), { months: 12 }).months).toHaveLength(12);
  });

  it("names_line_ends_only_where_the_names_do_not_overlap", () => {
    const same = series("2024-01", ["2020-01-01", "2020-01-01"]);
    const built = buildHistoryModel({
      series: [
        { code: "ROW", label: "Others", points: same },
        { code: "MX", label: "Mexico", points: same },
        { code: "IN", label: "India", points: series("2024-01", ["2010-01-01", "2010-01-01"]) },
      ],
      selected: "MX",
      last: "2024-02",
      months: 1200,
      ...box,
    })!;
    expect(built.endLabels.map((l) => l.label)).toEqual(["Mexico", "India"]);
  });
});

describe("bulletin wording", () => {
  it("files_the_official_link_under_the_fiscal_year", () => {
    expect(officialBulletinUrl("2026-10")).toContain("/visa-bulletin/2027/visa-bulletin-for-october-2026.html");
    expect(officialBulletinUrl("2027-01")).toContain("/visa-bulletin/2027/visa-bulletin-for-january-2027.html");
  });

  it("measures_a_year_by_the_calendar_even_when_a_month_is_missing", () => {
    const points = series("2025-01", Array.from({ length: 14 }, (_, i) => `20${10 + i}-01-01`)).filter((p) => p.bulletin !== "2025-08");
    // Feb 2025 (2011) to Feb 2026 (2023).
    expect(moveOver(points, 12)).toEqual({ text: "12 yr", direction: "up" });
    expect(spanText(-425)).toBe("14 mo");
  });
});

describe("prerendered bulletin pages", () => {
  const row = (bulletin: string, country: string, date: string) => ({ bulletin, chart: "final_action", kind: "employment", category: "EB2", country, status: "date", date });
  const { pages } = prerenderBulletin([row("2026-12", "CN", "2021-10-01"), row("2027-01", "CN", "2022-04-01"), row("2027-01", "IN", "2014-03-01")], {});

  it("gives_each_page_its_own_title_and_its_own_numbers", () => {
    expect(new Set(pages.map((p) => p.title)).size).toBe(pages.length);
    const china = pages.find((p) => p.path === "bulletin/eb-2-china/")!;
    expect(china.title).toBe("EB-2 China priority date: January 2027 cutoff and history since 2026");
    expect(china.description).toContain("final action date Apr 1, 2022");
    expect(china.body).toContain("<h1 class=\"t-display\">EB-2 China</h1>");
    expect(china.body).toContain("Apr 1, 2022");
    expect(china.body).toContain('href="/bulletin/eb-2-india/"');
  });

  it("still_renders_a_page_for_a_line_with_no_rows", () => {
    expect(pages.find((p) => p.path === "bulletin/f4-mexico/")!.body).toContain("no F4 line");
  });
});
