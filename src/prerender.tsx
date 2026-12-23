import { renderToStaticMarkup } from "react-dom/server";
import { buildBulletinArchive, BULLETIN_PAGES, pageSlug, type BulletinArchive } from "../shared/bulletinArchive";
import { parseBulletinRows, parseUscisChart } from "../shared/bulletinData";
import { MobileNav, TopBar } from "./components/Navigation";
import { SiteNote } from "./components/SiteNote";
import { BulletinView } from "./features/bulletin/BulletinView";
import { pageMeta } from "./features/bulletin/bulletinCopy";
import { ARCHIVE_ELEMENT_ID } from "./hooks/useBulletinArchive";
import { routeHref } from "./hooks/useRoute";

export type PrerenderedPage = { path: string; title: string; description: string; body: string };

/**
 * The bulletin pages as plain HTML, for the static site: what a search engine or a
 * shared link reads before any script runs. It is the app's own view, so the page
 * and the app cannot say different things.
 */
export function prerenderBulletin(rowsJson: unknown, chartJson: unknown): { archive: BulletinArchive; archiveElementId: string; pages: PrerenderedPage[] } {
  const archive = buildBulletinArchive({ rows: parseBulletinRows(rowsJson).items, uscisChart: parseUscisChart(chartJson) });
  if (!archive) throw new Error("The bulletin dataset has no rows.");
  const pages = BULLETIN_PAGES.map((page) => {
    const slug = pageSlug(page);
    return {
      path: routeHref("bulletin", slug, "/").slice(1),
      ...pageMeta(page, archive),
      body: renderToStaticMarkup(
        <div className="app-shell">
          <TopBar route="bulletin" lastCheckedAt={null} />
          <main className="main">
            <BulletinView slug={slug} archive={archive} failed={false} people={[]} />
            <SiteNote />
          </main>
          <MobileNav route="bulletin" />
        </div>,
      ),
    };
  });
  return { archive, archiveElementId: ARCHIVE_ELEMENT_ID, pages };
}
