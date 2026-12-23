// Words for the "Your place in line" card, from the numbers the server sends.
// Pure, so every headline case can be pinned by a test.

import { monthIndex } from "../../../shared/dates";
import { formatMonth } from "../../../shared/predict";
import type { PersonPrediction } from "../../lib/types";

export type Headline =
  | { kind: "current"; title: string; sub: string }
  | { kind: "eta"; title: string; sub: string }
  | { kind: "stalled"; title: string; sub: string }
  | { kind: "unknown"; title: string; sub: string };

/** Whole months from `today`'s month to a bulletin month, never below 1. */
export function monthsAhead(month: string, today: Date): number {
  const now = today.getUTCFullYear() * 12 + today.getUTCMonth();
  return Math.max(1, monthIndex(month) - now);
}

const unit = (n: number) => (n === 1 ? "month" : "months");

/** A wait counted in months up to two years, and in years once months stop meaning anything. */
function waitText(low: number, high: number | null): string {
  const years = low >= 12 && (high ?? low) >= 24;
  const [from, to] = years ? [Math.round(low / 12), high === null ? null : Math.round(high / 12)] : [low, high];
  const word = (n: number) => (years ? (n === 1 ? "year" : "years") : unit(n));
  if (to === null) return `${from}+ ${word(from)} to go`;
  if (to <= from) return `About ${from} ${word(from)} to go`;
  return `About ${from}–${to} ${word(to)} to go`;
}

export function headlineFor(prediction: PersonPrediction, today: Date = new Date()): Headline {
  if (prediction.isCurrent) return { kind: "current", title: "Your date is current", sub: "A decision can come once USCIS finishes its review." };

  const { eta } = prediction;
  if (eta) {
    const low = monthsAhead(eta.optimistic, today);
    const high = eta.conservative ? monthsAhead(eta.conservative, today) : null;
    return { kind: "eta", title: waitText(low, high), sub: `most likely ${formatMonth(eta.likely)}` };
  }

  if (prediction.etaReason === "insufficient_data") {
    return { kind: "unknown", title: "Not enough history yet", sub: prediction.etaNote ?? "Check back after a few more bulletins." };
  }
  return { kind: "stalled", title: "Not moving right now", sub: prediction.etaNote ?? "The cutoff has not advanced recently." };
}

export type DeltaView = { text: string; direction: "up" | "down" | "flat"; tone: "success" | "warning" | "muted" };

const MINUS = "−";

function magnitude(days: number): string {
  const abs = Math.abs(days);
  if (abs >= 60) {
    const months = Math.round(abs / 30.4375);
    return `${months} ${unit(months)}`;
  }
  return `${abs} ${abs === 1 ? "day" : "days"}`;
}

/** "+45 days" up in success, "−3 months" down in warning, "No change" flat. */
export function deltaFor(since: PersonPrediction["sinceLastBulletin"]["finalAction"]): DeltaView | null {
  if (!since) return null;
  switch (since.direction) {
    case "unchanged":
      return { text: "No change", direction: "flat", tone: "muted" };
    case "became_current":
      return { text: "Became current", direction: "up", tone: "success" };
    case "became_unavailable":
      return { text: "Became unavailable", direction: "down", tone: "warning" };
    case "advanced":
      return { text: since.deltaDays === null ? "Advanced" : `+${magnitude(since.deltaDays)}`, direction: "up", tone: "success" };
    case "retrogressed":
      return { text: since.deltaDays === null ? "Retrogressed" : `${MINUS}${magnitude(since.deltaDays)}`, direction: "down", tone: "warning" };
    default:
      return null;
  }
}

export const CONFIDENCE_LABEL = { low: "Low confidence", medium: "Medium confidence", high: "High confidence" } as const;
