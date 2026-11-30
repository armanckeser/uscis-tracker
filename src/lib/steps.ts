// The steps a case still has ahead of it, so the card answers "what happens next"
// for the whole path, not only the next stage.

import type { CaseSummary } from "./types";

export type Step = { label: string };

type PathStep = Step & { tags: string[] };

const BEFORE_DECISION: PathStep[] = [
  { label: "Application filed", tags: ["filed"] },
  { label: "Biometrics", tags: ["biometrics"] },
  { label: "Officer review", tags: ["review", "transferred", "rfe", "rfe_response", "noid"] },
];

const INTERVIEW: PathStep = { label: "Interview?", tags: ["interview"] };

const AFTER_DECISION: PathStep[] = [
  { label: "Approved", tags: ["approved", "denied"] },
  { label: "Card ordered", tags: ["card_produced"] },
  { label: "Mailed", tags: ["card_mailed", "card_picked_up"] },
  { label: "Delivered", tags: ["card_delivered"] },
];

function pathFor(formType: string | null): PathStep[] {
  const interview = /485/.test(formType ?? "") ? [INTERVIEW] : [];
  return [...BEFORE_DECISION, ...interview, ...AFTER_DECISION];
}

/** Steps not reached yet, in order. Empty once the card is delivered, after a denial, or when a closed case gives no outcome. */
export function remainingSteps(caseRecord: Pick<CaseSummary, "formType" | "stage" | "timeline">): Step[] {
  const { outcome, stage } = caseRecord.stage;
  if (outcome === "denied" || (stage === "closed" && outcome !== "approved")) return [];
  const path = pathFor(caseRecord.formType);
  const seen = new Set<string>(caseRecord.timeline.filter((entry) => entry.source === "uscis" && entry.tag).map((entry) => entry.tag!));
  if (outcome === "approved") seen.add("approved");
  // A case only moves forward: everything before the furthest step reached is done.
  let reached = -1;
  path.forEach((step, index) => {
    if (step.tags.some((tag) => seen.has(tag))) reached = index;
  });
  const ahead = path.slice(reached + 1).map(({ label }) => ({ label }));
  // Before approval the card steps are one far-off step, not three.
  const cardAt = ahead.findIndex((step) => step.label === "Card ordered");
  return cardAt > 0 ? [...ahead.slice(0, cardAt), { label: "Card" }] : ahead;
}
