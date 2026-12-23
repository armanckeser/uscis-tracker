import { createContext, useEffect, useState } from "react";
import { BASE_PATH } from "../lib/mode";

export type RouteId = "home" | "bulletin" | "connection";

/** Where the app is. `slug` is the rest of the address, and only the bulletin has one ("eb-2-china"). */
export type Route = { id: RouteId; slug: string };

// Relative to wherever the app is served: "/" self-hosted, "/uscis-tracker/" on GitHub Pages.
const ROUTE_PATHS: Record<RouteId, string> = {
  home: "",
  bulletin: "bulletin",
  connection: "connection",
};

/**
 * Bulletin addresses end in a slash: the static site serves each one from its own
 * folder, and a host that redirects "/bulletin" to "/bulletin/" would otherwise
 * bounce every visit.
 */
export function routeHref(route: RouteId, slug = "", base = BASE_PATH): string {
  if (route !== "bulletin") return base + ROUTE_PATHS[route];
  return `${base}bulletin/${slug ? `${slug}/` : ""}`;
}

export function routeFromPath(pathname: string, base = BASE_PATH): Route {
  const relative = pathname.startsWith(base) ? pathname.slice(base.length) : pathname;
  const [head, slug = ""] = relative.replace(/^\/+|\/+$/g, "").split("/");
  const match = (Object.entries(ROUTE_PATHS) as Array<[RouteId, string]>).find(([, path]) => path === head);
  const id = match?.[0] ?? "home";
  return { id, slug: id === "bulletin" ? slug : "" };
}

export type Navigate = (target: RouteId, options?: { slug?: string; keepScroll?: boolean }) => void;

/** How a link moves the app. The default does nothing, which is what a prerendered page needs. */
export const NavigateContext = createContext<Navigate>(() => {});

/** Minimal history-based router: no dependency, syncs with back/forward. */
export function useRoute() {
  const [route, setRoute] = useState<Route>(() => routeFromPath(window.location.pathname));

  useEffect(() => {
    const sync = () => setRoute(routeFromPath(window.location.pathname));
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  const navigate: Navigate = (target, { slug = "", keepScroll = false } = {}) => {
    const path = routeHref(target, slug);
    if (window.location.pathname === path) return;
    window.history.pushState({}, "", path + window.location.search);
    setRoute({ id: target, slug });
    if (!keepScroll) window.scrollTo({ top: 0, behavior: "auto" });
  };

  return { route, navigate };
}
