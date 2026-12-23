import { ChangeEvent, useEffect, useRef, useState } from "react";
import { Download, Loader2, ShieldCheck, Trash2, Upload } from "lucide-react";
import { localBackend } from "../../lib/backend/local";
import type { RefreshSummary, Summary } from "../../lib/types";
import type { ShowToast } from "../../hooks/useToast";
import { ConfirmSheet } from "../../components/ConfirmSheet";

type Busy = "backup" | "restore" | "erase" | "persist" | null;

function download(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

// The browser-only build's answer to "where does this go?". It replaces the
// notification panel: with no server there is nothing to push from, and the
// thing a person needs to know instead is that the data is here and only here.
export function LocalDataPanel({
  summary,
  refresh,
  showToast,
}: {
  summary: Summary | null;
  refresh: RefreshSummary;
  showToast: ShowToast;
}) {
  const [busy, setBusy] = useState<Busy>(null);
  // null until the browser answers, or when it has no way to be asked.
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [question, setQuestion] = useState<Pick<Parameters<typeof ConfirmSheet>[0], "title" | "body" | "action" | "onConfirm"> | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const hasData = (summary?.people.length ?? 0) > 0;
  const canAskToPersist = typeof navigator !== "undefined" && Boolean(navigator.storage?.persist);

  useEffect(() => {
    void navigator.storage?.persisted?.().then(setPersisted, () => setPersisted(null));
  }, []);

  /** True once it is done; a failure is a toast and false. */
  async function run(kind: Exclude<Busy, null>, work: () => Promise<void>, failure: string): Promise<boolean> {
    setBusy(kind);
    try {
      await work();
      return true;
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : failure);
      return false;
    } finally {
      setBusy(null);
    }
  }

  const handleBackup = () =>
    run(
      "backup",
      async () => {
        const backup = await localBackend().exportData();
        download(`uscis-tracker-backup-${backup.exportedAt.slice(0, 10)}.json`, JSON.stringify(backup));
        showToast("success", "Backup downloaded. It holds your receipt numbers and case history, so keep it somewhere private.");
      },
      "Could not make a backup.",
    );

  function handleRestore(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!hasData) return void restore(file);
    setQuestion({
      title: "Replace what is here with the backup?",
      body: "The people and cases in this browser now are removed.",
      action: "Replace",
      onConfirm: () => restore(file),
    });
  }

  const restore = (file: File) =>
    run(
      "restore",
      async () => {
        let parsed: unknown;
        try {
          parsed = JSON.parse(await file.text());
        } catch {
          throw new Error("That file is not a USCIS Tracker backup.");
        }
        const restored = await localBackend().restoreData(parsed);
        await refresh(true);
        showToast("success", `Restored ${restored.people} ${restored.people === 1 ? "person" : "people"} and ${restored.cases} ${restored.cases === 1 ? "case" : "cases"}.`);
      },
      "Could not restore that backup.",
    );

  function handleErase() {
    setQuestion({
      title: "Erase everything?",
      body: "Every person, case and saved history leaves this browser. Only a backup file brings them back.",
      action: "Erase",
      onConfirm: () =>
        run(
          "erase",
          async () => {
            await localBackend().eraseData();
            await refresh(true);
            showToast("info", "Everything was erased from this browser.");
          },
          "Could not erase the data.",
        ),
    });
  }

  const handlePersist = () =>
    run(
      "persist",
      async () => {
        const granted = await navigator.storage.persist();
        setPersisted(granted);
        showToast(
          granted ? "success" : "info",
          granted ? "This browser will keep the data until you clear it yourself." : "This browser declined. A backup file is the safe copy.",
        );
      },
      "Could not ask the browser.",
    );

  return (
    <section className="section-panel">
      {question && <ConfirmSheet {...question} onClose={() => setQuestion(null)} />}
      <div>
        <h2>Your data</h2>
        <p>
          It lives only in this browser. Nothing is uploaded.{" "}
          {persisted ? "Clearing your browsing data erases it" : "Your browser can clear it"}, so keep a backup. A backup also
          moves it to another device.
        </p>
      </div>

      <div className="button-row">
        <button className="button button-secondary" type="button" onClick={() => void handleBackup()} disabled={busy !== null || !hasData}>
          {busy === "backup" ? <Loader2 className="spin" size={16} /> : <Download size={16} />}
          Download backup
        </button>
        <button className="button button-secondary" type="button" onClick={() => fileInput.current?.click()} disabled={busy !== null}>
          {busy === "restore" ? <Loader2 className="spin" size={16} /> : <Upload size={16} />}
          Restore from backup
        </button>
        {persisted === false && canAskToPersist && (
          <button className="button button-secondary" type="button" onClick={() => void handlePersist()} disabled={busy !== null}>
            {busy === "persist" ? <Loader2 className="spin" size={16} /> : <ShieldCheck size={16} />}
            Ask this browser to keep it
          </button>
        )}
        <button className="button button-ghost danger" type="button" onClick={handleErase} disabled={busy !== null || !hasData}>
          {busy === "erase" ? <Loader2 className="spin" size={16} /> : <Trash2 size={16} />}
          Erase everything
        </button>
        <input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={handleRestore} aria-label="Backup file" />
      </div>
    </section>
  );
}
