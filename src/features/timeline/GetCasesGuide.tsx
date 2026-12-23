import { ArrowUpRight } from "lucide-react";
import { USCIS_ACCOUNT_URL } from "../../lib/uscis";
import type { ShowToast } from "../../hooks/useToast";
import { RefreshSteps } from "../connection/RefreshSteps";
import { AddCaseInline } from "./AddCaseInline";

// What a person with no cases sees. The cases are not typed in: the refresh
// bookmark finds them on the signed-in account, so the first thing to do is save
// it and run it. Typing a receipt number is still there, as the way round.
//
// The full walkthrough is for a tracker with no cases at all. Once anyone's
// cases are in, the bookmark has been saved, and the next person only needs to
// be told to sign in as themselves.
export function GetCasesGuide({
  personName,
  receipts,
  firstRun,
  busy,
  showToast,
  onAddCase,
  onOpenConnection,
}: {
  personName: string;
  /** Every receipt tracked, for the bookmark to cover. */
  receipts: string[];
  /** Nothing is tracked yet, so the bookmark has not been saved either. */
  firstRun: boolean;
  busy: boolean;
  showToast: ShowToast;
  onAddCase: (receiptNumber: string) => Promise<void>;
  onOpenConnection: () => void;
}) {
  const byHand = (
    <AddCaseInline personName={personName} busy={busy} showToast={showToast} onAdd={onAddCase} triggerLabel="Enter a receipt number instead" />
  );

  if (!firstRun) {
    return (
      <div className="get-cases">
        <p>
          No cases for {personName} yet.{" "}
          <a className="inline-link" href={USCIS_ACCOUNT_URL} target="_blank" rel="noreferrer">
            Sign in to myUSCIS <ArrowUpRight size={14} aria-hidden="true" />
          </a>{" "}
          as {personName}, then tap <strong>Refresh cases</strong> on the page that
          lists their cases. They come back here on their own.
        </p>
        <div className="get-cases-alt">
          <button type="button" className="text-button" onClick={onOpenConnection}>
            Get the bookmark
          </button>
          {byHand}
        </div>
      </div>
    );
  }

  return (
    <div className="get-cases">
      <div>
        <h3>Bring in {personName}'s cases</h3>
        <p>Nothing to type: the tracker reads them from your own signed-in USCIS page.</p>
      </div>

      <RefreshSteps receipts={receipts} personName={personName} showToast={showToast} />

      <div className="get-cases-alt">
        <button type="button" className="text-button" onClick={onOpenConnection}>
          Use an iPhone Shortcut instead
        </button>
        {byHand}
      </div>
    </div>
  );
}
