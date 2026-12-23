import { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "../../components/Link";
import {
  archiveData,
  archiveSeries,
  BULLETIN_COUNTRIES,
  columnFor,
  fiscalYears,
  pageSlug,
  type BulletinArchive,
  type BulletinCategory,
  type BulletinCountry,
} from "../../../shared/bulletinArchive";
import { compareLastTwo, formatDay, formatMonth, predictForPerson, type Chart } from "../../../shared/predict";
import type { PersonRecord } from "../../lib/types";
import { headlineFor } from "../prediction/predictionCopy";
import { CHART_COPY, cutoffText, monthName, moveFor, moveOver, pageHeading, spanText } from "./bulletinCopy";
import { MoveMark } from "./MoveMark";
import { HistoryChart } from "./HistoryChart";

const EARLIEST = "1980-01-01";

const RANGES = [
  { months: 36, label: "3Y" },
  { months: 60, label: "5Y" },
  { months: 12 * 100, label: "All" },
];

/** One category in one country: where the cutoff is, how it got there, and what that means for a priority date. */
export function LinePage({
  archive,
  chart,
  category,
  country,
  people,
  priorityDate,
  onPriorityDate,
}: {
  archive: BulletinArchive;
  chart: Chart;
  category: BulletinCategory;
  country: BulletinCountry;
  people: PersonRecord[];
  priorityDate: string;
  onPriorityDate: (date: string) => void;
}) {
  const [months, setMonths] = useState(RANGES[2].months);
  const [month, setMonth] = useState<string | null>(null);

  const series = useMemo(
    () => BULLETIN_COUNTRIES.map((c) => ({ code: c.code, label: c.short, points: archiveSeries(archive, chart, category.code, c.code) })),
    [archive, chart, category.code],
  );
  const points = series.find((s) => s.code === country.code)!.points;
  const latest = points.at(-1);
  const since = moveFor(compareLastTwo(points));
  const person = people.find(({ profile: { effective } }) => effective.priorityDate && effective.category === category.code && columnFor(effective.chargeability) === country.code);
  const typed = priorityDate || person?.profile.effective.priorityDate || "";
  // A year half typed into the field reads as the year 2 or 20.
  const date = typed >= EARLIEST && typed <= `${archive.last}-31` ? typed : null;
  const span = Math.min(months, points.length);

  if (!latest) return <p className="card muted">The bulletin has no {category.name} line for this country.</p>;

  return (
    <>
      <section className="card line-card" aria-labelledby="line-cutoff">
        <div className="line-hero">
          <div>
            <h2 className="label" id="line-cutoff">
              {CHART_COPY[chart].long}, {monthName(archive.last)}
            </h2>
            <p className="line-now">
              <strong className="t-display">{cutoffText(latest)}</strong>
              {since ? <MoveMark move={since} /> : <span className="move muted">Same as last month</span>}
            </p>
          </div>
          <div className="switch switch-small" role="group" aria-label="Years shown">
            {RANGES.map((range) => (
              <button key={range.label} type="button" aria-pressed={months === range.months} onClick={() => setMonths(range.months)}>
                {range.label}
              </button>
            ))}
          </div>
        </div>

        <HistoryChart
          series={series}
          selected={country.code}
          last={archive.last}
          months={span}
          month={month}
          onMonth={setMonth}
          priorityDate={date}
          label={`${pageHeading({ kind: "line", category, country })} cutoff by bulletin, ${formatMonth(points[points.length - span].bulletin)} to ${formatMonth(archive.last)}`}
        />

        <table className="country-table">
          <thead>
            <tr className="label">
              <th scope="col">Country</th>
              <th scope="col">{formatMonth(month ?? archive.last)}</th>
              <th scope="col">Past year</th>
            </tr>
          </thead>
          <tbody>
            {series.map((line) => {
              const other = BULLETIN_COUNTRIES.find((c) => c.code === line.code)!;
              const at = month ? line.points.find((p) => p.bulletin === month) : line.points.at(-1);
              const move = moveOver(month ? line.points.filter((p) => p.bulletin <= month) : line.points, 12);
              return (
                <tr key={line.code} data-selected={line.code === country.code || undefined}>
                  <th scope="row">
                    <Link to="bulletin" slug={pageSlug({ kind: "line", category, country: other })} keepScroll aria-current={line.code === country.code ? "page" : undefined}>
                      {other.name}
                    </Link>
                  </th>
                  <td>{cutoffText(at)}</td>
                  <td>{move ? <MoveMark move={move} quiet /> : <span className="move muted">No change</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <YourDate archive={archive} category={category} country={country} typed={typed} date={date} name={!priorityDate && person ? person.name : null} onDate={onPriorityDate} />

      <section className="card" aria-labelledby="line-years">
        <h2 className="t-title" id="line-years">
          By fiscal year
        </h2>
        <table className="year-table">
          <thead>
            <tr className="label">
              <th scope="col">Oct to Sep</th>
              <th scope="col">Ended at</th>
              <th scope="col">Moved</th>
            </tr>
          </thead>
          <tbody>
            {fiscalYears(points).map((year) => (
              <tr key={year.year}>
                <th scope="row">
                  {year.year}
                  {year.end.bulletin === archive.last && !archive.last.endsWith("-09") && <span className="muted"> so far</span>}
                </th>
                <td>{cutoffText(year.end)}</td>
                <td>
                  {year.movedDays === null ? (
                    <span className="muted">–</span>
                  ) : year.movedDays === 0 ? (
                    <span className="muted">0 days</span>
                  ) : (
                    <MoveMark move={{ text: spanText(year.movedDays), direction: year.movedDays > 0 ? "up" : "down" }} quiet />
                  )}
                  {year.setbacks > 0 && <span className="setbacks muted">went back {["once", "twice"][year.setbacks - 1] ?? `${year.setbacks} times`}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <EveryMonth archive={archive} category={category} country={country} />
      </section>
    </>
  );
}

/** Type a priority date, read where it stands. The same estimate a tracked case gets. */
function YourDate({
  archive,
  category,
  country,
  typed,
  date,
  name,
  onDate,
}: {
  archive: BulletinArchive;
  category: BulletinCategory;
  country: BulletinCountry;
  typed: string;
  date: string | null;
  /** Whose date this is, when it came from a tracked person rather than the field. */
  name: string | null;
  onDate: (date: string) => void;
}) {
  const prediction = useMemo(
    () =>
      date
        ? predictForPerson(
            { category: category.code, chargeability: country.code, priorityDate: date },
            archiveData(archive, category, country.code),
            new Date(),
          )
        : null,
    [archive, category, country.code, date],
  );
  const headline = prediction?.status === "ok" ? headlineFor(prediction) : null;

  return (
    <section className="card your-date" aria-label="Your priority date">
      <label className="field">
        <span>{name ? `${name}'s priority date` : "Your priority date"}</span>
        <input type="date" value={typed} min={EARLIEST} max={`${archive.last}-28`} onChange={(event) => onDate(event.target.value)} />
      </label>
      {date && headline && prediction && (
        <div className="your-date-answer" aria-live="polite">
          <p className={`t-title ${headline.kind === "current" ? "tone-success" : ""}`}>{headline.title}</p>
          <p className="muted">
            {headline.kind === "current"
              ? `${formatDay(date)} is before the final action date.`
              : `${headline.sub ? `${headline.sub.charAt(0).toUpperCase()}${headline.sub.slice(1).replace(/\.$/, "")}. ` : ""}${prediction.gapDays ? `The final action date is ${spanText(prediction.gapDays)} short.` : ""}`}
          </p>
        </div>
      )}
      {!name && (
        <Link to="home" className="text-button">
          Track your case <ArrowRight size={16} aria-hidden="true" />
        </Link>
      )}
    </section>
  );
}

function EveryMonth({ archive, category, country }: { archive: BulletinArchive; category: BulletinCategory; country: BulletinCountry }) {
  const fad = archiveSeries(archive, "final_action", category.code, country.code);
  const dff = new Map(archiveSeries(archive, "dates_for_filing", category.code, country.code).map((p) => [p.bulletin, p]));
  return (
    <details className="disclosure">
      <summary>Every bulletin since {formatMonth(fad[0]?.bulletin ?? archive.first)}</summary>
      <table className="year-table">
        <thead>
          <tr className="label">
            <th scope="col">Bulletin</th>
            <th scope="col">Final action</th>
            <th scope="col">Dates for filing</th>
          </tr>
        </thead>
        <tbody>
          {[...fad].reverse().map((point) => (
            <tr key={point.bulletin}>
              <th scope="row">{formatMonth(point.bulletin)}</th>
              <td>{cutoffText(point)}</td>
              <td>{cutoffText(dff.get(point.bulletin))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
