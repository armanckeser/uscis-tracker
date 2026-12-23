import { IDBFactory } from "fake-indexeddb";
import { describe, expect, it } from "vitest";
import { openDatabase } from "../src/lib/backend/idb.js";
import { createLocalBackend } from "../src/lib/backend/local.js";
import { seedSample } from "../src/lib/sample.js";
import { unreadEntries } from "../src/lib/unread.js";

// The sample household is what a visitor with no case of their own sees first, so
// it has to open on the tracker's point: one refresh with news on Alex's two cases,
// the mailed card and the silent update, and nothing else marked new.

describe("sample household", () => {
  it("opens_on_one_unread_refresh_for_alex_only", async () => {
    const factory = new IDBFactory();
    const backend = createLocalBackend({
      open: () => openDatabase(factory),
      bulletins: { load: async () => ({ bulletins: { rows: [], uscisChart: {} }, processingTimes: [] }) },
    });

    await seedSample(backend);
    const summary = await backend.getSummary();

    expect(summary.people.map((person) => person.name).sort()).toEqual(["Alex", "Sam"]);
    expect(summary.cases).toHaveLength(4);
    const unreadReceipts = new Set(unreadEntries(summary.cases).map((item) => item.caseRecord.receiptNumber));
    expect([...unreadReceipts].sort()).toEqual(["IOE9912345601", "IOE9912345602"]);
  });
});
