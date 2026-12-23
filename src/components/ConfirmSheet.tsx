import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Overlay } from "./Overlay";

/** Asks before something that cannot be undone. The button says what it does; Cancel has the focus. */
export function ConfirmSheet({
  title,
  body,
  action,
  onConfirm,
  onClose,
}: {
  title: string;
  body: string;
  action: string;
  /** Resolves true once it is done; false keeps the sheet open to try again. */
  onConfirm: () => Promise<boolean>;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Overlay variant="sheet" labelledBy="confirm-title" onClose={onClose}>
      {(close) => (
        <div className="sheet-body">
          <div className="sheet-head">
            <div>
              <h2 id="confirm-title">{title}</h2>
              <p className="muted">{body}</p>
            </div>
          </div>
          <div className="confirm-actions">
            <button type="button" className="button" onClick={close} disabled={busy} data-autofocus>
              Cancel
            </button>
            <button
              type="button"
              className="button button-danger"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                if (await onConfirm()) close();
                else setBusy(false);
              }}
            >
              {busy && <Loader2 className="spin" size={16} />}
              {action}
            </button>
          </div>
        </div>
      )}
    </Overlay>
  );
}
