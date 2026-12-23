import { Activity, CalendarDays, Settings } from "lucide-react";
import type { RouteId } from "../hooks/useRoute";
import { ageInDays, relativeFromNow } from "../lib/format";
import { Brand } from "./Brand";
import { Link } from "./Link";

const NAV_ITEMS: Array<{ id: RouteId; label: string; icon: typeof Activity }> = [
  { id: "home", label: "Timeline", icon: Activity },
  { id: "bulletin", label: "Bulletin", icon: CalendarDays },
  { id: "connection", label: "Settings", icon: Settings },
];

/** How stale the last read is: fresh under 3 days, amber from 3, red from 7. */
export function freshness(lastCheckedAt: string | null, now = Date.now()): { label: string; level: "fresh" | "stale" | "old" | "none" } {
  const days = ageInDays(lastCheckedAt, now);
  if (days === null) return { label: "Not checked yet", level: "none" };
  if (days >= 7) return { label: `Stale · ${days}d`, level: "old" };
  if (days >= 3) return { label: `Stale · ${days}d`, level: "stale" };
  return { label: `Checked ${relativeFromNow(lastCheckedAt)}`, level: "fresh" };
}

export function TopBar({
  route,
  lastCheckedAt,
  onOpenFreshness,
}: {
  route: RouteId;
  /** Null when no case has been read yet, and then there is no age to show. */
  lastCheckedAt: string | null;
  onOpenFreshness?: () => void;
}) {
  const fresh = freshness(lastCheckedAt);
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Brand />
        <nav className="segmented" aria-label="Primary">
          {NAV_ITEMS.map((item) => (
            <Link key={item.id} to={item.id} aria-current={route === item.id ? "page" : undefined}>
              {item.label}
            </Link>
          ))}
        </nav>
        {lastCheckedAt && (
          <button type="button" className={`fresh-pill fresh-${fresh.level}`} onClick={onOpenFreshness} aria-haspopup="dialog">
            <span className="fresh-dot" aria-hidden="true" />
            {fresh.label}
          </button>
        )}
      </div>
    </header>
  );
}

export function MobileNav({ route }: { route: RouteId }) {
  return (
    <nav className="mobile-nav" aria-label="Mobile primary">
      {NAV_ITEMS.map((item) => (
        <Link key={item.id} to={item.id} aria-current={route === item.id ? "page" : undefined}>
          <item.icon size={20} aria-hidden="true" />
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
