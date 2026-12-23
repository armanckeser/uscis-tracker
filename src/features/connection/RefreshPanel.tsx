import { buildImportFallbackBookmarklet, buildShortcutScript } from "../../lib/bookmarklet";
import { LOCAL_MODE } from "../../lib/mode";
import type { CaseRecord } from "../../lib/types";
import type { ShowToast } from "../../hooks/useToast";
import { BookmarkletRow } from "./BookmarkletRow";
import { RefreshSteps } from "./RefreshSteps";
import { ScriptBlock } from "./ScriptBlock";
import { refreshTarget } from "./refreshTarget";

/** The refresh setup, and the two ways round it a phone sometimes needs. */
export function RefreshPanel({ cases, showToast }: { cases: CaseRecord[]; showToast: ShowToast }) {
  const receipts = cases.map((caseRecord) => caseRecord.receiptNumber);
  const { trackerOrigin, delivery } = refreshTarget();

  return (
    <section className="section-panel">
      <div>
        <h2>Refresh from USCIS</h2>
        <p>USCIS wants a new code at every sign-in, so only you can run it.</p>
      </div>

      <RefreshSteps receipts={receipts} showToast={showToast} />

      <div>
        <details className="phone-refresh">
          <summary>Use an iPhone Shortcut instead</summary>
          <p className="field-help">
            It runs from Safari's Share button.
            {!LOCAL_MODE && " It refreshes the cases tracked when you copy it; a new case comes in through the bookmark."}
          </p>
          <ol className="refresh-steps">
            <li>
              Turn on <strong>Settings → Shortcuts → Advanced → Allow Running Scripts</strong>.
            </li>
            <li>
              Create a shortcut with the <strong>Run JavaScript on Webpage</strong> action and paste this script into it.
              <ScriptBlock code={buildShortcutScript({ trackerOrigin, receipts, delivery })} showToast={showToast} />
            </li>
            {LOCAL_MODE && (
              <li>
                Add an <strong>Open URLs</strong> action after it, so the result opens the tracker.
              </li>
            )}
            <li>
              In the shortcut's details, turn on <strong>Show in Share Sheet</strong> for <strong>Safari web pages</strong>.
            </li>
            <li>On a signed-in myUSCIS page, tap Share and pick the shortcut.</li>
          </ol>
        </details>

        <details className="phone-refresh">
          <summary>If the bookmark shows raw data</summary>
          <p className="field-help">
            iPhones sometimes refuse the background read. Save this second bookmark and tap it on that page to finish.
          </p>
          <BookmarkletRow label="Import this page" code={buildImportFallbackBookmarklet(trackerOrigin, delivery)} showToast={showToast} />
        </details>
      </div>
    </section>
  );
}
