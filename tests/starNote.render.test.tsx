import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { StarNote } from "../src/components/StarNote.js";
import { caseSummary } from "./support/v2.js";

// The ask is for people the tracker has already helped. Before any refresh has
// brought a case in, a star request is noise on a screen that should only say
// how to get started.

describe("StarNote", () => {
  it("stays_hidden_until_a_refresh_has_brought_a_case_in", () => {
    const added = caseSummary([], { lastCheckedAt: null });
    expect(renderToString(<StarNote cases={[added]} />)).toBe("");
  });

  it("asks_once_a_case_has_been_read", () => {
    const read = caseSummary([], { lastCheckedAt: "2026-07-26T12:00:00.000Z" });
    expect(renderToString(<StarNote cases={[read]} />)).toContain("Star on GitHub");
  });
});
