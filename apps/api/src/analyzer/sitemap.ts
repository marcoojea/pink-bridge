import type { BrowserSession } from "./runAnalysis.js";

/** Direcciones que no se visitan con una sesión iniciada. */
export const SIGNS_OUT = /log-?out|sign-?out|cerrar-?sesion|salir|delete|remove|borrar|eliminar/i;

const MAX_SITEMAPS = 5;
const MAX_URLS = 500;

const entries = (xml: string): string[] =>
  [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((match) =>
    (match[1] ?? "").replaceAll("&amp;", "&"),
  );

/** Direcciones de /sitemap.xml del mismo origen. Se pide con Chromium: pasa por el proxy seguro. */
export async function readSitemap(session: BrowserSession, origin: string): Promise<string[]> {
  const context = await session.browser.newContext({
    ...(session.storageState !== undefined ? { storageState: session.storageState } : {}),
    javaScriptEnabled: false,
    acceptDownloads: false,
  });
  const pending = [`${origin}/sitemap.xml`];
  const found: string[] = [];
  try {
    const page = await context.newPage();
    for (let read = 0; read < MAX_SITEMAPS && pending.length > 0; read += 1) {
      const response = await page
        .goto(pending.shift() ?? "", { timeout: session.limits.navigationMs })
        .catch(() => null);
      if (!response?.ok()) {
        continue;
      }
      const xml = await response.text();
      const sameOrigin = entries(xml).filter((url) => URL.parse(url)?.origin === origin);
      (xml.includes("<sitemapindex") ? pending : found).push(...sameOrigin);
    }
  } finally {
    await context.close();
  }
  return found.slice(0, MAX_URLS);
}
