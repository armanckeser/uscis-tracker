import { ArrowUpRight } from "lucide-react";
import { buildRefreshBookmarklet } from "../../lib/bookmarklet";
import { LOCAL_MODE, isStandalone } from "../../lib/mode";
import { USCIS_ACCOUNT_URL } from "../../lib/uscis";
import type { ShowToast } from "../../hooks/useToast";
import { BookmarkletRow } from "./BookmarkletRow";
import { refreshTarget } from "./refreshTarget";

// How cases get in, in three steps. One bookmark covers every case for
// everyone: it finds the cases on whichever account is signed in, and the
// import works out whose case a response is from, so the script carries no
// identity. Cases belonging to another account are simply counted as denied.
export function RefreshSteps({ receipts, personName, showToast }: { receipts: string[]; personName?: string; showToast: ShowToast }) {
  return (
    <>
      {LOCAL_MODE && isStandalone() && (
        <p className="callout callout-todo">
          Open the tracker in Safari to refresh. On iPhone, this Home Screen copy keeps its own storage and won't see it.
        </p>
      )}
      <ol className="steps">
        <li>
          <strong>Save this bookmark</strong>
          <span className="muted">
            <span className="for-mouse">Drag it to your bookmarks bar.</span>
            <span className="for-touch">Copy it, then paste it as the address of a new bookmark.</span> Once is enough.
          </span>
          <BookmarkletRow label="Refresh cases" code={buildRefreshBookmarklet({ ...refreshTarget(), receipts })} showToast={showToast} />
        </li>
        <li>
          <a className="inline-link" href={USCIS_ACCOUNT_URL} target="_blank" rel="noreferrer">
            Sign in to myUSCIS <ArrowUpRight size={14} aria-hidden="true" />
          </a>
          <span className="muted">{personName ? `As ${personName}. ` : ""}Open the page that lists your cases.</span>
        </li>
        <li>
          <strong>Tap the bookmark there</strong>
          <span className="muted">You come back here with every case and its history.</span>
        </li>
      </ol>
    </>
  );
}
