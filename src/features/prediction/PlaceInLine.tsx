import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { ArrowDown, ArrowRight, ArrowUp, ChevronRight } from "lucide-react";
import { BULLETIN_CATEGORIES, BULLETIN_COUNTRIES, columnFor, pageSlug } from "../../../shared/bulletinArchive";
import { formatDay, formatMonth } from "../../../shared/predict";
import { Link } from "../../components/Link";
import { getBulletinHistory } from "../../lib/api";
import type { BulletinHistory, PersonPrediction, PersonRecord } from "../../lib/types";
import { countryName } from "../../lib/uscisCopy";
import { CONFIDENCE_LABEL, deltaFor, headlineFor } from "./predictionCopy";
import { spanText } from "../bulletin/bulletinCopy";
import { PriorityChart } from "./PriorityChart";

const MISSING_NAMES: Record<string, string> = { category: "category", chargeability: "country", priorityDate: "priority date" };

/** "a category, country and priority date" */
function missingText(missing: string[]): string {
  const names = missing.map((field) => MISSING_NAMES[field] ?? field);
  return `a ${names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]}`;
}

/** The card that answers "where am I in line?" for one person. */
export function PlaceInLine({
  person,
  people,
  hasFiled,
  onEditProfile,
}: {
  person: PersonRecord;
  people: PersonRecord[];
  /** An I-485 is already in, so whether they could file this month is old news. */
  hasFiled: boolean;
  onEditProfile: () => void;
}) {
  const { profile, prediction } = person;

  if (prediction.status === "needs_profile") {
    return (
      <button type="button" className="setup-card pressable" onClick={onEditProfile}>
        <span>
          <strong>Place in line</strong>
          <span className="muted">Add {missingText(prediction.missing)} to see predictions</span>
        </span>
        <ArrowRight size={18} aria-hidden="true" />
      </button>
    );
  }

  if (prediction.status === "no_queue" || prediction.status === "no_data") {
    return (
      <section className="card place-card" aria-labelledby={`place-${person.id}`}>
        <PlaceHeader id={person.id} />
        <p className="place-note">{prediction.explanation}</p>
      </section>
    );
  }

  const principal = profile.principalPersonId ? people.find((p) => p.id === profile.principalPersonId) : undefined;
  if (principal && sameLine(prediction, principal.prediction)) {
    return (
      <section className="card place-same">
        <h3>Same place in line as {principal.name}</h3>
        <p className="muted">{headlineFor(prediction).title}</p>
      </section>
    );
  }

  return <PlaceCard person={person} principalName={principal?.name ?? null} hasFiled={hasFiled} />;
}

/** One queue, one date: a second full card would only repeat the first. */
function sameLine(a: PersonPrediction, b: PersonPrediction): boolean {
  return b.status === "ok" && a.category === b.category && a.chargeability === b.chargeability && a.priorityDate === b.priorityDate;
}

/** The card's label, and the line it is about, which opens that line's full history. */
function PlaceHeader({ id, prediction }: { id: string; prediction?: PersonPrediction }) {
  const category = BULLETIN_CATEGORIES.find((c) => c.code === prediction?.category);
  const country = BULLETIN_COUNTRIES.find((c) => c.code === columnFor(prediction?.chargeability ?? null));
  return (
    <div className="place-head">
      <h3 id={`place-${id}`} className="label">
        Place in line
      </h3>
      {category && country && (
        <Link className="place-line" to="bulletin" slug={pageSlug({ kind: "line", category, country })}>
          {category.name} · {countryName(prediction!.chargeability)}
          <ChevronRight size={14} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

function useHistory(category: string | null, chargeability: string | null, latestBulletin: string | null) {
  const [history, setHistory] = useState<BulletinHistory | null>(null);
  useEffect(() => {
    if (!category || !chargeability) return;
    let cancelled = false;
    getBulletinHistory(category, chargeability)
      .then((data) => {
        if (!cancelled) setHistory(data);
      })
      .catch(() => {
        if (!cancelled) setHistory(null);
      });
    return () => {
      cancelled = true;
    };
  }, [category, chargeability, latestBulletin]);
  return history;
}

function cutoffText(point: { status: "date" | "current" | "unavailable"; date: string | null } | null | undefined): string {
  if (!point) return "Unknown";
  if (point.status === "current") return "Current";
  if (point.status === "unavailable") return "Unavailable";
  return point.date ? formatDay(point.date) : "Unknown";
}

function Fact({ label, note, children }: { label: string; note?: ReactNode; children: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {children}
        {note && <span className="fact-note">{note}</span>}
      </dd>
    </div>
  );
}

function PlaceCard({ person, principalName, hasFiled }: { person: PersonRecord; principalName: string | null; hasFiled: boolean }) {
  const { profile, prediction } = person;
  const { eta, gapDays } = prediction;
  const history = useHistory(prediction.category, prediction.chargeability, prediction.latestBulletin);
  const headline = headlineFor(prediction);
  const delta = deltaFor(prediction.sinceLastBulletin.finalAction);
  const setbacks = prediction.movement.find((w) => w.months === 24)?.retrogressions ?? 0;

  return (
    <section className="card place-card" aria-labelledby={`place-${person.id}`}>
      <PlaceHeader id={person.id} prediction={prediction} />

      <div className={`place-headline place-${headline.kind}`}>
        <p className="t-display">{headline.title}</p>
        {headline.kind === "eta" ? (
          <p className="place-sub">
            most likely <strong>{headline.sub.replace(/^most likely /, "")}</strong>
          </p>
        ) : (
          <p className="place-sub">{headline.sub}</p>
        )}
      </div>

      {history && prediction.priorityDate && (
        <PriorityChart
          history={history}
          priorityDate={prediction.priorityDate}
          prediction={prediction}
          drawKey={`${prediction.category}|${prediction.chargeability}`}
        />
      )}

      <dl className="facts">
        <Fact label="Priority date" note={profile.inherited.priorityDate && principalName ? `from ${principalName}` : null}>
          {prediction.priorityDate ? formatDay(prediction.priorityDate) : "Not set"}
        </Fact>
        <Fact label="Final action cutoff" note={gapDays !== null && gapDays > 0 ? `${spanText(gapDays)} before yours` : null}>
          {cutoffText(prediction.current.finalAction)}
        </Fact>
        {delta && prediction.latestBulletin && (
          <Fact label={`${formatMonth(prediction.latestBulletin)} bulletin`}>
            <span className={`move tone-${delta.tone}`}>
              {delta.direction === "up" && <ArrowUp size={16} aria-hidden="true" />}
              {delta.direction === "down" && <ArrowDown size={16} aria-hidden="true" />}
              {delta.text}
            </span>
          </Fact>
        )}
        {eta && (
          <Fact label="Pace over two years" note={setbacks > 0 ? `${setbacks} step${setbacks === 1 ? "" : "s"} back` : null}>
            {Math.round(eta.basis.daysPerMonth.median)} days a month
          </Fact>
        )}
      </dl>

      {!hasFiled && prediction.chartInUse === "dates_for_filing" && prediction.chartSource === "uscis" && !prediction.isCurrent && (
        <p className="place-note">
          {prediction.canFile
            ? "Your date is early enough to file this month: USCIS is using dates for filing."
            : `You can file once dates for filing pass yours. This month they reach ${cutoffText(prediction.current.datesForFiling)}.`}
        </p>
      )}

      {eta && prediction.confidence && <p className="label muted">{CONFIDENCE_LABEL[prediction.confidence]}. Estimated from past bulletins.</p>}
    </section>
  );
}
