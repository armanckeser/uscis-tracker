import { describe, expect, it } from "vitest";
import { remainingSteps } from "../src/lib/steps.js";
import { currentStatus } from "../src/lib/uscisCopy.js";
import { staleSince } from "../src/features/timeline/PersonSection.js";
import { caseSummary, change, event } from "./support/v2.js";

// The real I-765 sequence from Nov 2026: review in June, SA on Nov 18, LDA on Nov 21, then closed.
const ead = (closed: boolean) =>
  caseSummary(
    [
      event("IAF", "2026-05-04T19:00:00.000Z"),
      event("FTA0", "2026-06-22T13:00:00.000Z"),
      event("SA", "2026-11-18T15:00:00.000Z"),
      event("LDA", "2026-11-21T04:00:00.000Z"),
      ...(closed ? [change({ changeType: "closed", occurredAt: "2026-11-24T22:39:00.000Z", payload: { old: false, new: true } })] : []),
    ],
    { formType: "I-765", closed },
  );

describe("closed case headline", () => {
  it("leads_with_the_approval_not_the_last_internal_code", () => {
    const status = currentStatus(ead(true));

    expect(status.title).toBe("Approved");
    expect(status.meaning).toContain("Card ordered Nov 20");
    expect(status.tone).toBe("good");
  });

  it("says_closed_without_guessing_when_nothing_shows_an_outcome", () => {
    const status = currentStatus(caseSummary([event("FTA0", "2026-06-22T13:00:00.000Z"), change({ changeType: "closed", occurredAt: "2026-11-24T00:00:00.000Z" })], { closed: true }));

    expect(status.title).toBe("Case closed");
  });
});

describe("still to come", () => {
  it("lists_the_card_steps_left_after_the_card_is_ordered", () => {
    expect(remainingSteps(ead(true)).map((s) => s.label)).toEqual(["Mailed", "Delivered"]);
  });

  it("lists_the_whole_road_for_an_i485_in_review", () => {
    const i485 = caseSummary([event("IAF", "2026-05-04T19:00:00.000Z"), event("FTA0", "2026-06-22T13:00:00.000Z")]);

    expect(remainingSteps(i485).map((s) => s.label)).toEqual(["Interview?", "Approved", "Card"]);
  });
});

describe("stale refresh", () => {
  const now = Date.parse("2026-11-24T23:00:00.000Z");

  it("flags_a_person_whose_oldest_read_is_a_week_old", () => {
    expect(staleSince([{ lastCheckedAt: "2026-07-26T19:30:00.000Z" }, { lastCheckedAt: "2026-11-24T22:00:00.000Z" }], now)).toMatchObject({ days: 121 });
  });

  it("stays_quiet_for_recent_reads", () => {
    expect(staleSince([{ lastCheckedAt: "2026-11-24T22:00:00.000Z" }], now)).toBeNull();
  });
});
