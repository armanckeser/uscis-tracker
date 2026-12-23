import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "../../components/Link";
import { EmptyState } from "../../components/EmptyState";
import { LoadingState } from "../../components/LoadingState";
import {
  archiveSeries,
  BULLETIN_CATEGORIES,
  BULLETIN_COUNTRIES,
  columnFor,
  pageFromSlug,
  pageSlug,
  type BulletinArchive,
  type BulletinCountry,
} from "../../../shared/bulletinArchive";
import { compareLastTwo, type Chart } from "../../../shared/predict";
import type { PersonRecord } from "../../lib/types";
import { CHART_COPY, cutoffText, monthName, moveFor, moveOver, officialBulletinUrl, pageHeading } from "./bulletinCopy";
import { MoveMark } from "./MoveMark";
import { LinePage } from "./LinePage";
import { Sparkline } from "./HistoryChart";

const KINDS = [
  { kind: "employment", name: "Employment" },
  { kind: "family", name: "Family" },
] as const;

/** The public visa bulletin: this month's cutoffs, one country, or one line's whole history. */
export function BulletinView({ slug, archive, failed, people }: { slug: string; archive: BulletinArchive | null; failed: boolean; people: PersonRecord[] }) {
  const [chart, setChart] = useState<Chart>("final_action");
  const [priorityDate, setPriorityDate] = useState("");

  if (!archive) {
    return failed ? <EmptyState title="The visa bulletin didn't load" body="Check your connection, then reload the page." /> : <LoadingState />;
  }

  const page = pageFromSlug(slug);
  return (
    <div className="view-stack bulletin">
      <header className="bulletin-head">
        {page.kind !== "all" && (
          <nav className="crumbs label" aria-label="Breadcrumb">
            <Link to="bulletin">Visa bulletin</Link>
            {page.kind === "line" && (
              <Link to="bulletin" slug={page.country.slug}>
                {page.country.name}
              </Link>
            )}
          </nav>
        )}
        <h1 className="t-display">{page.kind === "all" ? `${monthName(archive.last)} visa bulletin` : pageHeading(page)}</h1>
        <ChartSwitch chart={chart} onChange={setChart} inUse={archive.uscisChart} />
      </header>

      {page.kind === "all" && <Overview archive={archive} chart={chart} people={people} />}
      {page.kind === "country" && <CountryLines archive={archive} chart={chart} country={page.country} />}
      {page.kind === "line" && (
        <LinePage
          archive={archive}
          chart={chart}
          category={page.category}
          country={page.country}
          people={people}
          priorityDate={priorityDate}
          onPriorityDate={setPriorityDate}
        />
      )}

      <p className="label muted">
        <a className="inline-link" href={officialBulletinUrl(archive.last)} target="_blank" rel="noopener">
          Official {monthName(archive.last)} bulletin <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      </p>
    </div>
  );
}

function ChartSwitch({ chart, onChange, inUse }: { chart: Chart; onChange: (chart: Chart) => void; inUse: BulletinArchive["uscisChart"] }) {
  const accepting = KINDS.filter(({ kind }) => inUse[kind] === "dates_for_filing").map(({ name }) => name.toLowerCase());
  return (
    <div className="chart-switch">
      <div className="switch" role="group" aria-label="Which chart">
        {(Object.keys(CHART_COPY) as Chart[]).map((id) => (
          <button key={id} type="button" aria-pressed={chart === id} onClick={() => onChange(id)}>
            {CHART_COPY[id].name}
          </button>
        ))}
      </div>
      <p className="muted">
        {CHART_COPY[chart].meaning}
        {chart === "dates_for_filing" && accepting.length > 0 && ` This month it does, for ${accepting.join(" and ")}.`}
      </p>
    </div>
  );
}

/** Whole bulletin on one screen. A cell only says how it moved when it moved. */
function Overview({ archive, chart, people }: { archive: BulletinArchive; chart: Chart; people: PersonRecord[] }) {
  const owners = (category: string, country: string) =>
    people.filter((p) => p.profile.effective.category === category && p.profile.effective.chargeability && columnFor(p.profile.effective.chargeability) === country).map((p) => p.name);
  return KINDS.map(({ kind, name }) => (
    <section className="card bulletin-card" key={kind} aria-labelledby={`bulletin-${kind}`}>
      <h2 className="bulletin-kind" id={`bulletin-${kind}`}>
        {name}
      </h2>
      <table className="bulletin-table">
        <thead>
          <tr>
            <th scope="col">
              <span className="sr-only">Category</span>
            </th>
            {BULLETIN_COUNTRIES.map((country) => (
              <th scope="col" key={country.code}>
                <Link to="bulletin" slug={country.slug} aria-label={country.name}>
                  {country.short}
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {BULLETIN_CATEGORIES.filter((category) => category.kind === kind).map((category) => (
            <tr key={category.code}>
              <th scope="row">
                {category.name}
                <span className="bulletin-about">{category.about}</span>
              </th>
              {BULLETIN_COUNTRIES.map((country) => {
                const points = archiveSeries(archive, chart, category.code, country.code);
                const move = moveFor(compareLastTwo(points));
                const point = points.at(-1);
                const mine = owners(category.code, country.code);
                return (
                  <td key={country.code}>
                    <Link
                      to="bulletin"
                      slug={pageSlug({ kind: "line", category, country })}
                      className={`cutoff-cell ${point?.status === "date" ? "" : "is-open"} ${mine.length ? "is-mine" : ""}`}
                    >
                      <span>{cutoffText(point)}</span>
                      {move && <MoveMark move={move} />}
                      {mine.length > 0 && <span className="mine">{mine.join(", ")}</span>}
                    </Link>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  ));
}

/** One country down the page: every category's recent shape and how far it came in a year. */
function CountryLines({ archive, chart, country }: { archive: BulletinArchive; chart: Chart; country: BulletinCountry }) {
  return (
    <>
      <nav className="chips" aria-label="Country">
        {BULLETIN_COUNTRIES.map((other) => (
          <Link key={other.code} to="bulletin" slug={other.slug} keepScroll className="chip-link" aria-current={other.code === country.code ? "page" : undefined}>
            {other.name}
          </Link>
        ))}
      </nav>
      {KINDS.map(({ kind, name }) => (
        <section className="card bulletin-card" key={kind} aria-labelledby={`country-${kind}`}>
          <div className="line-list-head label">
            <h2 id={`country-${kind}`}>{name}</h2>
            <span>5 years</span>
            <span>Cutoff, past year</span>
          </div>
          <ul className="line-list">
            {BULLETIN_CATEGORIES.filter((category) => category.kind === kind).map((category) => {
              const points = archiveSeries(archive, chart, category.code, country.code);
              const move = moveOver(points, 12);
              return (
                <li key={category.code}>
                  <Link to="bulletin" slug={pageSlug({ kind: "line", category, country })} className="line-row">
                    <span className="line-name">
                      <strong>{category.name}</strong>
                      <span className="muted">{category.about}</span>
                    </span>
                    <Sparkline series={{ code: country.code, label: "", points }} last={archive.last} months={60} />
                    <span className="line-cutoff">
                      <strong>{cutoffText(points.at(-1))}</strong>
                      {move ? <MoveMark move={move} quiet /> : <span className="move muted">No change</span>}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}
