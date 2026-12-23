import { describe, expect, it } from "vitest";
import { archiveData, archiveSeries, BULLETIN_CATEGORIES, BULLETIN_PAGES, buildBulletinArchive, fiscalYears, pageFromSlug, pageSlug } from "../shared/bulletinArchive.js";
import { monthFromIndex, monthIndex } from "../shared/dates.js";
import { predictForPerson, selectSeries, type BulletinRow, type Chart } from "../shared/predict.js";

/** Consecutive bulletins from `first`; "C" current, "U" unavailable, "" no row that month. */
function rows(first: string, values: string[], over: Partial<BulletinRow> = {}): BulletinRow[] {
  return values.flatMap((value, i) =>
    value === ""
      ? []
      : [
          {
            bulletin: monthFromIndex(monthIndex(first) + i),
            chart: "final_action" as Chart,
            kind: "employment",
            category: "EB2",
            country: "CN",
            status: value === "C" ? ("current" as const) : value === "U" ? ("unavailable" as const) : ("date" as const),
            date: value === "C" || value === "U" ? null : value,
            ...over,
          },
        ],
  );
}

const CHINA = rows("2025-08", ["2021-01-01", "2021-01-01", "2021-04-01", "U", "", "2021-04-01", "C"]);

describe("bulletin archive", () => {
  it("gives_back_every_month_it_was_built_from_gaps_included", () => {
    const archive = buildBulletinArchive({ rows: CHINA, uscisChart: {} })!;
    expect(archive).toMatchObject({ first: "2025-08", last: "2026-02" });
    expect(archiveSeries(archive, "final_action", "EB2", "CN")).toEqual(selectSeries(CHINA, "final_action", "EB2", "CN"));
    expect(archiveSeries(archive, "dates_for_filing", "EB2", "CN")).toEqual([]);
  });

  it("does_not_stretch_a_line_that_stopped_to_the_newest_bulletin", () => {
    // Regression guarded: a stored change point runs until the next one, so a line
    // the bulletin dropped would read as still open today.
    const stopped = rows("2025-08", ["2021-01-01"], { country: "IN" });
    const archive = buildBulletinArchive({ rows: [...CHINA, ...stopped], uscisChart: {} })!;
    expect(archiveSeries(archive, "final_action", "EB2", "IN").map((p) => p.bulletin)).toEqual(["2025-08"]);
  });

  it("reads_eb5_from_the_row_the_bulletin_prints_today", () => {
    const eb5 = rows("2026-01", ["2017-01-01"], { category: "EB5_UNRESERVED_I5_R5" });
    const archive = buildBulletinArchive({ rows: eb5, uscisChart: {} })!;
    expect(archiveSeries(archive, "final_action", "EB5", "CN")).toHaveLength(1);
  });

  it("predicts_the_same_as_the_full_dataset", () => {
    const steady = rows("2024-01", Array.from({ length: 30 }, (_, i) => `20${15 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}-01`));
    const data = { rows: steady, uscisChart: { "2026-06": { employment: "dates_for_filing" as Chart, family: null } } };
    const profile = { category: "EB2", chargeability: "CN", priorityDate: "2019-01-01" };
    const eb2 = BULLETIN_CATEGORIES.find((c) => c.code === "EB2")!;
    const fromArchive = predictForPerson(profile, archiveData(buildBulletinArchive(data)!, eb2, "CN"), "2026-06-01");
    expect(fromArchive).toEqual(predictForPerson(profile, data, "2026-06-01"));
    expect(fromArchive.eta).not.toBeNull();
  });

  it("is_null_before_the_first_sync", () => {
    expect(buildBulletinArchive({ rows: [], uscisChart: {} })).toBeNull();
  });
});

describe("fiscal years", () => {
  it("counts_the_october_jump_in_the_year_it_opens_and_flags_setbacks", () => {
    // Aug and Sep 2025 close FY 2025; Oct 2025 opens FY 2026 with a jump, then a step back.
    const series = selectSeries(rows("2025-08", ["2021-01-01", "2021-01-31", "2021-05-01", "2021-04-01"]), "final_action", "EB2", "CN");
    expect(fiscalYears(series)).toMatchObject([
      { year: 2026, movedDays: 60, setbacks: 1 },
      { year: 2025, movedDays: 30, setbacks: 0 },
    ]);
  });

  it("does_not_invent_a_distance_when_an_end_is_not_a_date", () => {
    const series = selectSeries(rows("2025-08", ["C", "2021-01-31"]), "final_action", "EB2", "CN");
    expect(fiscalYears(series)).toMatchObject([{ movedDays: null, setbacks: 1 }]);
  });
});

describe("bulletin addresses", () => {
  it("gives_every_page_an_address_of_its_own_that_leads_back_to_it", () => {
    // "eb-3-other-workers-china" and "eb-3-china" must not collide.
    expect(new Set(BULLETIN_PAGES.map(pageSlug)).size).toBe(BULLETIN_PAGES.length);
    for (const page of BULLETIN_PAGES) expect(pageFromSlug(pageSlug(page))).toEqual(page);
    expect(pageFromSlug("eb-9-atlantis")).toEqual({ kind: "all" });
  });
});
