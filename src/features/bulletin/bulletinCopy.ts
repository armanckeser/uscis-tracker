// Words for the bulletin pages. Pure, and shared with the prerender step, so the
// title a search result shows is the title the page opens with.

import { BULLETIN_CATEGORIES, archiveSeries, type BulletinArchive, type BulletinPage } from "../../../shared/bulletinArchive";
import { monthFromIndex, monthIndex } from "../../../shared/dates";
import { compareLastTwo, formatDay, type Chart, type CutoffPoint, type SinceLastBulletin } from "../../../shared/predict";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "January 2027" */
export function monthName(bulletin: string): string {
  const [year, month] = bulletin.split("-").map(Number);
  return `${MONTHS[month - 1]} ${year}`;
}

/** The State Department files each bulletin under its fiscal year, which starts in October. */
export function officialBulletinUrl(bulletin: string): string {
  const [year, month] = bulletin.split("-").map(Number);
  const fiscalYear = month >= 10 ? year + 1 : year;
  return `https://travel.state.gov/content/travel/en/legal/visa-law0/visa-bulletin/${fiscalYear}/visa-bulletin-for-${MONTHS[month - 1].toLowerCase()}-${year}.html`;
}

export const CHART_COPY: Record<Chart, { name: string; long: string; meaning: string }> = {
  final_action: { name: "Final action", long: "Final action date", meaning: "A green card can be approved for priority dates before the cutoff." },
  dates_for_filing: { name: "Dates for filing", long: "Date for filing", meaning: "In months USCIS accepts this chart, you can file once your priority date is before the cutoff." },
};

export function cutoffText(point: Pick<CutoffPoint, "status" | "date"> | null | undefined): string {
  if (!point) return "No data";
  if (point.status === "current") return "Current";
  if (point.status === "unavailable") return "Unavailable";
  return point.date ? formatDay(point.date) : "No data";
}

/** "12 days", "8 mo", "3 yr 2 mo". Always positive; the sign is the caller's. */
export function spanText(days: number): string {
  const abs = Math.abs(days);
  if (abs < 60) return `${abs} ${abs === 1 ? "day" : "days"}`;
  const months = Math.round(abs / 30.4375);
  if (months < 24) return `${months} mo`;
  const rest = months % 12;
  return rest ? `${Math.floor(months / 12)} yr ${rest} mo` : `${months / 12} yr`;
}

export type Move = { text: string; direction: "up" | "down" };

/** How a cutoff moved between two bulletins, or null when it did not. */
export function moveFor(since: SinceLastBulletin | null): Move | null {
  if (!since || since.direction === "unchanged") return null;
  if (since.direction === "became_current") return { text: "Now current", direction: "up" };
  if (since.direction === "became_unavailable") return { text: "Now closed", direction: "down" };
  const direction = since.direction === "advanced" ? "up" : "down";
  if (since.deltaDays === null) return { text: direction === "up" ? "Reopened" : "Cutoff set", direction };
  return { text: spanText(since.deltaDays), direction };
}

/** The move from the bulletin `months` ago to the newest one. */
export function moveOver(points: CutoffPoint[], months: number): Move | null {
  const last = points.at(-1);
  const then = last && points.find((p) => p.bulletin === monthFromIndex(monthIndex(last.bulletin) - months));
  return then ? moveFor(compareLastTwo([then, last])) : null;
}

export function pageHeading(page: BulletinPage): string {
  if (page.kind === "all") return "Visa bulletin";
  if (page.kind === "country") return page.country.name;
  return page.country.code === "ROW" ? `${page.category.name}, all other countries` : `${page.category.name} ${page.country.name}`;
}

/** The browser title and search description of a bulletin page. */
export function pageMeta(page: BulletinPage, archive: BulletinArchive): { title: string; description: string } {
  const month = monthName(archive.last);
  const since = archive.first.slice(0, 4);
  if (page.kind === "all") {
    return {
      title: `${month} visa bulletin: every priority date cutoff, with history since ${since}`,
      description: `Final action dates and dates for filing in the ${month} visa bulletin for EB-1 to EB-5 and F1 to F4, what moved since last month, and a chart of every cutoff since ${since}.`,
    };
  }
  if (page.kind === "country") {
    const cutoffs = BULLETIN_CATEGORIES.filter((c) => ["EB1", "EB2", "EB3", "F2A"].includes(c.code))
      .map((c) => `${c.name} ${cutoffText(archiveSeries(archive, "final_action", c.code, page.country.code).at(-1))}`)
      .join(", ");
    return {
      title: `${pageHeading(page)}: visa bulletin priority dates, ${month}, and history since ${since}`,
      description: `${month} final action dates for ${page.country.name}: ${cutoffs}. See how each category has moved since ${since}.`,
    };
  }
  const fad = archiveSeries(archive, "final_action", page.category.code, page.country.code);
  const dff = archiveSeries(archive, "dates_for_filing", page.category.code, page.country.code).at(-1);
  const from = fad[0]?.bulletin.slice(0, 4) ?? since;
  return {
    title: `${pageHeading(page)} priority date: ${month} cutoff and history since ${from}`,
    description: `${pageHeading(page)} in the ${month} visa bulletin: final action date ${cutoffText(fad.at(-1))}, date for filing ${cutoffText(dff)}. Chart and table of every monthly cutoff since ${from}.`,
  };
}
