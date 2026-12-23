import { useState } from "react";
import { addCase, addPerson, deleteCase, deletePerson } from "../../lib/api";
import { forgetIgnoredReceipts, ignoreReceipts, unignoreReceipt } from "../../lib/ignoredReceipts";
import { plural } from "../../lib/format";
import { formCode } from "../../lib/uscisCopy";
import type { CaseRecord, PersonRecord, RefreshSummary } from "../../lib/types";
import type { ShowToast } from "../../hooks/useToast";

type Question = { title: string; body: string; action: string; onConfirm: () => Promise<boolean> };

// Owns the case/person mutations the timeline triggers, plus the single "busy"
// key the UI uses to disable the in-flight control. Keeps the view declarative.
export function useCaseActions({
  people,
  cases,
  refresh,
  showToast,
}: {
  people: PersonRecord[];
  cases: CaseRecord[];
  refresh: RefreshSummary;
  showToast: ShowToast;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);

  async function addCaseForPerson(personId: string, receiptNumber: string) {
    const person = people.find((candidate) => candidate.id === personId);
    setBusy(`add-case-${personId}`);
    try {
      // Nothing can read the case for us: the first snapshot arrives when a human
      // refreshes from a signed-in USCIS tab, so say that instead of implying the
      // tracker is about to go and look.
      await addCase({ receiptNumber, personId });
      unignoreReceipt(receiptNumber);
      showToast("success", `${receiptNumber} added. Refresh from USCIS to record ${person?.name ?? "their"} first snapshot.`);
      await refresh(true);
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Could not add case.");
    } finally {
      setBusy(null);
    }
  }

  async function addNewPerson(name: string) {
    setBusy("add-person");
    try {
      await addPerson({ name });
      // Whoever this is may own the cases that were turned away or removed before.
      forgetIgnoredReceipts();
      showToast("success", `${name} was added.`);
      await refresh(true);
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Could not add person.");
    } finally {
      setBusy(null);
    }
  }

  /** Deletes, stops the next refresh from bringing the receipts back, and says so. */
  async function remove(work: () => Promise<unknown>, receipts: string[], done: string): Promise<boolean> {
    try {
      await work();
      ignoreReceipts(receipts);
      showToast("success", done);
      await refresh(true);
      return true;
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Could not delete that.");
      return false;
    }
  }

  function askToDeleteCase({ id, receiptNumber, formType }: CaseRecord) {
    setQuestion({
      title: `Delete ${formType ? formCode(formType) : receiptNumber}?`,
      body: `${receiptNumber} and its history leave this tracker. Your case at USCIS is not affected.`,
      action: "Delete case",
      onConfirm: () => remove(() => deleteCase(id), [receiptNumber], `${receiptNumber} was deleted.`),
    });
  }

  function askToRemovePerson({ id, name }: PersonRecord) {
    const receipts = cases.filter((caseRecord) => caseRecord.personId === id).map((caseRecord) => caseRecord.receiptNumber);
    const sharing = people.filter((person) => person.profile.principalPersonId === id).map((person) => person.name);
    setQuestion({
      title: `Remove ${name}?`,
      body: [
        receipts.length > 0 ? `${plural(receipts.length, "case")} and all saved history leave this tracker.` : "",
        sharing.length > 0 ? `${sharing.join(" and ")} keeps the priority date.` : "",
        receipts.length > 0 ? "Nothing changes at USCIS." : "",
      ]
        .filter(Boolean)
        .join(" "),
      action: `Remove ${name}`,
      onConfirm: () => remove(() => deletePerson(id), receipts, `${name} was removed.`),
    });
  }

  return { busy, setBusy, addCaseForPerson, addNewPerson, askToDeleteCase, askToRemovePerson, question, dismiss: () => setQuestion(null) };
}
