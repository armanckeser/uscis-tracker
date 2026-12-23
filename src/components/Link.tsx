import { useContext, type AnchorHTMLAttributes } from "react";
import { NavigateContext, routeHref, type RouteId } from "../hooks/useRoute";

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { to: RouteId; slug?: string; keepScroll?: boolean };

/** A real link that moves within the app. Opening it in a new tab or window is left to the browser. */
export function Link({ to, slug = "", keepScroll, ...rest }: Props) {
  const navigate = useContext(NavigateContext);
  return (
    <a
      {...rest}
      href={routeHref(to, slug)}
      onClick={(event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        navigate(to, { slug, keepScroll });
      }}
    />
  );
}
