// A made-up household, for anyone who wants to look around before they have a
// case of their own (and for screenshots). Every name, receipt and date is fiction.
//
// The browser-only build opens it at `?sample`, in a database of its own, so the
// visitor's real tracker is never touched.

import { createLocalBackend, type LocalBackend } from "./backend/local";
import { DB_NAME, openDatabase } from "./backend/idb";
import type { Backend } from "./backend/types";

const ev = (code: string, at: string) => ({ eventId: `${code}-${at}`, eventCode: code, createdAtTimestamp: at, eventTimestamp: at });
const notice = (actionType: string, at: string, extra: Record<string, string> = {}) => ({
  letterId: `${actionType.length}${Date.parse(at) % 1e8}`,
  actionType,
  generationDate: at,
  ...extra,
});

type Snap = { events: object[]; notices: object[]; updated: string; status?: string };

function snapshot(receiptNumber: string, formType: string, { events, notices, updated, status = "Case Was Received" }: Snap) {
  return {
    data: {
      receiptNumber,
      formType,
      caseStatus: status,
      closed: false,
      submissionTimestamp: "2026-04-28T14:02:11.000Z",
      updatedAtTimestamp: updated,
      events,
      notices,
    },
  };
}

/** Fills an empty tracker with the sample household, ending on one unread refresh. */
export async function seedSample(backend: Backend): Promise<void> {
  const filed = "2026-04-28T14:02:11.000Z";
  const received = [ev("IAF", filed)];
  const receipt = [notice("Receipt Notice Was Sent", "2026-05-01T09:00:00.000Z")];
  const bio = (day: string) => notice("Biometrics Appointment Was Scheduled", "2026-05-20T10:00:00.000Z", { appointmentDateTime: `2026-06-${day}T14:00:00.000Z` });

  const { person: alex } = (await backend.addPerson({ name: "Alex" })) as { person: { id: string } };
  const { person: sam } = (await backend.addPerson({ name: "Sam" })) as { person: { id: string } };
  await backend.patchPerson(alex.id, { category: "EB3", chargeability: "ROW", priority_date: "2024-09-12" });
  await backend.patchPerson(sam.id, { principal_person_id: alex.id });

  const cases = [
    { receipt: "IOE9912345601", form: "I-485", person: alex, events: [...received, ev("IMAG", "2026-05-20T10:00:00.000Z"), ev("FTA0", "2026-06-11T16:20:00.000Z")], notices: [...receipt, bio("11")], updated: "2026-06-11T16:20:00.000Z" },
    { receipt: "IOE9912345602", form: "I-765", person: alex, events: [...received, ev("FTA0", "2026-06-11T16:21:00.000Z"), ev("H008", "2026-08-04T13:10:00.000Z")], notices: [...receipt, notice("Case Was Approved", "2026-08-04T13:10:00.000Z"), notice("New Card Is Being Produced", "2026-08-05T13:10:00.000Z")], updated: "2026-08-05T13:10:00.000Z", status: "New Card Is Being Produced" },
    { receipt: "IOE9912345603", form: "I-485", person: sam, events: [...received, ev("IMAG", "2026-05-20T10:05:00.000Z"), ev("FTA0", "2026-06-12T15:00:00.000Z")], notices: [...receipt, bio("12")], updated: "2026-06-12T15:00:00.000Z" },
    { receipt: "IOE9912345604", form: "I-765", person: sam, events: [...received, ev("FTA0", "2026-06-12T15:01:00.000Z"), ev("H008", "2026-08-06T12:00:00.000Z")], notices: [...receipt, notice("Case Was Approved", "2026-08-06T12:00:00.000Z")], updated: "2026-08-06T12:00:00.000Z", status: "Case Was Approved" },
  ];
  for (const c of cases) {
    await backend.addCase({ receiptNumber: c.receipt, personId: c.person.id });
    await backend.importSnapshot({ raw: snapshot(c.receipt, c.form, c), personId: c.person.id });
  }
  await backend.acknowledgeChanges();

  // A later refresh: Alex's card goes out, and Alex's I-485 is touched without any
  // visible change (a silent update), which is what the tracker exists to catch.
  const [a485, a765] = cases;
  await backend.importSnapshot({
    raw: snapshot(a765.receipt, a765.form, {
      events: [...a765.events, ev("LEE", "2026-09-28T18:30:00.000Z")],
      notices: [...a765.notices, notice("Card Was Mailed To Me", "2026-09-28T12:00:00.000Z")],
      updated: "2026-09-28T18:30:00.000Z",
      status: "Card Was Mailed To Me",
    }),
  });
  await backend.importSnapshot({ raw: snapshot(a485.receipt, a485.form, { ...a485, updated: "2026-09-29T21:14:00.000Z" }) });
}

/** The sample household's tracker: a database of its own, seeded on first use. */
export function sampleBackend(): LocalBackend {
  const backend = createLocalBackend({ open: () => openDatabase(indexedDB, `${DB_NAME}-sample`) });
  let seeded: Promise<void> | null = null;
  const ready = () => (seeded ??= backend.getSummary().then((summary) => (summary.people.length ? undefined : seedSample(backend))));
  return {
    ...backend,
    async getSummary() {
      await ready();
      return backend.getSummary();
    },
  };
}
