import { useState } from "react";
import { X } from "lucide-react";
import type { CaseSummary } from "../lib/types";

const KEY = "uscis-tracker:star-note-dismissed";

function dismissedBefore(): boolean {
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * One quiet ask, and only once the tracker has done something for the person: a
 * refresh has brought their cases in. Closing it keeps it closed in this browser.
 */
export function StarNote({ cases }: { cases: CaseSummary[] }) {
  const [dismissed, setDismissed] = useState(dismissedBefore);
  if (dismissed || !cases.some((caseRecord) => caseRecord.lastCheckedAt)) return null;

  function dismiss() {
    try {
      window.localStorage.setItem(KEY, "1");
    } catch {
      // Storage is blocked; the note just comes back next visit.
    }
    setDismissed(true);
  }

  return (
    <p className="callout star-note">
      <span>
        Free and open source. If the tracker helped, a star on GitHub helps other applicants find the tracker.
      </span>
      <span className="callout-outcome">
        <a className="text-button" href="https://github.com/armanckeser/uscis-tracker" target="_blank" rel="noopener">
          Star on GitHub
        </a>
        <button type="button" className="icon-button" aria-label="Close" onClick={dismiss}>
          <X size={16} />
        </button>
      </span>
    </p>
  );
}
