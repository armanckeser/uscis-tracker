import { useEffect, useState } from "react";
import { getBulletinArchive } from "../lib/api";
import type { BulletinArchive } from "../../shared/bulletinArchive";

/** The element a prerendered page carries its bulletin data in (scripts/prerender.mjs writes it). */
export const ARCHIVE_ELEMENT_ID = "bulletin-archive";

function embedded(): BulletinArchive | null {
  const text = document.getElementById(ARCHIVE_ELEMENT_ID)?.textContent;
  return text ? (JSON.parse(text) as BulletinArchive) : null;
}

// Kept between visits to the tab, so coming back to the bulletin shows it at once.
let known: BulletinArchive | null = null;

/**
 * The bulletin history: what the page shipped with first, then whatever is newest.
 * `failed` only when there is nothing at all to show.
 */
export function useBulletinArchive(enabled: boolean): { archive: BulletinArchive | null; failed: boolean } {
  const [archive, setArchive] = useState(() => (known ??= embedded()));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    getBulletinArchive()
      .catch(() => null)
      .then((latest) => {
        if (cancelled) return;
        if (latest && (!known || latest.last >= known.last)) setArchive((known = latest));
        setFailed(!latest && !known);
      });
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return { archive, failed };
}
