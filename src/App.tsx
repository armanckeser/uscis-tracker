import { useEffect, useState } from "react";
import { latestCheckedAt, latestSnapshotIdFor } from "./lib/uscis";
import { NavigateContext, useRoute } from "./hooks/useRoute";
import { useBulletinArchive } from "./hooks/useBulletinArchive";
import { useToast } from "./hooks/useToast";
import { useSummary } from "./hooks/useSummary";
import { usePush } from "./hooks/usePush";
import { useRefreshHandoff } from "./hooks/useRefreshHandoff";
import { useSnapshotViewer } from "./hooks/useSnapshotViewer";
import { MobileNav, TopBar } from "./components/Navigation";
import { FreshnessSheet } from "./components/FreshnessSheet";
import { Toast } from "./components/Toast";
import { LoadingState } from "./components/LoadingState";
import { RawSnapshotModal } from "./components/RawSnapshotModal";
import { SiteNote } from "./components/SiteNote";
import { SampleBanner } from "./components/SampleBanner";
import { StarNote } from "./components/StarNote";
import { LOCAL_MODE, SAMPLE_MODE } from "./lib/mode";
import { BulletinView } from "./features/bulletin/BulletinView";
import { pageMeta } from "./features/bulletin/bulletinCopy";
import { pageFromSlug } from "../shared/bulletinArchive";
import { TimelineView } from "./features/timeline/TimelineView";
import { ConnectionView } from "./features/connection/ConnectionView";

// App shell: routing, shared data, and the chrome. Everything substantive lives
// in the timeline, bulletin and connection features.
function App() {
  const { route, navigate } = useRoute();
  const { toast, open: toastOpen, showToast } = useToast();
  const { summary, loading, refresh } = useSummary(showToast);
  const { pushState, pushBusy, togglePush } = usePush(summary?.config.vapidPublicKey, showToast);
  const { snapshot: selectedSnapshot, open: openSnapshot, close: closeSnapshot } = useSnapshotViewer(showToast);
  const [freshnessOpen, setFreshnessOpen] = useState(false);
  const { found, assignFound, dismissFound } = useRefreshHandoff(showToast, refresh);

  const { archive, failed: archiveFailed } = useBulletinArchive(route.id === "bulletin");

  // The other views keep the title the page was served with, unless that was a bulletin page's own.
  const [homeTitle] = useState(() => (route.id === "bulletin" ? "USCIS Tracker" : document.title));
  useEffect(() => {
    if (route.id === "bulletin") document.title = archive ? pageMeta(pageFromSlug(route.slug), archive).title : "Visa bulletin";
    else document.title = homeTitle;
  }, [route, archive, homeTitle]);

  const checkedAt = summary ? latestCheckedAt(summary.cases) : null;

  return (
    <NavigateContext value={navigate}>
      <div className="app-shell">
        <TopBar route={route.id} lastCheckedAt={checkedAt} onOpenFreshness={() => setFreshnessOpen(true)} />

        <main className="main">
          {SAMPLE_MODE && <SampleBanner />}
          {route.id === "bulletin" ? (
            <BulletinView slug={route.slug} archive={archive} failed={archiveFailed} people={summary?.people ?? []} />
          ) : loading && !summary ? (
            <LoadingState />
          ) : summary ? (
            <div className="view-frame" key={route.id}>
              {route.id === "home" ? (
                <TimelineView summary={summary} showToast={showToast} refresh={refresh}
                  onOpenSnapshot={openSnapshot}
                  onOpenConnection={() => navigate("connection")}
                  found={found}
                  onAssignFound={assignFound}
                  onDismissFound={dismissFound}
                />
              ) : (
                <ConnectionView
                  summary={summary}
                  refresh={refresh}
                  showToast={showToast}
                  pushState={pushState}
                  pushBusy={pushBusy}
                  onTogglePush={() => void togglePush()}
                />
              )}
            </div>
          ) : (
            <LoadingState />
          )}
          {LOCAL_MODE && !SAMPLE_MODE && route.id !== "bulletin" && summary && <StarNote cases={summary.cases} />}
          <SiteNote />
        </main>

        <MobileNav route={route.id} />

        {freshnessOpen && (
          <FreshnessSheet lastCheckedAt={checkedAt} onOpenConnection={() => navigate("connection")} onClose={() => setFreshnessOpen(false)} />
        )}

        {selectedSnapshot && (
          <RawSnapshotModal
            snapshot={selectedSnapshot}
            latestSnapshotId={summary ? latestSnapshotIdFor(summary.cases, selectedSnapshot.case_id) : null}
            onOpenLatest={(snapshotId) => void openSnapshot(snapshotId)}
            onClose={closeSnapshot}
          />
        )}
        <Toast toast={toast} open={toastOpen} />
      </div>
    </NavigateContext>
  );
}

export default App;
