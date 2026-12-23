import type { RefreshSummary, Summary } from "../../lib/types";
import type { ShowToast } from "../../hooks/useToast";
import type { PushState } from "../../hooks/usePush";
import { RefreshPanel } from "./RefreshPanel";
import { NotificationPanel } from "./NotificationPanel";
import { ImportPanel } from "./ImportPanel";
import { LocalDataPanel } from "./LocalDataPanel";
import { LOCAL_MODE } from "../../lib/mode";

// The Settings tab: the refresh bookmark, where the data lives or how to be
// told about it, and manual import. People and cases are managed on the timeline.
export function ConnectionView({
  summary,
  refresh,
  showToast,
  pushState,
  pushBusy,
  onTogglePush,
}: {
  summary: Summary;
  refresh: RefreshSummary;
  showToast: ShowToast;
  pushState: PushState;
  pushBusy: boolean;
  onTogglePush: () => void;
}) {
  return (
    <div className="view-stack">
      <header className="page-header">
        <h1>Settings</h1>
      </header>

      <RefreshPanel cases={summary.cases} showToast={showToast} />
      {LOCAL_MODE ? (
        <LocalDataPanel summary={summary} refresh={refresh} showToast={showToast} />
      ) : (
        <NotificationPanel summary={summary} pushState={pushState} pushBusy={pushBusy} onToggle={onTogglePush} />
      )}
      <ImportPanel summary={summary} refresh={refresh} showToast={showToast} />
    </div>
  );
}
