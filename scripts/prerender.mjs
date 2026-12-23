// Writes the visa bulletin pages into a finished static build (`npm run build:static`
// first): one folder per page with its real HTML, plus sitemap.xml and robots.txt.
//
//   SITE_URL=https://example.com/ node scripts/prerender.mjs [--base=/] [--data=<folder or URL>]
//
// The Pages workflow runs it on every deploy and once a day, so a page is never more
// than a day behind the dataset. The app replaces it with live data once it loads.

import fs from "node:fs/promises";
import path from "node:path";
import { createServer } from "vite";

const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const base = arg("base", "/");
const data = arg("data", "https://raw.githubusercontent.com/armanckeser/visa-bulletin-data/main/data").replace(/\/+$/, "");
const site = process.env.SITE_URL?.replace(/\/*$/, "/");
const outDir = path.resolve("dist");

async function readJson(name) {
  if (!/^https?:/.test(data)) return JSON.parse(await fs.readFile(path.join(data, name), "utf8"));
  const response = await fetch(`${data}/${name}`, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
  return response.json();
}

const escape = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");

/** Every replacement has to land: a template that changed shape should stop the deploy, not ship untitled pages. */
function replaceOnce(html, pattern, value) {
  if (!pattern.test(html)) throw new Error(`dist/index.html has nothing matching ${pattern}`);
  return html.replace(pattern, () => value);
}

function pageHtml(template, page, { archive, archiveElementId }) {
  let html = replaceOnce(template, /<title>[^<]*<\/title>/, `<title>${escape(page.title)}</title>`);
  html = replaceOnce(
    html,
    /<div id="root"><\/div>/,
    `<div id="root">${page.body}</div>\n    <script type="application/json" id="${archiveElementId}">${JSON.stringify(archive).replaceAll("<", "\\u003c")}</script>`,
  );
  // The home page's own description and preview tags, when the build wrote them.
  if (site) {
    const url = site + page.path;
    const content = (attr, value) => {
      html = replaceOnce(html, new RegExp(`(<meta ${attr} content=")[^"]*"`), `<meta ${attr} content="${escape(value)}"`);
    };
    content('name="description"', page.description);
    for (const kind of ['property="og', 'name="twitter']) {
      content(`${kind}:title"`, page.title);
      content(`${kind}:description"`, page.description);
    }
    content('property="og:url"', url);
    html = replaceOnce(html, /<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${escape(url)}">`);
  }
  return html;
}

const vite = await createServer({ mode: "static", base, appType: "custom", logLevel: "error", server: { middlewareMode: true } });
try {
  const { prerenderBulletin } = await vite.ssrLoadModule("/src/prerender.tsx");
  const result = prerenderBulletin(await readJson("visa_bulletin.json"), await readJson("uscis_chart.json"));
  const template = await fs.readFile(path.join(outDir, "index.html"), "utf8");
  for (const page of result.pages) {
    const dir = path.join(outDir, page.path);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, "index.html"), pageHtml(template, page, result));
  }
  if (site) {
    const urls = ["", ...result.pages.map((page) => page.path)];
    const entries = urls.map((url) => `  <url><loc>${escape(site + url)}</loc></url>`).join("\n");
    await fs.writeFile(path.join(outDir, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`);
    await fs.writeFile(path.join(outDir, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${site}sitemap.xml\n`);
  }
  console.log(`Prerendered ${result.pages.length} bulletin pages through ${result.archive.last}.`);
} finally {
  await vite.close();
}
